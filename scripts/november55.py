"""Second test, V55-SECOND.md. No change to the probability model."""
import json
import re
import sys
from datetime import date
from pathlib import Path
from . import rapid55 as r

STARTS = [date(2021, 11, 6), date(2022, 11, 16)]
PINS = Path('scripts/november55.json')


def days():
    return [start + i * r.DAY for start in STARTS for i in range(-4, 12)]


def read(folder):
    data, flow, stamps = {}, {}, {}
    for d in days():
        text = (folder / f'{d}.html').read_text()
        data[d] = r.page(text, d)
        for row in re.findall(r'<tr[^>]*>(.*?)</tr>', text, re.S):
            a = [re.sub(r'<[^>]*>', '', c).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
            if len(a) >= 9 and a[0].upper() in [s.upper() for s in r.NAMES]:
                site = [s.upper() for s in r.NAMES].index(a[0].upper())
                flow[d, site] = tuple(map(r.measure, a[6:8]))
        stamps[str(d)] = r.normal([data[d], [flow[d, i] for i in range(4)]])
    return data, flow, stamps


def actions(room, rain, repeat, inflow, outflow):
    missing = inflow is None or outflow is None
    keep = missing or inflow > outflow
    return (room and (rain >= 25 or repeat), room and (rain >= 25 or (repeat and keep)), missing)


def forecast(fit, case):
    return r.predict(fit, case) + [int(case['simple']), int(case['rule'])]


def evaluate(folder):
    if r.digest(r.FIT.read_bytes()) != 'd874a620d2975148c52028ab6fbd1bb81d3db08d956f5ecc1ab6519c73daf3e8':
        raise ValueError('Changed fit')
    data, flow, stamps = read(folder)
    if json.loads(PINS.read_text()) != stamps:
        raise ValueError('Changed inputs')
    fit = json.loads(r.FIT.read_text())
    fit['cutoffs'] += [.5, .5]
    result = []
    for first in STARTS:
        cases, trace = [], []
        for day in range(12):
            t = first + day * r.DAY
            for s in range(4):
                case = r.sample(data, t, s)
                if case is None:
                    continue
                previous = t - r.DAY
                room = 100 * data[previous][s][0] <= 99 * r.CAP[s]
                case['simple'], case['rule'], case['missing'] = actions(
                    room, case['rain'], case['repeat'], *flow[previous, s])
                cases.append(case)
                trace.append({k: case[k] for k in ['t', 'site', 'diff', 'feet', 'onset', 'severe', 'event', 'missing']}
                             | dict(prob=forecast(fit, case)))
        total = r.summarize(cases, fit, 48, forecast)
        sites = [r.summarize([c for c in cases if c['site'] == i], fit, 12, forecast) for i in range(4)]
        scores = total['scores']
        rule, model = scores[7], scores[5]
        hits, count = rule['onset']
        screen = (count >= 5 and 10*hits >= 7*count and rule['hits'] >= rule['false']
                  and hits > model['onset'][0] and rule['cost'] < min(model['cost'], scores[1]['cost']))
        print(first, 'screen', screen, 'missing flow pair', sum(c['missing'] for c in cases))
        for i in (1, 2, 5, 6, 7):
            print(i, scores[i])
        result.append(dict(tag=str(first.year), total=total, sites=sites, trace=trace, screen=screen))
    return result


if __name__ == '__main__':
    if len(sys.argv) != 3 or Path(sys.argv[2]).exists():
        sys.exit('python3 -m scripts.november55 INPUT_FOLDER NEW_OUTPUT.json')
    r.save(Path(sys.argv[2]), evaluate(Path(sys.argv[1])))
