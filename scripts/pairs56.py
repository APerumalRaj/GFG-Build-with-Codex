"""Compare the original calculations with a second implementation, prediction by prediction."""
from collections import defaultdict
from contextlib import redirect_stdout
from datetime import date
from hashlib import sha256
from io import StringIO
from pathlib import Path
from random import Random
import json
import math
import sys
from scripts import local56, reference56


def bounds(cases, start):
    # Independent calculation from dated, paired absolute errors.
    origin = date.fromisoformat(start)
    weeks = defaultdict(list)
    for _, stamp, y, preds, _ in cases:
        index = (date.fromisoformat(stamp) - origin).days // 7
        losses = [abs(y - p) for p in preds]
        weeks[index].append([losses[a] - losses[b] for a, b in [(0, 4), (3, 4), (0, 3), (1, 3)]])
    rng = Random(5613)
    chunks = sorted(weeks)
    samples = [[] for _ in range(4)]
    for _ in range(4000):
        selected = [row for k in rng.choices(chunks, k=len(chunks)) for row in weeks[k]]
        for col, sample in zip(zip(*selected), samples):
            sample.append(sum(col) / len(col))
    return [[data[99], data[3899]] for data in map(sorted, samples)]


def verify(folder):
    pins = local56.checked(folder)
    _, weather = local56.sources(folder, pins)
    obs = local56.gauges(folder)
    independent = reference56.verify(folder)
    count = 0
    for variant, alternate in [('morning', False), ('alternate', True)]:
        with redirect_stdout(StringIO()):
            results, issued = local56.replay(weather, obs, alternate)
        rows = {(row['site'], row['day']): row for row in issued}
        assert len(rows) == len(issued)
        for block in results:
            cases = [r for r in independent[variant] if block['start'] <= r[1] <= block['end']]
            assert len(cases) == block['total']['scores'][0]['n']
            digest = sha256()
            for site, day, y, forecasts, updated in cases:
                r = rows.pop((site, day))
                assert r['y'] == y and (r['n'] >= 7) == updated
                assert len(r['p']) == len(forecasts) == 6
                for first, second in zip(r['p'], forecasts):
                    assert abs(first - second) <= 1e-9 and (first >= 25) == (second >= 25)
                    count += 1
                digest.update((json.dumps(r, sort_keys=True, allow_nan=False) + '\n').encode())
            actual = bounds(cases, block['start'])
            expected = block['ci']['bounds']
            assert len(expected) == len(actual) == 4
            for lohi, pair in zip(actual, expected):
                assert all(math.isclose(a, b, abs_tol=1e-9, rel_tol=0) for a, b in zip(lohi, pair))
            print(variant, block['block'], len(cases), 'site-days and four paired intervals matched.',
                  'Prediction record SHA-256', digest.hexdigest())
        assert all(day < results[0]['start'] for _, day in rows)
    print(count, 'forecast values across both windows, including the zero control. No additional test days.')


if __name__ == '__main__':
    if not __debug__:
        sys.exit('Do not disable assertions')
    verify(Path(sys.argv[1]))
