"""Build standalone exercise layers from the local research files listed in data/SOURCES.md."""
import json, math, gzip, statistics, sys, hashlib
from pathlib import Path
import xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, box, shape
from shapely.ops import unary_union
import numpy as np

raw=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[1]/'data'
west,south,east,north=80.2085,12.966,80.2335,12.990
W,H,NX,NY=2712,2655,45,44
extent=box(0,0,W,H)
def xy(lon,lat):
    return [round((float(lon)-west)/(east-west)*W,1),round((north-float(lat))/(north-south)*H,1)]
def tags(element):
    return {t.get('k'):t.get('v') for t in element.findall('tag')}
def flat(line):
    return [round(v,1) for p in line.coords for v in p[:2]]
def save(name,d):
    (dest/name).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
def parts(g,kind):
    if g.is_empty:return
    if g.geom_type==kind:yield g
    for member in getattr(g,'geoms',[]):yield from parts(member,kind)
cells=[box(x*W/NX,y*H/NY,(x+1)*W/NX,(y+1)*H/NY) for y in range(NY) for x in range(NX)]
def touched(g):
    l,t,r,b=g.bounds
    return [y*NX+x for y in range(max(0,int(t*NY/H)),min(NY,int(b*NY/H)+1))
            for x in range(max(0,int(l*NX/W)),min(NX,int(r*NX/W)+1)) if g.intersects(cells[y*NX+x])]
osm=ET.parse(raw/'osmA.xml').getroot()
pts={e.get('id'):xy(e.get('lon'),e.get('lat')) for e in osm.findall('node')}
points=[]; indexes={}
def node(key,p):
    if key not in indexes:
        indexes[key]=len(points)
        points.append([round(p[0],1),round(p[1],1)])
    return indexes[key]
water=[]; green=[]; rails=[]; buildings=[]; roads=[]; lines=[]
classes={'primary':0,'secondary':0,'primary_link':1,'tertiary':1,'tertiary_link':1,'residential':2,'living_street':2,'service':3,'unclassified':2}
for e in osm.findall('way'):
    t=tags(e)
    ids=[v.get('ref') for v in e.findall('nd')]
    path=[pts[i] for i in ids]
    if len(path)<2:continue
    if len(path)>=4 and ids[0]==ids[-1]:
        p=Polygon(path).buffer(0).intersection(extent)
        for poly in parts(p,'Polygon'):
            if t.get('building','no')!='no' and poly.area>=3:
                ishome=t['building'] in {'house','apartments','residential','detached','terrace','semidetached_house'}
                buildings.append([int(ishome),touched(poly),flat(poly.simplify(.6).exterior)])
            elif t.get('natural') in ('water','wetland') or t.get('water'):
                water.append(flat(poly.exterior))
            elif t.get('leisure') in ('park','garden','pitch','playground') or t.get('natural')=='wood' or t.get('landuse') in ('forest','grass','recreation_ground'):
                green.append(flat(poly.exterior))
    if t.get('railway') in ('rail','light_rail','subway'):
        rails.extend(flat(l) for l in parts(LineString(path).intersection(extent),'LineString'))
    if t.get('waterway') in ('canal','stream','river','drain'):
        lines.extend(flat(l) for l in parts(LineString(path).intersection(extent),'LineString'))
    kind=t.get('highway')
    if kind not in classes or t.get('area')=='yes' or t.get('service') in ('parking_aisle','driveway'):continue
    if any(t.get(k) in ('no','private','customers','permit','delivery') for k in ('access','vehicle','motor_vehicle','motorcar')):continue
    ow=t.get('oneway','yes' if t.get('junction')=='roundabout' else 'no')
    name=t.get('name:en') or t.get('name') or ''
    edges=[]
    for i,(a,b) in enumerate(zip(path,path[1:])):
        if a==b:continue
        seg=LineString([a,b]).intersection(extent)
        if seg.is_empty or seg.length<.25:continue
        p,q=seg.coords[0],seg.coords[-1]
        u=node(ids[i] if list(p)==a else (e.get('id'),i,0),p)
        v=node(ids[i+1] if list(q)==b else (e.get('id'),i,1),q)
        if ow=='-1':u,v=v,u
        edges.append([u,v,touched(seg)])
    if edges:roads.append([name,classes[kind],int(ow in ('1','yes','true','-1')),edges])
osmdata=dict(bounds=[west,south,east,north],W=W,H=H,nx=NX,ny=NY,points=points,roads=roads,water=water,green=green,rails=rails,streams=lines,buildings=buildings)
save('map.json',osmdata)

historic=[]
for f in json.loads((raw/'streets.geojson').read_text())['features']:
    if f['properties']['is_flooded'] is not True:continue
    for l in parts(shape(f['geometry']),'LineString'):
        for sub in parts(LineString([xy(*p) for p in l.coords]).intersection(extent),'LineString'):
            historic.append(sub)
evidence=unary_union(historic)
history=[int(evidence.distance(c.centroid)<=42) for c in cells]
save('history.json',dict(lines=[flat(l) for l in historic],near=history))

# Aggregate one-arcsecond terrain to approximately 60 m, smooth isolated surface noise.
hgt=np.frombuffer(gzip.open(raw/'srtm.hgt.gz','rb').read(),dtype='>i2').reshape(3601,3601)
elev=[]
for c in cells:
    x,y=c.centroid.coords[0]
    col=round((west+x/W*(east-west)-80)*3600);row=round((13-north+y/H*(north-south))*3600)
    patch=hgt[row-1:row+2,col-1:col+2].astype(float)
    assert -100<patch.min() and patch.max()<200
    elev.append(float(np.median(patch)))
def smooth(i):
    x,y=i%NX,i//NX
    vals=[elev[v*NX+u] for v in range(max(y-1,0),min(NY,y+2)) for u in range(max(x-1,0),min(NX,x+2))]
    return round((statistics.mean(vals)+elev[i])/2,2)
terrain=[smooth(i) for i in range(len(cells))]
save('terrain.json',terrain)
rain={}
for key,file,day in [('michaung','era23.json','2023-12-04'),('dec15','era15.json','2015-12-02')]:
    d=json.loads((raw/file).read_text())
    assert d['hourly_units']['precipitation']=='mm' and d['utc_offset_seconds']==19800
    hourly=d['hourly']
    series=[v for h,v in zip(hourly['time'],hourly['precipitation']) if h.startswith(day)]
    assert len(series)==24 and all(v is not None and 0<=v<500 for v in series)
    rain[key]=dict(date=day,mm=series)
save('rain.json',rain)
print('Map nodes',len(points),'way groups',len(roads),'segments',sum(len(r[3]) for r in roads))
print('Footprints',len(buildings),'residential tags',sum(b[0] for b in buildings),'water polygons',len(water),'green areas',len(green))
print('Historic clipped polylines',len(historic),'adjacent cells',sum(history),'terrain cells',len(terrain),'range',min(terrain),max(terrain))
print('Hourly series sums (mm)',{k:round(sum(s['mm']),1) for k,s in rain.items()})
for name in ['map.json','rain.json','history.json','terrain.json']:
    print(name,hashlib.sha256((dest/name).read_bytes()).hexdigest())
