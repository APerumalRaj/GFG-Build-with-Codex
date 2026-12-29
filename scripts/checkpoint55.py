"""One isolated, private scientific receipt. No scheduler, book, alerts or service client."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys
from . import rapid55 as r

IST = timezone(timedelta(hours=5, minutes=30))
FROZEN = 'd874a620d2975148c52028ab6fbd1bb81d3db08d956f5ecc1ab6519c73daf3e8'


def build(folder, stamp):
    if r.digest(r.FIT.read_bytes()) != FROZEN:
        raise ValueError('Check model lock')
    fit = json.loads(r.FIT.read_bytes())
    today = stamp.astimezone(IST).date()
    tomorrow = today + r.DAY
    pages = [today-i*r.DAY for i in range(4)]
    rows = {d: r.official(folder, d, None) for d in pages}
    forecasts = []
    for s in range(4):
        case = r.sample(rows, tomorrow, s)
        if case is None:
            forecasts.append(None)
            continue
        p = r.predict(fit, case)[5]
        forecasts.append(dict(site=r.NAMES[s], p=p, flag=p >= fit['cutoffs'][5], repeat=case['repeat']))
    if not any(forecasts):
        raise ValueError('No complete evidence today')
    return dict(note='Reservoir storage research only. No street, travel or safety guidance.',
                issued=stamp.isoformat(), target=str(tomorrow), fit=FROZEN, forecasts=forecasts,
                inputs={str(d): r.normal(rows[d]) for d in pages})


def settle(folder, stamp, previous, fingerprint):
    b = previous.read_bytes()
    if r.digest(b) != fingerprint:
        raise ValueError('Receipt mismatch')
    receipt = json.loads(b)
    issued = datetime.fromisoformat(receipt['issued'])
    if issued.tzinfo is None or receipt != build(folder, issued):
        raise ValueError('Model or input changed')
    day = r.date.fromisoformat(receipt['target'])
    if stamp.astimezone(IST).date() <= day:
        raise ValueError('Wait until after the target day')
    obs = r.official(folder, day, None)
    start = r.official(folder, day-r.DAY, None)
    results = []
    for s, f in enumerate(receipt['forecasts']):
        if not f or not obs[s][0]:
            results.append(None)
            continue
        event = 100 * (obs[s][0]-start[s][0]) >= r.CAP[s]
        results.append(dict(site=f['site'], event=event, correct=f['flag'] == event,
                            brier=(f['p']-event)**2, repeatBrier=(int(f['repeat'])-event)**2))
    return dict(note=receipt['note'], receipt=fingerprint, compared=stamp.isoformat(), results=results)


def main(args):
    if len(args) < 3 or (args[0], len(args)) not in [('issue', 3), ('settle', 5)]:
        sys.exit('python3 -m scripts.checkpoint55 issue|settle PAGE_FOLDER NEW_OUTPUT [PRIOR_RECEIPT SHA256]')
    cmd, raw, output, *reference = args
    folder, target = Path(raw).resolve(), Path(output).resolve()
    repo = Path.cwd().resolve()
    if target.is_relative_to(repo) or folder.is_relative_to(repo):
        sys.exit('Use private folders outside the checkout')
    now = datetime.now(IST)
    data = build(folder, now) if cmd == 'issue' else settle(folder, now, Path(reference[0]), reference[1])
    if datetime.now(IST).date() != now.date():
        sys.exit('Day changed. No receipt issued.')
    with target.open('x') as f:
        json.dump(data, f, allow_nan=False, indent=2)
    print(cmd, now.isoformat(), 'SHA-256', r.digest(target.read_bytes()))


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except (OSError, ValueError, ArithmeticError, KeyError) as e:
        sys.exit('No new verified receipt. ' + str(e))
