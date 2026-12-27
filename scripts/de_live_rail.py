#!/usr/bin/env python3
"""Build a central Germany rail snapshot; no Transitous requests and no GPS claims."""
import argparse
import bisect
import re
import collections
import csv
import datetime as dt
import io
import json
import math
import os
import pathlib
import sqlite3
import urllib.request
import zipfile
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Berlin")
RT_URL = "https://realtime.gtfs.de/realtime-free.pb"
MAX_PB = 30_000_000
MAX_SHIFT = 4 * 3600
RAIL = {"2", *map(str, range(100, 118)), "300"}

def protobuf(blob):
    b = memoryview(blob)
    i = 0
    def varint():
        nonlocal i
        n = 0
        for bit in range(0, 70, 7):
            if i >= len(b): raise ValueError("truncated protobuf")
            at = b[i]; i += 1
            n |= (at & 127) << bit
            if at < 128: return n
        raise ValueError("invalid varint")
    while i < len(b):
        tag = varint()
        kind = tag & 7
        if not tag >> 3: raise ValueError("invalid protobuf field")
        if kind == 0:
            value = varint()
        elif kind in (1, 2, 5):
            n = varint() if kind == 2 else 8 if kind == 1 else 4
            if i+n > len(b): raise ValueError("truncated protobuf field")
            value = b[i:i+n]; i += n
        else: raise ValueError("unsupported protobuf field")
        yield tag >> 3, value

def string(v): return bytes(v).decode("utf-8") if isinstance(v,memoryview) else ""
def signed(v):
    if not isinstance(v,int): return None
    return v-(1<<64) if v >= 1<<63 else v

def read_rt(blob):
    head = None; updates = {}; ambiguous = set()
    for k, v in protobuf(blob):
        if k == 1:
            h = dict(protobuf(v))
            if h.get(2,0) != 0: raise ValueError("Differential feed not supported")
            head = h.get(3)
        if k != 2: continue
        e = dict(protobuf(v))
        if e.get(2) or 3 not in e: continue
        u = list(protobuf(e[3])); fields = dict(u)
        if 1 not in fields: continue
        trip = dict(protobuf(fields[1]))
        key = (string(trip.get(3)),string(trip.get(1)))
        if not (len(key[0]) == 8 and key[0].isdigit() and key[1]): continue
        # For a one-snapshot pilot, ambiguous duplicates are not guessed.
        if key in updates:
            ambiguous.add(key)
            continue
        by_sequence = {}
        for tag, value in u:
            if tag != 2: continue
            d = dict(protobuf(value))
            if 1 not in d or d[1] in by_sequence:
                continue
            by_sequence[d[1]] = (
                d.get(5,0), string(d.get(4)),
                dict(protobuf(d[2])) if 2 in d else {},
                dict(protobuf(d[3])) if 3 in d else {},
            )
        updates[key] = (trip.get(4,0), signed(fields.get(5)), by_sequence)
    if not isinstance(head,int) or head < 1_500_000_000 or head > 4_102_444_800:
        raise ValueError("GTFS-RT feed timestamp missing or invalid")
    return head, {k:v for k,v in updates.items() if k not in ambiguous}, len(ambiguous)

def row_reader(z, name):
    return csv.DictReader(io.TextIOWrapper(z.open(name+".txt"),encoding="utf-8-sig"))

def service_dates(z, days):
    out={d:set() for d in days}
    for r in row_reader(z,"calendar"):
        for day in days:
            key=day.strftime("%Y%m%d")
            if r["start_date"]<=key<=r["end_date"] and r[("monday","tuesday","wednesday","thursday","friday","saturday","sunday")[day.weekday()]]=="1":
                out[day].add(r["service_id"])
    for r in row_reader(z,"calendar_dates"):
        for day in days:
            if r["date"]!=day.strftime("%Y%m%d"): continue
            if r["exception_type"]=="1": out[day].add(r["service_id"])
            elif r["exception_type"]=="2": out[day].discard(r["service_id"])
    return out

def seconds(v):
    h,m,s=map(int,v.split(":"))
    return h*3600+m*60+s

def kind_for(mode, route):
    label=(route.get("route_short_name") or route.get("route_long_name") or "Zug").strip()
    if mode=="fern":
        return "fern",label
    return ("s" if re.match(r"^S\s*\d",label, re.I) else "regional"),label

