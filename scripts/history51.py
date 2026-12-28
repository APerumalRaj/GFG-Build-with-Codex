"""Prepare the fixed CR-08 history, or fetch public sources into a separate directory.
Requires Python, pandas and pyarrow. See docs/V51-PROTOCOL.md before any new evaluation.
"""
import argparse
import csv
import hashlib
import json
import math
import re
import time
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
HOUR = timedelta(hours=1)
NAMES = {"g": "gfs_global", "e": "ecmwf_ifs025"}
RUNS = ["2026-10-20", "2026-10-22", "2026-11-01"]
STATIONS = {
    "Madley": "Zone_10_Madley_Subway",
    "Rangarajapuram": "Zone_10_Rangarajapuram_Subway",
    "Aranganathan": "Zone_13_Aranganathan_Subway",
    "Jones Road": "Zone_13_Jones_Road_Subway",
}
BASE = "https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions/resolve/e8db7c44ebb36aa4a7e04b20dc2935ae2253d0c6/data/"
SOURCES = {
    "iem2026.csv": "https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=VOMM&data=wxcodes&data=metar&year1=2026&month1=1&day1=1&year2=2026&month2=12&day2=16&tz=Etc%2FUTC&format=onlycomma&latlon=no&elev=no&missing=M&trace=T&direct=no&report_type=3&report_type=4",
    "awlr_waterlevel.parquet": BASE + "awlr_waterlevel.parquet",
}
for model in NAMES.values():
    SOURCES["lead-" + model + ".json"] = (
        "https://previous-runs-api.open-meteo.com/v1/forecast?latitude=12.98&longitude=80.22&start_date=2026-01-01&end_date=2026-12-15&hourly=precipitation_previous_day1&timezone=Asia%2FKolkata&models=" + model)
    for dt in RUNS:
        SOURCES[f"{dt}-{model}.json"] = (
            f"https://single-runs-api.open-meteo.com/v1/forecast?latitude=12.98&longitude=80.22&run={dt}T00:00&hourly=precipitation&models={model}")


SOURCES['iemVOCI.csv'] = SOURCES['iem2026.csv'].replace("VOMM","VOCI")
for model in NAMES.values():
    SOURCES[f"kochi-{model}.json"] = SOURCES[f"lead-{model}.json"].replace("12.98&longitude=80.22","10.152&longitude=76.392")


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def weather_file(path, mode, date, lat=12.98, lon=80.22):
    obj = json.loads(path.read_bytes())
    col = "precipitation_previous_day1" if mode == "lead" else "precipitation"
    hours = obj["hourly"]["time"]
    values = obj["hourly"][col]
    check(obj["utc_offset_seconds"] == (19800 if mode == "lead" else 0), "offset")
    check(obj["hourly_units"][col] == "mm", "units")
    check(abs(obj["latitude"]-lat) <= .16 and abs(obj["longitude"]-lon) <= .16, "location")
    check(len(hours) == len(values) and len(hours) >= (8376 if mode == "lead" else 56), "shape")
    for i, (label, amount) in enumerate(zip(hours, values)):
        check(datetime.fromisoformat(label) == datetime.fromisoformat(date) + HOUR*i, "invalid timestamps")
        if mode == 'lead' and type(amount) in (float,int) and math.isfinite(amount) and amount<0:
            values[i]=None
            continue
        check(amount is None or (type(amount) in (float, int) and math.isfinite(amount) and amount >= 0), "rain value")
    return dict(zip(hours, values)) if mode == "lead" else values[8:56]


def read_report(raw, code, when, station="VOMM"):
    # Forecast trends such as TEMPO ... RA never count as current rain.
    tokens = re.split(r"\b(?:NOSIG|BECMG|TEMPO|RMK|PROB30|PROB40)\b", raw)[0].split()
    if not tokens or tokens[0] != station or when.strftime("%d%H%MZ") not in tokens[:3]:
        return None
    if "NIL" in tokens or "///" in tokens or not any(re.fullmatch(r'Q\d{4}', t) for t in tokens):
        return None
    if not any(re.fullmatch(r'(?:\d{4}|CAVOK)', t) for t in tokens):
        return None

    def rain(items):
        return any(re.fullmatch(r'[+-]?(?:SH|TS|FZ)?(?:DZ)?RA(?:DZ|SN|GR|GS)?', s) for s in items)
    # IEM 'M' on a valid, complete report means no decoded present weather.
    now = rain(tokens)
    return int(now) if now == rain(code.split()) else None


