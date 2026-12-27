"""One new season per run. Requires pandas and pyarrow, inputs documented in data/south/SOURCES.md."""
import json,sys,math
from pathlib import Path
import pandas as pd
import numpy as np
raw=Path(sys.argv[1]);yr=int(sys.argv[2]);assert yr in (2024,2025)
days=pd.date_range(f'{yr}-10-01',periods=90)
a=pd.read_parquet(raw/'srg_rain.parquet')
a=a[a.srgid=='CHNZ15SRG11'].copy()
a.index=pd.to_datetime(a.date.str[:10])
obs=a.rainfall.reindex(days).astype(float).to_numpy()
def totals(name,offset):
 d=json.load(open(raw/f'{name}{yr-2000}.json'))
 assert d['utc_offset_seconds']==19800 and d['hourly_units']['precipitation_previous_day1']=='mm'
 h=d['hourly']
 series=pd.Series(h['precipitation_previous_day1'],index=pd.to_datetime(h['time']),dtype=float)
 # labels represent preceding hours. 08:00 is nearest earlier full label to 08:30.
 return np.array([series.reindex(pd.date_range(x+pd.Timedelta(hours=offset),periods=24,freq='h')).to_numpy().sum() for x in days])
def compare(y,p):
 x=y.reshape(-1,3).sum(axis=1);z=p.reshape(-1,3).sum(axis=1)
 good=np.isfinite(x)&np.isfinite(z);x=x[good];z=z[good]
 return dict(blocks=len(x),omitted=int((~good).sum()),mae=round(float(np.mean(abs(x-z))),2),bias=round(float(np.mean(z-x)),2),obs100=int(sum(x>=100)),hits=int(sum((x>=100)&(z>=100))),falseFlags=int(sum((x<100)&(z>=100))),worst=round(float(max(abs(x-z))),1))
r={'year':yr}
for k,offset in [('labelDate',1),('ending08',-15)]:
 g=totals('gfs',offset);e=totals('ecmwf',offset)
 r[k]={'gfs':compare(obs,g),'pair':compare(obs,(g+e)*.5),'alwaysZero':compare(obs,g*0)}
print(json.dumps(r,indent=2))
