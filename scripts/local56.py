"""CR-13. Predeclared local station analysis and municipal inventory checks.
Raw inputs stay outside the checkout. Run python3 -B -m scripts.local56 --help.
"""
import argparse
from collections import defaultdict, Counter
import csv
from datetime import date, timedelta
import hashlib
import json
import math
from pathlib import Path
import random
import time
from urllib.request import urlopen

DAY = timedelta(days=1)
START, END = date(2025, 10, 1), date(2026, 2, 17)
PERIODS = {'A': (date(2025,10,15), date(2025,11,19)),
           'B': (date(2025,11,20), date(2025,12,31)),
           'C': (date(2026,1,1), END)}
CODES = ['SRG_Alandur','CGLTAMSRG06','CGLTPPSRG03','KPMKUNSRG01',
         'TLRAVASRG01','CHNZ04SRG06','CHNZ09SRG08','CHNZ06SRG05']
NAMES = ['Alandur','Tambaram','Kelambakkam','Chembarambakkam',
         'Avadi','Chennai Collectorate','DGP Office','Tondiarpet']
METHODS = ['Regional mean','Local 0.25°','Shared 9 km','Local 9 km','Adaptive blend','Zero rain']
PINS = Path(__file__).with_name('sources56.json')
DAYS = (END-START).days+1


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def checked(folder, fetch=False):
    pins = json.loads(PINS.read_bytes())
    for key, entry in pins.items():
        path = folder/key
        if fetch and not path.exists():
            time.sleep(.7)
            with urlopen(entry['url'], timeout=45) as f:
                data = f.read(10_000_000)
            require(len(data)<10_000_000,'Response too large')
            with path.open('xb') as out:
                out.write(data)
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest()!=entry['sha256']:
            require('normalized' in entry, f'Changed input {key}')
            obj = json.loads(raw)
            obj.pop('generationtime_ms',None)
            stable = json.dumps(obj,sort_keys=True,separators=(',',':')).encode()
            require(hashlib.sha256(stable).hexdigest()==entry['normalized'], f'Changed weather {key}')
    print('Pinned inputs verified',len(pins))
    return pins


def valid(x):
    return type(x) in (int,float) and math.isfinite(x) and 0<=x<=1000


def unique(values):
    return values[0] if len(values)==1 and valid(values[0]) else None


def total(values):
    return round(math.fsum(values),8) if len(values)==24 and all(map(valid,values)) else None


def slice24(values, i, alternate):
    offset = 24*i if alternate else 24*(i-1)+9
    return values[offset:offset+24]


def weight(d, history):
    # D-1 is excluded even if its gauge is present in the retrospective archive.
    cases = [history[d-k*DAY] for k in range(2,30) if d-k*DAY in history]
    n = len(cases)
    if n<7:
        return .5,n
    ref = math.fsum(abs(y-a) for y,a,b in cases)+7
    local = math.fsum(abs(y-b) for y,a,b in cases)+7
    return ref/(ref+local),n


def metric(y, p):
    n = len(y)
    require(n==len(p),'Unpaired predictions')
    wet = [abs(a-b) for a,b in zip(y,p) if a>=25]
    return dict(n=n, mae=math.fsum(abs(a-b) for a,b in zip(y,p))/n if n else None,
                bias=math.fsum(b-a for a,b in zip(y,p))/n if n else None,
                wetMAE=math.fsum(wet)/len(wet) if wet else None,
                hits=sum(a>=25 and b>=25 for a,b in zip(y,p)),
                miss=sum(a>=25>b for a,b in zip(y,p)),
                false=sum(a<25<=b for a,b in zip(y,p)),
                severe=sum(a>=65 for a in y),
                severeMiss=sum(a>=65 and b<25 for a,b in zip(y,p)))


def coverage(rows, possible):
    data = [metric([r['y'] for r in rows], [r['p'][j] for r in rows]) for j in range(6)]
    return dict(possible=possible, scores=data, updated=sum(r['n']>=7 for r in rows),
                dates=len({r['day'] for r in rows if r['y']>=25}))


