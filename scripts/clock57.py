"""CR-14 · A fixed 03 UTC report, two single model runs and three locked periods."""
import argparse
import csv
from datetime import datetime, date, time, timedelta, timezone
from collections import Counter, defaultdict
from pathlib import Path
import hashlib
import json
import math
import random
import re
import time as wall
from urllib.request import urlopen

DAY = timedelta(days=1)
UTC = timezone.utc
PILOT = (12.994414, 80.180517)
STATION = '43279099999'
OBS = STATION+'.csv'
OBS_URL = 'https://noaa-global-hourly-pds.s3.amazonaws.com/2024/'+OBS
FOLDER = Path('data/flow')
PINS = Path('scripts/sources57.json')
SPLIT = {'train':('2024-06-01','2024-08-25'), 'A':('2024-09-01','2024-10-26'),
         'B':('2024-11-06','2024-12-31')}
NAMES = ['Training frequency','Two days earlier','Older run','Newer run','Two-run mean',
         'Newer total only','Three features']


def days(block):
    a,b = map(date.fromisoformat,SPLIT[block])
    return [a+i*DAY for i in range((b-a).days+1)]


def runs(block):
    return sorted({d-k*DAY for d in days(block) for k in (2,3)})


def url(d):
    return ('https://single-runs-api.open-meteo.com/v1/forecast?latitude=12.994414&longitude=80.180517'
            '&hourly=precipitation&run='+str(d)+'T12:00&models=ecmwf_ifs&timezone=GMT&forecast_days=3')


def bounds(target):
    end=datetime.combine(target,time(3),UTC)
    return end-DAY,end


def require(ok,reason):
    if not ok:
        raise ValueError(reason)


def number(x):
    return type(x) in (int,float) and math.isfinite(x)


def forecast(obj, init, target, point=PILOT):
    require((target-init).days in (2,3),'Wrong model run')
    require(isinstance(obj,dict) and obj.get('timezone')=='GMT' and obj.get('utc_offset_seconds')==0,
            'Wrong forecast clock')
    require(all(number(obj.get(key)) and abs(obj[key]-coord)<.06 for key,coord in zip(
        ['latitude','longitude'],point)), 'Different station grid')
    require(obj.get('hourly_units')==dict(precipitation='mm', time='iso8601'),'Wrong units')
    h=obj.get('hourly')
    start,end=bounds(target)
    base=datetime.combine(init,time(12),UTC)
    expected=[(base+timedelta(hours=k)).strftime('%Y-%m-%dT%H:%M') for k in range(72)]
    require(isinstance(h,dict) and h.get('time')==expected,'Wrong run, gaps or shifted time')
    series=h.get('precipitation')
    require(isinstance(series,list) and len(series)==72,'Wrong series length')
    # The value at exactly the start belongs to the hour before this interval.
    v=series[int((start-base).total_seconds()/3600)+1:int((end-base).total_seconds()/3600)+1]
    require(len(v)==24 and all(number(x) and 0<=x<=1000 for x in v),'Unusable hourly value')
    return round(math.fsum(v),8),round(max(math.fsum(v[k:k+3]) for k in range(22)),8)


