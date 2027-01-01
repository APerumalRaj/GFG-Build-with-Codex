"""Recreate the CR-23 aggregate from independently pivoted data and augmented least squares."""
from pathlib import Path
import json
import sys
from hashlib import sha256
import numpy as np
import pandas as pd


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def main(directory):
    root = Path(__file__).resolve().parents[1]
    pins = json.loads((root/'scripts/sources53.json').read_text())
    results = json.loads((root/'src/flow/canal63.json').read_text())
    def table(stem, key, station):
        f = directory / (stem + '.parquet')
        require(sha256(f.read_bytes()).hexdigest() == pins[f.name]['sha256'], 'Input changed')
        df = pd.read_parquet(f)
        return df.loc[df[key] == station].copy()
    levels = table('awlr_waterlevel', 'awlrid', 'Zone_10_Mambalam_Canal_CIT_Nagar')
    levels.index = (pd.to_datetime(levels.combined_datetime, utc=True, format='mixed')
                    + pd.Timedelta(minutes=330)).dt.tz_localize(None)
    gauge = table('srg_rain', 'srgid', 'CHNZ13SRG03')
    gauge.index = pd.to_datetime(gauge.date, format='%Y-%m-%dZ')
    a = levels.loc[~levels.index.duplicated(False),'waterlevel'].replace([-9999,-999,-99,9999], np.nan)
    g = gauge.loc[~gauge.index.duplicated(False),'rainfall']
    g = g[g.between(0,1000)]
    periods = [('train','2025-09-15','2025-10-31'), ('A','2025-11-05','2025-12-31'),
               ('B','2026-01-05','2026-04-24')]
    checks = 0
    for exp, clock in [('primary',13),('noon',12)]:
        e = results[exp]
        matrices = {}
        for k, start, end in periods:
            days = pd.date_range(start, end)
            m = np.column_stack([a.reindex(days+pd.Timedelta(hours=h)) for h in [11,10,-13,clock]]
                                + [g.reindex(days-pd.Timedelta(days=2))])
            m = m[np.isfinite(m).all(axis=1)]
            require(len(m) == e['counts'][k]['matched'], 'Count mismatch')
            x, b, c, target, rain = m.T
            require(sum(target==0)==e['counts'][k]['zeroTargets'], 'Zero count mismatch')
            if k in e['blocks']:
                require(abs(e['blocks'][k]['postHocZeroMae'] - abs(target).mean()) < 1e-10, 'Zero diagnostic')
            matrices[k] = (np.column_stack([x,x-b,x-c,np.log1p(rain)]), target-x)
            print(exp, k, len(x), 'target zero', sum(target==0), 'nonpositive issue or target',
                  sum((target<=0)|(x<=0)), 'unchanged', sum(target==x))
        if min(len(y) for _, y in matrices.values()) < 20:
            require(e['gate']=='insufficient' and not e['blocks'], 'Insufficient sample scored')
            continue
        X, Y = matrices['train']
        for j, method in enumerate(['persistence','ridge','without_level','without_hourly',
                                    'without_daily','without_rain']):
            cols = [i for i in range(4) if i!=j-2]
            data = X[:,cols]
            std = np.std(data, axis=0)
            def design(z):
                return np.column_stack([np.ones(len(z)), (z[:,cols]-data.mean(axis=0))/np.where(std==0,1,std)])
            M = np.vstack([design(X), np.diag([0.]+[10**.5]*len(cols))])
            coeff = np.linalg.lstsq(M, np.r_[Y, np.zeros(1+len(cols))], rcond=None)[0]
            for k in ['A','B']:
                x, y = matrices[k]
                pred = design(x) @ coeff if j else np.zeros(len(y))
                for label, mask in [('all',x[:,3]>=0),('priorWet',x[:,3]>0),('priorZero',x[:,3]==0)]:
                    obs, guess = y[mask], pred[mask]
                    record = e['blocks'][k][label][method]
                    require(record['n']==len(obs) and record['rises']==sum(obs>0) and
                            record['missed']==sum((obs>0)&(guess<=0)) and
                            record['falseRise']==sum((obs<=0)&(guess>0)), 'Direction mismatch')
                    require(abs(record['mae']-abs(obs-guess).mean())<1e-10 if len(obs) else
                            record['mae'] is None, 'MAE mismatch')
                    checks += 1
    print('Matched', checks, 'metric groups')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
