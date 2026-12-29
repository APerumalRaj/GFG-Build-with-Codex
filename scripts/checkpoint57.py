"""One public airport research receipt, separate from all books and earlier studies."""
import csv
from datetime import datetime, timezone, timedelta, date, time
import json
from pathlib import Path
import sys
from urllib.request import urlopen
from scripts import clock57 as c

HASH='069cabe462ca297fb6bebfee9e8f6286b3057b26b3faa5b7751e76ed045b77d9'
IST=timezone(timedelta(hours=5,minutes=30))


def after(target):
    return datetime.combine(target+c.DAY,time(),IST).astimezone(c.UTC)


def build(raw,target,stamp):
    model=(c.FOLDER/'fit57.json').read_bytes()
    c.require(c.sha(model)==HASH,'Unexpected fit')
    fitted=json.loads(model)['models']
    start,end=c.bounds(target)
    dates=[target-k*c.DAY for k in (2,3)]
    c.require(len(raw)==2 and datetime.combine(dates[0],time(12),c.UTC)<=stamp<start,'Outside issue window')
    a,b=[c.forecast(json.loads(s),d,target) for s,d in zip(raw,dates)]
    p=c.predict(a,b,fitted)[-1]
    c.require(p is not None,'Model not available')
    return dict(station=c.STATION,model=HASH,received=stamp.isoformat(),target=str(target),
                start=start.isoformat(),end=end.isoformat(),scoreAfter=after(target).isoformat(),
                inputs=[dict(url=c.url(d),digest=c.normalized(s)) for s,d in zip(raw,dates)],
                recent=a[0],older=b[0],recentPeak=a[1],probability=p,flag=p>=.20,
                purpose='Research only. Airport bulletin signal. No street or emergency inference.')


def settle(receipt,raw,rows,now):
    day=date.fromisoformat(receipt['target'])
    c.require(now>=after(day),'Day still open')
    c.require(build(raw,day,datetime.fromisoformat(receipt['received']))==receipt,'Receipt mismatch')
    reading=c.reports(rows).get(day)
    c.require(reading is not None and reading[1]!='flag3','No eligible uncontested report')
    event=int(reading[0]>=25)
    return dict(target=str(day),receipt=c.digest(receipt),checked=now.isoformat(),observedCode=event,
        source=reading[1],brier=(event-receipt['probability'])**2,match=receipt['flag']==event)


def save(file,obj):
    # A missing or partial file must never silently be replaced by a later issue.
    with file.open('x') as f:
        json.dump(obj,f,indent=2,allow_nan=False)
        f.write('\n')


def read(url,limit):
    with urlopen(url,timeout=35) as r:
        c.require(r.status==200 and r.geturl()==url,'Unexpected source response')
        data=r.read(limit)
    c.require(len(data)<limit,'Unexpected size')
    return data


def main():
    if len(sys.argv)!=3 or sys.argv[1] not in ('issue','check'):
        sys.exit('Use issue or check with an external private directory.')
    folder=Path(sys.argv[2]).resolve()
    c.require(not folder.is_relative_to(Path.cwd().resolve()),'Keep receipt outside source')
    path=folder/'airport57.json'
    output=folder/'result57.json'
    now=datetime.now(c.UTC)
    if sys.argv[1]=='issue':
        folder.mkdir(parents=True,exist_ok=True)
        c.require(not path.exists() and not output.exists(),'Existing record preserved')
        d=now.date()+(2 if now.hour>=12 else 1)*c.DAY
        c.require(now<c.bounds(d)[0],'No eligible run before target start')
    else:
        receipt=json.loads(path.read_bytes())
        d=date.fromisoformat(receipt['target'])
        c.require(now>=after(d) and not output.exists(),'Day still open or result already exists')
    raw=[read(c.url(d-k*c.DAY),100000) for k in (2,3)]
    if sys.argv[1]=='issue':
        rec=build(raw,d,datetime.now(c.UTC))
        c.require(datetime.now(c.UTC)<c.bounds(d)[0],'Late receipt')
        save(path,rec)
        c.require(json.loads(path.read_bytes())==rec,'Readback failed')
        print('Research receipt only',d,rec['received'],c.digest(rec),'pending until',after(d))
    else:
        url=c.OBS_URL.replace('/2024/',f'/{d.year}/')
        obs=read(url,25000000)
        result=settle(receipt,raw,csv.DictReader(obs.decode().splitlines()),datetime.now(c.UTC))
        result.update(url=url,observationFileHash=c.sha(obs))
        save(output,result)
        c.require(json.loads(output.read_bytes())==result,'Readback failed')
        print('Checked one report',d,c.digest(result))


if __name__=='__main__':
    try:
        main()
    except (OSError,ValueError,KeyError,TypeError) as e:
        sys.exit('Abstain. '+type(e).__name__+(' · '+str(e) if type(e) is ValueError else ''))
