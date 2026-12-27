"""Frozen paired daily forecasts. Run once per unused evaluation season."""
import json, sys
import numpy as np
import pandas as pd
from pathlib import Path
raw = Path(sys.argv[1])
year = int(sys.argv[2])
assert year in (2024, 2025)
days = pd.date_range(f'{year}-07-01', periods=90)
table = pd.read_parquet(raw/'srg_rain.parquet')
station = table[table.srgid == 'CHNZ15SRG11'].copy()
station.index = pd.to_datetime(station.date.str[:10])
obs = station.rainfall.reindex(days).astype(float).to_numpy()

def model(name, start):
    data = json.load(open(raw/f'{name}{year-2000}summer.json'))
    key = 'precipitation_previous_day1'
    assert data['utc_offset_seconds'] == 19800 and data['hourly_units'][key] == 'mm'
    series = pd.Series(data['hourly'][key], index=pd.to_datetime(data['hourly']['time']), dtype=float)
    dates = pd.date_range(days[0]+pd.Timedelta(hours=start), periods=len(days)*24, freq='h')
    return series.reindex(dates).to_numpy().reshape(-1, 24).sum(axis=1)

def compare(estimate):
    valid = np.isfinite(obs) & np.isfinite(estimate) & (obs >= 0)
    x, pred = obs[valid], estimate[valid]
    return dict(n=len(x), omitted=int(sum(~valid)), mae=round(float(abs(pred-x).mean()), 2),
                bias=round(float((pred-x).mean()), 2), observed25=int(sum(x>=25)),
                hit=int(sum((x>=25)&(pred>=25))), missed=int(sum((x>=25)&(pred<25))),
                extra=int(sum((x<25)&(pred>=25))))

out = dict(year=year)
for name, offset in [('app', 0), ('ending08', -15)]:
    g, e = model('gfs', offset), model('ecmwf', offset)
    out[name] = dict(mean=compare((g+e)/2), wetter=compare(np.maximum(g,e)))
print(json.dumps(out, indent=2))