def prepare_weather(raw,kochi=False):
    coords = (10.152,76.392) if kochi else (12.98,80.22)
    lead,station,csv_name = ("kochi","VOCI","iemVOCI.csv") if kochi else ("lead","VOMM","iem2026.csv")
    days = {k: weather_file(raw / f"{lead}-{m}.json", "lead", "2026-01-01",*coords) for k,m in NAMES.items()}
    archive = []
    for init in ([] if kochi else RUNS):
        event = {"init": init, "day": str((datetime.fromisoformat(init)+24*HOUR).date())}
        for k,m in NAMES.items():
            event[k] = weather_file(raw / f"{init}-{m}.json", "run", init)
            check(None not in event[k], "Incomplete forecast run")
        archive.append(event)
    obs = defaultdict(list)
    with (raw / csv_name).open(encoding="utf8") as file:
        for r in csv.DictReader(file):
            check(r["station"] == station, "station mismatch")
            utc = datetime.strptime(r["valid"], "%Y-%m-%d %H:%M")
            local = utc + timedelta(minutes=330)
            if local.minute in (0,30):
                obs[local].append(read_report(r["metar"], r["wxcodes"], utc, station))
    rows,excluded = [],[]
    start = datetime(2026,1,2)
    while start < datetime(2026,12,15):
        record = {"start": start.isoformat(timespec='minutes')}
        reports = [obs[start + i*HOUR/2] for i in range(12)]
        record["y"] = int(any(r[0] for r in reports)) if all(len(r)==1 and r[0] is not None for r in reports) else None
        for k, forecast in days.items():
            rain = [forecast[(start+HOUR*i).isoformat(timespec='minutes')] for i in range(1,7)]
            if None in rain:
                excluded.append(record["start"])
                break
            record[k] = round(sum(rain), 5)
        else:
            rows.append(record)
        start += HOUR*6
    print("Six-hour window count",len(rows),"unknown",sum(x['y'] is None for x in rows))
    return dict(windows=rows, runs=archive,invalidForecast=excluded)


def fit(pairs):
    coefficient = 0.
    norm = 0.
    for x,y in pairs:
        norm += x*x
        # Online least squares update using the newly observed residual.
        if norm:
            coefficient += x*(y-coefficient*x)/norm
    return min(1.,max(-1.,coefficient)) if len(pairs)>=7 else 0.


def water_score(pairs, coefficient):
    def metrics(rows):
        return dict(n=len(rows), unchanged=round(mean(abs(y) for _,y in rows),7) if rows else None,
                    learned=round(mean(abs(y-coefficient*x) for x,y in rows),7) if rows else None,
                    worse=sum(abs(y-coefficient*x)>abs(y)+1e-10 for x,y in rows),
                    better=sum(abs(y-coefficient*x)<abs(y)-1e-10 for x,y in rows))
    return dict(all=metrics(pairs), changed=metrics([(x,y) for x,y in pairs if y!=0]))


def prepare_water(raw):
    import pandas as pd
    frame = pd.read_parquet(raw / "awlr_waterlevel.parquet",columns=['awlrid','combined_datetime','waterlevel'])
    observations = frame[frame.awlrid.isin(STATIONS.values())].copy()
    observations["t"] = pd.to_datetime(observations.combined_datetime,utc=True).dt.tz_convert('Asia/Kolkata')
    result = []
    for name,key in STATIONS.items():
        d = observations[observations.awlrid==key].set_index('t').waterlevel
        d = d[~d.index.duplicated(keep=False)]
        by_period = {"fit":[], "june":[], "later":[]}
        for t in pd.date_range('2026-03-01 11:00','2026-08-17 11:00',tz='Asia/Kolkata'):
            vals = [d.get(t + pd.Timedelta(minutes=m)) for m in (-30,0,60)]
            if not all(pd.notna(x) and math.isfinite(x) and x not in (-9999,-999,-99,9999) for x in vals):
                continue
            a,b,c = map(float,vals)
            by_period['fit' if t.month<6 else 'june' if t.month==6 else 'later'].append((round(b-a,8),round(c-b,8)))
        coef = fit(by_period["fit"])
        result.append(dict(name=name,train=len(by_period['fit']),slope=round(coef,7),
                           june=water_score(by_period['june'],coef),later=water_score(by_period['later'],coef)))
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument("raw",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--fetch",action="store_true")
    args = parser.parse_args()
    if args.fetch:
        args.raw.mkdir(parents=True,exist_ok=True)
        for name,url in SOURCES.items():
            if not (args.raw/name).exists():
                with urllib.request.urlopen(url,timeout=60) as response:
                    (args.raw/name).write_bytes(response.read())
                time.sleep(1)
    for key in SOURCES:
        print(key,digest(args.raw/key))
    check(digest(args.raw / 'awlr_waterlevel.parquet')=='291db4de0b4ea34615b795da1c92e342d60ee4d194a6f39a9c5e2031867e9f3a','DSS archive changed')
    data = prepare_weather(args.raw)
    data["water"] = prepare_water(args.raw)
    other=prepare_weather(args.raw,True)
    data["kochi"]=other["windows"]
    data["invalidKochi"]=other["invalidForecast"]
    args.output.write_text(json.dumps(data,sort_keys=True,allow_nan=False,separators=(',',':'))+'\n')
    print("Result", digest(args.output))