def build_day(dbpath, paths, day):
    dates=[day-dt.timedelta(days=1),day,day+dt.timedelta(days=1)]
    temp=dbpath.with_name(dbpath.name+".tmp")
    temp.unlink(missing_ok=True)
    with sqlite3.connect(temp) as db:
        db.execute("create table meta (build_day text)")
        db.execute("insert into meta values (?)",(day.isoformat(),))
        db.execute("create table trips (service_day text, day_zero integer, id text, kind text, route text, first integer, last integer, calls text, shape text, primary key(service_day,id))")
        db.execute("create table shapes (id text primary key, path text)")
        for mode, source in paths:
            with zipfile.ZipFile(source) as z:
                valid=service_dates(z,dates)
                any_service=set().union(*valid.values())
                routes={r["route_id"]:r for r in row_reader(z,"routes") if r.get("route_type") in RAIL}
                trips={r["trip_id"]:r for r in row_reader(z,"trips") if r["service_id"] in any_service and r["route_id"] in routes}
                wanted={r.get("shape_id") for r in trips.values()}-{None,""}
                geometries=collections.defaultdict(list)
                if "shapes.txt" in z.namelist():
                    for row in row_reader(z,"shapes"):
                        if row["shape_id"] not in wanted: continue
                        try:
                            vals=(int(row["shape_pt_sequence"]),float(row["shape_dist_traveled"]),float(row["shape_pt_lon"]),float(row["shape_pt_lat"]))
                        except (TypeError,ValueError): continue
                        if all(math.isfinite(x) for x in vals):
                            geometries[row["shape_id"]].append(vals)
                paths_by_id={}
                for ident,vertices in geometries.items():
                    path=[[d,lon,lat] for _,d,lon,lat in sorted(vertices)]
                    if len(path)<2 or any(a[0]>=b[0] for a,b in zip(path,path[1:])): continue
                    paths_by_id[ident]=path
                db.executemany("insert into shapes values (?,?)",((mode+":"+k,json.dumps(v,separators=(",",":"))) for k,v in paths_by_id.items()))
                stops={}
                for r in row_reader(z,"stops"):
                    try: lon,lat=float(r["stop_lon"]),float(r["stop_lat"])
                    except (TypeError,ValueError): continue
                    if math.isfinite(lon) and math.isfinite(lat):
                        stops[r["stop_id"]]=(round(lon,5),round(lat,5),r.get("stop_name",""))
                calls=collections.defaultdict(list)
                for r in row_reader(z,"stop_times"):
                    if r["trip_id"] not in trips or r["stop_id"] not in stops: continue
                    try: arr, dep, seq=seconds(r["arrival_time"]),seconds(r["departure_time"]),int(r["stop_sequence"])
                    except (TypeError,ValueError): continue
                    if dep<arr: continue
                    try: dist=float(r.get("shape_dist_traveled",""))
                    except (TypeError,ValueError): dist=None
                    if dist is not None and not math.isfinite(dist): dist=None
                    calls[r["trip_id"]].append([seq,r["stop_id"],arr,dep,*stops[r["stop_id"]],dist])
                rows=[]
                for ident, t in trips.items():
                    points=sorted(calls.get(ident,[]),key=lambda p:p[0])
                    if len(points)<2 or any(a[3]>b[2] or a[0]==b[0] for a,b in zip(points,points[1:])): continue
                    kind,name=kind_for(mode,routes[t["route_id"]])
                    shape=t.get("shape_id")
                    if not shape or shape not in paths_by_id or not fit(points,paths_by_id[shape]): shape=None
                    encoded=json.dumps(points,ensure_ascii=False,separators=(",",":"))
                    for d in dates:
                        if t["service_id"] not in valid[d]: continue
                        # GTFS days begin 12 hours before local noon, including DST changes.
                        zero=int(dt.datetime.combine(d,dt.time(12),ZONE).timestamp())-43200
                        rows.append((d.strftime("%Y%m%d"),zero,ident,kind,name,zero+points[0][3],zero+points[-1][2],encoded,mode+":"+shape if shape else None))
                db.executemany("insert or ignore into trips values (?,?,?,?,?,?,?,?,?)",rows)
        db.execute("create index timed on trips(first,last)")
    os.replace(temp,dbpath)

def event_time(event, zero, plan):
    t = event.get(2)
    if isinstance(t,int) and t>0 and abs(t-(zero+plan))<=MAX_SHIFT: return t
    delay = signed(event.get(1))
    return zero+plan+delay if delay is not None and abs(delay)<=MAX_SHIFT else None

def revised(calls,zero,obs):
    rel,delay,patch = obs
    if rel in (3,7): return None,True
    if rel!=0: return None,False
    delay=delay if delay is not None and abs(delay)<=MAX_SHIFT else None
    active=[]; changed=delay is not None
    for seq,stop,a,d,x,y,name,dist in calls:
        match=patch.get(seq)
        if match and match[1] and match[1]!=stop: match=None
        if match and match[0]==1: # skipped stop, not an interpolation endpoint
            changed=True; continue
        if match and match[0]==2: delay=None
        aa=event_time(match[2],zero,a) if match and match[0]==0 else None
        dd=event_time(match[3],zero,d) if match and match[0]==0 else None
        if aa is not None or dd is not None:
            changed=True
            if aa is not None: delay=aa-zero-a
            if dd is None: dd=zero+d+delay
            if aa is None: aa=zero+a+(dd-zero-d)
            delay=dd-zero-d
        else:
            aa,dd=zero+a+(delay or 0),zero+d+(delay or 0)
        if aa>dd or (active and active[-1][1]>aa): return None,False
        active.append((aa,dd,x,y,name,dist))
    return active,changed and len(active)>=2