def interval(rows,start):
    pairs = [(0,4),(3,4),(0,3),(1,3)]
    groups = defaultdict(list)
    for row in rows:
        losses = [abs(row['y']-p) for p in row['p']]
        groups[(date.fromisoformat(row['day'])-start).days//7].append([losses[a]-losses[b] for a,b in pairs])
    if len(groups)<2:
        return dict(blocks=len(groups),bounds=[])
    totals = [(len(rs),[math.fsum(a) for a in zip(*rs)]) for rs in groups.values()]
    rng = random.Random(5613)
    draws=[[] for _ in pairs]
    for _ in range(4000):
        bag = rng.choices(totals,k=len(totals))
        n = sum(a for a,_ in bag)
        for i,out in enumerate(draws):
            out.append(math.fsum(r[i] for _,r in bag)/n)
    return dict(blocks=len(groups),bounds=[[a[99],a[3899]] for a in map(sorted,draws)])


def screen(group,ci):
    values = group['scores']
    a = values[4]
    return (a['n']>=group['possible']*.75 and a['hits']+a['miss']>=10 and ci['blocks']>=2
            and all(ci['bounds'][i][0]>0 and a['mae']<=.9*v['mae'] and a['miss']<=v['miss']
                    and a['false']<=v['false'] for i,v in enumerate((values[0],values[3]))))


def sources(folder,pins):
    import pyarrow.parquet as pq
    registry = pq.read_table(folder/'srg.parquet',columns=['srd_id','latitude','longitude']).to_pylist()
    expected = [f'{START+i*DAY}T{h:02d}:00' for i in range(DAYS) for h in range(24)]
    def weather(code, model, lat, lon):
        key=f'{code}-{model}.json'
        expected_url=(f'https://previous-runs-api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}'
                      '&start_date=2025-10-01&end_date=2026-02-17&hourly=precipitation_previous_day1%2C'
                      'precipitation_previous_day2&timezone=Asia%2FKolkata&models='+model)
        require(pins[key]['url']==expected_url, f'Wrong station query {code}')
        obj=json.loads((folder/key).read_bytes())
        x,y=obj['latitude'],obj['longitude']
        require(obj['timezone']=='Asia/Kolkata' and obj['utc_offset_seconds']==19800
                and abs(lat-x)<.3 and abs(lon-y)<.3,'Grid or zone error')
        require(obj['hourly']['time']==expected,'Missing or shifted time')
        result=[]
        for h in [1,2]:
            k=f'precipitation_previous_day{h}'
            a = obj['hourly'][k]
            require(len(a)==len(expected) and obj['hourly_units'][k]=='mm','Rain fields')
            result.append(a)
        return [x,y],result
    regional = [weather('region',m,12.98,80.22) for m in ['gfs_global','ecmwf_ifs025','ecmwf_ifs']]
    points, series = [], []
    for name,code in zip(NAMES,CODES):
        matches = [r for r in registry if r['srd_id']==code]
        require(len(matches)==1,'Station must be unique')
        lat,lon=matches[0]['latitude'],matches[0]['longitude']
        coarse=weather(code,'ecmwf_ifs025',lat,lon)
        fine=weather(code,'ecmwf_ifs',lat,lon)
        points.append(dict(name=name,code=code,gauge=[lat,lon],fine=fine[0],coarse=coarse[0]))
        series.append([a[1] for a in regional+[coarse,fine]])
    return points,series


def gauges(folder):
    import pyarrow.parquet as pq
    table=pq.read_table(folder/'srg_rain.parquet',columns=['date','srgid','rainfall'],
                        filters=[('srgid','in',CODES),('date','>=',str(START)+'Z'),('date','<=',str(END)+'Z')])
    found=defaultdict(list)
    for r in table.to_pylist():
        require(r['date'].endswith('Z'),'Date format changed')
        d=date.fromisoformat(r['date'][:-1])
        found[r['srgid'],d].append(r['rainfall'])
    return {k:unique(v) for k,v in found.items()}


def replay(series,obs,alt):
    records=[]
    for s,code in enumerate(CODES):
        history={}
        for i in range(1,DAYS):
            d=START+i*DAY
            vals=[total(slice24(a[int(alt)],i,alt)) for a in series[s]]
            if None in vals:
                continue
            g,e,shared,coarse,fine=vals
            base=(g+e)/2
            w,n=weight(d,history)
            forecasts=[base,coarse,shared,fine,w*fine+(1-w)*base,0]
            y=obs.get((code,d))
            if y is None:
                continue
            history[d]=(y,base,fine)
            records.append(dict(site=s,day=str(d),y=y,p=forecasts,n=n,w=w))
    results=[]
    for label,(begin,end) in PERIODS.items():
        rows=[r for r in records if str(begin)<=r['day']<=str(end)]
        n=(end-begin).days+1
        all_sites=coverage(rows,n*len(CODES))
        ci=interval(rows,begin)
        result=dict(block=label,start=str(begin),end=str(end),total=all_sites,ci=ci,passed=screen(all_sites,ci),
                    sites=[coverage([r for r in rows if r['site']==s],n) for s in range(len(CODES))])
        results.append(result)
        print('alternate' if alt else 'morning',label,'wet dates',all_sites['dates'],'passed',result['passed'],ci)
        for title,score in zip(METHODS,all_sites['scores']):
            print(title,score)
    return results,records


def municipal(folder):
    def read(name):
        with (folder/name).open(encoding='utf-8-sig') as f:
            return list(csv.DictReader(f))
    old=read('2024inundation_streets.csv')
    latest=read('2026inundation_streets.csv')
    with_depth=[r for r in old if r['max_depth']]
    originals=read('0157_p239_inundation_streets.csv')
    require(len(originals)==len(with_depth)>0,'Unreviewed depth table')
    for a,b in zip(with_depth,originals):
        require((a['zone'],a['pdf_page'],a['ward'],a['street'],a['max_depth'])==
                ('2','239',b['Ward'],b['Streets where inundation seen'],b['Max. Depth / Feet']),'Check depth mapping')
    depths=Counter(r['max_depth'] for r in with_depth)
    require(set(depths)<=set(['2 Feet','2 .5 Feet','3 Feet','4 Feet']),'Unexpected unit')
    require(not any(r['max_depth'] for r in latest),'New depth records require review')
    for year, rows, ids in [('2024',old,['0760_p695','0864_p769']),('2026',latest,['0649_p708','0724_p782'])]:
        for zone,table in zip(['13','15'],ids):
            original=read(table+'_inundation_streets.csv')
            zone_rows=[r for r in rows if r['zone']==zone]
            require(len(zone_rows)==len(original) and not any(r['max_depth'] for r in zone_rows),'Zone mismatch')
            require(not any('depth' in k.lower() for k in original[0]), 'Recheck original table')
    return dict(older=len(old),later=len(latest),depths=dict(sorted(depths.items())),
                withDepth=len(with_depth),wards=sorted({r['ward'] for r in with_depth}),
                zone13=sum(r['zone']=='13' for r in latest),zone15=sum(r['zone']=='15' for r in latest))


def main():
    p=argparse.ArgumentParser()
    p.add_argument('raw',type=Path)
    p.add_argument('result', type=Path)
    p.add_argument('--fetch',action='store_true')
    args=p.parse_args()
    raw=args.raw.resolve()
    require(not raw.is_relative_to(Path.cwd().resolve()),'Use external raw folder')
    require(not args.result.exists(),'Choose a new output')
    if args.fetch:
        raw.mkdir(parents=True,exist_ok=True)
    pins=checked(raw,args.fetch)
    points,series=sources(raw,pins)
    inventory=municipal(raw)
    print(inventory)
    measured=gauges(raw)
    a,_=replay(series,measured,False)
    b,_=replay(series,measured,True)
    out=dict(points=points,methods=METHODS,morning=a,alternate=b,municipal=inventory)
    args.result.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')


if __name__=='__main__':
    main()
