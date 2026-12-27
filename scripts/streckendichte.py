#!/usr/bin/env python3
"""Build a scheduled rail frequency layer from the two shape-enabled GTFS.de archives."""
import argparse, csv, hashlib, io, json, math, sys, zipfile
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path
import numpy as np

def rows(z, name):
    with z.open(name + '.txt') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig', newline=''))

def services(z, day):
    key, dow = day.strftime('%Y%m%d'), ('monday','tuesday','wednesday','thursday','friday','saturday','sunday')[day.weekday()]
    active={r['service_id'] for r in rows(z,'calendar')
            if r['start_date']<=key<=r['end_date'] and r[dow]=='1'}
    for r in rows(z,'calendar_dates'):
        if r['date']==key:
            (active.add if r['exception_type']=='1' else active.discard)(r['service_id'])
    return active

def secs(s):
    h,m,t=map(int,s.split(':'))
    if h<0 or not (0<=m<60 and 0<=t<60): raise ValueError(s)
    return 3600*h+60*m+t

def station(stop):
    # Both archives share source stop IDs. Prefer parent; do not merge by name.
    return stop['parent_station'] or stop['stop_id']

def dedup(a, b):
    # Only collapse an unambiguous exact ordered station + arrival/departure match.
    # Preserve ambiguous within/cross-feed groups rather than selecting at random.
    aa,bb=defaultdict(list),defaultdict(list)
    for k,v in a.items(): aa[v[2]].append(k)
    for k,v in b.items(): bb[v[2]].append(k)
    both=set(aa)&set(bb)
    return {aa[k][0]:bb[k][0] for k in both if len(aa[k])==len(bb[k])==1},sum(len(aa[k])!=1 or len(bb[k])!=1 for k in both)

def read_trips(z, day):
    stops={r['stop_id']:r for r in rows(z,'stops')}
    routes={r['route_id']:r for r in rows(z,'routes')}
    prior=services(z,day-timedelta(days=1)); current=services(z,day)
    chosen={r['trip_id']:r for r in rows(z,'trips') if r['service_id'] in prior|current
            and routes[r['route_id']]['route_type'] in ('2','100','101','102','103','105','106','107','108','109','116','117')}
    by=defaultdict(list); rejects=Counter()
    for r in rows(z,'stop_times'):
        k=r['trip_id']
        if k not in chosen: continue
        try:
            a,b=secs(r['arrival_time']),secs(r['departure_time'])
            stop=stops[r['stop_id']]
            by[k].append((int(r['stop_sequence']),float(r['shape_dist_traveled'] or 'nan'),a,b,station(stop),float(stop['stop_lon']),float(stop['stop_lat']),stop['stop_name']))
        except (ValueError, KeyError): rejects['invalid_stop_row']+=1
    trips={}
    for k,r in chosen.items():
        ss=sorted(by[k])
        if len(ss)<2: rejects['missing_stop_times']+=1; continue
        for offset, S in ((-86400,prior),(0,current)):
            if r['service_id'] not in S or ss[-1][2]+offset<0 or ss[0][3]+offset>=86400:continue
            sig=tuple((s[4],(s[2]+offset)//60,(s[3]+offset)//60) for s in ss)
            trips[(k,offset)]=(r['shape_id'],ss,sig,routes[r['route_id']]['route_short_name'])
    return trips,rejects

def ingest_shapes(z, wanted):
    out=defaultdict(list); excluded=0
    for p in rows(z,'shapes'):
        if p['shape_id'] not in wanted:continue
        try: out[p['shape_id']].append((int(p['shape_pt_sequence']),float(p['shape_pt_lon']),float(p['shape_pt_lat']),float(p['shape_dist_traveled'])))
        except ValueError: excluded+=1
    return out,excluded

def seg_times(s, mid):
    d=np.array([v[1] for v in s])
    if not np.all(np.isfinite(d)) or np.any(np.diff(d)<0) or d[-1]<=d[0]: return None
    arr=np.array([v[2] for v in s]); dep=np.array([v[3] for v in s])
    if np.any(dep<arr) or np.any(arr[1:]<dep[:-1]): return None
    i=np.clip(d.searchsorted(mid,side='right')-1,0,len(d)-2)
    span=d[i+1]-d[i]
    u=np.divide(mid-d[i],span,out=np.zeros_like(mid,dtype=float),where=span>0).clip(0,1)
    return dep[i]+u*(arr[i+1]-dep[i])

def good_fit(s,x,y,d):
    sd=np.array([v[1] for v in s])
    if not np.all(np.isfinite(sd)) or sd[0]<d[0]-10 or sd[-1]>d[-1]+10: return False
    sx=np.array([v[5] for v in s]); sy=np.array([v[6] for v in s])
    dx=(np.interp(sd,d,x)-sx)*111320*np.cos(np.radians(sy)); dy=(np.interp(sd,d,y)-sy)*111320
    return np.max(np.hypot(dx,dy))<=650

def points_encode(pts):
    def enc(k):
        n=(k<<1) if k>=0 else ((-k<<1)-1)
        s=''
        while n>=32:s+=chr((n&31)+95); n>>=5
        return s+chr(n+63)
    px=py=0; out=[]
    for x,y in pts:
        out.append(enc(y-py)+enc(x-px));px=x;py=y
    return ''.join(out)

def merge_edges(counts):
    # Join only through degree-2 vertices and only if the entire profile matches.
    neigh=defaultdict(list)
    for a,b in counts:neigh[a].append(b);neigh[b].append(a)
    out=[]; seen=set()
    key=lambda a,b: (a,b) if a<b else (b,a)
    def extend(a,b,profile,path):
        while len(neigh[b])==2:
            c=next(n for n in neigh[b] if n!=a)
            k=key(b,c)
            if k in seen or counts[k]!=profile:break
            seen.add(k); path.append(c);a,b=b,c
    for a,b in sorted(counts):
        if (a,b) in seen:continue
        profile=counts[a,b];seen.add((a,b))
        p=[a,b];q=[];extend(a,b,profile,p);extend(b,a,profile,q)
        out.append([points_encode(q[::-1]+p),*profile])
    return out

def sample_segments(counts):
    # Known corridor vs a parallel corridor: inspect local segment streaks, not station adjacency.
    refs={'Leipzig–Halle / Schkeuditz':(12.224,51.401),
          'Berlin Stadtbahn / Bellevue':(13.347,52.520),
          'Köln–Frankfurt / ICE-Trasse (Limburg Süd)':(8.096,50.371),
          'Köln–Frankfurt / Mittelrhein (Königswinter)':(7.196,50.681)}
    out={}
    for name,(x,y) in refs.items():
        best=[]
        for (a,b),c in counts.items():
            ax,ay=(a[0]/1e5-x)*70e3,(a[1]/1e5-y)*111e3
            bx,by=(b[0]/1e5-x)*70e3,(b[1]/1e5-y)*111e3
            if min(abs(ax),abs(bx))>2400 or min(abs(ay),abs(by))>2400:continue
            dx,dy=bx-ax,by-ay
            k=max(0,min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy)))
            m=math.hypot(ax+k*dx,ay+k*dy)
            if m<900:best.append((round(m),a,b,list(c)))
        out[name]=sorted(best)[:5]
    return out

