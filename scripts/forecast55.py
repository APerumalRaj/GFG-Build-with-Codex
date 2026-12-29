"""Final chronological trial. Original fit and cutoffs are immutable."""
import json
import math
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from . import rapid55 as r

BEGIN = date(2026, 11, 1)
URL = ('https://previous-runs-api.open-meteo.com/v1/forecast?latitude=13.10&longitude=80.10&'
       'start_date=2026-10-31&end_date=2026-12-20&hourly=precipitation_previous_day2&'
       'timezone=Asia%2FKolkata&models=gfs_global%2Cecmwf_ifs025')
PINS = Path('scripts/forecast55.json')
HOUR = timedelta(hours=1)


def days():
    return [BEGIN + i * r.DAY for i in range(-4, 50)]


def guidance(f):
    clocks = f['hourly']['time']
    expected = [(datetime(2026, 10, 31) + i * HOUR).isoformat(timespec='minutes') for i in range(51*24)]
    if (f['timezone'] != 'Asia/Kolkata' or f['utc_offset_seconds'] != 19800 or clocks != expected
            or abs(f['latitude']-13.10) > .2 or abs(f['longitude']-80.10) > .2):
        raise ValueError('Unknown date, offset or grid')
    model = []
    for key in ['gfs_global', 'ecmwf_ifs025']:
        name = 'precipitation_previous_day2_' + key
        values = f['hourly'][name]
        if f['hourly_units'][name] != 'mm' or len(values) != len(clocks):
            raise ValueError('Unit or length')
        model.append(values)
    out = {}
    for i in range(50):
        start = i * 24 + 9
        rain = [v for series in model for v in series[start:start+24]]
        if all(type(v) in (int, float) and math.isfinite(v) and 0 <= v < 1000 for v in rain):
            out[BEGIN + i * r.DAY] = math.fsum(rain) / 2
    return out


def read(folder):
    f = json.loads((folder / 'forecast55.json').read_text())
    f.pop('generationtime_ms', None)
    rows = {d: r.official(folder, d, None) for d in days()}
    pins = dict(url=URL, weather=r.normal(f), tables={str(d): r.normal(t) for d, t in rows.items()})
    return rows, guidance(f), pins


def forecast(fit, case):
    p = r.predict(fit, case)
    old = p[5] >= fit['cutoffs'][5]
    room = case['room']
    return p + [int(room and old), int(room and (old or case['ahead'] >= 25))]


def evaluate(folder):
    if r.digest(r.FIT.read_bytes()) != 'd874a620d2975148c52028ab6fbd1bb81d3db08d956f5ecc1ab6519c73daf3e8':
        raise ValueError('Changed fit')
    data, weather, stamps = read(folder)
    if json.loads(PINS.read_text()) != stamps:
        raise ValueError('Changed inputs')
    fit = json.loads(r.FIT.read_text())
    fit['cutoffs'] += [.5, .5]
    result = []
    for first in [BEGIN, BEGIN + 25*r.DAY]:
        cases, trace = [], []
        for day in range(25):
            t = first + day * r.DAY
            for s in range(4):
                case = r.sample(data, t, s)
                if case is None or t not in weather:
                    continue
                case['room'] = 100 * data[t-r.DAY][s][0] <= 99 * r.CAP[s]
                case['ahead'] = weather[t]
                cases.append(case)
                trace.append({k: case[k] for k in ['t', 'site', 'diff', 'feet', 'onset', 'severe', 'event', 'room']}
                             | dict(wet=weather[t] >= 25, prob=forecast(fit, case)))
        total = r.summarize(cases, fit, 100, forecast)
        sites = [r.summarize([c for c in cases if c['site'] == i], fit, 25, forecast) for i in range(4)]
        scores = total['scores']
        rule, model = scores[7], scores[5]
        hits, count = rule['onset']
        screen = (count >= 5 and 10*hits >= 7*count and rule['hits'] >= rule['false']
                  and hits > model['onset'][0] and rule['cost'] < min(model['cost'], scores[1]['cost'], scores[6]['cost']))
        print(first, 'screen', screen, 'flagged rain dates matched', len({a['t'] for a in trace if a['wet']}))
        for i in (1, 2, 5, 6, 7):
            print(i, scores[i])
        result.append(dict(tag=first.isoformat(), total=total, sites=sites, trace=trace, screen=screen))
    return result


if __name__ == '__main__':
    if len(sys.argv) != 3 or Path(sys.argv[2]).exists():
        sys.exit('python3 -m scripts.forecast55 INPUT_FOLDER NEW_OUTPUT.json')
    r.save(Path(sys.argv[2]), evaluate(Path(sys.argv[1])))
