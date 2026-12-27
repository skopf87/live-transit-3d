#!/usr/bin/env python3
"""Sample scheduled passenger trains once per trip at each full hour in Germany."""
import argparse, base64, hashlib, json, struct, zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path
import numpy as np
from streckendichte import dedup, good_fit, ingest_shapes, read_trips

def distances(stops, hours):
    """During station dwell, both bounding distances are identical."""
    ds=np.array([s[1] for s in stops])
    tt=np.array([[s[2],s[3]] for s in stops]).ravel()
    if not np.all(np.isfinite(ds)) or np.any(np.diff(ds)<0) or np.any(np.diff(tt)<0):
        return None
    return np.interp(hours,tt,np.repeat(ds,2))

def run(args):
    base=json.loads(args.audit.read_text())
    hashes=[hashlib.file_digest(p.open('rb'),'sha256').hexdigest() for p in (args.rv,args.fv)]
    if hashes!=base['sha256']: raise SystemExit('GTFS archive differs from the density snapshot.')
    z=[zipfile.ZipFile(p) for p in (args.rv,args.fv)]
    day=date.fromisoformat(base['day'])
    r=[read_trips(f,day)[0] for f in z]; skip,_=dedup(*r)
    slots=[[[],[]] for _ in range(24)]
    hours=np.arange(24)*3600
    for cat,(f,trips) in enumerate(zip(z,r)):
        tasks=defaultdict(list)
        for k,t in trips.items():
            offset=k[1]
            if cat==0 and k in skip:continue
            shape,stops=t[:2]
            take=np.flatnonzero((hours>=stops[0][3]+offset)&(hours<stops[-1][2]+offset))
            if shape and take.size:tasks[shape].append((stops,take,offset))
        shapes,_=ingest_shapes(f,tasks)
        for key, jobs in tasks.items():
            path=sorted(shapes.pop(key,[]))
            if len(path)<2:continue
            _,x,y,d=np.array(path).T
            if np.any(np.diff(d)<0):continue
            km=np.hypot(np.diff(x)*111.32*np.cos(np.radians(y[:-1])),np.diff(y)*111.32)
            for s,i,offset in jobs:
                if not good_fit(s,x,y,d):continue
                dist=distances(s,hours[i]-offset)
                if dist is None:continue
                lon=np.interp(dist,d,x)
                lat=np.interp(dist,d,y)
                seg=np.clip(np.searchsorted(d,dist,side='right')-1,0,len(d)-2)
                inside=(lon>=5.85)&(lon<=15.10)&(lat>=47.2)&(lat<=55.15)
                supported=(km[seg]<=7)|np.isclose(dist,d[seg],atol=.01,rtol=0)
                for h,xx,yy in zip(i[inside&supported],lon[inside&supported],lat[inside&supported]):
                    slots[h][cat].append((round((xx-5.85)*5000),round((yy-47.2)*5000)))
        print('category',cat,'sampled points',sum(len(s[cat]) for s in slots),flush=True)
    pack=lambda pts:base64.b64encode(b''.join(struct.pack('<HH',*p) for p in sorted(pts))).decode()
    data={'day':base['day'],'sha256':hashes,'counts':[[len(p) for p in slot] for slot in slots],
          'frames':[[pack(p) for p in slot] for slot in slots]}
    args.out.write_text(json.dumps(data,separators=(',',':')))
    print('Train totals per hour:',[sum(s) for s in data['counts']],flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('rv','fv','audit','out'):p.add_argument(k,type=Path)
    run(p.parse_args())
