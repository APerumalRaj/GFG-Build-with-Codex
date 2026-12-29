"""CR-15. Rolling recalibration at Tharamani. No raw observations in the output."""
import argparse
import csv
import json
import math
import random
import re
import time
from collections import Counter, defaultdict
from datetime import date
from itertools import groupby
from pathlib import Path
from urllib.request import urlopen

from scripts import clock57 as c

DAY=c.DAY
STATIONS=[('TNSWML0002','Chennai - Tharamani',12.98583,80.24472),
          ('TNSWML0004','Chennai _Meenambakkam',12.99,80.18139)]
COLUMNS='Station Code,Station Name,agency,State,District,tehsil,village,latitude,longitude,Data Acquisition Time,Rainfall (mm)'.split(',')
SITES={
 'TNmanual.csv':'https://nwdp.nwic.gov.in/dataset/08e42783-ba4b-4418-89dc-2222f8749df8/resource/973b5220-5327-4a90-a276-2ce0904f5674/download/rainfall_man_daily_2025_2026.csv',
 'airport25.csv':c.OBS_URL.replace('/2024/','/2025/')}
FIT=Path('data/flow/fit57.json')
MANIFEST=Path('scripts/sources58.json')
BLOCKS=[(date(2025,6,1),56),(date(2025,8,5),56),(date(2025,10,9),84)]
METHODS=['Direct 25 mm','Repeat D−3','Local frequency','Frozen V5.7','Local correction','Seven-day delay']
DATES=[date(2025,5,1)+i*DAY for i in range(245)]


def sources():
    return {**SITES,**{'forecasts/'+str(d-2*DAY)+'.json':c.url(d-2*DAY).replace(
        '12.994414&longitude=80.180517','12.98583&longitude=80.24472') for d in DATES}}


def retrieve(root,pins,fetch=False):
    c.require(c.sha(FIT.read_bytes())==pins['fit'],'Unexpected V5.7 fit')
    targets=sources()
    c.require(set(pins['inputs'])==set(targets),'Wrong forecast calendar')
    for key,url in targets.items():
        want=pins['inputs'][key]
        c.require(want and want['url']==url,'Incorrect input URL')
        if want['hash'] is None:
            c.require(key.endswith('.json'),'Missing station file')
            continue
        p=root/key
        if not p.exists() and fetch:
            p.parent.mkdir(parents=True,exist_ok=True)
            time.sleep(1.5)
            with urlopen(url,timeout=40) as r:
                data=r.read(45000000)
            c.require(len(data)<45000000,'Oversize input')
            with p.open('xb') as out:
                out.write(data)
        value=(c.normalized if key.endswith('.json') else c.sha)(p.read_bytes())
        c.require(value==want['hash'],'Identity mismatch '+key)


def gauges(rows):
    found=[defaultdict(list),defaultdict(list)]
    by_code={s[0]:i for i,s in enumerate(STATIONS)}
    for r in rows:
        i=by_code.get(r.get('Station Code'))
        if i is None:
            continue
        stamp=r.get('Data Acquisition Time') or ''
        try:
            d=date.fromisoformat(stamp[:10])
        except ValueError:
            raise ValueError('Unattributable gauge date') from None
        _,name,lat,lon=STATIONS[i]
        ok=(stamp==str(d)+' 08:30:00' and r.get('Station Name')==name and
            r.get('agency')=='Tamil Nadu SW GW' and r.get('State')=='Tamil Nadu' and
            r.get('District')=='Chennai' and None not in r)
        try:
            mm=float(r['Rainfall (mm)'])
            valid=ok and float(r['latitude'])==lat and float(r['longitude'])==lon and 0<=mm<=1000
        except (ValueError,TypeError,KeyError):
            mm,valid=None,False
        found[i][d].append(mm if valid else None)
    return [{d:v[0] for d,v in items.items() if len(v)==1 and v[0] is not None} for items in found]


def clock(gauge,airport):
    out=[]
    for include in (lambda v,k:True,lambda v,k:v>=1,lambda v,k:k!='flag3',lambda v,k:k!='flag3' and v>=1):
        common=[d for d,(mm,flag) in airport.items() if include(mm,flag)
                and all(d+j*DAY in gauge for j in (-1,0,1))]
        line=[]
        for j in (-1,0,1):
            errors=[abs(airport[d][0]-gauge[d+j*DAY]) for d in common]
            line.append(dict(n=len(errors),mae=c.ratio(math.fsum(errors),len(errors)),
                             agree=sum(e<=1+1e-10 for e in errors)))
        out.append(line)
    return out


def window(d,obs,logits,lag):
    return [(logits[t],int(obs[t]>=25)) for j in range(lag,lag+60)
            if (t:=d-j*DAY) in obs and t in logits]


def adjust(history):
    if len(history)<21:
        return 0.
    lo,hi=-15.,15.
    for _ in range(60):
        t=(lo+hi)/2
        if math.fsum(c.sigmoid(x+t)-y for x,y in history)+4*t>0:
            hi=t
        else:
            lo=t
    return (lo+hi)/2


def cases(a,n,obs,fc,logit):
    missing=Counter()
    rows=[]
    logits={d:logit(mm) for d,mm in fc.items()}
    for i in range(n):
        d=a+i*DAY
        if d not in obs or d-3*DAY not in obs or d not in fc:
            missing['target' if d not in obs else 'prior' if d-3*DAY not in obs else 'forecast']+=1
            continue
        h=window(d,obs,logits,3)
        lag=window(d,obs,logits,7)
        t=adjust(h)
        p=[None,None,(1+sum(y for x,y in h))/(len(h)+2),c.sigmoid(logits[d]),c.sigmoid(logits[d]+t),
           c.sigmoid(logits[d]+adjust(lag))]
        flag=[fc[d]>=25,obs[d-3*DAY]>=25]+[q>=.2 for q in p[2:]]
        rows.append(dict(day=d,week=i//7,mm=obs[d],y=int(obs[d]>=25),p=p,flag=flag,
                         history=len(h),offset=t,lagHistory=len(lag)))
    return rows,dict(missing)


