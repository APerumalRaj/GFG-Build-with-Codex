"""Build standalone exercise layers from the local research files listed in data/SOURCES.md."""
import json, math, gzip, statistics, sys, hashlib
from pathlib import Path
import xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, box, shape
from shapely.ops import unary_union
import numpy as np

raw=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[1]/'data'/'south'
west,south,east,north=80.208,12.882,80.244,12.916
W,H,NX,NY=3905,3760,64,62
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
osm=ET.parse(raw/'osm.xml').getroot()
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

# 1 arcsecond grid. Median of local samples and mild neighbourhood smoothing.
from scipy.ndimage import uniform_filter,minimum_filter,maximum_filter,gaussian_filter,distance_transform_edt
from shapely.geometry import Point
hgt=np.frombuffer(gzip.open(raw/'srtm.hgt.gz','rb').read(),dtype='>i2').reshape(3601,3601)
elev=[]
for c in cells:
    x,y=c.centroid.coords[0]
    col=round((west+x/W*(east-west)-80)*3600);row=round((13-north+y/H*(north-south))*3600)
    patch=hgt[row-1:row+2,col-1:col+2].astype(float)
    assert -100<patch.min() and patch.max()<200
    elev.append(float(np.median(patch)))
a=np.array(elev).reshape(NY,NX)
z=(a+uniform_filter(a,size=3,mode='nearest'))/2
standing=unary_union([Polygon(np.array(p).reshape(-1,2)).buffer(0) for p in water])
wet=np.array([int(standing.contains(c.centroid)) for c in cells]).reshape(NY,NX)
def ls(f):return np.round(f.ravel(),3).tolist()
save('terrain.json',dict(z=ls(z),local=ls(gaussian_filter(z,4)),basin=ls(gaussian_filter(z,10)),water=ls(wet),distance=ls(distance_transform_edt(1-wet)*60)))
print('nodes',len(points),'ways',len(roads),'segments',sum(len(r[3]) for r in roads),'footprints',len(buildings),'explicit residential',sum(b[0] for b in buildings),'standing',wet.sum(),'height quantiles',np.round(np.quantile(z,[0,.1,.25,.5,.75,.9,1]),2))
rain={}
for yy,day in [('05','2005-10-27'),('15','2015-12-02'),('17','2017-11-03'),('21','2021-11-11'),('23','2023-12-04'),('24','2024-11-30'),('25','2025-11-30')]:
    d=json.load(open(raw/('era'+yy+'.json')))
    assert d['hourly_units']['precipitation']=='mm' and d['utc_offset_seconds']==19800
    h=d['hourly']; idx=h['time'].index(day+'T00:00')
    mm=h['precipitation']
    assert all(v is not None and 0<=v<500 for v in mm)
    rain[day]=dict(first=h['time'][0][:10],values=mm)
    print(day,'preceding 48h',round(sum(mm[idx-48:idx]),1),'day',round(sum(mm[idx:idx+24]),1))
save('storms.json',rain)
