from datetime import date, datetime, timedelta, timezone
import math
from pathlib import Path
import tempfile
import unittest
from scripts import clock57 as c

D = date(2024, 12, 31)


def model(d, a=1):
    return dict(latitude=12.970123, longitude=80.181816, timezone='GMT', utc_offset_seconds=0,
                hourly_units=dict(precipitation='mm', time='iso8601'),
                hourly=dict(time=[(datetime.combine(d, datetime.min.time()) +
                    timedelta(hours=i+12)).isoformat(timespec='minutes') for i in range(72)],
                    precipitation=[None]+[a]*71))


def report(ir='2', code='6025/', aa='24,0250,3,1'):
    return dict(STATION='43279099999', SOURCE='4', REPORT_TYPE='FM-12',
                DATE='2024-12-31T03:00:00', AA1=aa,
                REM='SYN09943279 '+ir+'1595 70902 10203 333 10200 '+code+' 82002 555 10000=')


class Clock57(unittest.TestCase):
    def test_boundaries_same_instant_two_different_runs(self):
        for age in [2,3]:
            t=D-timedelta(days=age)
            obj=model(t,0)
            h=obj['hourly']['precipitation']
            start=16+(age-2)*24
            for k in [start-1,start,start+23]:
                h[k]=3
            h[start+24]=40
            self.assertEqual(c.forecast(obj,t,D),(6,3))
        self.assertEqual(c.bounds(date(2024,3,1))[0].isoformat(),'2024-02-29T03:00:00+00:00')

    def test_invalid_timestamps_fields_and_grid(self):
        t=D-timedelta(days=2)
        for field,value in [('latitude',10),('longitude','80.2'),('timezone','IST'),('utc_offset_seconds',19800)]:
            with self.assertRaises(ValueError):
                c.forecast({**model(t),field:value},t,D)
        for value in [None,False,-1,math.inf,math.nan,'5']:
            obj=model(t)
            obj['hourly']['precipitation'][37]=value
            with self.assertRaises(ValueError):
                c.forecast(obj,t,D)
        for mode in [1,2,3]:
            obj=model(t)
            if mode==1:obj['hourly']['time'][8]=obj['hourly']['time'][9]
            if mode==2:obj['hourly_units']['precipitation']='inch'
            if mode==3:obj['hourly']['precipitation'].pop()
            with self.assertRaises(ValueError):
                c.forecast(obj,t,D)

    def test_original_precipitation_codes(self):
        self.assertEqual(c.decode(report()),(25,'flag3'))
        self.assertEqual(c.decode(report('3','','')),(0,'zero'))
        self.assertEqual(c.decode(report('2','6990/','24,0000,2,1')),(0,'trace'))
        self.assertEqual(c.decode(report('2','6994/','24,0004,9,1')),(.4,'reported'))
        self.assertEqual(c.decode(report('2','60654','24,0650,3,1')),(65,'flag3'))
        for r in [report('4','',''),report('3','6025/',''),report('3','','24,0000,3,1'),
                  report('2','6025/ 6025/'), report('2','60252'),report('2','6025/','24,0240,3,1'),
                  report('2','6025/','24,0250,3,2'),report('2','6025/','12,0250,9,1'),
                  report('2','6025/','24,0250,I,1'),report('2','6025/','24,9999,9,1'),
                  {**report(),'REM':''},{**report(),'DATE':'2024-12-31T00:00:00'}]:
            self.assertIsNone(c.decode(r))

    def test_duplicate_or_incomplete_observation(self):
        self.assertEqual(c.reports([report()]),{D:(25,'flag3')})
        self.assertEqual(c.reports([report(),report()]),{})
        self.assertEqual(c.reports([{**report(),'STATION':'0'}]),{})
        self.assertEqual(c.reports([report(),{**report(),'REM':''}]),{})

    def test_model_requires_contrasts_and_enough_cases(self):
        rows=[dict(y=i%2,x=[float(i%2),1,1]) for i in range(46)]
        self.assertIsNone(c.fit(rows[:44],3))
        self.assertIsNone(c.fit([{**r,'y':1} for r in rows],3))
        f=c.fit(rows,3)
        self.assertGreater(c.prob(f,[1,1,1]),c.prob(f,[0,1,1]))
        self.assertTrue(all(math.isfinite(v) for v in f['w']))

    def test_rare_events_and_no_support(self):
        self.assertIsNone(c.metric([],0))
        rows=[dict(y=y,mm=65 if y else 0,p=[p],flag=[p>=.2]) for y,p in [(1,.19),(0,.2),(1,.9),(0,0)]]
        m=c.metric(rows,0)
        self.assertEqual([m[k] for k in ('hit','miss','false','tn','severeMiss','cost')],[1,1,1,1,1,5])
        self.assertAlmostEqual(m['brier'],(.81**2+.04+.1**2)/4)
        self.assertIsNone(c.metric(rows[-1:],0)['recall'])

    def test_pair_cutoff(self):
        valid=dict(n=56,positive=13,weeks=4,loss=[.001,.002])
        s=dict(miss=1,cost=6,brier=.1)
        metrics=[dict(s) for _ in range(7)]
        metrics[0]['brier']=.19
        self.assertTrue(c.screen(valid,metrics))
        for key,value in [('n',41),('positive',9),('weeks',1),('loss',[0,.1])]:
            self.assertFalse(c.screen({**valid,key:value},metrics))
        metrics[3]['miss']=0
        self.assertFalse(c.screen(valid,metrics))