def metric(rows,index):
    m=c.metric(rows,index)
    if m is not None and m['brier'] is not None:
        groups=[[],[],[]]
        for r in rows:
            p=r['p'][index]
            groups[int(p>=.1)+int(p>=.2)].append((p,r['y']))
        m['bands']=[dict(n=len(g),sum=math.fsum(p for p,y in g),positive=sum(y for p,y in g)) for g in groups]
    return m


def intervals(rows,n,seed):
    groups=[[r for r in rows if r['week']==i] for i in range(n//7)]
    data=[(len(g),*[math.fsum((r['p'][k]-r['y'])**2-(r['p'][4]-r['y'])**2 for r in g)
                    for k in (3,2)]) for g in groups]
    rng=random.Random(seed)
    gain=[[],[]]
    for _ in range(4000):
        count,x,y=[math.fsum(col) for col in zip(*rng.choices(data,k=len(data)))]
        if count:
            for v,u in zip(gain,(x,y)):
                v.append(u/count)
    return [[sorted(g)[math.ceil(len(g)*p)-1] for p in (.025,.975)] if g else None for g in gain]


def gate(scores,n,weeks,bounds):
    if not all(scores) or not all(bounds):
        return False
    s=scores[4]
    return (s['n']>=n*.85 and s['hit']+s['miss']>=10 and weeks>=3
            and all(iv[0]>0 for iv in bounds)
            and all(s['brier']<=scores[k]['brier']*.9 for k in (2,3))
            and all(s[key]<=b[key] for b in scores[:4] for key in ('miss','cost','severeMiss')))


def summary(rows,n,j):
    metrics=[metric(rows,k) for k in range(6)]
    weeks=len({r['week'] for r in rows if r['y']})
    bounds=intervals(rows,n,5801+j)
    changed=Counter('addedHit' if r['y'] and r['flag'][4] else 'lostHit' if r['y']
                    else 'addedFalse' if r['flag'][4] else 'removedFalse'
                    for r in rows if r['flag'][4]!=r['flag'][3])
    return dict(scores=metrics,bounds=bounds,weeks=weeks,changes=dict(changed),
                corrected=sum(r['history']>=21 for r in rows),delayed=sum(r['lagHistory']>=21 for r in rows),
                passed=gate(metrics,n,weeks,bounds))


def streak(values,predicate):
    return max([sum(1 for _ in g) for k,g in groupby(values,key=predicate) if k]+[0])


def study(root,pins):
    with (root/'TNmanual.csv').open(encoding='utf-8-sig',newline='') as data:
        reader=csv.DictReader(data)
        c.require(reader.fieldnames==COLUMNS,'New station schema')
        primary,second=gauges(reader)
    common=[d for d in DATES if d in primary and d in second]
    c.require(any(primary[d]!=second[d] for d in common),'No distinct gauge series')
    with (root/'airport25.csv').open(newline='') as data:
        obs=c.reports(row for row in csv.DictReader(data) if '2025-01-02'<=row['DATE'][:10]<='2025-08-23')
    m=json.loads(FIT.read_bytes())['models'][0]
    def logit(v):
        return m['w'][0]+m['w'][1]*(math.log1p(v)-m['mean'][0])/m['sd'][0]
    fc={}
    grid=set()
    for d in DATES:
        key='forecasts/'+str(d-2*DAY)+'.json'
        if pins['inputs'][key]['hash'] is None:
            continue
        obj=json.loads((root/key).read_bytes())
        try:
            value,_=c.forecast(obj,d-2*DAY,d,STATIONS[0][-2:])
        except ValueError:
            continue
        fc[d]=value
        grid.add((obj['latitude'],obj['longitude']))
    c.require(len(grid)==1,'Missing or changing forecast grid')
    blocks=[]
    for j,(a,n) in enumerate(BLOCKS):
        rows,gaps=cases(a,n,primary,fc,logit)
        blocks.append(dict(start=str(a),end=str(a+(n-1)*DAY),days=n,gaps=gaps,
                           **summary(rows,n,j)))
    audits=[]
    for station in (primary,second):
        series=[station.get(d) for d in DATES]
        audits.append(dict(usable=sum(v is not None for v in series),
          missingRun=streak(series,lambda v:v is None), zeroRun=streak(series,lambda v:v==0)))
    return dict(blocks=blocks,methods=METHODS,inputs=c.digest(pins),grid=list(next(iter(grid))),
                available=len(fc),audit=audits,alignment=clock(second,obs))


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('raw',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--fetch',action='store_true')
    arg=cli.parse_args()
    c.require(not arg.raw.resolve().is_relative_to(Path.cwd().resolve()),'Keep raw inputs outside Git')
    pins=json.loads(MANIFEST.read_bytes())
    retrieve(arg.raw,pins,arg.fetch)
    result=study(arg.raw,pins)
    c.write(arg.output,result)
    print('Inputs',result['inputs'],'grid',result['grid'],'valid forecasts',result['available'])
    print(result['audit'],result['alignment'])
    for b in result['blocks']:
        print(b['start'],b['days'],b['gaps'],b['weeks'],b['bounds'],b['changes'],b['passed'])
        for name,m in zip(METHODS,b['scores']):
            print(name,{k:m[k] for k in ('n','hit','miss','false','severeMiss','cost','brier')} if m else None)


if __name__=='__main__':
    main()
