import unittest
from datetime import date, timedelta
from scripts.stations53 import one, days, features, cluster, compare, spans, native, gauge, screen


class Station53(unittest.TestCase):
    def test_windows_keep_gaps(self):
        previous=None
        for k, (a,b) in spans.items():
            if previous:
                self.assertGreater((a-previous).days, 3)
            previous=b
            self.assertEqual(list(days(a,b))[-1],b)

    def test_malformed_duplicate_and_missing(self):
        for values in ([], [None], [-99], [9999], [float('nan')], [1,1]):
            self.assertIsNone(one(values,native))
        self.assertIsNone(one([-2],gauge))
        self.assertIsNone(one([1001],gauge))
        self.assertEqual(one([0],gauge),0)
        self.assertEqual(one([-0.1],native),-0.1)

    def test_horizon_uses_only_issue_levels(self):
        g,e=[0.0]*24,[0.0]*24
        g[-1]=1
        x=features(3.,4.,g,e)
        self.assertEqual(x[:2],[4,1])
        self.assertGreater(x[2],0)
        self.assertEqual(x[3],0)
        g[0]=-1
        self.assertIsNone(features(3,4,g,e))
        self.assertIsNone(features(1,3,[0]*23,e))
        self.assertIsNone(features(1,3,[0]*23+[None],e))

    def test_rain_clusters_keep_ambiguous_boundaries_out(self):
        a,b=spans['A']
        table={k:[0,0] for k in days(a,b)}
        for i in (1,6,9,15):
            table[a+timedelta(days=i)]=[25,0]
        table[a+timedelta(days=16)]=[None,0]
        groups=cluster(table,a,b)
        self.assertEqual(len(groups),3)
        self.assertEqual([v['complete'] for v in groups],[False,True,False])
        self.assertEqual(groups[1]['end'],str(a+timedelta(days=9)))

    def test_error_denominators_and_ties(self):
        self.assertIsNone(compare([],date.today())['mae'])
        a,_=spans['A']
        v=compare([(a,[0,1,2],False),(a,[2,0,1],True)],a)
        self.assertEqual(v['mae'],[1,.5,1.5])
        self.assertEqual(v['changedMae'],[2,0,1])
        self.assertEqual(v['interval'],[-.5,-.5])
        self.assertFalse(screen(v))

    def test_no_promotion_from_too_few_or_flat_cases(self):
        v=dict(n=12,changed=5,mae=[1.,.9,.8],changedMae=[1,1,.9],interval=[.01,.2])
        self.assertTrue(screen(v))
        for updates in [dict(changed=4),dict(n=11),dict(interval=[-.05,.2]),dict(mae=[0,0,0]),dict(mae=[1,.7,.8])]:
            self.assertFalse(screen(dict(v,**updates)))

    def test_exact_day_offset_and_omission(self):
        from scripts.stations53 import make_rows
        from datetime import datetime
        d=spans['A'][0]
        start=datetime.combine(d-timedelta(days=1),datetime.min.time())+timedelta(hours=11)
        levels={start:[2.0],start-timedelta(hours=1):[1.0],start+timedelta(days=1):[4.0]}
        w={start+timedelta(hours=i):.2 for i in range(1,25)}
        rows,bad=make_rows(levels,[w,w],d,d)
        self.assertEqual((rows[0][1][:2],rows[0][2]),([2.,1.],2.))
        levels[start+timedelta(days=1)]=[18]
        alt,_=make_rows(levels,[w,w],d,d)
        self.assertEqual(alt[0][1],rows[0][1])
        self.assertEqual(make_rows(levels,[{},w],d,d)[1]['forecast'],1)
        levels[start].append(2)
        self.assertEqual(make_rows(levels,[w,w],d,d)[1]['issue'],1)