def is_target(r):
    return (r.get('STATION')==STATION and r.get('SOURCE')=='4' and r.get('REPORT_TYPE')=='FM-12'
            and re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T03:00:00',r.get('DATE') or ''))


def decode(r):
    if not is_target(r):
        return None
    tokens=(r.get('REM') or '').rstrip('=').split()
    if (len(tokens)<4 or not re.fullmatch(r'SYN\d{3}43279',tokens[0]) or
        not re.fullmatch(r'[23][0-9/]{4}',tokens[1]) or tokens.count('333')!=1):
        return None
    section=tokens.index('333')
    end=tokens.index('555') if '555' in tokens else len(tokens)
    if end<section or any(k.startswith('6') for k in tokens[3:section]):
        return None
    codes=[k for k in tokens[section+1:end] if k.startswith('6')]
    aa=r.get('AA1')
    if tokens[1][0]=='3':
        return (0,'zero') if not codes and aa=='' else None
    if len(codes)!=1 or not re.fullmatch('6[0-9]{3}[/4]',codes[0]):
        return None
    if not re.fullmatch(r'24,\d{4},[239],1',aa or ''):
        return None
    _,tenths,flag,_=aa.split(',')
    code=int(codes[0][1:4])
    if code==989 or tenths=='9999' or (flag=='2' and code!=990):
        return None
    amount=code if code<989 else (code-990)/10
    if abs(int(tenths)-round(amount*10))>0:
        return None
    return amount, ('flag3' if flag=='3' else 'trace' if code==990 else 'reported')


def reports(rows):
    grouped=defaultdict(list)
    for row in rows:
        if is_target(row):
            grouped[date.fromisoformat(row['DATE'][:10])].append(decode(row))
    return {d:v[0] for d,v in grouped.items() if len(v)==1 and v[0] is not None}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def normalized(raw):
    o=json.loads(raw)
    o.pop('generationtime_ms',None)
    return sha(json.dumps(o,sort_keys=True,separators=(',',':'),allow_nan=False).encode())


def files(block):
    return [OBS]+[str(d)+'.json' for d in runs(block)]


def pins(folder, blocks):
    result={}
    for key in sorted(set(k for b in blocks for k in files(b))):
        path=folder/key
        if not path.exists() and key!=OBS:
            continue
        raw=path.read_bytes()
        result[key]=sha(raw) if key==OBS else normalized(raw)
    return result


def check(folder, expected, fetch):
    for key,digest in expected.items():
        path=folder/key
        if not path.exists() and fetch:
            wall.sleep(1)
            source=OBS_URL if key==OBS else url(date.fromisoformat(key[:-5]))
            with urlopen(source,timeout=40) as r:
                data=r.read(12000000)
            require(len(data)<12000000,'Oversize input')
            with path.open('xb') as f:
                f.write(data)
        raw=path.read_bytes()
        require((sha(raw) if key==OBS else normalized(raw))==digest,'Input changed '+key)


def sigmoid(z):
    return 1/(1+math.exp(-max(-60,min(60,z))))


def vector(features,model):
    return [1]+[(x-m)/s for x,m,s in zip(features,model['mean'],model['sd'])]


def prob(model,x):
    return sigmoid(math.sumprod(model['w'],vector(x,model)))


def fit(rows,n):
    if len(rows)<45 or len({r['y'] for r in rows})<2:
        return None
    cols=list(zip(*(r['x'] for r in rows)))[:n]
    centers=[math.fsum(c)/len(c) for c in cols]
    scale=[math.sqrt(math.fsum((x-m)**2 for x in c)/len(c)) or 1
           for c,m in zip(cols,centers)]
    model={'mean':centers,'sd':scale,'w':[0.]*(n+1)}
    table=[vector(r['x'],model) for r in rows]
    w=model['w']
    # Ridge logistic loss, 2 * ||beta||^2 / 2. Coordinate Newton updates.
    for _ in range(2000):
        step=0.
        for j in range(n+1):
            p=[sigmoid(math.sumprod(w,v)) for v in table]
            penalty=2 if j else 0
            g=math.fsum((q-r['y'])*v[j] for q,r,v in zip(p,rows,table))+penalty*w[j]
            h=math.fsum(q*(1-q)*v[j]**2 for q,v in zip(p,table))+penalty
            delta=max(-1.,min(1.,g/h))
            w[j]-=delta
            step=max(step,abs(delta))
        if step<1e-12:
            return model
    raise ValueError('No convergence')


def features(newer,older):
    return [math.log1p(x) for x in (newer[0],older[0],newer[1])]


def predict(newer,older,models):
    x=features(newer,older)
    return [prob(m,x) if m else None for m in models]


def load(folder,identities,block):
    with (folder/OBS).open(newline='') as f:
        dates={str(d-k*DAY) for d in days(block) for k in (0,2)}
        obs=reports(row for row in csv.DictReader(f) if row['DATE'][:10] in dates)
    rows=[]
    omit={}
    for d in days(block):
        if d not in obs or d-2*DAY not in obs:
            omit[str(d)]='No eligible report' if d not in obs else 'No earlier report'
            continue
        pair=[]
        try:
            for k in (2,3):
                run=d-k*DAY
                key=str(run)+'.json'
                require(key in identities,'Missing run')
                pair.append(forecast(json.loads((folder/key).read_bytes()),run,d))
        except ValueError as e:
            omit[str(d)]=str(e)
            continue
        a,b=pair
        mm,source=obs[d]
        prev,earlier=obs[d-2*DAY]
        rows.append(dict(d=str(d),mm=mm,y=int(mm>=25),src=source,earlier=earlier,prior=int(prev>=25),
                         x=features(a,b),new=a[0],old=b[0],peak=a[1]))
    return rows,omit


def ratio(n,d):
    return n/d if d else None


def metric(rows,k):
    if not rows or any(r['flag'][k] is None for r in rows):
        return None
    counts=Counter((r['y'],r['flag'][k]) for r in rows)
    miss=counts[1,False]
    fp=counts[0,True]
    hit=counts[1,True]
    brier=(math.fsum((r['p'][k]-r['y'])**2 for r in rows)/len(rows)
           if all(r['p'][k] is not None for r in rows) else None)
    return dict(n=len(rows),hit=hit,miss=miss,false=fp,tn=counts[0,False],
                severe=sum(r['mm']>=65 for r in rows),
                severeMiss=sum(r['mm']>=65 and not r['flag'][k] for r in rows),
                precision=ratio(hit,hit+fp),recall=ratio(hit,hit+miss),cost=4*miss+fp,brier=brier)


def screen(info,m):
    return (info['n']>=42 and info['positive']>=10 and info['weeks']>=2 and info['loss']
            and info['loss'][0]>0 and all(m)
            and m[6]['brier']<=.9*m[0]['brier'] and m[6]['brier']<=m[5]['brier'] and
            all(m[6]['miss']<=m[i]['miss'] and m[6]['cost']<=m[i]['cost'] for i in (1,3,4)))

def attach(row,trained):
    freq=trained['frequency']
    p=[freq,None,None,None,None]+predict((row['new'],row['peak']),(row['old'],0),trained['models'])
    flag=[freq>=.20 if freq is not None else None,bool(row['prior']),row['old']>=25,row['new']>=25,
          (row['old']+row['new'])/2>=25]+[a>=.20 if a is not None else None for a in p[-2:]]
    return {**row,'p':p,'flag':flag}


def interval(rows,block):
    origin=days(block)[0]
    def week(r):
        return (date.fromisoformat(r['d'])-origin).days//7
    groups=[[r for r in rows if week(r)==i] for i in range(8)]
    info=dict(n=len(rows),positive=sum(r['y'] for r in rows),weeks=len({week(r) for r in rows if r['y']}),
              loss=None,missDelta=None)
    if not rows or any(r['p'][6] is None for r in rows):
        return info
    rng=random.Random(5701)
    deltas=[]
    losses=[]
    for _ in range(4000):
        v=[r for chunk in rng.choices(groups,k=8) for r in chunk]
        if v:
            losses.append(math.fsum((r['p'][0]-r['y'])**2-(r['p'][6]-r['y'])**2 for r in v)/len(v))
            deltas.append(sum((r['flag'][3]-r['flag'][6])*r['y'] for r in v))
    for key,draws in [('loss',losses),('missDelta',deltas)]:
        draws.sort()
        info[key]=[draws[math.ceil(len(draws)*f)-1] for f in (.025,.975)]
    return info


def digest(obj):
    return sha(json.dumps(obj,sort_keys=True,separators=(',',':'),allow_nan=False).encode())


def train(folder,manifest):
    rows,missing=load(folder,manifest,'train')
    require(set(missing).isdisjoint(r['d'] for r in rows),'Training overlap')
    methods=[fit(rows,k) for k in (1,3)]
    return dict(start=SPLIT['train'][0],end=SPLIT['train'][1],n=len(rows),possible=len(days('train')),
        positive=sum(r['y'] for r in rows),frequency=ratio(sum(r['y'] for r in rows),len(rows)),
        models=methods,gaps=dict(Counter(missing.values())),inputs=digest({
            k:manifest.get(k) for k in files('train')}))


def study(folder,manifest,trained):
    require(train(folder,manifest)==trained,'Frozen fit no longer reproducible')
    output={'methods':NAMES,'fitHash':digest(trained),'inputHash':digest(manifest),'blocks':[]}
    for block in ['A','B']:
        original,omit=load(folder,manifest,block)
        rows=[attach(r,trained) for r in original]
        info=interval(rows,block)
        # Sensitivities are restrictions of the same study. Exclude condition 3 on both dates.
        subsets=[rows,[r for r in rows if 'flag3' not in (r['src'],r['earlier'])],
                 [r for r in rows if r['src']!='zero']]
        scores=[[metric(sub,k) for k in range(len(NAMES))] for sub in subsets]
        trace=[dict(day=r['d'],level=2 if r['mm']>=65 else r['y'],type=r['src'],
                    lagType=r['earlier'],new=r['new'],old=r['old'],peak=r['peak'],
                    previous=r['prior'],probs=r['p'][-2:]) for r in rows]
        output['blocks'].append(dict(block=block,start=SPLIT[block][0],end=SPLIT[block][1],
                omitted=omit,scores=scores,trace=trace,info=info,passed=bool(screen(info,scores[0]))))
    return output


def write(path,obj):
    with path.open('x') as out:
        json.dump(obj,out,indent=2,allow_nan=False)
        out.write('\n')


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('action',choices=['train','score'])
    cli.add_argument('raw',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--fetch',action='store_true')
    args=cli.parse_args()
    require(not args.raw.resolve().is_relative_to(Path.cwd().resolve()),'Use external inputs')
    manifest=json.loads(PINS.read_bytes())
    if args.action=='train':
        manifest={k:manifest[k] for k in files('train') if k in manifest}
    if args.fetch:
        args.raw.mkdir(exist_ok=True,parents=True)
    check(args.raw,manifest,args.fetch)
    if args.action=='train':
        result=train(args.raw,manifest)
        print(result)
    else:
        result=study(args.raw,manifest,json.loads((FOLDER/'fit57.json').read_bytes()))
        for b in result['blocks']:
            print(b['block'],b['info'],'passed',b['passed'],Counter(b['omitted'].values()))
            for name,s in zip(NAMES,b['scores'][0]):
                print(name,s)
            print('Without condition 3',b['scores'][1][6],'explicit periods',b['scores'][2][6])
    write(args.output,result)


if __name__=='__main__':
    main()
