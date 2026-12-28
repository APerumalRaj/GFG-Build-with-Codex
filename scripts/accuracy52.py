"""CR-09. Prepare locked gauge models, then score and aggregate public records.
Default tests require only the standard library. Preparation uses pandas, PyArrow
and scikit-learn. No raw time series or original street names are written.
"""
import argparse
import calendar
from collections import defaultdict
from datetime import date, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
import random
import re
import statistics
import urllib.request

HERE = Path(__file__).resolve().parents[1]
GAUGE = 'srg_rain.parquet'
STREET = 'spots.geojson'
SOURCES = {
    GAUGE: ('https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions/'
            'resolve/e8db7c44ebb36aa4a7e04b20dc2935ae2253d0c6/data/srg_rain.parquet',
            'f9bbbf4395581b2f7a546c1d1a0ba3798d6f9ab4e8f5863c513c6e9059e4f903'),
    STREET: ('https://raw.githubusercontent.com/reclaimchennai/chennai-monsoon-map/'
             '56c3a6a20f93b8f301cfab474cdbafb94a525ef4/data/layers/flood_spots.geojson',
             '8882e7d976853b009f269c6e78ddc5e74b4a4c537213b75eb23b599042d02988'),
}
STATIONS = ['Chennai - Tharamani', 'Chennai _Meenambakkam', 'Chennai - Nungambakkam',
            'Chennai _ Mylapore DGP Office', 'Tambaram']
METHODS = ['never', 'repeat', 'month', 'local', 'multi']


def require(ok, message):
    if not ok:
        raise ValueError(message)


def encode(obj):
    return json.dumps(obj, separators=(',', ':'), sort_keys=True, allow_nan=False) + '\n'


def load(raw, name, fetch, alternate=None):
    path = raw / name
    url, expected = SOURCES[name]
    def check(content):
        actual=sha256(content).hexdigest()
        if actual == expected:
            return
        require(alternate is not None and alternate(content), 'Source mismatch '+name)
        print('Verified normalized weather input',name,'raw SHA-256',actual)
    if fetch and not path.exists():
        raw.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(url, timeout=60) as stream:
            content = stream.read()
        check(content)
        with path.open('xb') as dst:
            dst.write(content)
    else:
        check(path.read_bytes())
    return path


def role(y):
    if 1988 <= y <= 2004:
        return 'train'
    if 2006 <= y <= 2010:
        return 'tune'
    if 2011 <= y <= 2014:
        return 'A'
    if y in (2016, 2018, 2019):
        return 'B'
    return None


def select_station(values):
    if len(values) != 1:
        return None
    v = values[0]
    return v if type(v) in (float, int) and math.isfinite(v) and 0 <= v <= 1000 else None


def sample(rows, ordinal):
    """Ordered D-8 … D. Never touch D-1 or other stations on D."""
    if len(rows) != 9 or ordinal <= 8 or rows[-1][0] is None:
        return None
    history = rows[:7]
    if any(len(row) != 5 or None in row for row in history):
        return None
    theta = math.tau * ordinal / 365.25
    features = [math.sin(theta), math.cos(theta), math.sin(2*theta), math.cos(2*theta)]
    own = [r[0] for r in history]
    nearby = history[-1][1:]
    features.extend(map(math.log1p, [own[-1],sum(own[-3:]),sum(own),
                                     statistics.mean(nearby),max(nearby),
                                     sum(sum(r[1:]) for r in history)/4]))
    return features, int(rows[-1][0] >= 25), rows[-1][0] >= 65, int(own[-1] >= 25)


def quality(columns):
    if any(not any(c) for c in columns):
        return 'Empty or zero station year'
    if len(set(columns)) != len(columns):
        return 'Identical station years'
    return None


