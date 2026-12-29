import unittest
from datetime import date, timedelta
from decimal import Decimal as D
from scripts import rapid55 as r


class RapidStudy(unittest.TestCase):
    def setUp(self):
        self.t = date(2009, 3, 5)
        self.rows = {self.t - timedelta(i): [(D(100), D(i), D(4))] * 4 for i in range(5)}
        self.rows[self.t][0] = D('132.31'), None, D('4.5')

    def test_exact_boundary_and_no_target_weather(self):
        row = r.sample(self.rows, self.t, 0)
        self.assertTrue(row['event'] and row['onset'] and row['high'])
        self.assertFalse(row['severe'] or row['repeat'])
        self.assertEqual(row['rain'], 1)
        self.rows[self.t][0] = D('132.30'), D(300), D(50)
        alt = r.sample(self.rows, self.t, 0)
        self.assertFalse(alt['event'])
        self.assertEqual(row['x'], alt['x'])

    def test_zero_storage_skip_and_zero_rain_keep(self):
        self.rows[self.t - timedelta(3)][1] = D(90), D(0), None
        self.assertIsNotNone(r.sample(self.rows, self.t, 0))
        self.rows[self.t - timedelta(3)][1] = D(90), None, None
        self.assertIsNone(r.sample(self.rows, self.t, 0))
        self.rows[self.t - timedelta(3)][1] = D(90), D(0), None
        self.rows[self.t][0] = D(0), D(8), None
        self.assertIsNone(r.sample(self.rows, self.t, 0))

    def test_new_year_and_retired_dates(self):
        days = r.period('A')
        self.assertIn(date(2016, 2, 29), days)
        self.assertNotIn(date(2015, 11, 1), days)
        self.assertNotIn(date(2016, 1, 4), days)
        self.assertFalse(set(days) & set(r.period('B')))
        self.assertEqual(8, len(r.period('mandous')))

    def test_wrong_website_date(self):
        with self.assertRaises(ValueError):
            r.page('Lake Storage As On - 01/02/2009', self.t)

    def test_reject_negative_or_nonfinite(self):
        self.assertIsNone(r.measure('-'))
        for x in ('-1', 'NaN', 'Infinity'):
            with self.assertRaises(ValueError):
                r.measure(x)

    def test_missing_height_is_not_flat(self):
        self.rows[self.t][0] = D(220), None, None
        case = r.sample(self.rows, self.t, 0)
        self.assertTrue(case['severe'])
        self.assertIsNone(case['high'])
        self.assertIsNone(case['feet'])

    def test_calibration_cost_and_tie(self):
        self.assertEqual(r.pick([.1, .1, .1], [True, False, False]), .1)
        self.assertEqual(r.pick([.3, .4], [False, False]), 1.)
        self.assertEqual(r.pick([.1] * 6, [True] + [False] * 5), .1)

    def test_gate_and_missing_flow(self):
        from scripts.november55 import actions
        self.assertEqual(actions(True, 24.9, True, 20, 50), (True, False, False))
        self.assertEqual(actions(True, 25, False, 20, 50), (True, True, False))
        self.assertEqual(actions(False, 60, True, 80, 50), (False, False, False))
        self.assertEqual(actions(True, 0, True, None, 50), (True, True, True))
        self.assertEqual(actions(True, 0, True, 0, 0), (True, False, False))

    def test_unseen_dates_and_history(self):
        from scripts.november55 import days
        self.assertFalse(set(days()) & set(r.official_days()))
        a = r.sample(self.rows, self.t, 0)
        del self.rows[self.t]
        b = r.sample(self.rows, self.t, 0)
        self.assertNotIn('event', b)
        self.assertEqual(a['x'], b['x'])

    def test_consistent_advance_windows(self):
        from scripts import forecast55 as f
        self.assertFalse(set(f.days()) & set(r.official_days()))
        data = dict(latitude=13.1, longitude=80.1, timezone='Asia/Kolkata', utc_offset_seconds=19800,
                    hourly={'time': [(f.datetime(2026, 10, 31) + i*f.HOUR).isoformat(timespec='minutes')
                                     for i in range(51*24)]}, hourly_units={})
        for code in ['gfs_global', 'ecmwf_ifs025']:
            name = 'precipitation_previous_day2_' + code
            values = [0] * (51*24)
            values[8], values[9], values[32], values[33] = 60, 20, 6, 13
            data['hourly'][name] = values
            data['hourly_units'][name] = 'mm'
        self.assertEqual(f.guidance(data)[f.BEGIN], 26)
        self.assertEqual(f.guidance(data)[f.BEGIN+r.DAY], 13)
        values[9] = None
        self.assertNotIn(f.BEGIN, f.guidance(data))
        data['hourly_units'][name] = 'cm'
        with self.assertRaises(ValueError):
            f.guidance(data)
        data['hourly_units'][name] = 'mm'
        data['hourly']['time'][1] = data['hourly']['time'][2]
        with self.assertRaises(ValueError):
            f.guidance(data)

    def test_one_receipt_timing_integrity_and_missing(self):
        import json
        import tempfile
        from pathlib import Path
        from unittest.mock import patch
        from scripts import checkpoint55 as c
        stamp = c.datetime(2026, 8, 31, 23, 15, tzinfo=c.IST)
        with tempfile.TemporaryDirectory() as tmp, patch.object(r, 'official') as read:
            folder = Path(tmp)
            read.return_value = [(D(100), D(20), D(10))] * 4
            card = c.build(folder, stamp)
            self.assertEqual(card['target'], '2026-09-01')
            self.assertTrue(all(x.args[1] <= stamp.date() for x in read.call_args_list))
            path = folder/'sample'
            path.write_text(json.dumps(card))
            digest = r.digest(path.read_bytes())
            with self.assertRaisesRegex(ValueError, 'after'):
                c.settle(folder, stamp + timedelta(1), path, digest)
            with self.assertRaisesRegex(ValueError, 'mismatch'):
                c.settle(folder, stamp + timedelta(2), path, 'invalid')
            actual = [(D(133), D(0), D(11)), (None, D(0), None)] * 2
            prev = read.return_value
            read.side_effect = lambda folder, d, lock: actual if d.isoformat() == card['target'] else prev
            verdict = c.settle(folder, stamp+timedelta(2), path, digest)
            self.assertTrue(verdict['results'][0]['event'])
            self.assertIsNone(verdict['results'][1])
            read.side_effect = lambda folder, d, lock: [(D(90), D(20), D(10))] * 4
            with self.assertRaisesRegex(ValueError, 'input changed'):
                c.settle(folder, stamp + timedelta(2), path, digest)
