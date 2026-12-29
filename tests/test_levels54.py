import unittest
from datetime import date, datetime, timedelta
from scripts import levels54 as m


class PairedStudy(unittest.TestCase):
    def test_fresh_periods_and_rolling_history(self):
        prior = date(2026,2,17)
        for a,b in m.PERIODS.values():
            self.assertGreater((a-prior).days, 3)
            self.assertLess(a,b)
            prior=b
        self.assertEqual(m.PERIODS['B'][1],date(2026,8,17))

    def test_robust_rules_and_missing_data(self):
        self.assertEqual(m.components([4,0,1,1,2,None,None],[4,2,3,1,2]),[4,1,2,1.5])
        self.assertEqual(m.components([4,1,1,None,None,None,None],[4,None,None,None,1]),[4]*4)
        self.assertEqual(m.components([4,1,2,3,None,None,None],[4,3,None,6,1]),[4,2.5,3.5,3])
        for bad in [None, -99, 9999, float('nan'), True]:
            with self.assertRaises(ValueError):
                m.components([bad]*7,[bad]*5)

    def test_future_and_duplicate_isolation(self):
        t=datetime(2026,3,2,11)
        lv={t-timedelta(days=i):[1+i] for i in range(7)}
        lv[t-m.timedelta(hours=1)]=[3]
        lv[t+m.DAY]=[10]
        w={t+m.HOUR*i:.5 for i in range(1,25)}
        x=m.inputs_at(t,lv,[w,w])
        self.assertEqual(x[1],12)
        self.assertEqual(x[0][1],4)
        lv[t+m.DAY]=[-200]
        lv[t+m.HOUR]=[500]
        w[t+25*m.HOUR]=100
        self.assertEqual(m.inputs_at(t,lv,[w,w]),x)
        lv[t-m.DAY].append(2)
        self.assertNotEqual(m.inputs_at(t,lv,[w,w])[0][1],4)
        lv[t].append(1)
        self.assertEqual(m.inputs_at(t,lv,[w,w]),'issue')

    def test_incomplete_weather_excludes_every_method(self):
        t=datetime(2026,3,2,11)
        values={t:[1],t-m.HOUR:[1]}
        w={t+m.HOUR*i:.5 for i in range(1,25)}
        for bad in [None, float('nan'), -0.01]:
            x={**w,t+24*m.HOUR:bad}
            self.assertEqual(m.inputs_at(t,values,[x,w]),'forecast')

    def test_selection_does_not_switch_to_calibration_winner(self):
        def pack(mae, n=20, changes=14):
            return dict(n=n,changed=changes,mae=mae,changedMae=mae)
        tr=pack([1,.5,.8,.6])
        self.assertEqual(m.select(tr,pack([1,.6,.4,.7]))['rule'],1)
        self.assertEqual(m.select(tr,pack([1,.99,.4,.7]))['rule'],0)
        self.assertEqual(m.select(tr,pack([1,.6,.4,.7],11))['rule'],0)
        self.assertEqual(m.select(tr,pack([1,.6,.4,.7],changes=4))['rule'],0)
        x=pack([1,.6,.4,.7])
        x['changedMae']=[1,1.4,.4,.7]
        self.assertEqual(m.select(tr,x)['rule'],0)
        self.assertEqual(m.select(pack([1,1,1,1]),x)['rule'],0)

    def test_interval_uses_observed_weekly_pairs(self):
        self.assertIsNone(m.interval([]))
        self.assertEqual(m.interval([(0,1.),(0,1.),(1,1.)]),[1.,1.])
        self.assertEqual(m.interval([(0,1.),(0,-1.),(6,0.)]),[0.,0.])
        self.assertEqual(m.interval([(0,1.),(1,-1.)]),[-1.,1.])

    def test_unavailable_is_not_a_perfect_score(self):
        self.assertIsNone(m.quantile([]))
        self.assertEqual(m.quantile(range(1,11)),9)
        self.assertIsNone(m.means([]))
        self.assertFalse(m.pass_period(dict(n=0)))
        self.assertFalse(m.pass_period(dict(n=20,changed=2)))
        self.assertFalse(m.pass_period(dict(n=20,changed=18,blocks=3)))

    def test_gate_requires_both_baselines_and_changed_dates(self):
        ok=dict(n=37,changed=15,blocks=6,mae=[1,2,2,1,1,1,.7],
                ci=[[.1,.5],[.2,.9]],changedMae=[1,2,2,1,1,1,.8])
        self.assertTrue(m.pass_period(ok))
        for patch in (dict(mae=[1,2,.7,1,1,1,.7]),dict(ci=[[0,.4],[.4,.6]]),
                      dict(changedMae=[.7,2,2,1,1,1,.8]), dict(mae=[0]*7)):
            self.assertFalse(m.pass_period({**ok,**patch}))


    def test_exclusions_and_calendar_support(self):
        start=m.PERIODS['A'][0]
        t=datetime.combine(start-m.DAY,datetime.min.time())+11*m.HOUR
        w={t+m.HOUR*i:.1 for i in range(1,25)}
        mock=dict(models=[dict(coef=[],scale=[],center=[],constant=0)]*2)
        rows,bad=m.cases({t:[1],t-m.HOUR:[1]},[w,w],mock,'A')
        self.assertEqual((rows,bad),([],dict(issue=41,target=1,forecast=0)))
        stats=m.evaluate(rows,bad,dict(rule=0,train=dict(p90=0)))
        self.assertIsNone(stats['mae'])
        self.assertEqual(stats['ci'],[None,None])
        self.assertFalse(stats['passed'])

    def test_zero_and_large_changes_remain_visible(self):
        row=dict(offset=0,y=0,legacy=[4,1],family=[2,4,3,3.5],nonzero=False,rain=6,
                 delta=2,daily=[2]*7,hourly=[2]*5)
        stats=m.evaluate([row],{},dict(rule=2,train=dict(p90=2)))
        self.assertEqual(stats['mae'],[2,4,1,4,3,3.5,3])
        self.assertEqual((stats['nonzero'],stats['wet'],stats['large']),(0,1,1))
        self.assertIsNone(stats['nonzeroMae'])
        self.assertEqual(stats['largeMae'],stats['mae'])
        self.assertEqual(stats['ci'],[[-1.,-1.],[-2.,-2.]])
