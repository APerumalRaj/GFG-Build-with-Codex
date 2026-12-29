"""Independent arithmetic and input parsing for CR-11. No fitting or replacement of released scores.
For optional browser parity, pipe a private scratch bundle of levels54.ts through --calculator.
"""
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path
import argparse, hashlib, json, math, random, subprocess
import numpy as np
import pyarrow.parquet as pq

ROOT=Path(__file__).resolve().parents[1]
def get(name):
    return json.loads((ROOT/'data/flow'/name).read_bytes())

def require(value, name):
    if not value:
        raise ValueError(name)

def check_array(a,b):
    if b is None:
        require(a is None,'unexpected rows')
    else:
        np.testing.assert_allclose(a,b,atol=1e-12,rtol=1e-12)

def center(x,n):
    return float(np.nanmedian(x)) if np.isfinite(x).sum()>=n else x[0]

def verify(raw,calculator=None,timer=False):
    pins=json.loads((ROOT/'scripts/sources54.json').read_bytes())
    for name,pin in pins.items():
        b=(raw/name).read_bytes()
        if hashlib.sha256(b).hexdigest()!=pin['sha256']:
            require(timer and name.endswith('.json'),'input hash mismatch')
            value=json.loads(b)
            duration=value.pop('generationtime_ms')
            require(type(duration) in (int,float) and math.isfinite(duration) and duration>=0,'timer')
            clean=json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n'
            require(hashlib.sha256(clean.encode()).hexdigest()==pin['normalized'],'modified weather data')
    old=get('levelsFit53.json')
    lock=get('levelsFit54.json')['sites']
    scores=get('levelsTest54.json')['sites']
    # Resolve station identity separately by registry coordinates.
    regs=pq.read_table(raw/'awlr_44.parquet',columns=['awlrid','latitude','longitude']).to_pylist()
    ids={}
    for key,site in old.items():
        match=[r['awlrid'] for r in regs if np.allclose([r['latitude'],r['longitude']],site['location'],rtol=0,atol=1e-7)]
        require(len(match)==1,'registry ambiguity')
        ids[match[0]]=key
    obs={i:{} for i in old}
    tz=timezone(timedelta(minutes=330))
    for batch in pq.ParquetFile(raw/'awlr_waterlevel.parquet').iter_batches(
            columns=['awlrid','combined_datetime','waterlevel']):
        for id,stamp,y in zip(*(c.to_pylist() for c in batch.columns)):
            if id not in ids or not stamp or not stamp.startswith('2026-'):
                continue
            t=datetime.fromisoformat(stamp).astimezone(tz).replace(tzinfo=None)
            if t.hour not in [10,11]:
                continue
            target=obs[ids[id]]
            good=t not in target and y is not None and math.isfinite(y) and y not in [-99,-999,-9999,9999]
            target[t]=float(y) if good else math.nan
    frames=[('train','02-26',40),('cal','04-11',28),('A','05-15',42),('B','07-03',46)]
    counts=Counter()
    browser=[]
    for key,site in old.items():
        data=json.loads((raw/(key+'.json')).read_bytes())['hourly']
        weather=np.array([data['precipitation_previous_day1_'+model] for model in
                          ('gfs_global','ecmwf_ifs025')],dtype=float)
        start=datetime.fromisoformat(data['time'][0])
        for stage,md,length in frames:
            train=stage in ['train','cal']
            expected=lock[key][stage] if train else scores[key][stage]
            buckets=Counter()
            results=[]
            for i in range(length):
                issue=datetime.fromisoformat('2026-'+md+'T11:00') + timedelta(days=i-1)
                read=lambda minutes: obs[key].get(issue-timedelta(minutes=minutes),float('nan'))
                hour=np.array([read(k) for k in range(0,61,15)])
                history=np.array([read(k*1440) for k in range(7)])
                now=hour[0]
                y=read(-1440)
                j=int((issue-start).total_seconds()/3600)+1
                rain=weather[:,j:j+24]
                if not np.isfinite(hour[[0,4]]).all():
                    buckets['issue']+=1
                    continue
                if not math.isfinite(y):
                    buckets['target']+=1
                    continue
                if rain.shape!=(2,24) or np.any(rain<0) or not np.isfinite(rain).all():
                    buckets['forecast']+=1
                    continue
                day,hr=center(history,4),center(hour,3)
                rules=[now,day,hr,(hr+day)/2]
                predictions=rules
                if not train:
                    params=np.array([now,now-hour[4],*np.log1p(rain.sum(axis=1)),np.log1p(rain.max())])
                    v53=[]
                    for model in site['models']:
                        n=len(model['coef'])
                        z=(params[:n]-model['center'])/model['scale']
                        v53.append(now+model['constant']+np.dot(z,model['coef']))
                    guess=rules[lock[key]['rule']]
                    predictions=[now,*v53,*rules[1:],guess]
                    fmt=lambda a:[float(v) if np.isfinite(v) else None for v in a]
                    browser.append([key,fmt(history),fmt(hour),guess])
                results.append((i//7,abs(y-now),rain.sum()/2,0 not in (now,hour[4],y),
                                abs(np.array(predictions)-y)))
            require(len(results)==expected['n'] and all(buckets[k]==v for k,v in expected['bad'].items()),'counts')
            counts[stage]+=len(results)
            if not results:
                require(expected['mae'] is None and not expected.get('passed'),'absent')
                continue
            weeks,delta,rain,nonzero,err=map(np.array,zip(*results))
            check_array(err.mean(axis=0),expected['mae'])
            changed=delta>0
            require(changed.sum()==expected['changed'],'changes')
            check_array(err[changed].mean(axis=0) if changed.any() else None,expected['changedMae'])
            if train:
                check_array(np.quantile(delta,.9,method='inverted_cdf'),expected['p90'])
                if stage=='cal':
                    a=lock[key]['train']
                    idx=int(np.argmin(a['mae']))
                    ok=(a['n']>=12 and a['changed']>=5 and len(err)>=12 and changed.sum()>=5
                        and err[:,idx].mean()<=.95*err[:,0].mean()
                        and err[changed,idx].mean()<=err[changed,0].mean())
                    require(lock[key]['rule']==(idx if ok else 0),'rule')
                continue
            for label,mask in [('large',changed & (delta>=lock[key]['train']['p90'])),
                               ('wet',rain>=5),('nonzero',nonzero)]:
                require(mask.sum()==expected[label],'subset n')
                check_array(err[mask].mean(axis=0) if mask.any() else None,expected[label+'Mae'])
            check_array(err.max(axis=0),expected['maximum'])
            check_array(np.quantile(err,.9,axis=0,method='inverted_cdf'),expected['p90'])
            blocks=np.unique(weeks)
            rng=random.Random(5411)
            ix=np.array([rng.choices(range(len(blocks)),k=len(blocks)) for _ in range(4000)])
            for j,ref in enumerate([0,2]):
                d=err[:,ref]-err[:,6]
                samples=np.array([[d[weeks==w].sum(),(weeks==w).sum()] for w in blocks])[ix].sum(axis=1)
                bounds=np.sort(samples[:,0]/samples[:,1])[[99,3899]]
                check_array(bounds,expected['ci'][j])
            print(key,stage,len(results),'means, subsets, tails and intervals matched')
    print('Matched',dict(counts))
    if calculator:
        # Anonymous input vectors only in the child pipe. Never export to Git or logs.
        source="""const f=require(process.argv[1])
const rows=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
for (const [id,d,h,value] of rows) {
  if (Math.abs(f.estimate54(id,d,h).value-value)>1e-10) throw Error('Browser parity mismatch')
}
console.log('Calculator parity',rows.length)"""
        subprocess.run(['node','-e',source,str(calculator.resolve())],input=json.dumps(browser),text=True,check=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('raw',type=Path)
    parser.add_argument('--calculator',type=Path)
    parser.add_argument('--allow-timer-change',action='store_true')
    args=parser.parse_args()
    verify(args.raw,args.calculator,args.allow_timer_change)
