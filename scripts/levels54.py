"""CR-11. Predeclared, chronological, same-instrument comparison. Run from repo root."""
import argparse
from collections import defaultdict
from datetime import date, datetime, timedelta
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
from random import Random
from statistics import median

from scripts import stations53 as prev
from scripts import accuracy52 as archive
from scripts.airport52 import scientific_hash

DAY, HOUR = timedelta(days=1), timedelta(hours=1)
PERIODS = {
    'train': (date(2026, 2, 26), date(2026, 4, 6)),
    'cal': (date(2026, 4, 11), date(2026, 5, 8)),
    'A': (date(2026, 5, 15), date(2026, 6, 25)),
    'B': (date(2026, 7, 3), date(2026, 8, 17)),
}
PIN = Path(__file__).with_name('sources54.json')
FIT = prev.MODEL.with_name('levelsFit54.json')
check = prev.check


def digest(p):
    return sha256(p.read_bytes()).hexdigest()


def verified(p):
    manifest = json.loads((archive.HERE / 'data/release-inputs.sha256.json').read_bytes())
    check(digest(p) == manifest[p.relative_to(archive.HERE).as_posix()], 'Frozen data changed')
    return json.loads(p.read_bytes())


def sources(root, fetch=False, timer=False):
    pins = json.loads(PIN.read_bytes())
    def load(name):
        p = pins[name]
        archive.SOURCES[name] = p['url'], p['sha256']
        alt = None
        if timer and 'normalized' in p:
            alt = lambda b: scientific_hash(b) == p['normalized']
        return archive.load(root, name, fetch, alt)
    return load


def weather(path, site):
    obj = json.loads(path.read_bytes())
    check(obj['utc_offset_seconds'] == 19800 and obj['timezone'] in ('Asia/Kolkata','Asia/Calcutta'),
          'Check time zone')
    check(prev.distance(site['location'], [obj['latitude'], obj['longitude']]) <= 20,
          'Check weather grid')
    series = obj['hourly']
    times = [datetime(2026,2,18) + i*HOUR for i in range(181*24)]
    check(series['time'] == [v.isoformat(timespec='minutes') for v in times], 'Check forecast hours')
    out = []
    for model in ['gfs_global','ecmwf_ifs025']:
        name = 'precipitation_previous_day1_' + model
        check(obj['hourly_units'][name] == 'mm' and len(series[name]) == len(times), 'Check weather fields')
        out.append(dict(zip(times,series[name])))
    return out, sha256(archive.encode(series).encode()).hexdigest()


def levels(load, start, end):
    import pandas as pd
    ids = {v[2] for v in prev.SITE.values()}
    reg = pd.read_parquet(load('awlr_44.parquet'), columns=['awlrid','latitude','longitude'])
    for _,_,key,_,x,y in prev.SITE.values():
        rows = reg[reg.awlrid == key]
        check(len(rows) == 1 and prev.distance([x,y], rows.iloc[0][['latitude','longitude']]) < .01,
              'Station identity changed')
    df = pd.read_parquet(load('awlr_waterlevel.parquet'),columns=['awlrid','combined_datetime','waterlevel'])
    df = df[df.awlrid.isin(ids)].copy()
    check(df.combined_datetime.dropna().str.endswith('Z').all(), 'Unzoned instrument record')
    t = pd.to_datetime(df.combined_datetime, utc=True, format='mixed', errors='raise')
    df['t'] = t.dt.tz_convert('Asia/Kolkata').dt.tz_localize(None)
    df = df[(df.t >= datetime.combine(start - 7*DAY,datetime.min.time())) &
            (df.t <= datetime(end.year,end.month,end.day,11)) & df.t.dt.hour.isin([10,11])]
    data = defaultdict(lambda: defaultdict(list))
    for r in df.itertuples():
        data[r.awlrid][r.t.to_pydatetime()].append(float(r.waterlevel) if pd.notna(r.waterlevel) else None)
    return data


def components(daily, hourly):
    check(len(daily)==7 and len(hourly)==5 and daily[0]==hourly[0], 'Input identity')
    check(prev.native(daily[0]) and all(v is None or prev.native(v) for v in daily+hourly), 'Bad reading')
    now = daily[0]
    def center(values, need):
        used = [x for x in values if x is not None]
        return median(used) if len(used)>=need else now
    week, hour = center(daily,4), center(hourly,3)
    return [now,week,hour,(week+hour)/2]


def inputs_at(t, lv, forecasts):
    # t is the issue clock. Never index a later level here.
    def value(at):
        return prev.one(lv.get(at,[]),prev.native)
    daily = [value(t-i*DAY) for i in range(7)]
    hourly = [value(t-i*timedelta(minutes=15)) for i in range(5)]
    if hourly[0] is None or hourly[-1] is None:
        return 'issue'
    rain = [[series.get(t+i*HOUR) for i in range(1,25)] for series in forecasts]
    x = prev.features(hourly[-1], hourly[0], *rain)
    if x is None:
        return 'forecast'
    return (components(daily,hourly), sum(map(sum,rain))/2, x, hourly[-1], daily, hourly)


def cases(lv, w, site, period):
    start,end = PERIODS[period]
    bad = dict(issue=0, target=0, forecast=0)
    rows = []
    for offset,d in enumerate(prev.days(start,end)):
        t = datetime(d.year,d.month,d.day,11) - DAY
        inputs = inputs_at(t,lv,w)
        if inputs == 'issue':
            bad['issue'] += 1
            continue
        y = prev.one(lv.get(t+DAY,[]),prev.native)
        if y is None:
            bad['target'] += 1
            continue
        if inputs == 'forecast':
            bad['forecast'] += 1
            continue
        family,rain,x,first,daily,hourly = inputs
        now = family[0]
        legacy = [now + prev.predict(x,m) for m in site['models']]
        rows.append(dict(offset=offset, family=family, y=y, legacy=legacy, rain=rain,
                         delta=abs(y-now), nonzero=all(v!=0 for v in [first,now,y]),
                         daily=daily, hourly=hourly))
    return rows,bad