def prepare(path, splits):
    import pandas as pd
    df = pd.read_parquet(path, columns=['srgid','date','rainfall'])
    records = defaultdict(list)
    for station, label, mm in df[df.srgid.isin(STATIONS)].itertuples(index=False, name=None):
        require(re.fullmatch(r'\d{4}-\d{2}-\d{2}Z', label), 'Unknown station date format')
        day = date.fromisoformat(label[:-1])
        if role(day.year) in splits:
            records[day,station].append(float(mm) if pd.notna(mm) else None)
    by_year, audit = {}, []
    for y in range(1988,2020):
        if role(y) not in splits:
            continue
        first = date(y,1,1)
        days = [first+timedelta(days=k) for k in range(365+int(calendar.isleap(y)))]
        values = [[select_station(records[d,s]) for s in STATIONS] for d in days]
        columns = list(zip(*values))
        reason = quality(columns)
        rows = []
        for k,d in enumerate(days if not reason else []):
            if k<8:
                continue
            v = sample(values[k-8:k+1], k+1)
            if v is not None:
                x, target, severe, persistence = v
                rows.append((d,x,target,severe,persistence))
        require(reason or len(rows)>0, 'Empty year '+str(y))
        by_year[y] = rows
        audit.append(dict(year=y, fold=role(y), calendar=len(days), scored=len(rows), excluded=reason,
                          positive=sum(r[2] for r in rows), severe=sum(r[3] for r in rows),
                          missing=[col.count(None) for col in columns],
                          duplicates=sum(len(records[d,s])>1 for d in days for s in STATIONS),
                          zeroYear=[i for i,c in enumerate(columns) if not any(c)]))
    return by_year, audit


def cutoff(y, p):
    require(len(y)==len(p) and y, 'Invalid development window')
    def loss(c):
        missed = sum(v and prob<c for v,prob in zip(y,p))
        false = sum(not v and prob>=c for v,prob in zip(y,p))
        return 4*missed+false, missed, -c
    return min([i/100 for i in range(1,101)],key=loss)


def stats(y, p, threshold, severe):
    require(len(y)==len(p)==len(severe) and y and all(v in (0,1) for v in y)
            and 0<=threshold<=1 and all(math.isfinite(t) and 0<=t<=1 for t in p), 'Invalid forecast score')
    flags = [v>=threshold for v in p]
    hit = sum(a and b for a,b in zip(y,flags))
    fp = sum(flags)-hit
    miss = sum(y)-hit
    bins = []
    for low,high in zip([0,.01,.05,.1,.2,.5],[.01,.05,.1,.2,.5,1.01]):
        bucket = [(v,q) for v,q in zip(y,p) if low<=q<high]
        bins.append(dict(n=len(bucket),wet=sum(v for v,q in bucket),
                         mean=round(statistics.mean(q for v,q in bucket),7) if bucket else None))
    return dict(n=len(y), hit=hit, miss=miss, false=fp, tn=len(y)-hit-miss-fp,
                severeMiss=sum(a and not b for a,b in zip(severe,flags)),
                precision=round(hit/sum(flags),7) if sum(flags) else None,
                recall=round(hit/sum(y),7) if sum(y) else None,
                brier=round(statistics.mean((a-b)**2 for a,b in zip(y,p)),9),
                cost=4*miss+fp, bins=bins)


def subset(table, fold):
    return [r for year,rows in table.items() if role(year)==fold for r in rows]


def probabilities(rows, model):
    results = dict(never=[0.0]*len(rows),repeat=[r[4] for r in rows],
                   month=[model['season'][d.month-1] for d,*_ in rows])
    for key in ['local','multi']:
        m=model[key]
        def prob(x):
            z=m['intercept']+sum((v-u)/s*b for v,u,s,b in zip(x,m['mean'],m['scale'],m['coef']))
            return 1/(1+math.exp(-max(-50,min(50,z))))
        results[key]=[prob(r[1]) for r in rows]
    return results


def logit(original,n):
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import StandardScaler
    scale=StandardScaler()
    features=scale.fit_transform([r[1][:n] for r in original])
    m=LogisticRegression(C=1, solver='lbfgs',max_iter=2000,tol=1e-9).fit(features,[r[2] for r in original])
    require(m.n_iter_[0]<2000, 'Model did not converge')
    return dict(mean=scale.mean_.round(10).tolist(),scale=scale.scale_.round(10).tolist(),
                    coef=m.coef_[0].round(10).tolist(),intercept=round(float(m.intercept_[0]),10))


def fit(path):
    table,audit=prepare(path,{'train','tune'})
    original=subset(table,'train')
    tune=subset(table,'tune')
    model={'audit':audit,'season':[],'thresholds':{'never':.5,'repeat':.5}}
    for month in range(1,13):
        targets=[r[2] for r in original if r[0].month==month]
        model['season'].append(round((sum(targets)+1)/(len(targets)+2),12))
    for key,n in [('local',7),('multi',10)]:
        model[key]=logit(original,n)
    for name,p in probabilities(tune,model).items():
        if name not in model['thresholds']:
            model['thresholds'][name]=cutoff([r[2] for r in tune],p)
    model['tuning'] = evaluate(tune,model)
    return model


