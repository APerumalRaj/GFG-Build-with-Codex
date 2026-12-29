"""Optional public download or local check. No service access and no automatic source replacement."""
from pathlib import Path
import json
import sys
from time import sleep
from urllib.request import urlopen
from . import rapid55 as r, november55 as n, forecast55 as w


def validate(folder):
    if r.source_ids(folder) != json.loads(r.PIN.read_bytes()):
        raise ValueError('First test page mismatch')
    if n.read(folder)[2] != json.loads(n.PINS.read_bytes()):
        raise ValueError('Follow-up page mismatch')
    if w.read(folder)[2] != json.loads(w.PINS.read_bytes()):
        raise ValueError('Forecast inputs changed')
    if r.digest((folder/'reservoirs.zip').read_bytes()) != r.ZIP:
        raise ValueError('Training archive mismatch')
    print('Public input identities match, including all 118 dated reports.')


def download(folder):
    def get(url, name):
        p = folder/name
        if p.exists():
            return
        sleep(1)
        with urlopen(url, timeout=35) as f:
            data = f.read(3_000_000)
        if len(data) >= 3_000_000:
            raise ValueError('Unexpected response length')
        with p.open('xb') as out:
            out.write(data)
        print('Saved', name)

    get(json.loads(r.PIN.read_text())['url'], 'reservoirs.zip')
    get(w.URL, 'forecast55.json')
    for d in sorted(set(r.official_days()+n.days()+w.days())):
        get('https://cmwssb.tn.gov.in/lake-level?date=' + d.strftime('%d-%m-%Y'), f'{d}.html')


if __name__ == '__main__':
    if len(sys.argv) != 2 and not (len(sys.argv)==3 and sys.argv[2]=='--fetch'):
        sys.exit('python3 -m scripts.inputs55 RAW [--fetch]')
    path = Path(sys.argv[1]).resolve()
    if path.is_relative_to(Path.cwd().resolve()):
        sys.exit('Use a private directory outside the checkout')
    if len(sys.argv)==3:
        path.mkdir(exist_ok=True, parents=True)
        download(path)
    validate(path)
