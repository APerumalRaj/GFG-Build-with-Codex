"""CR-10. Run as python3 -B -m scripts.stations53 fit|score RAW OUTPUT [--fetch]."""
import argparse
from collections import defaultdict
from datetime import date, datetime, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
from random import Random
from scripts import accuracy52 as old
from scripts.airport52 import scientific_hash

SITE = {
    'amb': ('Ambattur', 'Lake', 'Zone_07_Ambattur_Lake', 'CHNZ07SRG02', 13.10294,80.14945),
    'kor': ('Korattur', 'Lake', 'Zone_07_Korattur_Lake', 'CHNZ07SRG02',13.118818,80.185283),
    'mgr': ('MGR', 'Canal', 'Zone_10_MGR_Canal', 'CHNZ10SRG09',13.026415,80.207704),
    'pad': ('Padi Kuppam', 'Canal', 'Zone_07_Padi_Kuppam_Canal', 'CHNZ08SRG04',13.07482,80.19044),
    'gan': ('Ganesapuram', 'Subway', 'Zone_06_Ganesapuram_subway', 'CHNZ05SRG10',13.109278,80.259778),
    'vil': ('Villivakkam', 'Subway', 'Zone_8_Villivakkam_Subway', 'CHNZ08SRG04',13.11036,80.20657),
}
spans={'fit':(date(2025,9,15),date(2025,10,25)),
       'A':(date(2025,11,3),date(2025,11,23)),
       'B':(date(2025,11,28),date(2026,2,17))}
day=timedelta(days=1)
hour=timedelta(hours=1)
check=old.require
PIN=Path(__file__).resolve().parent/'sources53.json'
MODEL=old.HERE/'data/flow/levelsFit53.json'


def days(start,end):
    while start<=end:
        yield start
        start+=day


def native(v):
    return type(v) in (float,int) and math.isfinite(v) and v not in (-9999,-999,-99,9999)


def gauge(v):
    return native(v) and 0<=v<=1000


def one(group,valid):
    return float(group[0]) if len(group)==1 and valid(group[0]) else None


def features(prev,initial,g,e):
    if len(g)!=24 or len(e)!=24 or not all(native(v) and v>=0 for v in g+e):
        return None
    return [initial,initial-prev,math.log1p(sum(g)),math.log1p(sum(e)),math.log1p(max(g+e))]


def inputs(root,fetch,timer):
    entries=json.loads(PIN.read_bytes())
    def source(name):
        item=entries[name]
        old.SOURCES[name]=(item['url'],item['sha256'])
        alt=None
        if timer and name.endswith('.json'):
            alt=lambda data:scientific_hash(data)==item['normalized']
        return old.load(root,name,fetch,alt)
    return source


def distance(a,b):
    x,y=map(math.radians,a)
    u,v=map(math.radians,b)
    h=math.sin((x-u)/2)**2+math.cos(x)*math.cos(u)*math.sin((y-v)/2)**2
    return 12742*math.asin(math.sqrt(h))


def join(source):
    import pandas as pd
    def lookup(file,idx,key,extras=[]):
        df=pd.read_parquet(source(file+'.parquet'),columns=[idx,'latitude','longitude',*extras])
        sel=df.loc[df[idx]==key]
        check(len(sel)==1,'Ambiguous station ID')
        r=sel.iloc[0]
        return [float(r.latitude),float(r.longitude)],str(r.station_name) if extras else ''
    places={}
    for k,(name,kind,site,gauge_id,x,y) in SITE.items():
        a,_=lookup('awlr_44','awlrid',site)
        b,station=lookup('srg','srd_id',gauge_id,['station_name'])
        km=distance(a,b)
        check(distance(a,[x,y])<.01 and km<=5,'Location mismatch')
        places[k]=dict(name=name,kind=kind,location=a,gauge=station,gaugeId=gauge_id,km=round(km,2))
    return places


