"""Post-score spatial comparison only. Never substitutes another station."""
import math
from pathlib import Path
import sys
import json
import csv
from scripts import local58 as f


def compare(raw):
    f.retrieve(raw,json.loads(f.MANIFEST.read_bytes()))
    model=json.loads(f.FIT.read_bytes())['models'][0]
    with (raw/'TNmanual.csv').open(encoding='utf-8-sig',newline='') as stream:
        primary,other=f.gauges(csv.DictReader(stream))
    def logit(mm):
        return model['w'][0]+model['w'][1]*(math.log1p(mm)-model['mean'][0])/model['sd'][0]
    fc={}
    for d in f.DATES:
        r=raw/'forecasts'/(str(d-2*f.DAY)+'.json')
        fc[d]=f.c.forecast(json.loads(r.read_bytes()),d-2*f.DAY,d,f.STATIONS[0][-2:])[0]
    output=[]
    for start,n in f.BLOCKS:
        rows,_=f.cases(start,n,primary,fc,logit)
        def count(threshold,method):
            controls=[other.get(r['day']) for r in rows if r['mm']>=threshold and
                      (method is None or not r['flag'][method])]
            return {'days':len(controls),'paired':sum(y is not None for y in controls),
                    'also25':sum(y is not None and y>=25 for y in controls)}
        output.append([[count(t,m) for m in (None,3,4)] for t in (25,65)])
    return output


if __name__=='__main__':
    results=compare(Path(sys.argv[1]))
    for row in results:
        print(row)
    f.c.write(Path(sys.argv[2]),results)
