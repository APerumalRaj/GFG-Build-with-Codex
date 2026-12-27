"""Create pop.json from three JRC GHS-POP 3″ population grids, © EU, CC BY 4.0.

Python 3 with NumPy. Run 'python prepare_population.py pop.json' for this pilot.
Each frozen byte range selects a DEFLATE-compressed block of the WGS84 COG
at tile x=609, y=178. Offsets/sizes come from the 324/325 BigTIFF tags.
The northwest corners and pixel sizes come from the 33922/33550 tags.
Fail closed on mismatches. If files are revised, review their metadata anew.
"""
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import Request, urlopen
import zlib

import numpy as np

BASE = "https://jrc-ghsl.s3.eu-central-1.amazonaws.com/ghs-pop/r2023a/4326/3asec"
BOUNDS = [80.208, 12.882, 80.244, 12.916]
NX, NY = 64, 62
OLDER = (79.83958303950052, 13.145416816663413, 0.0008333333300326821, 0.0008333333299795073)
NEWER = (79.83958303950371, 13.145416816663712, 0.0008333333300326924, 0.000833333329979504)
TILES = {
    2015: (9276311642, 890286, "9aed7f2baab62d09f533300f547757012d826141226849c86f1c1fbec66224dd", OLDER),
    2020: (9514250335, 918350, "f6494d05f31f580106210f01f7fffa362bd7d00d4b4515e23331d4eaae458d2e", OLDER),
    2025: (9684310148, 947313, "1dc795847683f728f0dc7318130be82a0ad512ba461888233723cf13359d2a54", NEWER),
}


def fetch(year):
    pos, size, digest, _ = TILES[year]
    last = pos + size - 1
    url = f"{BASE}/{year}/GHS_POP_E{year}_GLOBE_R2023A_4326_3ss_V1_0.tif"
    req = Request(url, headers={"Range": f"bytes={pos}-{last}", "User-Agent": "CrisisRoute population preparation"})
    with urlopen(req, timeout=60) as response:
        if response.status != 206 or not response.headers.get("Content-Range", "").startswith(f"bytes {pos}-{last}/"):
            raise ValueError(f"Missing partial content for {year}")
        data = response.read(size + 1)
    if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected population source block for {year}")
    return np.frombuffer(zlib.decompress(data), dtype="<f8").reshape(512, 512)


def weights(target, source):
    """Fraction of each source interval that intersects each target interval."""
    low = np.maximum(target[:-1, None], source[None, :-1])
    high = np.minimum(target[1:, None], source[None, 1:])
    return np.maximum(0, high - low) / np.diff(source)[None, :]


def resample(z, transform):
    """Redistribute population counts by fractional pixel overlap in lon/lat."""
    left, bottom, right, top = BOUNDS
    w, n, sx, sy = transform
    if not (w <= left < right <= w + sx * z.shape[1] and n - sy * z.shape[0] <= bottom < top <= n):
        raise ValueError("Study area no longer inside the source tile")
    outx = np.linspace(left, right, NX+1)
    outy = np.linspace(-top, -bottom, NY+1)
    srcx = w + np.arange(z.shape[1]+1) * sx
    srcy = -n + np.arange(z.shape[0]+1) * sy
    cells = weights(outy, srcy) @ z @ weights(outx, srcx).T
    total = (weights(outy[[0, -1]], srcy) @ z @ weights(outx[[0, -1]], srcx).T).item()
    if not np.all(np.isfinite(cells)) or cells.min() < 0 or abs(cells.sum() - total) > 1e-5:
        raise ValueError("Population count or conservation error")
    return cells


if __name__ == "__main__":
    result = dict(bounds=BOUNDS, nx=NX, ny=NY)
    for year in TILES:
        counts = resample(fetch(year), TILES[year][-1])
        print(year, "estimated residents", round(counts.sum()))
        result[str(year)] = counts.ravel().round(4).tolist()
    Path(sys.argv[1] if len(sys.argv) > 1 else "pop.json").write_text(
        json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8"
    )