def distance(a,b):
    return math.hypot((b[0]-a[0])*111320*math.cos(math.radians((a[1]+b[1])/2)),(b[1]-a[1])*111320)

def along(path, distances, d, *, max_gap=7000):
    if not distances[0]<=d<=distances[-1]: return None
    i=bisect.bisect_left(distances,d)
    if distances[i]==d: return tuple(path[i][1:])
    a,b=path[i-1],path[i]
    if distance(a[1:],b[1:])>max_gap: return None
    t=(d-a[0])/(b[0]-a[0])
    return a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])

def fit(calls,path):
    ds=[r[0] for r in path]
    prev=-math.inf
    for p in calls:
        d=p[7]
        if d is None or d<prev: return False
        xy=along(path,ds,d,max_gap=math.inf)
        if xy is None or distance(xy,p[4:6])>120: return False
        prev=d
    return True

def interval(calls,now):
    if len(calls)<2 or not calls[0][1]<=now<calls[-1][0]: return None
    for a,b in zip(calls,calls[1:]):
        if a[0]<=now<=a[1]:
            return a[5],a[4],b[4]
        if a[1]<now<b[0]:
            f=(now-a[1])/(b[0]-a[1])
            current=None if a[5] is None or b[5] is None else a[5]+f*(b[5]-a[5])
            return current,a[4],b[4]
    return None

def snapshot(index,raw):
    timestamp,updates,ambiguous=read_rt(raw)
    points=[]; cancelled=0; invalid=0; unsupported=0; paths={}
    with sqlite3.connect(index) as db:
        built=dt.date.fromisoformat(db.execute("select build_day from meta").fetchone()[0])
        if built!=dt.datetime.fromtimestamp(timestamp,ZONE).date():
            raise ValueError("Timetable index must be rebuilt for feed date")
        for day,zero,ident,kind,line,first,last,packed,shape in db.execute(
            "select * from trips where first<=? and last>=? order by service_day,id",
            (timestamp+MAX_SHIFT,timestamp-MAX_SHIFT),
        ):
            ref=(day,ident); calls=json.loads(packed)
            obs=updates.get(ref)
            times,usable=revised(calls,zero,obs) if obs else (None,False)
            if times is None and usable:
                cancelled+=int(first<=timestamp<last)
                continue
            if obs and not usable: invalid+=int(first<=timestamp<last)
            if not usable: times=[(zero+a,zero+d,x,y,name,dist) for _,_,a,d,x,y,name,dist in calls]
            p=interval(times,timestamp)
            if p is None: continue
            d,previous,following=p
            if d is None or shape is None:
                unsupported+=1; continue
            if shape not in paths:
                route=json.loads(db.execute("select path from shapes where id=?",(shape,)).fetchone()[0])
                paths[shape]=route,[r[0] for r in route]
            xy=along(*paths[shape],d)
            if xy is None:
                unsupported+=1;continue
            x,y=xy
            if not (5.85<=x<=15.1 and 47.2<=y<=55.15): continue
            points.append([round(x,4),round(y,4),kind,int(usable),line,previous,following])
    return {"schema":1,"timestamp":timestamp,"geometry":"gtfs-shape","unsupportedGeometry":unsupported,"points":points,
            "cancelledInWindow":cancelled,"timingNotUsableInWindow":invalid,
            "ambiguousDatedUpdates":ambiguous}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sp=parser.add_subparsers(dest="command",required=True)
    b=sp.add_parser("index"); b.add_argument("--regional",type=pathlib.Path,required=True)
    b.add_argument("--fern",type=pathlib.Path,required=True); b.add_argument("--index",type=pathlib.Path,required=True)
    b.add_argument("--date",type=dt.date.fromisoformat,default=dt.datetime.now(ZONE).date())
    r=sp.add_parser("snapshot"); r.add_argument("--index",type=pathlib.Path,required=True)
    r.add_argument("--rt",type=pathlib.Path); r.add_argument("--output",type=pathlib.Path,required=True)
    a=parser.parse_args()
    if a.command=="index":
        build_day(a.index,[("regional",a.regional),("fern",a.fern)],a.date)
        return
    if a.rt:
        with a.rt.open("rb") as f: raw=f.read(MAX_PB+1)
    else:
        request=urllib.request.Request(RT_URL,headers={"User-Agent":"Live Transit 3D rail snapshot (+https://github.com/skopf87/live-transit-3d)"})
        with urllib.request.urlopen(request,timeout=30) as f: raw=f.read(MAX_PB+1)
    if len(raw)>MAX_PB: raise ValueError("GTFS-RT feed exceeds size budget")
    result=snapshot(a.index,raw)
    output=a.output.with_name(a.output.name+".tmp")
    output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    os.replace(output,a.output)
    print(result["timestamp"],dict(collections.Counter((p[2],p[3]) for p in result["points"])))

if __name__=="__main__": main()
