"""Prepare fixed Velachery layers. Arguments are survey directory and optional local population tile."""
import sys,json,math,hashlib,zlib
from pathlib import Path
from shapely.geometry import box,Point,shape,Polygon
from shapely.ops import unary_union
import numpy as np
import prepare_population as pop
root=Path(__file__).resolve().parents[1]/'data'
d=Path(sys.argv[1]); geo=json.loads((root/'map.json').read_text())
W,H,nx,ny=[geo[k] for k in ['W','H','nx','ny']]
w,s,e,n=geo['bounds']; bounds=box(w,s,e,n)
dx=W/nx;dy=H/ny
def xy(coord):
    lon,lat=coord[:2]
    return [round((lon-w)*W/(e-w),1),round((n-lat)*H/(n-s),1)]
def cell(p):
    return max(0,min(nx-1,int(p[0]/dx)))+nx*max(0,min(ny-1,int(p[1]/dy)))
def read(kind):
    p=d/f'swd_{kind}_as_drawn.geojson'
    print(kind,hashlib.sha256(p.read_bytes()).hexdigest())
    return [f for f in json.loads(p.read_bytes())['features'] if bounds.intersects(shape(f['geometry']))]
nodes={f['properties']['uid']:(xy(f['geometry']['coordinates']),f['properties']) for f in read('nodes')}
links=[]
for f in read('conduits'):
    a=f['properties'];line=list(map(xy,f['geometry']['coordinates']))
    u,v=a['from_uid'],a['to_uid']
    ok=bool(u in nodes and v in nodes and a['dir_src']=='invert' and not a['flags'] and a['slope'] and a['slope']>0 and a['width_m'] and a['depth_m'] and a['ds_invert'] is not None and a['us_invert'] is not None)
    # Screening capacity at assumed open rectangular full depth. Verify before field use.
    q=0.
    if ok:
        width,depth=a['width_m'],a['depth_m']
        area=width*depth
        q=area*(area/(width+2*depth))**(2/3)*math.sqrt(a['slope'])/.016
    links.append(dict(name=a['cond_id'],path=line,ok=ok,a=cell(nodes[u][0]) if u in nodes else -1,b=cell(nodes[v][0]) if v in nodes else -1,
        width=a['width_m'],depth=a['depth_m'],slope=a['slope'],q=round(q,4),flag=a['flags'] or a['dir_src']))
out=[dict(name=k,p=p,cell=cell(p)) for k,(p,a) in nodes.items() if a['is_outlet']==1]
pop.BOUNDS=geo['bounds'];pop.NX=nx;pop.NY=ny
if len(sys.argv)>2:
    raw=Path(sys.argv[2]).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==pop.TILES[2025][2]
    z=np.frombuffer(zlib.decompress(raw),dtype='<f8').reshape(512,512)
else:z=pop.fetch(2025)
people=pop.resample(z,pop.TILES[2025][-1]).ravel().round(4)
water=unary_union([Polygon(np.array(a).reshape(-1,2)).buffer(0) for a in geo['water']])
wet=[int(water.contains(Point((i%nx+.5)*dx,(i//nx+.5)*dy))) for i in range(nx*ny)]
paved=np.zeros(nx*ny)
for _,cells,poly in geo['buildings']:
    if cells:paved[cells]+=Polygon(np.array(poly).reshape(-1,2)).area/len(cells)
for _,kind,_,parts in geo['roads']:
    for a,b,cells in parts:
        if cells:paved[cells]+=math.dist(geo['points'][a],geo['points'][b])*[10,8,5,4][kind]/len(cells)
paved=np.clip(paved/(dx*dy),0,1).round(3)
print(len(links),'links',sum(q['ok'] for q in links),'accepted',len(out),'outlets',sum(wet),'water cells',round(people.sum()),'residents')
data=dict(links=links,out=out,wet=wet,pop=people.tolist(),paved=paved.tolist())
(root/'flow'/'survey.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
