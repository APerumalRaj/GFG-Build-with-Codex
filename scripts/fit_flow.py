"""Forecast experiments. Use a previously reserved split exactly once. Read only public research inputs."""
import sys, json, math
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression, Ridge
raw=Path(sys.argv[1])
phase=sys.argv[2]
assert phase in ('develop','final')
dev=phase=='develop'
def daily(year,month):
    frames=[]
    for model in ('gfs_global','ecmwf_ifs025'):
        j=json.loads((raw/f'v4-{year}-{model}.json').read_text())
        col='precipitation_previous_day1'
        assert j['hourly_units'][col]=='mm' and j['utc_offset_seconds']==19800
        x=pd.Series(j['hourly'][col],index=pd.to_datetime(j['hourly']['time']),dtype=float)
        x=x[x.index.month.isin(month)]
        by=x.groupby(x.index.normalize())
        frames.append(pd.concat([by.sum(min_count=24),by.max()],axis=1))
    return pd.concat(frames,axis=1)
a=pd.read_parquet(raw/'srg_rain.parquet',columns=['srgid','date','rainfall'])
a=a[a.srgid=='CHNZ13SRG03'].copy()
a.index=pd.to_datetime(a.date.str[:10])
x=pd.concat([daily(2024,range(1,7)),daily(2025,range(1,5 if dev else 7))])
x.columns=['g','gmax','e','emax']
x['truth']=a.rainfall
cut='2025-03-01' if dev else '2025-05-01'
x=x[(x.min(axis=1)>=0)&x.notna().all(axis=1)]
tr=x[x.index<cut];te=x[x.index>=cut]
def features(z):
    return np.log1p(np.column_stack([z.g,z.e,z.gmax,z.emax,abs(z.g-z.e)]))
def outcome(z):return (z.truth>=5).astype(int).values
def rainmodel(train):
    reg=LogisticRegression(C=0.5,max_iter=1000).fit(features(train),outcome(train))
    return dict(intercept=float(reg.intercept_[0]),weights=reg.coef_[0].tolist())
def predict(z,model):
    return 1/(1+np.exp(-model['intercept']-features(z)@np.array(model['weights'])))
def rain_metrics(y,p):
    pred=p>=.25
    return dict(brier=round(float(np.average((p-y)**2)),5),hit=int(sum(pred&(y==1))),miss=int(sum(~pred&(y==1))),extra=int(sum(pred&(y==0))))
model=rainmodel(tr)
rain={'train':len(tr),'test':len(te),'first':str(te.index.min().date()),'last':str(te.index.max().date()),'positive':int(sum(outcome(te))),
      'base':rain_metrics(outcome(te),np.full(len(te),outcome(tr).mean())),
      'direct':rain_metrics(outcome(te),((te.g+te.e).values>=10).astype(float)),
      'ai':rain_metrics(outcome(te),predict(te,model)),'model':model}
a=pd.read_parquet(raw/'awlr_waterlevel.parquet',columns=['awlrid','combined_datetime','waterlevel'])
a=a[(a.awlrid=='Zone_14_Veerangal_Odai_Near_Puzhuthivakkam_MRTS') & a.waterlevel.notna()].copy()
a.index=pd.to_datetime(a.combined_datetime,utc=True).dt.tz_convert('Asia/Kolkata')
a=a.sort_index()
def stage(start,end):
    y=a.loc[start:end].waterlevel
    ix=y.index[(y.index.minute==30)&(y.index.hour%2==0)]
    return pd.DataFrame({step:y.reindex(ix+pd.Timedelta(minutes=step)).values for step in [-30,-15,0,120]},index=ix).dropna()
tr=stage('2025-09-01','2025-10-31' if dev else '2025-11-30')
te=stage('2025-11-01','2025-11-30') if dev else stage('2025-12-01','2025-12-31')
def sx(z):
    return np.column_stack([z[0],z[0]-z[-15],z[0]-z[-30]])
def stage_metrics(z,estimate):
    y=z[120].values; active=abs(y-z[0].values)>1e-6
    err=abs(estimate-y)
    return dict(mae=round(float(err.mean()),6),changes=int(active.sum()),changeMAE=round(float(err[active].mean()),6) if active.any() else None)
reg=Ridge(alpha=.01).fit(sx(tr),tr[120].values)
if not dev:
    # Correct changes only. Flat recent readings must retain their starting level.
    reg=Ridge(alpha=.1,fit_intercept=False).fit(sx(tr)[:,1:],tr[120].values-tr[0].values)
    reg.coef_=np.r_[1.,reg.coef_*0.5]
estimate=np.maximum(0,sx(te) @ reg.coef_ + reg.intercept_)
channel=dict(train=len(tr),test=len(te),base=stage_metrics(te,te[0].values),ai=stage_metrics(te,estimate),
             model=dict(intercept=float(reg.intercept_),weights=reg.coef_.tolist()))
print(json.dumps(dict(phase=phase,rain=rain,channel=channel),indent=2,allow_nan=False))
