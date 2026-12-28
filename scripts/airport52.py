"""Run as python -m scripts.airport52 fit|score raw_directory output.json."""
from collections import defaultdict
import argparse
import csv
from datetime import datetime, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
from scripts import accuracy52 as lab
from scripts.history51 import read_report, weather_file, SOURCES

IEM_URL = (SOURCES['iem2026.csv'].replace('year1=2026','year1=2024')
           .replace('year2=2026&month2=12&day2=16','year2=2026&month2=1&day2=1'))
IEM = 'iem24-25.csv'
HOUR = timedelta(hours=1)
SPLITS = {'train':('2024-01-02','2024-12-29'), 'development':('2025-01-01','2025-05-29'),
          'A':('2025-06-01','2025-09-30'), 'B':('2025-10-01','2025-12-30')}


def window_label(reports):
    if len(reports)!=12 or any(len(q)!=1 or q[0] not in (0,1) for q in reports):
        return None
    return int(any(q[0] for q in reports))


def predictors(start, g, e):
    if len(g)!=6 or len(e)!=6 or not all(v is not None and math.isfinite(v) and v>=0 for v in g+e):
        return None
    season=math.tau*start.timetuple().tm_yday/365.25
    clock=math.tau*start.hour/24
    x=[t for angle in (season,2*season,clock) for t in (math.sin(angle),math.cos(angle))]
    a,b=round(sum(g),5),round(sum(e),5)
    both=int(min(a,b)>=.1)
    x.extend([math.log1p(a),math.log1p(b),math.log1p(max(g+e)),both])
    return x,2*sum((a+b)/2>=v for v in (.1,1,5))+both


# Confirmed against the original raw SHA-256 identities in inputs.json.
# Strict byte equality remains the default.
NORMALIZED = {
    "v4-2024-ecmwf_ifs025.json": "54e49572d841ed06f468c845d5090ef55d86326638e3cb6d536f3dbb139c15dd",
    "v4-2024-gfs_global.json": "9583bd230ad523887d54aa53c248d12ef612ceaa55f54f5f46bbbc0577dbee9a",
    "v4-2025-ecmwf_ifs025.json": "fdc0d2e753c3576b2b2a643d7aa653e96c00c255860e2c3e200b5b737dbb7a23",
    "v4-2025-gfs_global.json": "4d5217555ae955d15ab830dac204d04ff31632fb5b72fe28099b75c09966b247"
}


def scientific_hash(content):
    obj=json.loads(content)
    duration=obj.pop('generationtime_ms',None)
    lab.require(type(duration) in (int,float) and math.isfinite(duration) and duration>=0,'Invalid provider timer')
    return sha256(lab.encode(obj).encode()).hexdigest()


def load(raw,fetch,folds,allow_timer=False):
    lab.SOURCES[IEM]=(IEM_URL,'dd7bbed9d2c53795cc13ddee54929b3502858ac0b0d12534367414fda96addcb')
    inputs=json.loads((lab.HERE/'data/flow/inputs.json').read_bytes())
    series={'g':{},'e':{}}
    for source in inputs:
        name=source['name']
        if name.startswith(('v4-2024-','v4-2025-')):
            lab.SOURCES[name]=(source['url'],source['sha256'])
            match=(lambda data: scientific_hash(data)==NORMALIZED[name]) if allow_timer else None
            path=lab.load(raw,name,fetch,match)
            values=weather_file(path,'lead',name[3:7]+'-01-01')
            series[name[8]].update(values)
    limits={k:(datetime.fromisoformat(SPLITS[k][0]),datetime.fromisoformat(SPLITS[k][1])+24*HOUR) for k in folds}
    reports=defaultdict(list)
    with lab.load(raw,IEM,fetch).open() as src:
        for r in csv.DictReader(src):
            lab.require(r['station']=='VOMM','Wrong station')
            stamp=datetime.strptime(r['valid'],'%Y-%m-%d %H:%M')
            local=stamp+timedelta(minutes=330)
            if local.minute in (0,30) and any(a<=local<b for a,b in limits.values()):
                reports[local].append(read_report(r['metar'],r['wxcodes'],stamp))
    tables={}
    for k,(t,end) in limits.items():
        rows=[]
        audit=dict(total=0,missing=0,invalidForecast=0,positive=0)
        while t<end:
            audit['total']+=1
            y=window_label([reports[t+HOUR*i/2] for i in range(12)])
            keys=[(t+i*HOUR).isoformat(timespec='minutes') for i in range(1,7)]
            pair=predictors(t,*[[series[m].get(q) for q in keys] for m in ('g','e')])
            if pair is None:
                audit['invalidForecast']+=1
            elif y is None:
                audit['missing']+=1
            else:
                rows.append((t,pair[0],y,pair[1]))
                audit['positive']+=y
            t+=6*HOUR
        audit['n']=len(rows)
        lab.require(audit['n']>0,'No eligible reports')
        tables[k]=(rows,audit)
    return tables


def frequency(y):
    return round((1+sum(y))/(2+len(y)),12)


def evaluate(rows,model):
    p={'constant':[model['constant']]*len(rows),'month':[model['month'][r[0].month-1] for r in rows],
       'group':[model['group'][r[3]] for r in rows]}
    for key in ['clock','forecast']:
        m=model[key]
        def prob(r):
            z=m['intercept']+sum((v-u)/s*b for v,u,s,b in zip(r[1],m['mean'],m['scale'],m['coef']))
            return 1/(1+math.exp(-max(-50,min(50,z))))
        p[key]=[prob(r) for r in rows]
    def run(cut):
        result={k:lab.stats([r[2] for r in rows],v,cut,[False]*len(rows)) for k,v in p.items()}
        for v in result.values():
            del v['severeMiss']
        return lab.compare(rows,p,result,'group','forecast',7,8)
    return dict(primary=run(.2),half=run(.5))


def fit(data):
    rs,counts=data['train']
    model=dict(train=counts,constant=frequency([r[2] for r in rs]),
               month=[frequency([r[2] for r in rs if r[0].month==i]) for i in range(1,13)],
               group=[frequency([r[2] for r in rs if r[3]==i]) for i in range(8)],
               clock=lab.logit(rs,6), forecast=lab.logit(rs,10))
    rows,dev=data['development']
    model['development']=dict(counts=dev,**evaluate(rows,model))
    return model


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage',choices=['fit','score'])
    parser.add_argument('raw',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--allow-timer-change',action='store_true',
                        help='Permit reserialized Open-Meteo JSON with the same data except generationtime_ms')
    opt=parser.parse_args()
    if opt.stage=='fit':
        result=fit(load(opt.raw,opt.fetch,['train','development'],opt.allow_timer_change))
        print(result['train'],result['development']['counts'])
    else:
        freeze=lab.HERE/'data/flow/airportFit52.json'
        stamp=sha256(freeze.read_bytes()).hexdigest()
        lab.require(stamp==json.loads((lab.HERE/'data/release-inputs.sha256.json').read_bytes())['data/flow/airportFit52.json'],'Changed model')
        model=json.loads(freeze.read_bytes())
        result={'modelHash':stamp,'tests':{}}
        for k,(rows,counts) in load(opt.raw,opt.fetch,['A','B'],opt.allow_timer_change).items():
            result['tests'][k]=dict(counts=counts,**evaluate(rows,model))
            print(k,counts)
    with opt.output.open('x') as file:
        file.write(lab.encode(result))
    print(opt.stage,sha256(opt.output.read_bytes()).hexdigest())
