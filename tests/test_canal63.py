from datetime import date, datetime, timedelta
import unittest
from scripts import canal63 as c


class Canal63(unittest.TestCase):
    def setUp(self):
        self.day = date(2025, 11, 9)
        self.issue = datetime(2025, 11, 9, 11)
        self.a = {self.issue + timedelta(hours=h): [v] for h, v in
                  [(-24, 7.), (-1, 9.), (0, 10.), (1, 50.), (2, 11.)]}
        self.g = {self.day - timedelta(days=d): [v] for d, v in [(2, 0.), (1, 21.), (0, 17.)]}

    def test_issue_clock_and_leakage(self):
        x, y = c.row(self.day, self.a, self.g)
        self.assertEqual(x, (10., 1., 3., 0.))
        self.assertEqual(y, 1.)
        self.a[self.issue + timedelta(hours=2)] = [22.]
        self.assertEqual(c.row(self.day, self.a, self.g), (x, 12.))

    def test_missing_duplicate_and_sentinels(self):
        for bad in [[], [1., 1.], [float('nan')], [-999.], [None]]:
            with self.subTest(bad=bad):
                self.assertIsNone(c.row(self.day, {**self.a, self.issue: bad}, self.g))
                self.assertIsNone(c.row(self.day, self.a, {self.day - timedelta(days=2): bad}))
        self.assertIsNone(c.row(self.day, self.a, {self.day - timedelta(days=2): [-1.]}))

    def test_clock_gap_counts(self):
        rows = c.split(self.a, self.g)
        self.assertEqual([v['days'] for v in rows.values()], [47, 57, 110])
        self.assertEqual([len(v['rows']) for v in rows.values()], [0, 1, 0])
        with self.assertRaises(ValueError):
            c.study(rows)

    def test_no_denominator_is_not_zero_error(self):
        self.assertIsNone(c.metrics([], lambda x: 0)['mae'])
        m = c.metrics([((1.,)*4, 1.), ((2.,)*4, 0.), ((3.,)*4, -2.)], lambda x: 0)
        self.assertEqual((m['mae'], m['rises'], m['missed']), (1., 1, 1))

    def test_gate(self):
        self.assertTrue(c.passes(1., .9, 3, 2))
        self.assertFalse(c.passes(0., 0., 0, 0))
        self.assertFalse(c.passes(1., .81, 2, 3))
        self.assertFalse(c.passes(1., .901, 1, 1))

    def test_clocks_never_substitute(self):
        self.a.pop(self.issue+2*c.HOUR)
        self.assertIsNone(c.row(self.day, self.a, self.g))
        self.assertEqual(c.row(self.day, self.a, self.g, 1)[1], 40.)
        with self.assertRaises(ValueError):
            c.row(self.day, self.a, self.g, 3)
        data = c.experiment(c.split(self.a, self.g))
        self.assertEqual((data['blocks'],data['gate']), ({}, 'insufficient'))

    def test_published_hold_is_consistent(self):
        import json
        from pathlib import Path
        record = json.loads((Path(__file__).resolve().parents[1]/'src/flow/canal63.json').read_bytes())
        self.assertEqual(record['primary']['blocks'], {})
        for key in ('primary', 'noon'):
            self.assertEqual(record[key]['status'], 'research hold')
            for counts in record[key]['counts'].values():
                self.assertEqual(counts['excluded']+counts['matched'],counts['planned'])
        for name in ('A','B'):
            group = record['noon']['blocks'][name]
            self.assertEqual(group['all']['ridge']['n'],record['noon']['counts'][name]['matched'])
            for variant, metric in group['all'].items():
                self.assertEqual(metric['n'], group['all']['persistence']['n'])
                for key in ('n','missed','rises','falseRise'):
                    self.assertEqual(metric[key],sum(group[s][variant][key] for s in ['priorWet','priorZero']))
            p,r = group['all']['persistence'],group['all']['ridge']
            self.assertEqual(c.passes(p['mae'],r['mae'],p['missed'],r['missed']),group['passed'])

    def test_follow_up_does_not_override_gate_or_hold(self):
        import json
        from pathlib import Path
        study = json.loads((Path(__file__).resolve().parents[1]/'src/flow/canal63.json').read_bytes())['noon']
        self.assertEqual((study['gate'],study['status']),('pass','research hold'))
        for k, b in study['blocks'].items():
            self.assertLess(b['postHocZeroMae'], b['all']['ridge']['mae'])
            self.assertNotIn('postHocZeroMae', b['all'])
