"""Different implementation of the retrospective rolling test and survey graph.
Use original inputs only after the separate pinned reproduction succeeds."""
from pathlib import Path
import csv
import json
import math
import random
import sys
from datetime import date,timedelta
from collections import defaultdict
from scripts import outlets56

DAY=timedelta(days=1)
DATA=Path('data/flow')


def read(name):
    return json.loads((DATA/(name+'.json')).read_bytes())


def network():
    survey=read('survey')
    out={x['name'] for x in survey['out']}
    drawn=[x['name'] for x in survey['links'] if x['ok'] and x['name'].split('->')[0] not in out]
    extra=[x['name'] for x in read('network')['extensions'] if x['name'].split('->')[0] not in out]

    def count(selected):
        reverse=defaultdict(list)
        for link in drawn+selected:
            a,b=link.split('->')
            reverse[b].append(a)
        stack=list(out)
        seen=set(out)
        while stack:
            for parent in reverse[stack.pop()]:
                if parent not in seen:
                    stack.append(parent)
                    seen.add(parent)
        return sum(x.split('->')[1] in seen for x in drawn)
    base=count([])
    all_links=count(extra)
    impacts=[dict(name=e,alone=count([e])-base,dependent=all_links-count([x for x in extra if x!=e]))
             for e in extra]
    assert base==len(read('outlets56')['paths'])
    return dict(total=len(drawn),documented=base,hypothetical=all_links,checks=sorted(impacts,key=lambda t:t['name']))


def compare(root):
    import numpy as np
    values=read('study58')
    with (root/'TNmanual.csv').open(encoding='utf-8-sig') as f:
        obs={}
        for row in csv.reader(f):
            if row[0]!='TNSWML0002':
                continue
            assert row[1:5]==['Chennai - Tharamani','Tamil Nadu SW GW','Tamil Nadu','Chennai']
            assert row[-2].endswith(' 08:30:00') and tuple(map(float,row[-4:-2]))==(12.98583,80.24472)
            d=date.fromisoformat(row[-2][:10])
            assert d not in obs
            obs[d]=float(row[-1])
    model=read('fit57')['models'][0]
    X={}
    for f in sorted((root/'forecasts').glob('*.json')):
        run=date.fromisoformat(f.stem)
        forecast=json.loads(f.read_bytes())['hourly']
        matches=[p for stamp,p in zip(forecast['time'],forecast['precipitation'])
                 if str(run+DAY)+'T03:00'<stamp<=str(run+2*DAY)+'T03:00']
        assert len(matches)==24
        if all(type(p) in (float,int) and 0<=p<=1000 for p in matches):
            X[run+2*DAY]=round(sum(matches),8)
    assert len(X)==values['available']
    linear={k:model['w'][0]+model['w'][1]/model['sd'][0]*(math.log1p(x)-model['mean'][0]) for k,x in X.items()}
    def sigmoid(z):
        return 1/(1+np.exp(-z))
    def eligible(d):
        return d in obs and 0<=obs[d]<=1000
    def correction(d,lag):
        last=d-lag*DAY
        history=[k for k in sorted(X) if last-60*DAY<k<=last and eligible(k)]
        observed=sum(obs[k]>=25 for k in history)
        t=0
        if len(history)>=21:
            for _ in range(80):
                p=sigmoid(np.array([linear[k] for k in history])+t)
                grad=p.sum()-observed+4*t
                if abs(grad)<1e-11:
                    break
                t-=grad/((p*(1-p)).sum()+4)
            assert abs(grad)<1e-10
        return (1+observed)/(2+len(history)),sigmoid(linear[d]+t)
    for j,(m,day,n) in enumerate([(6,1,56),(8,5,56),(10,9,84)]):
        b=values['blocks'][j]
        start=date(2025,m,day)
        assert b['start']==str(start) and b['end']==str(start+(n-1)*DAY)
        outcomes=[]
        for k in range(n):
            d=start+k*DAY
            if not (eligible(d) and eligible(d-3*DAY) and d in X):
                continue
            freq,u=correction(d,3)
            outcomes.append([k//7,obs[d],X[d]>=25,obs[d-3*DAY]>=25,freq,sigmoid(linear[d]),u,correction(d,7)[1]])
        a=np.array(outcomes)
        y=a[:,1]>=25
        for i,t in enumerate(b['scores']):
            p=a[:,2+i]
            yes=p>=.2
            assert [int(v.sum()) for v in [y&yes,y&~yes,~y&yes,~y&~yes,(a[:,1]>=65)&~yes]]==[
                t[key] for key in ('hit','miss','false','tn','severeMiss')]
            if i>=2:
                assert abs(np.mean((p-y)**2)-t['brier'])<1e-10
                assert np.bincount(np.digitize(p,[.1,.2]),minlength=3).tolist()==[q['n'] for q in t['bands']]
        weeks=n//7
        draws=random.Random(5801+j)
        wt=np.zeros((weeks,3))
        for i,row in enumerate(a):
            target=int(y[i])
            wt[int(row[0])]+=[1]+[(row[col]-target)**2-(row[6]-target)**2 for col in (5,4)]
        sampling=np.array([draws.choices(range(weeks),k=weeks) for _ in range(4000)])
        counts,b1,b2=wt[sampling].sum(axis=1).T
        for k,v in enumerate([b1,b2]):
            np.testing.assert_allclose(np.sort(v/counts)[[99,3899]],b['bounds'][k],rtol=0,atol=1e-10)
        print(b['start'],len(a),'matched dates. All six confusion matrices, Brier scores, band counts and weekly bounds agreed.')


if __name__=='__main__':
    if not __debug__:
        sys.exit('Enable assertions.')
    if sys.argv[1]=='network':
        assert outlets56.audit(Path(sys.argv[2]))==read('outlets56')
        result=network()
        print(result['total'],result['documented'],result['hypothetical'],len(result['checks']))
        for key in ('alone','dependent'):
            print(key,sorted(result['checks'],key=lambda row:-row[key])[:3])
        with Path(sys.argv[3]).open('x') as f:
            json.dump(result,f,indent=2)
            f.write('\n')
    elif sys.argv[1]=='compare':
        compare(Path(sys.argv[2]))
    else:
        raise ValueError('Use network or compare')
