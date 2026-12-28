"""Boundary checks for the 5.2 archive. These tests use synthetic rows only."""
import unittest
from scripts.accuracy52 import cutoff, stats, group_streets, select_station, sample, role


class Accuracy52(unittest.TestCase):
    def test_duplicate_and_empty_stations(self):
        from scripts.accuracy52 import quality
        self.assertIsNotNone(quality([(1,2),(1,2)]))
        self.assertIsNotNone(quality([(1,2),(0,None)]))
        self.assertIsNone(quality([(1,2),(2,1)]))

    def test_chronology(self):
        self.assertEqual([role(y) for y in [1988,2005,2006,2011,2015,2016,2017,2019,2020]],
                         ['train',None,'tune','A',None,'B',None,'B',None])

    def test_reject_invalid_and_duplicate(self):
        self.assertEqual(select_station([0]),0)
        for row in ([], [0,0], [1,2], [None], [float('nan')], [float('inf')], [-1],[1001]):
            self.assertIsNone(select_station(row))

    def test_feature_time_and_missingness(self):
        rows=[[1,2,3,4,5] for _ in range(9)]
        a=sample(rows,12)
        rows[-1]=[70,8,6,5,4]
        rows[-2]=[999]*5
        b=sample(rows,12)
        self.assertEqual(a[0],b[0])
        self.assertNotEqual(a[1],b[1])
        rows[0][3]=None
        self.assertIsNone(sample(rows,12))
        self.assertIsNone(sample(rows[-8:],12))

    def test_cutoff_cost_and_tie(self):
        self.assertEqual(cutoff([1,0,0],[.3,.4,.1]),.30)
        self.assertEqual(cutoff([1]+[0]*4,[.2]*5),.2)
        self.assertEqual(cutoff([0,0],[0,.95]),1)

    def test_undefined_and_zero_are_distinct(self):
        s=stats([1,0],[.1,.2],.4,[True,False])
        self.assertEqual((s['miss'],s['severeMiss'],s['tn'],s['hit']),(1,1,1,0))
        self.assertIsNone(s['precision'])
        self.assertEqual(s['recall'],0)
        self.assertIsNone(stats([0],[.3],.4,[False])['recall'])
        with self.assertRaises(ValueError):
            stats([1],[1.1],.2,[True])

    def test_geo_duplicates_bounds_and_mask(self):
        def f(name,xy,y=[2023],p='street'):
            return dict(properties=dict(prec=p,name=name,ward=1,years=y),geometry=dict(type='Point',coordinates=xy))
        pts=[f('Street a',[0,2]),f('Street A',[0,2]),f('B',[.1,1.9]),f('C',[1.2,.2]),
             f('D',[1.1,1.1],[2015,2021]), f('E',[1,2],[2023],'locality'),f('F',[2,2]),
             f('G',[.1,.2]), f('G',[1.1,1.2])]
        a=group_streets(pts,[0,0,2,2],2,2,[0,0,0,1])
        self.assertEqual(a['cells'],[0])
        self.assertEqual((a['masked'],a['ambiguous'],a['matchedRows']),(1,1,6))

class WeatherWindows(unittest.TestCase):
    def test_rain_requires_all_reports(self):
        from scripts.airport52 import window_label
        self.assertEqual(window_label([[0]]*11+[[1]]), 1)
        self.assertEqual(window_label([[0]]*12), 0)
        for last in [[],[0,0],[None]]:
            self.assertIsNone(window_label([[1]]*11+[last]))

    def test_partial_negative_and_nonfinite_windows_rejected(self):
        from scripts.airport52 import predictors
        from datetime import datetime
        for other in [[0]*5,[0]*5+[None],[0]*5+[-.03],[0]*5+[float('inf')]]:
            self.assertIsNone(predictors(datetime(2024,8,1),[1]*6,other))

    def test_agreement_group_and_separation_of_clock(self):
        from scripts.airport52 import predictors
        from datetime import datetime
        x,g=predictors(datetime(2024,8,1),[1]*6,[1]*6)
        y,h=predictors(datetime(2024,8,1),[1]*6,[0]*6)
        self.assertEqual((g,h),(7,4))
        self.assertEqual(x[:6],y[:6])
        self.assertNotEqual(x[6:],y[6:])

class WeatherReproduction52(unittest.TestCase):
    def test_only_provider_generation_time_can_change(self):
        from scripts.airport52 import scientific_hash
        from scripts.accuracy52 import encode
        def key(t, mm, latitude=12.98):
            return scientific_hash(encode(dict(generationtime_ms=t,latitude=latitude,hourly={'rain':[mm]})).encode())
        self.assertEqual(key(1,0),key(2.1,0))
        self.assertNotEqual(key(1,0),key(1,1))
        self.assertNotEqual(key(1,0),key(2,0,12.99))
        for bad in (None, -1, '1', True):
            with self.assertRaises(ValueError):
                key(bad,1)
    def test_mismatch_fails_closed_before_public_file_is_written(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        from scripts import accuracy52
        with TemporaryDirectory() as td, patch.dict(accuracy52.SOURCES,{'trial':('https://example.invalid','absent')}):
            with patch('scripts.accuracy52.urllib.request.urlopen') as net:
                net.return_value.__enter__.return_value.read.return_value=b'wrong data'
                with self.assertRaises(ValueError):
                    accuracy52.load(Path(td),'trial',True)
            self.assertFalse((Path(td)/'trial').exists())
