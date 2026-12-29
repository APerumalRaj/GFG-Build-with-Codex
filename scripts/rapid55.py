"""V5.5 archive replay. Never access a private service or write raw records to Git."""
import csv
import hashlib
import io
import json
import math
import re
import sys
import zipfile
from datetime import date, datetime, timedelta
from decimal import Decimal as D
from pathlib import Path

SITES = ['POONDI', 'CHOLAVARAM', 'REDHILLS', 'CHEMBARAMBAKKAM']
NAMES = ['Poondi', 'Cholavaram', 'Puzhal', 'Chembarambakkam']
CAP = [3231, 1081, 3300, 3645]
ZIP = '7645febde7ccc21871200487139d1c8a84ea90a6dd2eccc93b7d1f06faf69197'
CHECK = ['2004-01-01', '2008-12-07', '2009-11-27', '2010-12-01']
WINDOW = {'mandous': date(2022, 12, 7), 'october': date(2024, 10, 14)}
DAY = timedelta(days=1)
FLOW = Path('data/flow')
PIN = Path('scripts/sources55.json')
FIT = FLOW / 'rapidFit55.json'
OUT = FLOW / 'rapidTest55.json'
METHODS = ['quiet', 'repeat', 'rain25', 'season', 'dry', 'full']


def save(p, data):
    p.write_text(json.dumps(data, indent=2, allow_nan=False) + '\n')


def digest(b):
    return hashlib.sha256(b).hexdigest()


def measure(raw):
    if raw == '-':
        return None
    x = D(raw.replace(',', ''))
    if not x.is_finite() or x < 0:
        raise ValueError('Bad measurement')
    return x


def period(tag):
    if tag in WINDOW:
        return [WINDOW[tag] + i * DAY for i in range(8)]
    years = {'train': range(2004, 2011), 'cal': range(2011, 2014),
             'A': [2014, 2016], 'B': [2018, 2019, 2020]}[tag]
    return [date(y, 1, 1) + i * DAY for y in years for i in range(4, 366)
            if date(y, 1, 1) + i * DAY <= min(date(y, 12, 31), date(2020, 12, 3))]


def archive(folder, until):
    b = (folder / 'reservoirs.zip').read_bytes()
    if digest(b) != ZIP:
        raise ValueError('Archive mismatch')
    tables = []
    with zipfile.ZipFile(io.BytesIO(b)) as z:
        for suffix in ('levels', 'rainfall'):
            rows = csv.reader(io.StringIO(z.read('chennai_reservoir_' + suffix + '.csv').decode()))
            if next(rows) != ['Date'] + SITES:
                raise ValueError('Unexpected sites')
            expected = date(2004, 1, 1)
            table = {}
            for row in rows:
                d = datetime.strptime(row[0], '%d-%m-%Y').date()
                if d > until:
                    break
                if d != expected or len(row) != 5:
                    raise ValueError('Unexpected date or row length')
                expected += DAY
                table[d] = list(map(measure, row[1:]))
            if expected != until + DAY:
                raise ValueError('Truncated table')
            tables.append(table)
    return {d: list(zip(tables[0][d], tables[1][d], [None] * 4)) for d in tables[0]}


