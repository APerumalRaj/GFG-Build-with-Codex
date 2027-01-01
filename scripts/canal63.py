"""CR-23 · Pinned two-hour Mambalam stage experiment. No raw values in output."""
from collections import defaultdict
from datetime import date, datetime, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
from statistics import fmean
from scripts import stations53 as prior

SITE = 'Zone_10_Mambalam_Canal_CIT_Nagar'
RAIN = 'CHNZ13SRG03'
DAY = timedelta(days=1)
HOUR = timedelta(hours=1)
PERIODS = {'train': ('2025-09-15', '2025-10-31'), 'A': ('2025-11-05', '2025-12-31'),
           'B': ('2026-01-05', '2026-04-24')}
FEATURES = ['level', 'hourly', 'daily', 'rain']


def row(d, levels, rain, horizon=2):
    if horizon not in (1,2):
        raise ValueError("Unregistered horizon")
    issue = datetime.combine(d, datetime.min.time()) + 11 * HOUR
    a, b, c, t = [prior.one(levels.get(issue + k * HOUR, []), prior.native) for k in (0, -1, -24, horizon)]
    g = prior.one(rain.get(d - 2 * DAY, []), prior.gauge)
    if None in (a, b, c, g, t):
        return None
    return (a, a-b, a-c, math.log1p(g)), t-a


def split(levels, rain, horizon=2):
    result = {}
    for key, (a, b) in PERIODS.items():
        days = list(prior.days(date.fromisoformat(a), date.fromisoformat(b)))
        issues = [datetime.combine(d, datetime.min.time()) + 11*HOUR for d in days]
        valid = {label: sum(prior.one(levels.get(t+lag*HOUR, []), prior.native) is not None
                            for t in issues) for label,lag in [('previousDay',-24),('previousHour',-1),
                                                               ('issue',0),('target',horizon)]}
        valid['rain'] = sum(prior.one(rain.get(d-2*DAY, []), prior.gauge) is not None for d in days)
        rows = [row(d, levels, rain, horizon) for d in days]
        result[key] = dict(days=len(days), valid=valid,
                          zeroTargets=sum(r is not None and levels[t+horizon*HOUR][0]==0 for t,r in zip(issues,rows)),
                          rows=[r for r in rows if r is not None])
    return result


def load(root):
    import pandas as pd
    pins = json.loads(Path(__file__).with_name('sources53.json').read_text())
    def path(name):
        f = root / (name+'.parquet')
        if sha256(f.read_bytes()).hexdigest() != pins[f.name]['sha256']:
            raise ValueError('Digest mismatch for '+name)
        return f

    def coords(name, key, value):
        df = pd.read_parquet(path(name), columns=[key, 'latitude', 'longitude'])
        rec = df[df[key] == value]
        if len(rec) != 1:
            raise ValueError('Ambiguous station')
        return tuple(rec[['latitude','longitude']].iloc[0])

    km = prior.distance(coords('awlr_44', 'awlrid', SITE), coords('srg', 'srd_id', RAIN))
    if not 0 <= km <= 5:
        raise ValueError('Registry distance')
    a = pd.read_parquet(path('awlr_waterlevel'), columns=['awlrid', 'combined_datetime', 'waterlevel'])
    a = a[a.awlrid == SITE]
    if not a.combined_datetime.str.endswith('Z').fillna(False).all():
        raise ValueError('Missing UTC suffix')
    clocks = pd.to_datetime(a.combined_datetime, utc=True, format='mixed').dt.tz_convert(
        'Asia/Kolkata').dt.tz_localize(None)
    levels, rain = defaultdict(list), defaultdict(list)
    for t, v in zip(clocks, a.waterlevel):
        levels[t].append(float(v) if pd.notna(v) else None)
    g = pd.read_parquet(path('srg_rain'), columns=['srgid', 'date', 'rainfall'])
    for r in g[g.srgid == RAIN].itertuples():
        if len(r.date) != 11 or not r.date.endswith('Z'):
            raise ValueError('Bad gauge day')
        rain[date.fromisoformat(r.date[:-1])].append(float(r.rainfall) if pd.notna(r.rainfall) else None)
    return levels, rain, round(km, 3)


def fit(train, drop=None):
    import numpy as np
    use = [i for i, name in enumerate(FEATURES) if name != drop]
    x = np.array([r[0] for r in train])[:, use]
    y = np.array([r[1] for r in train])
    mu, sd = x.mean(axis=0), x.std(axis=0)
    sd[sd == 0] = 1
    z = (x - mu) / sd
    intercept = float(y.mean())
    beta = np.linalg.solve(z.T @ z + 10*np.eye(len(use)), z.T @ (y-intercept))
    def predict(features):
        return intercept + float(((np.asarray(features)[use]-mu)/sd) @ beta)
    return predict


def metrics(rows, predict):
    pairs = [(y, predict(x)) for x, y in rows]
    if any(not math.isfinite(v) for pair in pairs for v in pair):
        raise ValueError('Nonfinite estimate')
    return dict(n=len(pairs), rises=sum(y > 0 for y, _ in pairs),
                missed=sum(y > 0 and p <= 0 for y, p in pairs),
                falseRise=sum(y <= 0 and p > 0 for y, p in pairs),
                mae=fmean(abs(y-p) for y, p in pairs) if pairs else None)


def passes(base, trial, missed_base, missed_trial):
    return base > 0 and trial <= .9*base and missed_trial <= missed_base


def study(data):
    if any(len(data[k]['rows']) < 20 for k in PERIODS):
        raise ValueError('Insufficient complete days')
    train = data['train']['rows']
    methods = {'persistence': lambda x: 0., 'ridge': fit(train)}
    methods.update({'without_'+k: fit(train, k) for k in FEATURES})
    result = {}
    for block in ['A','B']:
        rows = data[block]['rows']
        def compare(subset):
            return {k: metrics(subset, fn) for k, fn in methods.items()}
        all_days = compare(rows)
        a, b = all_days['persistence'], all_days['ridge']
        result[block] = dict(all=all_days, priorWet=compare([r for r in rows if r[0][3] > 0]),
                             priorZero=compare([r for r in rows if r[0][3] == 0]),
                             passed=passes(a['mae'], b['mae'], a['missed'], b['missed']))
    return result


def experiment(data):
    counts = {k: dict(planned=b['days'], valid=b['valid'], zeroTargets=b['zeroTargets'], matched=len(b['rows']), excluded=b['days']-len(b['rows']))
              for k,b in data.items()}
    enough = all(v['matched'] >= 20 for v in counts.values())
    blocks = study(data) if enough else {}
    # Descriptive only. Keep the prespecified gain and misses independent.
    if enough:
        for k, b in blocks.items():
            b['postHocZeroMae'] = fmean(abs(x[0]+y) for x,y in data[k]['rows'])
    return dict(counts=counts, blocks=blocks,
                gate='insufficient' if not enough else 'pass' if all(b['passed'] for b in blocks.values()) else 'fail',
                status='research hold')


def report(root):
    levels, rain, km = load(root)
    return dict(site=SITE, gauge=RAIN, km=km, periods=PERIODS,
                primary=experiment(split(levels, rain)), noon=experiment(split(levels, rain, 1)))


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    print(json.dumps(report(parser.parse_args().root), indent=2, allow_nan=False))
