"""Use python -m unittest discover -s tests -p test_history51.py."""
from datetime import datetime, timedelta
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from scripts.history51 import fit, read_report, water_score, weather_file


class Reports(TestCase):
    now = datetime(2026, 6, 2, 1, 30)
    body = 'VOMM 020130Z 22007KT 3000 {} BKN020 26/23 Q1009 '

    def test_current_rain(self):
        self.assertEqual(read_report(self.body.format('-TSRA'), '-TSRA', self.now), 1)
        self.assertEqual(read_report(self.body.format('VCSH'), 'VCSH', self.now), 0)

    def test_trends_and_recent_weather_are_not_current(self):
        raw = self.body.format('HZ') + 'RERA TEMPO 1000 +RA'
        self.assertEqual(read_report(raw, 'HZ', self.now), 0)

    def test_disagreement_missing_pressure_and_wrong_station(self):
        raw = self.body.format('RA')
        self.assertIsNone(read_report(raw, 'M', self.now))
        self.assertIsNone(read_report(raw[:-6], 'RA', self.now))
        self.assertIsNone(read_report(raw, 'RA', self.now, 'VOCI'))

    def test_run_hour_endings_and_time_integrity(self):
        date = datetime(2026, 10, 20)
        labels = [(date + timedelta(hours=i)).isoformat(timespec='minutes') for i in range(56)]
        payload = dict(utc_offset_seconds=0, latitude=12.98, longitude=80.22,
                       hourly_units={'precipitation': 'mm'},
                       hourly={'time': labels, 'precipitation': list(range(56))})
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'fixture.json'
            path.write_text(json.dumps(payload))
            self.assertEqual(weather_file(path, 'run', '2026-10-20'), list(range(8, 56)))
            labels[10] = labels[11]
            path.write_text(json.dumps(payload))
            with self.assertRaises(ValueError):
                weather_file(path, 'run', '2026-10-20')


class Momentum(TestCase):
    def test_error_updates_match_least_squares(self):
        pairs = [(1, 1), (2, -1), (0, 1), (3, 2), (1, 1), (2, 1), (1, 0)]
        self.assertAlmostEqual(fit(pairs), sum(x*y for x,y in pairs) / sum(x*x for x,_ in pairs))

    def test_insufficient_or_stationary_history(self):
        self.assertEqual(fit([(1, 1)] * 6), 0)
        self.assertEqual(fit([(0, 1)] * 10), 0)
        self.assertEqual(fit([(2, -5)] * 10), -1)

    def test_changed_and_all_have_distinct_denominators(self):
        rows = water_score([(1, 0), (2, 1)], 0.5)
        self.assertEqual(rows['all']['n'], 2)
        self.assertEqual(rows['changed']['n'], 1)
        self.assertEqual(rows['changed']['learned'], 0)
        self.assertEqual(rows['all']['worse'], 1)
        self.assertIsNone(water_score([], 0)['all']['learned'])
