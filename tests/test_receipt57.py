import json
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from scripts import checkpoint57 as cp
from test_clock57 import model,report,D


class Receipt(TestCase):
    def setUp(self):
        self.now=datetime(2024,12,29,22,tzinfo=timezone.utc)
        self.raw=[json.dumps(model(D-k*cp.c.DAY)).encode() for k in (2,3)]

    def test_late_early_or_backdated_run_cannot_be_captured(self):
        for t in ['2024-12-29T11:59:00+00:00','2024-12-30T03:00:00+00:00']:
            with self.assertRaises(ValueError):
                cp.build(self.raw,D,datetime.fromisoformat(t))
        with self.assertRaises(ValueError):
            cp.build(self.raw[::-1],D,self.now)

    def test_after_end_only_and_missing_not_dry(self):
        receipt=cp.build(self.raw,D,self.now)
        end=cp.after(D)
        for t,rows in [(end-cp.c.timedelta(seconds=1),[report()]),(end,[]),(end,[report(),report()]),
                       (end,[report()]),(end,[report('2','6025/','24,0250,I,1')])]:
            with self.assertRaises(ValueError):
                cp.settle(receipt,self.raw,rows,t)
        result=cp.settle(receipt,self.raw,[report('3','','')],end)
        self.assertEqual(result['observedCode'],0)
        self.assertEqual(result['target'],'2024-12-31')
        self.assertEqual(cp.settle(receipt,self.raw,[report('2','6025/','24,0250,9,1')],end)['observedCode'],1)

    def test_receipt_and_score_are_create_only(self):
        receipt=cp.build(self.raw,D,self.now)
        with TemporaryDirectory() as d:
            file=Path(d)/'receipt.json'
            cp.save(file,receipt)
            original=file.read_bytes()
            with self.assertRaises(FileExistsError):
                cp.save(file,{'fake':True})
            self.assertEqual(original,file.read_bytes())
        receipt['probability']=0
        with self.assertRaises(ValueError):
            cp.settle(receipt,self.raw,[report('3','','')],cp.after(D))