def forecasts(path,location):
    obj=json.loads(path.read_bytes())
    check(obj['utc_offset_seconds']==19800 and distance(location,[obj['latitude'],obj['longitude']])<=20,
          'Forecast offset or coordinate mismatch')
    series=obj['hourly']
    stamps=series['time']
    start=datetime(2025,9,1)
    check(stamps==[(start+i*hour).isoformat(timespec='minutes') for i in range(170*24)],'Incomplete forecast clock')
    result=[]
    for model in ['gfs_global','ecmwf_ifs025']:
        col='precipitation_previous_day1_'+model
        check(obj['hourly_units'][col]=='mm' and len(series[col])==len(stamps),'Forecast shape')
        result.append(dict(zip(map(datetime.fromisoformat,stamps),series[col])))
    return result,sha256(old.encode(series).encode()).hexdigest()


def levels(source,windows):
    import pandas as pd
    df=pd.read_parquet(source('awlr_waterlevel.parquet'),columns=['awlrid','combined_datetime','waterlevel'])
    df=df[df.awlrid.isin([s[2] for s in SITE.values()])].copy()
    check(df.combined_datetime.dropna().str.endswith('Z').all(),'Missing time zone')
    df['local']=pd.to_datetime(df.combined_datetime,utc=True,format='mixed',errors='raise').dt.tz_convert('Asia/Kolkata').dt.tz_localize(None)
    need={datetime(d.year,d.month,d.day,h) for k in windows for d in days(spans[k][0]-day,spans[k][1]) for h in [10,11]}
    data=defaultdict(lambda: defaultdict(list))
    for r in df[df.local.isin(need)].itertuples():
        data[r.awlrid][r.local.to_pydatetime()].append(float(r.waterlevel) if pd.notna(r.waterlevel) else None)
    return data


def rain(source):
    import pandas as pd
    df=pd.read_parquet(source('srg_rain.parquet'),columns=['srgid','date','rainfall'])
    data=defaultdict(lambda: defaultdict(list))
    for row in df[df.srgid.isin([s[3] for s in SITE.values()])].itertuples():
        check(len(row.date)==11 and row.date.endswith('Z'),'Unparseable gauge date')
        t=date.fromisoformat(row.date[:-1])
        if spans['A'][0]-day<=t<=spans['B'][1]:
            data[row.srgid][t].append(float(row.rainfall) if pd.notna(row.rainfall) else None)
    ids=sorted(set(s[3] for s in SITE.values()))
    return {i:{d:one(data[i][d],gauge) for d in days(spans['A'][0]-day,spans['B'][1])} for i in ids}


def make_rows(level,weather,start,end):
    bad=dict(issue=0,target=0,forecast=0)
    rows=[]
    for d in days(start,end):
        target=datetime(d.year,d.month,d.day,11)
        issue=target-day
        a,b,c=[one(level.get(i,[]),native) for i in (issue-hour,issue,target)]
        if a is None or b is None:
            bad['issue']+=1
        elif c is None:
            bad['target']+=1
        else:
            x=features(a,b,*[[series.get(issue+h*hour) for h in range(1,25)] for series in weather])
            if x is None:
                bad['forecast']+=1
            else:
                rows.append((d,x,c-b))
    return rows,bad


def regression(rows,size):
    import numpy as np
    x=np.array([r[1][:size] for r in rows])
    y=np.array([r[2] for r in rows])
    center=x.mean(axis=0)
    scale=x.std(axis=0)
    scale[scale==0]=1
    z=(x-center)/scale
    beta=np.linalg.solve(z.T@z+10*np.eye(size),z.T@(y-y.mean()))
    return dict(coef=beta.tolist(),center=center.tolist(),scale=scale.tolist(),constant=float(y.mean()))


def fit(source):
    sites=join(source)
    table=levels(source,['fit'])
    for k,entry in sites.items():
        w,signature=forecasts(source(k+'.json'),entry['location'])
        rows,bad=make_rows(table[SITE[k][2]],w,*spans['fit'])
        changed=sum(r[2]!=0 for r in rows)
        eligible=len(rows)>=12 and changed>0
        entry.update(n=len(rows),changed=changed,bad=bad,weather=signature,
                     models=[regression(rows,i) for i in (2,5)] if eligible else [])
        print(k,len(rows),changed,bad,entry['km'],eligible)
    return sites


def predict(x,m):
    return m['constant']+sum((v-u)*b/s for v,u,b,s in zip(x,m['center'],m['coef'],m['scale']))


