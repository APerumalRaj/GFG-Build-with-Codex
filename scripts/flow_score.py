"""Compare saved priorities with newly reserved positive-only hotspot records."""
import pyarrow.parquet as pq, shapely as sh, json,sys
p=json.load(open(sys.argv[1]))
a=pq.read_table(sys.argv[2],columns=['geometry'])
g=sh.from_wkb(a['geometry'].to_pylist())
w,s,e,n=p['bounds']
gx=[a for a in g if a.intersects(sh.box(w,s,e,n))]
nx,ny=p['nx'],p['ny']
refs=[int((a.x-w)*nx/(e-w))+nx*int((n-a.y)*ny/(n-s)) for a in gx]
def score(k):
    near={j for j in range(nx*ny) if any(abs(i//nx-j//nx)<=1 and abs(i%nx-j%nx)<=1 for i in p[k])}
    return dict(hits=sum(i in p[k] for i in refs),nearHits=sum(i in near for i in refs),nearArea=len(near))
print(json.dumps(dict(records=len(refs),distinct=len(set(refs)),land=p['land'],budget=len(p['top']),routing=score('top'),low=score('low')),indent=2))
