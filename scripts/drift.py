"""Single pass median regression conditioned on recent direction, instrument units."""
import sys,json,statistics
from pathlib import Path
import pandas as pd
a=pd.read_parquet(Path(sys.argv[1])/"awlr_waterlevel.parquet", columns=['awlrid','combined_datetime','waterlevel'])
a=a[(a.awlrid=='Zone_14_Veerangal_Odai_Near_Puzhuthivakkam_MRTS') & a.waterlevel.notna()].copy()
a.index=pd.to_datetime(a.combined_datetime,utc=True).dt.tz_convert('Asia/Kolkata')
y=a.sort_index().loc['2025-09-01':'2026-02-28'].waterlevel
m=lambda n:pd.Timedelta(minutes=n)
history=[]
rows=[]
prior=0
for t in y.index:
    if t.minute!=30 or t.hour%2 or not all(t+m(i) in y.index for i in [-30,-15,120]):continue
    if t.month!=(t+m(120)).month:continue
    trend=int(y[t]>y[t-m(30)])-int(y[t]<y[t-m(30)])
    train=[v for ts,sgn,v in history if ts<=t and trend==sgn][-21:]
    delta=max(-.05,min(.05,statistics.median(train))) if len(train)>=7 else 0.
    actual=round(float(y[t+m(120)]-y[t]),6)
    if t.year==2026:
        rows.append(dict(day=str(t.date()),trend=trend,n=len(train),guess=delta,actual=actual))
    else:prior+=1
    history.append((t+m(120),trend,actual))
def score(changed):
    r=[i for i in rows if i['actual'] or not changed]
    if not r:return dict(n=0)
    return dict(n=len(r),mae=round(statistics.mean(abs(i['actual']-i['guess']) for i in r),6),
                persistence=round(statistics.mean(abs(i['actual']) for i in r),6))
print(json.dumps(dict(history=prior,all=score(False),changed=score(True),rows=rows),indent=2))