def means(rows):
    return [sum(x)/len(x) for x in zip(*rows)] if rows else None


def quantile(values):
    x = sorted(values)
    return x[ceil(.9*len(x))-1] if x else None


def training(rows, bad):
    def errors(v):
        return [abs(v['y']-z) for z in v['family']]
    changed = [v for v in rows if v['delta']>0]
    return dict(n=len(rows), changed=len(changed), bad=bad, mae=means([errors(v) for v in rows]),
                changedMae=means([errors(v) for v in changed]),
                p90=quantile([v['delta'] for v in rows]))


def select(train,cal):
    best = min(range(4),key=lambda j: train['mae'][j]) if train['n'] else 0
    reason = 'calibrated'
    if train['n']<12 or train['changed']<5:
        reason = 'training'
    elif best==0:
        reason = 'reference'
    elif cal['n']<12 or cal['changed']<5:
        reason = 'coverage'
    elif cal['mae'][best]>.95*cal['mae'][0] or cal['changedMae'][best]>cal['changedMae'][0]:
        reason = 'error'
    return dict(candidate=best, rule=best if reason=='calibrated' else 0, reason=reason)


def fit(load):
    baseline = verified(prev.MODEL)
    table = levels(load,PERIODS['train'][0],PERIODS['cal'][1])
    choices = {}
    for id,site in baseline.items():
        w,signature = weather(load(id+'.json'),site)
        lv = table[prev.SITE[id][2]]
        train,cal = [training(*cases(lv,w,site,k)) for k in ['train','cal']]
        choice = select(train,cal)
        choices[id] = dict(train=train,cal=cal,weather=signature,**choice)
        print(id, train['n'], cal['n'], choice, 'MAE in calibration', cal['mae'])
    return dict(pins=digest(PIN), baseline=digest(prev.MODEL), sites=choices)


def interval(pairs):
    if not pairs:
        return None
    by = defaultdict(list)
    for week, delta in pairs:
        by[week].append(delta)
    blocks = [(sum(x),len(x)) for x in by.values()]
    rng = Random(5411)
    draws = []
    for _ in range(4000):
        sample = rng.choices(blocks,k=len(blocks))
        draws.append(sum(v for v,n in sample)/sum(n for v,n in sample))
    draws.sort()
    return [draws[99],draws[3899]]


def pass_period(v):
    if v['n']<20 or v['changed']<10 or v['blocks']<4:
        return False
    return all(v['mae'][j]>0 and v['mae'][-1]<=.9*v['mae'][j] and
               v['changedMae'][-1]<=v['changedMae'][j] and v['ci'][k][0]>0
               for k,j in enumerate([0,2]))


def evaluate(rows,bad,choice):
    errors=[]
    for r in rows:
        a=r['family']
        guesses=[a[0],*r['legacy'],*a[1:],a[choice['rule']]]
        errors.append([abs(v-r['y']) for v in guesses])
    def subset(test):
        sub=[e for e,r in zip(errors,rows) if test(r)]
        return len(sub),means(sub)
    changed,changedMae=subset(lambda r:r['delta']>0)
    positive,nonzeroMae=subset(lambda r:r['nonzero'])
    wet,wetMae=subset(lambda r:r['rain']>=5)
    cutoff=choice['train']['p90']
    large,largeMae=subset(lambda r:cutoff is not None and 0<r['delta']>=cutoff)
    ci=[interval([(r['offset']//7,e[j]-e[-1]) for r,e in zip(rows,errors)]) for j in [0,2]]
    stats=dict(n=len(rows),bad=bad,mae=means(errors),changed=changed,changedMae=changedMae,
               nonzero=positive,nonzeroMae=nonzeroMae,wet=wet,wetMae=wetMae,
               large=large,largeMae=largeMae,ci=ci,blocks=len({r['offset']//7 for r in rows}),
               p90=[quantile(v) for v in zip(*errors)] or None,
               maximum=[max(v) for v in zip(*errors)] or None,
               dailyFallback=sum(r['daily'].count(None)>3 for r in rows),
               hourlyFallback=sum(r['hourly'].count(None)>2 for r in rows))
    return dict(**stats,passed=pass_period(stats))


def score(load):
    baseline=verified(prev.MODEL)
    frozen=verified(FIT)
    check(frozen['pins']==digest(PIN) and frozen['baseline']==digest(prev.MODEL),'Calibration input mismatch')
    table=levels(load,PERIODS['A'][0],PERIODS['B'][1])
    result={}
    for id,site in baseline.items():
        choice=frozen['sites'][id]
        w,signature=weather(load(id+'.json'),site)
        check(signature==choice['weather'],'Weather changed')
        lv=table[prev.SITE[id][2]]
        result[id]={}
        for k in ['A','B']:
            stats=evaluate(*cases(lv,w,site,k),choice)
            result[id][k]=stats
            print(k,id,stats['n'],stats['changed'],stats['mae'],stats['passed'])
    return dict(fit=digest(FIT),sites=result)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('action',choices=['fit','score'])
    p.add_argument('raw',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('--fetch',action='store_true')
    p.add_argument('--allow-timer-change',action='store_true')
    a=p.parse_args()
    output=(fit if a.action=='fit' else score)(sources(a.raw,a.fetch,a.allow_timer_change))
    with a.out.open('x') as f:
        f.write(archive.encode(output))
    print(digest(a.out))
