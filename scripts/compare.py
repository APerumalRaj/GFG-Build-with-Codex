"""Read a saved prediction and a private directory of independent reference layers. Output only aggregates."""
import numpy as np,json,sys,shapely as sh,pyarrow.parquet as pq
from pathlib import Path
from shapely.geometry import shape,box
d=json.load(open(sys.argv[1]))
src=Path(sys.argv[2]);key=d['id'];W,S,E,N=80.208,12.882,80.244,12.916;nx,ny=64,62
x,y=np.meshgrid(np.arange(nx),np.arange(ny))
lons=W+(x.ravel()+.5)*(E-W)/nx;lats=N-(y.ravel()+.5)*(N-S)/ny
ok=np.array(d['water'])==0
cells=lambda xx,yy: np.floor((xx-W)/(E-W)*nx).astype(int)+nx*np.floor((N-yy)/(N-S)*ny).astype(int)
b=box(W,S,E,N)
if key in ('irs','nrsc'):
 a=pq.read_table(src/(key+'.parquet'))
 if key=='nrsc':assert set(a['pixelvalue'].to_pylist())=={1} or 'pixelvalue' in a.column_names
 geos=sh.from_wkb(a['geometry'].to_pylist()); mask=sh.intersects(geos,b)
 if key=='nrsc':mask&=np.array(a['pixelvalue'].to_pylist())==1
 obs=sh.intersects_xy(sh.union_all(sh.make_valid(geos[mask])),lons,lats)&ok
elif key=='sar':
 xx,yy,_=np.loadtxt(src/'dec2024.xyz').T
 keep=(xx>=W)&(xx<E)&(yy>S)&(yy<=N)
 obs=(np.bincount(cells(xx[keep],yy[keep]),minlength=len(ok))>=10)&ok
elif key=='street':
 streets={}
 for f in json.load(open(src/'streets17.geojson'))['features']:
  p=f['properties'];g=shape(f['geometry']).intersection(b)
  if p['is_flooded'] and not g.is_empty and g.length>0:streets.setdefault(p['osm_id'],[]).append(g)
 pts=[sh.union_all(a).interpolate(.5,normalized=True) for a in streets.values()]
 refs=cells(sh.get_x(pts),sh.get_y(pts))
elif key=='crowd':
 a=pq.read_table(src/'crowd.parquet');pts=sh.from_wkb(a['geometry'].to_pylist())
 pts=pts[sh.contains(b,pts)&np.array([str(x)[:10]=='2025-11-14' for x in a['imagetimestamp'].to_pylist()])]
 refs=cells(sh.get_x(pts),sh.get_y(pts))
pct=lambda a,b: round(100*float(a)/b,1) if b else None
def assess(field):
 score=np.array(d[field]); high=(score>=(50 if field=='baseline' else 55))&ok
 r=dict(flagged=int(high.sum()),landPercent=pct(high.sum(),ok.sum()))
 if key in ['street','crowd']:
  mask=high.reshape(ny,nx)
  near=lambda i:mask[max(0,i//nx-1):i//nx+2,max(0,i%nx-1):i%nx+2].any()
  r.update(n=len(refs),uniqueCells=len(set(refs)),waterMasked=int(sum(~ok[refs])),hits=int(sum(high[refs])),adjacent=int(sum(near(j) for j in refs)))
 else:
  ref=int(obs.sum());tp=int((high&obs).sum());union=int((high|obs).sum())
  idx=np.where(ok)[0]; cap=len(idx)//5
  top=idx[np.argsort(-score[idx],kind='stable')[:cap]]
  r.update(mapped=ref,matched=tp,missed=ref-tp,extra=int(high.sum())-tp,precision=pct(tp,high.sum()),recall=pct(tp,ref),iou=pct(tp,union),topFifthRecall=pct(obs[top].sum(),ref) if np.std(score[idx])>0 else None)
 return r
print(json.dumps(dict(case=key,nLand=int(ok.sum()),maxLoad=round(d['load'],2),baseline=assess('baseline'),candidate=assess('plan')),indent=2))
