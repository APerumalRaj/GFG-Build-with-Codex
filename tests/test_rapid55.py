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
