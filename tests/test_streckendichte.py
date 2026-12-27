import importlib.util
import pathlib
import tempfile
import unittest
import zipfile
from datetime import date
import numpy as np
fn=pathlib.Path(__file__).resolve().parents[1]/'scripts/streckendichte.py'
spec=importlib.util.spec_from_file_location('dichte',fn)
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)

class Fahrplan(unittest.TestCase):
 def test_dwell_uses_departure_for_next_segment(self):
  s=[(0,0,1800,1800),(1,1000,1900,2200),(2,2000,2300,2300)]
  np.testing.assert_array_equal(d.seg_times(s,np.array([500,1500])),[1850,2250])
 def test_express_shares_edges_with_local_not_parallel(self):
  same=[(0,0),(1,1),(2,1)]; p=[(0,2),(1,3),(2,3)]
  short=d.seg_times([(0,0,425,425),(1,1000,500,500),(2,2000,575,575)],np.array([500,1500]))
  express=d.seg_times([(0,0,425,425),(1,2000,575,575)],np.array([500,1500]))
  np.testing.assert_array_equal(short,express)
  def tot(routes):
   from collections import Counter
   return Counter(e for r in routes for e in zip(r,r[1:]))
  shared=tot([same,same,p]); self.assertEqual(list(shared.values()),[2,2,1,1])
  merged=d.merge_edges({k:(v,) for k,v in shared.items()})
  self.assertCountEqual([v for _,v in merged],[1,2])
 def test_overnight(self):
  self.assertEqual(d.secs('24:20:00')-86400,1200)
 def test_ambiguous_matches_are_not_merged(self):
  t=(None,None,('shared',),None)
  self.assertEqual(d.dedup({1:t,2:t},{3:t}),({},1))
  self.assertEqual(d.dedup({1:t},{3:t}),({1:3},0))
 def test_calendar_exception(self):
  with tempfile.TemporaryFile() as f:
   with zipfile.ZipFile(f,'w') as z:
    z.writestr('calendar.txt','service_id,start_date,end_date,tuesday\nregular,20270110,20270115,1\n')
    z.writestr('calendar_dates.txt','service_id,date,exception_type\nregular,20270112,2\nspecial,20270112,1\n')
   with zipfile.ZipFile(f) as z:self.assertEqual(d.services(z,date(2027,1,12)),{'special'})
 def test_off_track_stop_is_not_counted(self):
  s=[(0,0,0,0,'A',10,51),(1,1000,120,120,'B',10.02,52)]
  self.assertFalse(d.good_fit(s,np.array([10,10.02]),np.array([51,51]),np.array([0,1000])))

if __name__=='__main__':unittest.main()
