"""Post-score cross-check using the same parsed data and an alternative ridge solver.
Run from source root with python3 -B -m scripts.reference53 /path/to/raw [--allow-timer-change].
"""
import argparse
import json
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from scripts import stations53 as s


def verify(raw,allow_timer=False):
    source=s.inputs(raw,False,allow_timer)
    data=s.levels(source,list(s.spans))
    results=json.loads((s.MODEL.parent/'levelsTest53.json').read_bytes())['periods']
    rain=s.rain(source)
    outside=[0,0,0]
    for k,entry in s.join(source).items():
        weather,_=s.forecasts(source(k+'.json'),entry['location'])
        def arrays(part):
            rows,bad=s.make_rows(data[s.SITE[k][2]],weather,*s.spans[part])
            return np.array([r[1] for r in rows]),np.array([r[2] for r in rows]),[r[0] for r in rows]
        train,actual,_=arrays('fit')
        fitted=[make_pipeline(StandardScaler(),Ridge(alpha=10,solver='svd')).fit(train[:,:j],actual) for j in (2,5)]
        for part in ['A','B']:
            score=results[part]['sites'][k]
            x,y,dates=arrays(part)
            assert len(y)==score['n'] and np.count_nonzero(y)==score['changed']
            flagged=(x<train.min(axis=0))|(x>train.max(axis=0))
            p=np.array([np.zeros(len(y)),fitted[0].predict(x[:,:2]),fitted[1].predict(x)])
            errors=abs(p-y)
            def compare(mask,expected):
                if mask.any():
                    np.testing.assert_allclose(errors[:,mask].mean(axis=1),expected,atol=1e-11,rtol=1e-10)
                else:
                    assert expected is None
            compare(np.ones(len(y),dtype=bool),score['mae'])
            compare(y!=0,score['changedMae'])
            g=rain[entry['gaugeId']]
            heavy=np.array([g[d] is not None and g[d]>=25 for d in dates])
            assert int(heavy.sum())==score['heavy']
            compare(heavy,score['heavyMae'])
            counts=[int(flagged[:,0:2].any(axis=1).sum()),int(flagged[:,2:].any(axis=1).sum()),int(flagged.any(axis=1).sum())]
            outside=[a+b for a,b in zip(counts,outside)]
            print(part,k,'all, changed and rain subset errors matched','n',len(y),'outside training range (level, weather, either)',counts)
    print('All site-period results matched. Extrapolation counts overlap',outside)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('raw',type=s.Path)
    p.add_argument('--allow-timer-change',action='store_true')
    args=p.parse_args()
    verify(args.raw,args.allow_timer_change)
