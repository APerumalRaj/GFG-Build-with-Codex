"""Separate review of the two-run screen using NOAA fixed-width data and full Newton steps."""
from pathlib import Path
import gzip
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime, timedelta
import random
import sys

import numpy as np


def history(source):
    # NOAA fixed-width hourly archive, not the application CSV parser.
    assert hashlib.sha256(source.read_bytes()).hexdigest()=='63de56657d60ffacd5c20f55bf4a3d6f73cce170cd06b7701fb76d7c39f5686b'
    bins=defaultdict(list)
    for line in gzip.open(source,'rt'):
        if (line[4:15],line[23:28],line[41:46])==('43279099999','03004','FM-12'):
            bins[datetime.strptime(line[15:23],'%Y%m%d')].append(line[105:])
    out={}
    for day,lines in bins.items():
        if len(lines)!=1 or 'REMSYN' not in lines[0]:
            continue
        extra,remark=lines[0].split('REMSYN',1)
        tokens=remark.split('=')[0].split()
        if len(tokens)<4 or tokens[0][3:]!='43279' or '333' not in tokens:
            continue
        index=tokens[1][:1]
        groups=tokens[tokens.index('333')+1:tokens.index('555') if '555' in tokens else len(tokens)]
        candidates=[s for s in groups if s.startswith('6')]
        if 'AA1' not in extra and index=='3' and not candidates:
            out[day]=(0,'zero')
        elif index=='2' and len(candidates)==1:
            field=re.search('AA124([0-9]{4})([239])1',extra)
            value=candidates[0]
            if field is None or not re.fullmatch('6[0-9]{3}[/4]',value):
                continue
            q=int(field.group(1))
            c=int(value[1:4])
            if c!=989 and (c-990 if c>=990 else 10*c)==q:
                out[day]=(q/10,'flag3' if field.group(2)=='3' else 'trace' if c==990 else 'reported')
    return out


def daily(folder,target,delay):
    key=(target-timedelta(days=delay)).date().isoformat()+'.json'
    data=json.loads((folder/key).read_bytes())['hourly']
    end=target+timedelta(hours=3)
    v=[r for ts,r in zip(data['time'],data['precipitation'])
       if timedelta(0)<=end-datetime.fromisoformat(ts)<timedelta(hours=24)]
    assert len(v)==24 and all(x is not None and x>=0 for x in v)
    return round(sum(v),8),round(float(max(np.convolve(v,np.ones(3),'valid'))),8)


def refit(features,y):
    center=features.mean(0)
    sd=features.std(0)
    sd[sd==0]=1
    X=np.c_[np.ones(len(y)),(features-center)/sd]
    w=np.zeros(X.shape[1])
    ridge=np.diag([0]+[2]*(len(w)-1))
    for _ in range(100):
        p=1/(1+np.exp(-X@w))
        change=np.linalg.solve((X.T*(p*(1-p)))@X+ridge,X.T@(p-y)+ridge@w)
        w-=change
        if abs(change).max()<1e-12:
            return center,sd,w
    raise AssertionError('Fit did not converge')


def check(folder,source):
    obs=history(source)
    study=json.loads(Path('data/flow/clock57.json').read_bytes())
    fit=json.loads(Path('data/flow/fit57.json').read_bytes())
    for idx,(month,day,count) in enumerate([(6,1,86),(9,1,56),(11,6,56)]):
        start=datetime(2024,month,day)
        entries=[]
        for offset in range(count):
            d=start+timedelta(days=offset)
            prior=d-timedelta(days=2)
            if prior not in obs or d not in obs:
                continue
            mm,flag=obs[d]
            a,peak=daily(folder,d,2)
            b,_=daily(folder,d,3)
            entries.append((d,mm,flag,obs[prior][0]>=25,a,b,peak,obs[prior][1]))
        features=np.log1p(np.array([row[4:7] for row in entries]))
        y=np.array([int(row[1]>=25) for row in entries])
        if idx==0:
            freq=y.mean()
            fitted=[refit(features[:,:k],y) for k in (1,3)]
            for (_,_,w),model in zip(fitted,fit['models']):
                np.testing.assert_allclose(w,model['w'],rtol=0,atol=1e-9)
            assert len(y)==fit['n'] and y.sum()==fit['positive']
            print('Training size',len(y),'and both fits matched.')
            continue
        block=study['blocks'][idx-1]
        assert len(entries)==len(block['trace'])
        probabilities=[]
        for center,sd,w in fitted:
            z=(features[:,:len(center)]-center)/sd
            probabilities.append(1/(1+np.exp(-w[0]-z@w[1:])))
        weeks=[]
        flags=[]
        for j,(r,t) in enumerate(zip(entries,block['trace'])):
            d,mm,kind,prior,a,b,peak,prev=r
            assert (str(d.date()),kind,prev,prior,a,b,peak)==tuple(t[k] for k in ('day','type','lagType','previous','new','old','peak'))
            assert int(mm>=25)+int(mm>=65)==t['level']
            np.testing.assert_allclose(t['probs'],[p[j] for p in probabilities],rtol=0,atol=1e-9)
            weeks.append((d-start).days//7)
            flags.append([freq>=.2,prior,b>=25,a>=25,a+b>=50]+[p[j]>=.2 for p in probabilities])
        for subset,inc in enumerate([np.ones(len(y),bool),
                 np.array([r[2]!='flag3' and r[-1]!='flag3' for r in entries]),
                 np.array([r[2]!='zero' for r in entries])]):
            for i,t in enumerate(block['scores'][subset]):
                yes=np.array(flags)[inc,i]
                actual=y[inc].astype(bool)
                assert [int((yes&actual).sum()),int((~yes&actual).sum()),int((yes&~actual).sum()),
                        int((~yes&~actual).sum())]==[t[k] for k in ('hit','miss','false','tn')]
                if i in (0,5,6):
                    p=freq if i==0 else probabilities[i-5][inc]
                    assert abs(float(np.mean((actual-p)**2))-t['brier'])<1e-9
        weights=np.zeros((8,3))
        for j,k in enumerate(weeks):
            weights[k]+=[1,(freq-y[j])**2-(probabilities[1][j]-y[j])**2,
                         y[j]*(int(flags[j][3])-int(flags[j][6]))]
        rng=random.Random(5701)
        draws=np.array([rng.choices(range(8),k=8) for _ in range(4000)])
        n,loss,change=weights[draws].sum(1).T
        for key,v in [('loss',loss/n),('missDelta',change)]:
            np.testing.assert_allclose(block['info'][key],np.sort(v)[[99,3899]],rtol=0,atol=1e-9)
        print(block['block'],len(entries),'matched dates, flags, probabilities, three subsets and both intervals.')


if __name__=='__main__':
    if not __debug__:
        sys.exit('Assertions required')
    check(Path(sys.argv[1]),Path(sys.argv[2]))
