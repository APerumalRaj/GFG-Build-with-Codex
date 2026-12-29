"""Second implementation of the station comparator with independent time indexing."""
import json
import math
from collections import Counter
from datetime import date, timedelta, datetime
from pathlib import Path
import sys


def verify(folder):
    import pyarrow.parquet as pq
    artifact=json.loads(Path('data/flow/local56.json').read_bytes())
    ids=[r['code'] for r in artifact['points']]
    entries=pq.read_table(folder/'srg_rain.parquet',columns=['srgid','date','rainfall']).to_pydict()
    obs={}
    for i,key in enumerate(entries['srgid']):
        if key in ids and '2025-10-01Z'<=entries['date'][i]<='2026-02-17Z':
            kd=(ids.index(key),date.fromisoformat(entries['date'][i][:10]))
            val=entries['rainfall'][i]
            obs[kd]=val if kd not in obs and val is not None and 0<=val<=1000 else None

    archive={}
    for variant,offset in [('morning',1),('alternate',2)]:
        def load(site,name):
            data=json.loads((folder/f'{site}-{name}.json').read_bytes())['hourly']
            days={}
            for t,v in zip(data['time'],data[f'precipitation_previous_day{offset}']):
                dt=datetime.fromisoformat(t)
                d=dt.date()+timedelta(days=int(offset==1 and dt.hour>8))
                days.setdefault(d,[]).append(v)
            return {d:round(sum(a),8) for d,a in days.items()
                    if len(a)==24 and all(x is not None and 0<=x<=1000 for x in a)}
        regional=[load('region',s) for s in ['gfs_global','ecmwf_ifs025','ecmwf_ifs']]
        rows=[]
        for s,code in enumerate(ids):
            inputs=regional+[load(code,'ecmwf_ifs025'),load(code,'ecmwf_ifs')]
            prior=[]
            for d in sorted(set.intersection(*(set(x) for x in inputs))):
                measured=obs.get((s,d))
                if d<date(2025,10,2) or measured is None:
                    continue
                a,b,f,c,h=[series[d] for series in inputs]
                ref=(a+b)/2
                previous=[r for r in prior if 2<=(d-r[0]).days<=29]
                er=7+sum(x[1] for x in previous)
                eh=7+sum(x[2] for x in previous)
                estimate=(ref*eh+h*er)/(er+eh) if len(previous)>=7 else (ref+h)/2
                prior.append((d,abs(measured-ref),abs(measured-h)))
                rows.append((s,d.isoformat(),measured,[ref,c,f,h,estimate,0],len(previous)>=7))
        archive[variant]=rows
        for block in artifact[variant]:
            cases=[r for r in rows if block['start']<=r[1]<=block['end']]
            for group,summary in enumerate([block['total']]+block['sites']):
                rr=[r for r in cases if group==0 or r[0]==group-1]
                assert summary['updated']==sum(x[4] for x in rr)
                assert summary['dates']==len(set(r[1] for r in rr if r[2]>=25))
                for j,m in enumerate(summary['scores']):
                    n=len(rr)
                    e=[r[3][j]-r[2] for r in rr]
                    wet=[abs(r[3][j]-r[2]) for r in rr if r[2]>=25]
                    counts=Counter((r[2]>=25,r[3][j]>=25) for r in rr)
                    assert n==m['n']
                    assert [m[k] for k in ['hits','miss','false']]==[counts[True,True],counts[True,False],counts[False,True]]
                    assert sum(r[2]>=65 for r in rr)==m['severe']
                    assert sum(r[2]>=65 and r[3][j]<25 for r in rr)==m['severeMiss']
                    for name,values in [('mae',list(map(abs,e))),('bias',e),('wetMAE',wet)]:
                        if values:
                            assert math.isclose(m[name],sum(values)/len(values),abs_tol=1e-10,rel_tol=0)
                        else:
                            assert m[name] is None
            print(variant,block['block'],len(cases),'matched. All pooled and site metrics verified.')
    return archive


if __name__=='__main__':
    if not __debug__:
        sys.exit('Do not disable assertions')
    verify(Path(sys.argv[1]))
