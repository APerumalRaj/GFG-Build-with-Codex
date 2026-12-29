from datetime import date, timedelta
import unittest
from scripts import local56 as m


class LocalRain(unittest.TestCase):
    def test_first_week_no_update(self):
        d = date(2025, 11, 10)
        cases = {d-timedelta(i):(28,2,26) for i in range(2,8)}
        self.assertEqual(m.weight(d, cases), (.5, 6))
        cases[d-timedelta(8)] = (28,2,26)
        self.assertAlmostEqual(m.weight(d,cases)[0], 27/30)

    def test_future_and_lag_cannot_change_forecast(self):
        d = date(2025, 12, 5)
        history = {d-timedelta(i):(30,10,25) for i in range(2,30)}
        old = m.weight(d,history)
        self.assertEqual(old[1],28)
        for delta in (-30,-1,0,1,2):
            history[d+timedelta(delta)] = (500,500,0)
        self.assertEqual(m.weight(d,history), old)

    def test_hourly_bounds(self):
        self.assertEqual(m.total([1]*24),24)
        self.assertEqual(m.total([0]*24),0)
        for v in [None,float('inf'),float('nan'),-0.01,'1',True]:
            self.assertIsNone(m.total([1]*23+[v]))
        self.assertIsNone(m.total([1]*23))

    def test_incomplete_or_duplicate_gauge(self):
        for values in [[None],[0,0],[1,2],[-1],[1001],[]]:
            self.assertIsNone(m.unique(values))
        self.assertEqual(m.unique([0]),0)
        self.assertEqual(m.unique([25.0]),25)

    def test_dates_and_window(self):
        series = list(range(48))
        self.assertEqual(m.slice24(series,1,False),list(range(9,33)))
        self.assertEqual(m.slice24(series,1,True),list(range(24,48)))
        self.assertEqual(sum((b-a+timedelta(1) for a,b in m.PERIODS.values()),timedelta()).days,126)

    def test_thresholds(self):
        s=m.metric([0,25,65,12], [25,25,24.9,0])
        self.assertEqual((s['hits'],s['miss'],s['false'],s['severeMiss']),(1,1,1,1))
        self.assertIsNone(m.metric([0],[0])['wetMAE'])
        self.assertIsNone(m.metric([],[])['mae'])
