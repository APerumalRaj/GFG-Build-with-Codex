import math,unittest
from datetime import date, timedelta
from scripts import local58 as f

D=date(2025,9,1)
def station(day=D, **kw):
    return {**dict(zip(f.COLUMNS, ['TNSWML0002','Chennai - Tharamani','Tamil Nadu SW GW','Tamil Nadu',
        'Chennai','-','-','12.98583','80.24472',str(day)+' 08:30:00','0.0'])), **kw}

class Local58(unittest.TestCase):
    def test_duplicate_missing_clock_and_wrong_site(self):
        self.assertEqual(f.gauges([station()])[0],{D:0})
        for changes in [{'Data Acquisition Time':str(D)+' 08:00:00'}, {'Station Name':'Another'},
                         {'latitude':'13.00'},{'District':'Wrong'},{'agency':'Wrong'}]:
            self.assertFalse(f.gauges([station(**changes)])[0])
            self.assertFalse(f.gauges([station(),station(**changes)])[0])
        for mm in ('-1','nan','9999','','inf','-','0 mm','  '):
            self.assertFalse(f.gauges([station(**{'Rainfall (mm)':mm})])[0])

    def test_strict_row_clock(self):
        self.assertFalse(f.gauges([station(),station()])[0])
        self.assertFalse(f.gauges([])[0])
        self.assertEqual(f.gauges([station(**{'Rainfall (mm)':'25'})])[0][D],25)

    def test_rolling_error_ignores_unmatured_and_disabled_forecast(self):
        mm={D-timedelta(days=i):27 for i in range(80)}
        logits={d:-2 for d in mm}
        self.assertEqual(len(f.window(D,mm,logits,3)),60)
        base=f.window(D,mm,logits,3)
        for i in [0,1,2,63,64]:
            mm[D-i*f.DAY]=0
        self.assertEqual(base,f.window(D,mm,logits,3))
        del logits[D-3*f.DAY]
        self.assertEqual(len(f.window(D,mm,logits,3)),59)
        self.assertEqual(len(f.window(D,mm,logits,7)),60)

    def test_intercept_root_and_shrinkage(self):
        self.assertEqual(f.adjust([(-4,1)]*20),0)
        for rows in [[(-2,1)]*60,[(1,0)]*21,[(0,0),(1,1)]*30]:
            t=f.adjust(rows)
            self.assertAlmostEqual(sum(1/(1+math.exp(-z-t))-y for z,y in rows)+4*t,0,places=9)
        self.assertGreater(f.adjust([(-2,1)]*60),0)
        self.assertLess(f.adjust([(2,0)]*60),0)

    def test_calendar_comparison_keeps_disputed_and_dry_separate(self):
        dates={D-timedelta(days=1):1,D:2,D+timedelta(days=1):18}
        self.assertEqual(f.clock(dates,{D:(2,'flag3')})[0][1]['mae'],0)
        self.assertEqual(f.clock(dates,{D:(2,'flag3')})[2][1]['n'],0)
        self.assertEqual(f.clock(dates,{D:(0,'zero')})[1][0]['n'],0)
        self.assertEqual(f.clock({D:1},{D:(1,'flag3')})[0][1]['n'],0)

    def test_early_missing_values_and_fixed_denominator(self):
        a=date(2025,6,1)
        t={a:30,a-3*f.DAY:0,a+f.DAY:20}
        rows,gaps=f.cases(a,2,t,{a:25,a+f.DAY:3},lambda x:-1)
        self.assertEqual(len(rows),1)
        self.assertEqual(sum(gaps.values()),1)
        self.assertEqual(f.metric(rows,0)['hit'],1)
        self.assertIsNone(f.metric(rows,0)['brier'])
        self.assertEqual(f.metric(rows,1)['miss'],1)
        self.assertEqual(f.metric(rows,4)['cost'],0)
        self.assertEqual(f.metric(rows,4)['bands'][2]['n'],1)

    def test_no_positive_no_recall_and_no_promotion(self):
        a=date(2025,6,1)
        rows,_=f.cases(a,1,{a:0,a-3*f.DAY:0},{a:7},lambda x:-5)
        self.assertIsNone(f.metric(rows,4)['recall'])
        self.assertFalse(f.gate([f.metric(rows,k) for k in range(6)],56,0,[[0,0],[0,0]]))
        self.assertFalse(f.gate([None]*6,56,0,[None,None]))
        self.assertIsNone(f.metric([],1))