def page(doc, day):
    if re.findall(r'Lake Storage As On - ([0-9/]+)', doc) != [day.strftime('%d/%m/%Y')]:
        raise ValueError(f'Wrong day {day}')
    out = {}
    for row in re.findall(r'<tr[^>]*>(.*?)</tr>', doc, re.S):
        cols = [re.sub(r'<[^>]*>', '', c).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
        if len(cols) < 9:
            continue
        name = re.sub('[^A-Z]', '', cols[0].upper())
        site = 'REDHILLS' if name == 'PUZHAL' else name
        if site in SITES:
            if site in out or measure(cols[2]) != CAP[SITES.index(site)]:
                raise ValueError(f'Check site and capacity {day} {site}')
            out[site] = tuple(measure(cols[k]) for k in [4, 8, 3])
    if set(out) != set(SITES):
        raise ValueError(f'Incomplete site list {day}')
    return [out[s] for s in SITES]


def normal(official):
    return digest(json.dumps(official, default=str, separators=(',', ':')).encode())


def official_days():
    return [date.fromisoformat(d) for d in CHECK] + [t + i * DAY for t in WINDOW.values() for i in range(-6, 8)]


def official(folder, d, pin):
    rows = page((folder / f'{d}.html').read_text(), d)
    if pin and normal(rows) != pin['tables'][str(d)]:
        raise ValueError(f'Changed numeric record {d}')
    return rows


def sample(rows, t, s):
    history = [rows.get(t - i * DAY) for i in range(1, 5)]
    if not all(history):
        return None
    series = [h[s][0] for h in history]
    rain = [[v[1] for v in h] for h in history[:3]]
    if any(not v for v in series) or any(x is None for r in rain for x in r):
        return None
    phase = (t.timetuple().tm_yday - 1) * 2 * math.pi / 365.25
    gain = lambda i: 100 * (series[0] - series[i]) / CAP[s]
    gauges = [rain[0][s], sum(r[s] for r in rain), sum(rain[0])/4, max(rain[0]), sum(map(sum, rain))/4]
    x = [int(i == s) for i in range(4)] + [f(m * phase) for m in (1, 2) for f in (math.sin, math.cos)]
    x += [float(series[0] / CAP[s]), math.asinh(gain(1)), math.asinh(gain(3))]
    x += [math.log1p(v) for v in gauges]
    record = dict(x=x, t=t.isoformat(), site=s, rain=float(gauges[0]), repeat=gain(1) >= 1)
    if t not in rows:
        return record  # prediction without target, never eligible for scoring
    storage, _, level = rows[t][s]
    if not storage:
        return None
    diff = storage - series[0]
    event = 100 * diff >= CAP[s]
    old = history[0][s][2]
    feet = None if old is None or level is None else level - old
    return dict(record, event=event, severe=100 * diff >= 3 * CAP[s], onset=event and not record['repeat'],
                diff=float(diff), feet=None if feet is None else float(feet),
                high=None if feet is None else feet >= D('0.50'))


def get(rows, tag):
    targets = period(tag)
    if any(t not in rows for t in targets):
        raise ValueError('Missing page or date')
    return [case for t in targets for s in range(4) if (case := sample(rows, t, s))]


def pick(prob, event):
    def cost(i):
        miss = sum(y and p < i/100 for p, y in zip(prob, event))
        fp = sum(not y and p >= i/100 for p, y in zip(prob, event))
        return 5 * miss + fp, miss, -i
    return min(range(1, 101), key=cost) / 100


def score(p, y, threshold):
    hits = sum(a and b >= threshold for a, b in zip(y, p))
    false = sum(not a and b >= threshold for a, b in zip(y, p))
    miss = sum(y) - hits
    return dict(n=len(y), hits=hits, miss=miss, false=false, cost=5*miss+false,
                brier=math.fsum((b-a)**2 for a, b in zip(y, p))/len(y) if y else None)


def predict(fit, r):
    def logistic(spec):
        z = spec['intercept'] + math.fsum(a*b for a, b in zip(spec['weights'], r['x']))
        return 1 / (1 + math.exp(-z))
    base = fit['season'][r['site']][int(r['t'][5:7])-1]
    return [0, int(r['repeat']), int(r['rain'] >= 25), base, logistic(fit['dry']), logistic(fit['full'])]


def train(rows):
    import numpy as np
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import StandardScaler
    tr, cal = get(rows, 'train'), get(rows, 'cal')
    fit = dict(names=NAMES, volumes=CAP, methods=METHODS, n=len(tr), positives=sum(i['event'] for i in tr))
    def freq(s, m):
        subset = [r['event'] for r in tr if r['site'] == s and int(r['t'][5:7]) == m]
        return (sum(subset)+1)/(len(subset)+2)
    fit['season'] = [[freq(s, m) for m in range(1, 13)] for s in range(4)]
    for tag, size in [('dry', 11), ('full', 16)]:
        data = np.array([r['x'][:size] for r in tr])
        scale = StandardScaler().fit(data)
        model = LogisticRegression(C=1., tol=1e-9, max_iter=2000).fit(scale.transform(data), [r['event'] for r in tr])
        coef = model.coef_[0] / scale.scale_
        fit[tag] = dict(intercept=float(model.intercept_[0] - coef @ scale.mean_), weights=coef.tolist())
    y = [r['event'] for r in cal]
    ps = list(zip(*(predict(fit, r) for r in cal)))
    fit['cutoffs'] = [.5]*3 + [pick(p, y) for p in ps[3:]]
    fit['calibration'] = [score(p, y, c) for p, c in zip(ps, fit['cutoffs'])]
    return fit


def calibrate(folder):
    rows = archive(folder, date(2013, 12, 31))
    for name in CHECK:
        d = date.fromisoformat(name)
        board = official(folder, d, None)
        for i, ((storage, rain, _), (v, p, _)) in enumerate(zip(board, rows[d])):
            print(name, NAMES[i], storage, v, rain, p)
            if (storage or 0) != v or rain != p:
                raise ValueError('Training source disagreement')
    fit = train(rows)
    print('Training', fit['n'], 'positive', fit['positives'])
    for m, c, s in zip(METHODS, fit['cutoffs'], fit['calibration']):
        print(m, c, s)
    return fit

def source_ids(folder):
    return dict(archive=ZIP,
                url='https://api.kaggle.com/v1/datasets/download/sudalairajkumar/chennai-water-management?datasetVersionNumber=5',
                board='https://cmwssb.tn.gov.in/lake-level?date=DD-MM-YYYY',
                tables={str(d): normal(official(folder, d, None)) for d in official_days()})

def intervals(cases, ps):
    """All sites in a given fortnight resample together, preserving the paired rows."""
    import numpy as np
    blocks = {}
    for case, p in zip(cases, ps):
        d = date.fromisoformat(case['t'])
        key = (d.year, (d.timetuple().tm_yday - 1)//14)
        value = blocks.setdefault(key, np.zeros(3))
        y = case['event']
        value += [1., (p[3]-y)**2 - (p[5]-y)**2, (p[4]-y)**2 - (p[5]-y)**2]
    a = np.array(list(blocks.values()))
    index = np.random.default_rng(5512).integers(len(a), size=(4000, len(a)))
    totals = a[index].sum(axis=1)
    result = np.quantile(totals[:, 1:]/totals[:, :1], [.025, .975], axis=0)
    return dict(blocks=len(a), season=result[:, 0].tolist(), dry=result[:, 1].tolist())


def summarize(cases, fit, possible, forecasts=predict):
    ps = [forecasts(fit, r) for r in cases]
    y = [r['event'] for r in cases]
    values = []
    for j, threshold in enumerate(fit['cutoffs']):
        p = [row[j] for row in ps]
        item = score(p, y, threshold)
        for key in ('onset', 'severe', 'high'):
            selected = [(r[key], u >= threshold) for r, u in zip(cases, p) if r[key] is not None]
            item[key] = [sum(a and flag for a, flag in selected), sum(a for a, flag in selected)]
            if key == 'high':
                item[key] += [sum(not a and flag for a, flag in selected), len(selected)]
        values.append(item)
    mistakes = [r for r, p in zip(cases, ps) if r['event'] and p[-1] < fit['cutoffs'][-1]]
    worst = max(mistakes, key=lambda r: r['diff'], default=None)
    return dict(possible=possible, scores=values, worst=None if not worst else
                dict(t=worst['t'], site=worst['site'], diff=worst['diff'], p=forecasts(fit, worst)[-1]))


def grade(folder, fit):
    pins = json.loads(PIN.read_bytes())
    if digest(FIT.read_bytes()) != 'd874a620d2975148c52028ab6fbd1bb81d3db08d956f5ecc1ab6519c73daf3e8':
        raise ValueError('Use the locked fit')
    if source_ids(folder) != pins:
        raise ValueError('Changed source')
    rows = archive(folder, date(2020, 12, 3))
    rows.update({d: official(folder, d, pins) for d in official_days() if d.year >= 2022})
    output = []
    for tag in ['A', 'B', *WINDOW]:
        cases = get(rows, tag)
        n = len(period(tag))
        total = summarize(cases, fit, 4*n)
        sites = [summarize([r for r in cases if r['site'] == s], fit, n) for s in range(4)]
        ps = [predict(fit, r) for r in cases]
        trace = [{k: r[k] for k in ['t', 'site', 'diff', 'feet', 'onset', 'severe', 'event']} |
                 dict(prob=p) for r, p in zip(cases, ps)] if tag in WINDOW else []
        ci = None if tag in WINDOW else intervals(cases, ps)
        full = total['scores'][-1]
        hits, n_events = full['hits'], full['hits'] + full['miss']
        start, all_starts = full['onset']
        research = None if not ci else (n_events >= 30 and ci['season'][0] > 0 and ci['dry'][0] > 0
                                         and full['cost'] < total['scores'][1]['cost'])
        screen = (n_events >= 5 and all_starts > 0 and 10*start >= 7*all_starts
                  and hits >= full['false'] and hits > 0)
        output.append(dict(tag=tag, total=total, sites=sites, trace=trace, ci=ci, research=research, screen=screen))
        print(tag, 'research', research, 'screen', screen, 'CI', ci, 'worst', total['worst'])
        for method, record in zip(METHODS, total['scores']):
            print(method, record)
    return output


if __name__ == '__main__':
    if len(sys.argv) != 4 or sys.argv[1] not in ('fit', 'score'):
        sys.exit('python3 scripts/rapid55.py fit|score INPUT_FOLDER NEW_OUTPUT.json')
    mode, folder, target = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    if target.exists():
        sys.exit('Choose a new output path')
    result = calibrate(folder) if mode == 'fit' else grade(folder, json.loads(FIT.read_bytes()))
    save(target, result)
