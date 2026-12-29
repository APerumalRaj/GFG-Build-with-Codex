"""Second implementation. Parse raw public inputs using standard library tools.
Run python3 -B scripts/reference55.py RAW from the project root. No model refitting.
"""
from collections import defaultdict
import csv
from datetime import date, datetime, timedelta
from decimal import Decimal
from html.parser import HTMLParser
import io
import json
import math
from pathlib import Path
import sys
import zipfile

ROOT = Path('data/flow')
DAY = timedelta(days=1)
NAMES = ['POONDI','CHOLAVARAM','PUZHAL','CHEMBARAMBAKKAM']
VOLUMES = [3231,1081,3300,3645]


class Board(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.value = None
        self.rows = {}
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.row = []
        if tag == 'td':
            self.value = ''

    def handle_data(self, value):
        if self.value is not None:
            self.value += value

    def handle_endtag(self, tag):
        if tag == 'td' and self.value is not None:
            self.row.append(self.value.strip())
            self.value = None
        if tag == 'tr' and len(self.row) >= 9 and self.row[0] in NAMES:
            self.rows[NAMES.index(self.row[0])] = tuple(
                None if self.row[i] == '-' else Decimal(self.row[i].replace(',', '')) for i in [4,8,3,6,7])


def read(raw):
    volume, rain, level, net = {}, {}, {}, {}
    with zipfile.ZipFile(raw/'reservoirs.zip') as z:
        for f, target in [('levels',volume), ('rainfall',rain)]:
            with z.open('chennai_reservoir_'+f+'.csv') as data:
                for record in csv.DictReader(io.TextIOWrapper(data)):
                    d = datetime.strptime(record['Date'],'%d-%m-%Y').date()
                    for i, key in enumerate(['POONDI','CHOLAVARAM','REDHILLS','CHEMBARAMBAKKAM']):
                        target[d,i] = Decimal(record[key])
    for path in raw.glob('20*.html'):
        d = date.fromisoformat(path.stem)
        if d.year < 2021 or d > date(2026,12,20):
            continue
        parsed = Board(path.read_text()).rows
        assert len(parsed) == 4, path.name
        for i, (v, p, h, a, b) in parsed.items():
            volume[d,i], rain[d,i], level[d,i] = v, p, h
            net[d,i] = None if a is None or b is None else a-b
    series = json.loads((raw/'forecast55.json').read_text())['hourly']
    grouped = defaultdict(list)
    for t, g, e in zip(series['time'],series['precipitation_previous_day2_gfs_global'],
                        series['precipitation_previous_day2_ecmwf_ifs025']):
        end = datetime.fromisoformat(t)
        key = end.date()+DAY if end.hour > 8 else end.date()
        grouped[key].extend([g,e])
    mean = {d:sum(a)*.5 for d,a in grouped.items() if len(a)==48 and all(x is not None and 0<=x<1000 for x in a)}
    return volume, rain, level, net, mean


def windows():
    for yr in [[2014,2016],[2018,2019,2020]]:
        yield [date(y,1,5)+i*DAY for y in yr for i in range(362)
               if date(y,1,5)+i*DAY <= min(date(y,12,31),date(2020,12,3))]
    for start, n in [('2022-12-07',8),('2024-10-14',8),('2021-11-06',12),('2022-11-16',12),
                     ('2026-11-01',25),('2026-11-26',25)]:
        yield [date.fromisoformat(start)+DAY*i for i in range(n)]


def verify(raw):
    volume, rain, level, net, mean = read(raw)
    fit = json.loads((ROOT/'rapidFit55.json').read_text())
    summaries = [w for doc in ['rapidTest','novemberTest','forecastTest']
                 for w in json.loads((ROOT/(doc+'55.json')).read_text())]
    count = 0
    for j, dates in enumerate(windows()):
        results = []
        trace = {(row['t'],row['site']):row for row in summaries[j]['trace']}
        for t in dates:
            d = t-DAY
            for i, cap in enumerate(VOLUMES):
                if j>=6 and t not in mean:
                    continue
                if not all(volume[t-k*DAY,i] for k in range(5)):
                    continue
                if any(rain[d-k*DAY,s] is None for s in range(4) for k in range(3)):
                    continue
                v = volume[d,i]
                daily = (v-volume[d-DAY,i])*100/cap
                trend = (v-volume[d-3*DAY,i])*100/cap
                tau = math.tau * (t-date(t.year,1,1)).days/365.25
                z = [int(k==i) for k in range(4)]+[math.sin(tau),math.cos(tau),math.sin(tau*2),math.cos(tau*2),
                     float(v/cap),math.asinh(daily),math.asinh(trend)]
                today = [rain[d,s] for s in range(4)]
                all3 = [sum(rain[d-k*DAY,s] for k in range(3)) for s in range(4)]
                z.extend(math.log1p(x) for x in (today[i], all3[i], sum(today)/4, max(today),sum(all3)/4))
                def prob(model):
                    a = model['intercept']
                    for pos, b in enumerate(model['weights']):
                        a += b*z[pos]
                    return 1/(1+math.exp(-a))
                p = [0, int(daily>=1), int(today[i]>=25),fit['season'][i][t.month-1],prob(fit['dry']),prob(fit['full'])]
                space = v+Decimal(cap)/100 <= cap
                if j in (4,5):
                    p.append(int(space and (p[1] or p[2])))
                    p.append(int(space and (p[2] or (p[1] and (net[d,i] is None or net[d,i]>0)))))
                if j>=6:
                    p.extend([int(space and p[5]>=.21),int(space and (p[5]>=.21 or mean[t]>=25))])
                gain = volume[t,i]-v
                event = gain*100>=cap
                if j>=2:
                    a = trace[str(t),i]
                    assert len(a['prob']) == len(p) and max(abs(a-b) for a,b in zip(p,a['prob'])) < 1e-12
                    assert float(gain) == a['diff']
                    h = None if level[t,i] is None or level[d,i] is None else float(level[t,i]-level[d,i])
                    assert h == a['feet'] and event == a['event'] and (event and daily<1) == a['onset']
                results.append((i,event,p))
        for s, group in enumerate([summaries[j]['total']]+summaries[j]['sites']):
            subset = [row for row in results if not s or s-1==row[0]]
            for m, expected in enumerate(group['scores']):
                cut = [.5,.5,.5,1,.35,.21,.5,.5][m]
                flags = [y for i,y,p in subset if p[m]>=cut]
                assert expected['n']==len(subset) and expected['hits']==sum(flags)
                assert expected['false']==len(flags)-sum(flags)
                assert expected['miss']==sum(y for i,y,p in subset)-sum(flags)
                if subset:
                    assert abs(sum((y-p[m])**2 for i,y,p in subset)/len(subset)-expected['brier']) < 1e-12
        print(summaries[j]['tag'],len(results),'matched,',len(trace),'daily decisions reproduced')
        count += len(results)
    print(count,'eligible site-days. All published site and overall hit, miss, false flag and Brier totals matched.')


if __name__ == '__main__':
    if not __debug__:
        sys.exit('Assertions required. Remove optimization flag.')
    verify(Path(sys.argv[1]))