def evaluate(rows, model):
    y=[r[2] for r in rows]
    p=probabilities(rows,model)
    result={k:stats(y,v,model['thresholds'][k],[r[3] for r in rows]) for k,v in p.items()}
    return compare(rows,p,result,'month','multi',14,30)


def compare(rows,p,result,ref,new,days,minimum):
    y=[r[2] for r in rows]
    pairs=defaultdict(list)
    for (d,_,v,*_),a,b in zip(rows,p[ref],p[new]):
        pairs[d.year,(d.timetuple().tm_yday-1)//days].append((v-a)**2-(v-b)**2)
    blocks=[(sum(vals),len(vals)) for vals in pairs.values()]
    rand=random.Random(5209)
    gains=[]
    for _ in range(2000):
        draw=rand.choices(blocks,k=len(blocks))
        gains.append(sum(a for a,b in draw)/sum(b for a,b in draw))
    gains.sort()
    gain=round(result[ref]['brier']-result[new]['brier'],9)
    screen=(gain>=.02 and gains[49]>0 and min(sum(y),len(y)-sum(y))>=30 and len(blocks)>=minimum
            and all(result[new][k]<=result[ref][k] for k in ('miss','cost')))
    return dict(methods=result,blocks=len(blocks),low=round(gains[49],8),high=round(gains[1949],8),
                gain=gain,screen=bool(screen))


def group_streets(features, bounds, nx, ny, wet):
    w,s,e,n=bounds
    streets=defaultdict(set)
    count=0
    for f in features:
        p=f['properties']
        geom=f.get('geometry')
        if not geom or geom['type']!='Point' or p['prec']!='street':
            continue
        years=p['years']
        if not years or not all(2021<=year<=2025 for year in years):
            continue
        lon,lat=geom['coordinates'][:2]
        if not (w<=lon<e and s<lat<=n):
            continue
        key=' '.join(str(p.get('name') or '').casefold().split())
        if not key or p.get('ward') is None:
            continue
        pos=int((lon-w)/(e-w)*nx)+nx*int((n-lat)/(n-s)*ny)
        require(0<=pos<nx*ny, 'Cell outside map')
        streets[str(p['ward']),key].add(pos)
        count+=1
    unambiguous=[next(iter(q)) for q in streets.values() if len(q)==1]
    unique=set(unambiguous)
    return dict(matchedRows=count,streets=len(streets),ambiguous=len(streets)-len(unambiguous),
                masked=sum(bool(wet[k]) for k in unique),unique=len(unique),
                cells=sorted(k for k in unique if not wet[k]))


def score(path, street_path, frozen):
    model=json.loads(frozen.read_bytes())
    tab,audit=prepare(path,{'A','B'})
    base=json.loads((HERE/'data/map.json').read_bytes())
    wet=json.loads((HERE/'data/flow/survey.json').read_bytes())['wet']
    streets=group_streets(json.loads(street_path.read_bytes())['features'],base['bounds'],base['nx'],base['ny'],wet)
    return dict(modelHash=sha256(frozen.read_bytes()).hexdigest(),audit=audit,streets=streets,
                tests={k:evaluate(subset(tab,k),model) for k in ['A','B']})


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage',choices=['fit','score'])
    parser.add_argument('raw',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--fetch',action='store_true')
    opt=parser.parse_args()
    path=load(opt.raw,GAUGE,opt.fetch)
    if opt.stage=='fit':
        result=fit(path)
    else:
        frozen=HERE/'data/flow/gauge52.json'
        ranks=HERE/'data/flow/ranks52.json'
        manifest=json.loads((HERE/'data/release-inputs.sha256.json').read_bytes())
        for p in (frozen,ranks):
            require(sha256(p.read_bytes()).hexdigest()==manifest[p.relative_to(HERE).as_posix()],'Unverified lock')
        result=score(path,load(opt.raw,STREET,opt.fetch),frozen)
    with opt.output.open('x') as fp:
        fp.write(encode(result))
    print(opt.stage,sha256(opt.output.read_bytes()).hexdigest())
    print(json.dumps(result['audit'],indent=1))
    print(json.dumps(result.get('thresholds',result.get('streets'))))