def main():
    a=argparse.ArgumentParser();a.add_argument('day',type=date.fromisoformat);a.add_argument('rv',type=Path);a.add_argument('fv',type=Path);a.add_argument('out',type=Path);args=a.parse_args()
    sets=[zipfile.ZipFile(p) for p in (args.rv,args.fv)]
    blocks=[read_trips(z,args.day) for z in sets]
    all_trips=[v[0] for v in blocks];dropped,amb=dedup(*all_trips)
    versions=[next(rows(z,'feed_info'))['feed_version'] for z in sets]
    print('versions / candidates / exact cross-feed dedup:',versions,[len(t) for t in all_trips],len(dropped),amb,flush=True)
    counts={}
    summary=[]
    for group,(z,(trips,bad)) in enumerate(zip(sets,blocks)):
        g=defaultdict(list)
        for k,t in trips.items():
            if group==0 and k in dropped:continue
            if not t[0]:bad['no_shape_id']+=1;continue
            g[t[0]].append((k,t))
        shapes, malformed=ingest_shapes(z,g)
        print('shape groups',group,len(g),len(shapes),malformed,flush=True)
        for key,ts in g.items():
            pts=sorted(shapes.pop(key,[]))
            if len(pts)<2:bad['empty_shape']+=len(ts);continue
            _,x,y,d=np.array(pts).T
            if np.any(np.diff(d)<0):bad['bad_shape_order']+=len(ts);continue
            dx=np.diff(x)*111320*np.cos(np.radians(y[:-1])); dy=np.diff(y)*111320
            length=np.hypot(dx,dy); mid=(d[:-1]+d[1:])/2
            xx=np.rint(x*1e5).astype(int);yy=np.rint(y*1e5).astype(int)
            inside=(y[:-1]>=47.2)&(y[:-1]<=55.15)&(x[:-1]>=5.85)&(x[:-1]<=15.10)&(y[1:]>=47.2)&(y[1:]<=55.15)&(x[1:]>=5.85)&(x[1:]<=15.10)
            valid=(length<=7000)&((np.diff(xx)!=0)|(np.diff(yy)!=0))&inside
            if not np.any(valid):bad['no_local_segment']+=len(ts);continue
            ij=np.flatnonzero(valid)
            hist=np.zeros((len(ij),6),dtype=np.int32)
            ii=np.arange(len(ij))
            for (_,offset),(_,s,_,_) in ts:
                if not good_fit(s,x,y,d):bad['stop_shape_mismatch']+=1;continue
                t=seg_times(s,mid[ij])
                if t is None:bad['invalid_stop_order']+=1;continue
                t=t+offset
                keep=(t>=0)&(t<86400)
                if not np.any(keep):bad['no_passage_in_day']+=1;continue
                if np.any((length>7000)&inside):bad['trips_with_omitted_long_edges']+=1
                hist[ii[keep],(t[keep]//14400).astype(int)]+=1
                bad['mapped_trips']+=1
            for i,h in zip(ij,hist.tolist()):
                if not any(h):continue
                u,v=(int(xx[i]),int(yy[i])),(int(xx[i+1]),int(yy[i+1]))
                edge=(u,v) if u<v else (v,u)
                item=counts.get(edge)
                if item is None:counts[edge]=item=[0]*12
                for j,v in enumerate(h):item[group*6+j]+=v
        print('QA',group,dict(bad),flush=True);summary.append(dict(bad))
    data=merge_edges(counts)
    report={'day':args.day.isoformat(),'versions':versions,'sha256':[hashlib.file_digest(p.open('rb'),'sha256').hexdigest() for p in (args.rv,args.fv)],
            'tripCandidates':[len(t) for t in all_trips],'exactCrossFeedDuplicates':len(dropped),'ambiguousSignatures':amb,'groups':summary,'edges':len(counts),'features':len(data),
            'sampleSegments':sample_segments(counts)}
    args.out.write_text(json.dumps({'meta':report,'lines':data},separators=(',',':'),ensure_ascii=False))
    args.out.with_suffix('.audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print({k:v for k,v in report.items() if k!='sampleSegments'},flush=True)

if __name__=='__main__':main()
