import importlib.util
import pathlib
import unittest

p=pathlib.Path(__file__).resolve().parents[1]/"scripts/de_live_rail.py"
spec=importlib.util.spec_from_file_location("rail",p)
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)

class Rail(unittest.TestCase):
    def setUp(self):
        self.calls=[
            [1,"a",100,110,13,51,"A",0],
            [2,"b",200,210,13.01,51.01,"B",1],
            [3,"c",300,300,13.02,51.01,"C",2],
        ]

    def test_route_fit_and_no_shortcuts(self):
        path=[[0,13,51],[0.5,13,51.01],[1,13.01,51.01],[2,13.02,51.01]]
        self.assertTrue(m.fit(self.calls,path))
        self.assertEqual(m.along(path,[0,.5,1,2],.5),(13,51.01))
        self.assertFalse(m.fit(self.calls,[[0,13,51],[1,12,51.01],[2,13.02,51.01]]))
        self.assertIsNone(m.along([[0,13,51],[1,14,51]],[0,1],.5))
        self.assertIsNone(m.along(path,[0,.5,1,2],-1))
        self.assertFalse(m.fit([self.calls[1],self.calls[0]],path))

    def test_negative_delay_and_dwell(self):
        self.assertEqual(m.signed((1<<64)-60),-60)
        rows, usable=m.revised(self.calls,1000,(0,-30,{}))
        self.assertTrue(usable)
        self.assertEqual((rows[0][0],rows[0][1]),(1070,1080))
        self.assertEqual(m.interval(rows,1175),(1,"B","C"))
        self.assertIsNone(m.interval(rows,1060))

    def test_explicit_times_stop_mismatch_and_cancel(self):
        rows, good=m.revised(self.calls,1000,(0,None,{2:(0,"b",{2:1250},{2:1260})}))
        self.assertTrue(good)
        self.assertEqual(rows[1][:2],(1250,1260))
        self.assertEqual(rows[2][0],1350)
        self.assertFalse(m.revised(self.calls,1000,(0,None,{2:(0,"different",{2:1250},{2:1260})}))[1])
        self.assertEqual(m.revised(self.calls,1000,(3,None,{})),(None,True))

    def test_skipped_stop_keeps_shape(self):
        calls, usable=m.revised(self.calls,1000,(0,None,{2:(1,"b",{}, {})}))
        self.assertTrue(usable)
        self.assertEqual(m.interval(calls,1205),(1,"A","C"))

    def test_invalid_times_reject_realtime_timing(self):
        self.assertEqual(m.revised(self.calls,1000,(0,None,{2:(0,"b",{2:1020},{2:1030})})),(None,False))
        with self.assertRaises(ValueError): m.read_rt(b"")
        with self.assertRaises(ValueError): list(m.protobuf(b"\x0a\x07\x30"))

if __name__=="__main__":unittest.main()