def cluster(table,start,end):
    wet=[t for t in days(start,end) if any(v is not None and v>=25 for v in table[t])]
    groups=[]
    for d in wet:
        if not groups or (d-groups[-1][-1]).days>3:
            groups.append([])
        groups[-1].append(d)
    def good(group):
        left=group[0]-3*day
        right=group[-1]+3*day
        return left>=start and right<=end and all(None not in table[d] for d in days(left,right))
    return [dict(start=str(g[0]),end=str(g[-1]),complete=good(g),days=len(g)) for g in groups]


def avg(rows):
    return [sum(r[1][i] for r in rows)/len(rows) for i in range(3)] if rows else None


def compare(errors,first):
    changed=[r for r in errors if r[2]]
    blocks=defaultdict(list)
    for d,v,_ in errors:
        blocks[(d-first).days//7].append(v[0]-v[2])
    interval=None
    if blocks:
        pairs=[(sum(group),len(group)) for group in blocks.values()]
        rng=Random(5310)
        draws=[]
        for _ in range(2000):
            sample=rng.choices(pairs,k=len(pairs))
            draws.append(sum(x for x,_ in sample)/sum(n for _,n in sample))
        draws.sort()
        interval=[draws[49],draws[1949]]
    return dict(n=len(errors),changed=len(changed),mae=avg(errors),changedMae=avg(changed),
                blocks=len(blocks),interval=interval)


def screen(v):
    if v['n']<12 or v['changed']<5:
        return False
    a,b,c=v['mae']
    return a>0 and c<=.9*a and c<=b and v['interval'][0]>0 and v['changedMae'][2]<=v['changedMae'][0]


def score(source):
    identity=sha256(MODEL.read_bytes()).hexdigest()
    check(identity==json.loads((old.HERE/'data/release-inputs.sha256.json').read_bytes())['data/flow/levelsFit53.json'],'Model changed')
    fits=json.loads(MODEL.read_bytes())
    table=levels(source,['A','B'])
    gauges=rain(source)
    results={}
    for fold in ('A','B'):
        a,b=spans[fold]
        groups=cluster({d:[g[d] for g in gauges.values()] for d in days(a,b)},a,b)
        cases={}
        for k,entry in fits.items():
            w,signature=forecasts(source(k+'.json'),entry['location'])
            check(entry['weather']==signature,'Forecast mismatch')
            rows,bad=make_rows(table[SITE[k][2]],w,a,b)
            errors=[(d,[abs(y)]+[abs(y-predict(x,m)) for m in entry['models']],y!=0)
                    for d,x,y in rows] if entry['models'] else []
            rr=gauges[entry['gaugeId']]
            eligible=[v for v in errors if rr[v[0]] is not None]
            heavy=[v for v in eligible if rr[v[0]]>=25]
            earlier=sum(rr[d-day] is not None and rr[d-day]>=25 for d,_,_ in errors)
            events=[]
            for group in groups:
                hits=[v for v in heavy if group['start']<=str(v[0])<=group['end']]
                events.append(dict(pairs=len(hits),changed=sum(r[2] for r in hits),mae=avg(hits)))
            complete=sum(t['complete'] and r['pairs']>0 for t,r in zip(groups,events))
            stats=compare(errors,a)
            cases[k]=dict(**stats,rawPairs=len(rows),bad=bad,gaugePairs=len(eligible),heavy=len(heavy),
                          earlier=earlier,earlierKnown=sum(rr[d-day] is not None for d,_,_ in errors),
                          heavyMae=avg(heavy),events=events,groups=complete,passed=screen(stats))
            print(fold,k,stats['n'],stats['changed'],stats['mae'],len(heavy),complete,screen(stats))
        results[fold]=dict(start=str(a),end=str(b),groups=groups,sites=cases)
    return dict(fitHash=identity,periods=results)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('action',choices=['fit','score'])
    p.add_argument('raw',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--fetch',action='store_true')
    p.add_argument('--allow-timer-change',action='store_true')
    args=p.parse_args()
    result=(fit if args.action=='fit' else score)(inputs(args.raw,args.fetch,args.allow_timer_change))
    with args.out.open('x') as f:
        f.write(old.encode(result))
    print(sha256(args.out.read_bytes()).hexdigest())
