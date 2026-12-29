"""Reconcile eligible V5 reaches against the full as-drawn GCC-derived source."""
from collections import defaultdict
from functools import lru_cache
import json
import hashlib
from pathlib import Path
import sys

SHA = {'nodes':'325be7788c852bf8654c5747a4acd833efe2fe930c66947eff6685de69644042',
       'conduits':'135ef196e7ca8fd26e2a633a0d01c0a356808d8552cf6f77e2ff4c176aef34dc'}


def read(path,kind):
    raw=(path/('swd_'+kind+'_as_drawn.geojson')).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SHA[kind]:
        raise ValueError('Survey identity differs')
    return [x['properties'] for x in json.loads(raw)['features']]


def audit(folder):
    node_rows=read(folder,'nodes')
    nodes={n['uid']:n for n in node_rows}
    if len(nodes)!=len(node_rows):
        raise ValueError('Duplicate node')
    graph=defaultdict(list)
    source={}
    for l in read(folder,'conduits'):
        u,v=l['from_uid'],l['to_uid']
        if u not in nodes or v not in nodes or nodes[u]['is_outlet'] or l['dir_src']!='invert' or l['flags']:
            continue
        if not all(l[k] and l[k]>0 for k in ('width_m','depth_m','length_m','slope')):
            continue
        if l['ds_invert'] is None or l['us_invert'] is None or l['us_invert']<=l['ds_invert']:
            continue
        name=l['cond_id']
        if name in source or name!=u+'->'+v:
            raise ValueError('Non-unique edge')
        source[name]=l
        graph[u].append(v)
    @lru_cache(None)
    def reachable(u):
        if nodes[u]['is_outlet']:
            return {u}
        return set().union(*(reachable(v) for v in graph[u]))
    old=json.loads(Path('data/flow/survey.json').read_bytes())
    lengths=json.loads(Path('data/flow/network.json').read_bytes())['lengths']
    exits={x['name'] for x in old['out']}
    paths={}
    endpoints=set()
    count=0
    for l in old['links']:
        if not l['ok']:
            continue
        name=l['name']
        u,v=name.split('->')
        if u in exits:
            continue
        raw=source[name]
        if [l['width'],l['depth'],l['slope'],lengths[name]] != [raw[k] for k in ('width_m','depth_m','slope','length_m')]:
            raise ValueError('Geometry mismatch')
        if bool(nodes[v]['is_outlet'])!=(v in exits):
            raise ValueError('Outlet mismatch')
        if reachable(v):
            paths[name]=sorted(reachable(v))
        count+=1
        endpoints.update([u,v])
    refs={}
    for k in sorted(endpoints):
        n=nodes[k]
        ok=(not n['flags'] and n['road_edge'] is not None and n['invert'] is not None
            and n['road_edge']>=n['invert'])
        refs[k]=dict(road=n['road_edge'] if ok else None,bed=n['invert'] if ok else None,
                     identified=n['locator']=='id' and n['conf']==1)
    return dict(paths=paths,count=count,refs=refs)


if __name__=='__main__':
    target=Path(sys.argv[2])
    data=audit(Path(sys.argv[1]))
    print(data['count'],'eligible reaches checked against full sheets,',len(data['refs']),'distinct junctions')
    print('Documented paths',data['paths'])
    print('Complete elevations',sum(a['road'] is not None for a in data['refs'].values()))
    with target.open('x') as out:
        json.dump(data,out,indent=2,allow_nan=False)
        out.write('\n')
