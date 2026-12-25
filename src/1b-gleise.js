/* ===== Gleise im Hauptbahnhof =====
   Transitous kennt an vielen Hauptbahnhöfen kein Gleis; dann enden fast alle Züge auf demselben. Hier holen wir das
   echte Gleis von der Abfahrtstafel DBF (Daten der Deutschen Bahn) und führen den Weg des Zuges über die Weichen dorthin.
   Fehlt die Angabe, bekommt der Zug ein freies Gleis; das wird nirgends als Gleisnummer angezeigt. */
const DBF='https://dbf.finalrewind.org/';

/* Schienen aus einer Vektorkachel lesen (Mapbox Vector Tile, nur Ebene „transportation", nur class=rail) */
function kachelSchienen(b){
  let p=0; const aus=[], T=new TextDecoder(), v=()=>{ let r=0,s=1,c; do{ c=b[p++]; r+=(c&127)*s; s*=128; }while(c>127); return r; };
  const felder=(ende,fn)=>{ while(p<ende){ const t=v(), w=t&7; if(w===2){ const e=v()+p; fn(t>>3,e); p=e; } else if(w===0) fn(t>>3,v()); else p+=w===5?4:8; } };
  felder(b.length,(n,e)=>{ if(n!==3) return; let name='', gr=4096; const F=[], K=[], V=[];
    felder(e,(m,x)=>{ if(m===1) name=T.decode(b.subarray(p,x)); else if(m===2) F.push([p,x]); else if(m===3) K.push(T.decode(b.subarray(p,x))); else if(m===4){ let s=null; felder(x,(q,y)=>{ if(q===1) s=T.decode(b.subarray(p,y)); }); V.push(s); } else if(m===5) gr=x; });
    if(name!=='transportation') return; const kl=K.indexOf('class');
    for(const [a,z] of F){ p=a; let bahn=false, g=null, art=0; felder(z,(m,x)=>{ if(m===2){ while(p<x){ const k=v(), w=v(); if(k===kl&&V[w]==='rail') bahn=true; } } else if(m===3) art=x; else if(m===4) g=[p,x]; });
      if(!bahn||art!==2||!g) continue; p=g[0]; let x=0,y=0,L=null; const zz=()=>{ const n=v(); return n%2?-(n+1)/2:n/2; };
      while(p<g[1]){ const c=v(), n=c>>3; for(let i=0;i<n;i++){ x+=zz(); y+=zz(); if((c&7)===1) aus.push(L=[]); L.push(x*4096/gr,y*4096/gr); } } } });
  return aus;
}

/* Gleisnetz: Knoten in lokalen Metern, Weichen dürfen nur in Fahrtrichtung befahren werden */
class Gleisnetz{
  constructor(){ this.x=[]; this.y=[]; this.nb=[]; this.id=new Map(); this.netz=new Map(); }
  dazu(linien,tx,ty){ const N=4096*16384; for(const L of linien){ let vor=-1; for(let i=0;i<L.length;i+=2){ const gx=tx*4096+L[i], gy=ty*4096+L[i+1], k=gx*1e8+gy; let n=this.id.get(k);
      if(n===undefined){ n=this.x.length; this.id.set(k,n); this.x.push((gx/N-Geo.ox)/Geo.mpu); this.y.push((gy/N-Geo.oy)/Geo.mpu); this.nb.push([]); } if(vor>=0&&vor!==n) this.kante(vor,n); vor=n; } } }
  kante(a,b){ if(a===b||this.nb[a].includes(b)) return; this.nb[a].push(b); this.nb[b].push(a); }
  rastern(){ this.netz.clear(); for(let a=0;a<this.nb.length;a++) for(const b of this.nb[a]) if(a<b){ const l=Math.hypot(this.x[a]-this.x[b],this.y[a]-this.y[b]), n=Math.max(1,Math.ceil(l/12)); let alt=''; for(let i=0;i<=n;i++){ const k=Math.floor((this.x[a]+(this.x[b]-this.x[a])*i/n)/15)+'/'+Math.floor((this.y[a]+(this.y[b]-this.y[a])*i/n)/15); if(k===alt) continue; alt=k; const q=this.netz.get(k); q?q.push(a,b):this.netz.set(k,[a,b]); } } }
  nah(x,y,r,fn){ const u=Math.floor(x/15), v=Math.floor(y/15), w=Math.ceil(r/15); for(let i=-w;i<=w;i++) for(let j=-w;j<=w;j++){ const q=this.netz.get((u+i)+'/'+(v+j)); if(q) for(let k=0;k<q.length;k+=2){ const a=q[k],b=q[k+1], dx=this.x[b]-this.x[a], dy=this.y[b]-this.y[a], l2=dx*dx+dy*dy||1e-9, t=Math.max(0,Math.min(1,((x-this.x[a])*dx+(y-this.y[a])*dy)/l2)), d=Math.hypot(this.x[a]+dx*t-x,this.y[a]+dy*t-y); if(d<=r) fn(a,b,t,d,Math.sqrt(l2)); } } }
  /* Lose Enden (Kachelränder, Weichen ohne gemeinsamen Punkt) an das Gleis daneben anschließen */
  fertig(){ this.rastern(); for(let n=0;n<this.nb.length;n++){ if(this.nb[n].length!==1) continue; let best=null,bd=1.3; this.nah(this.x[n],this.y[n],1.3,(a,b,t,d,l)=>{ if(a===n||b===n) return; if(d<bd){ bd=d; best=[a,b,t,l]; } }); if(!best) continue; const [a,b,t,l]=best;
      const w=this.nb[n][0]; for(const z of t*l<1.5?[a]:(1-t)*l<1.5?[b]:[a,b]){ if(z===w) continue; this.kante(t*l<1.5||(1-t)*l<1.5?w:n,z); } } this.rastern(); }
  /* Kürzeste Wege von einem Punkt aus in beide Richtungen (Zustand = gerichtete Kante) */
  baum(m,weit=3200){ let e=null,bd=6; this.nah(m[0],m[1],6,(a,b,t,d,l)=>{ if(d<bd){ bd=d; e=[a,b,t,l]; } }); if(!e) return null; const [a,b,t,l]=e, B={d:new Map(),v:new Map(),m:[this.x[a]+(this.x[b]-this.x[a])*t,this.y[a]+(this.y[b]-this.y[a])*t],wurzel:[[a,b,(1-t)*l],[b,a,t*l]]};
    const H=[], rein=(k,s,vor)=>{ if(s>weit||(B.d.has(k)&&B.d.get(k)<=s)) return; B.d.set(k,s); B.v.set(k,vor); let i=H.push([s,k])-1; while(i){ const q=(i-1)>>1; if(H[q][0]<=H[i][0]) break; [H[q],H[i]]=[H[i],H[q]]; i=q; } };
    const raus=()=>{ const o=H[0], z=H.pop(); if(H.length){ H[0]=z; let i=0; for(;;){ let c=2*i+1; if(c>=H.length) break; if(c+1<H.length&&H[c+1][0]<H[c][0]) c++; if(H[i][0]<=H[c][0]) break; [H[c],H[i]]=[H[i],H[c]]; i=c; } } return o; };
    for(const [p,q,s] of B.wurzel) rein(p*1e6+q,s,-1);
    while(H.length){ const [s,k]=raus(); if(s>B.d.get(k)) continue; const p=Math.floor(k/1e6), q=k%1e6, ux=this.x[q]-this.x[p], uy=this.y[q]-this.y[p], ul=Math.hypot(ux,uy)||1;
      for(const r of this.nb[q]){ if(r===p) continue; const wx=this.x[r]-this.x[q], wy=this.y[r]-this.y[q], wl=Math.hypot(wx,wy)||1; if((ux*wx+uy*wy)/(ul*wl)<.55&&ul>1.5&&wl>1.5) continue; rein(q*1e6+r,s+wl,k); } }
    return B; }
  weg(B,k){ const o=[]; while(k>=0){ const q=k%1e6; o.push(this.x[q],this.y[q]); k=B.v.get(k); } const r=[B.m[0],B.m[1]]; for(let i=o.length-2;i>=0;i-=2) r.push(o[i],o[i+1]); return r; }   // von m bis Ende der Kante k
  /* Haltepunkt eines Gleises; endet das Gleis am Prellbock, hält der Zug kurz davor */
  halt(m){ const B=this.baum(m,700); if(!B) return null; const tief=[0,1].map(i=>{ const [p,q]=B.wurzel[i]; let t=0, end=-1; const S=[p*1e6+q], da=new Set(S); while(S.length){ const k=S.pop(); if(!B.d.has(k)) continue; const s=B.d.get(k); if(s>t){ t=s; end=k; } const c=k%1e6; for(const r of this.nb[c]){ const n=c*1e6+r; if(B.v.get(n)===k&&!da.has(n)){ da.add(n); S.push(n); } } } return {t,end}; });
    const i=tief[0].t<=tief[1].t?0:1; if(tief[i].t>450||tief[1-i].t<500) return {m:B.m,kopf:false}; const w=this.weg(B,tief[i].end); let rest=7; for(let j=w.length-4;j>=0;j-=2){ const l=Math.hypot(w[j+2]-w[j],w[j+3]-w[j+1]); if(l>=rest) return {m:[w[j+2]+(w[j]-w[j+2])*rest/l,w[j+3]+(w[j+1]-w[j+3])*rest/l],kopf:true}; rest-=l; } return {m:B.m,kopf:true}; }
  /* Weg P (Bahnhof am Anfang) so ändern, dass er am Haltepunkt des Baums B beginnt und über Weichen auf P einschwenkt.
     Findet sich kein Weichenweg, zieht er im Gleisvorfeld sanft auf ein Nachbargleis hinüber. */
  umleiten(P,B){ for(const r of [3.2,8,15,45]){ const w=this.suche(P,B,r); if(w) return w; } return null; }
  suche(P,B,nah){ let c=0, soll=nah<4?60:450; for(let i=0;i+3<P.length;i+=2){ const ax=P[i],ay=P[i+1],bx=P[i+2],by=P[i+3], l=Math.hypot(bx-ax,by-ay); if(!l) continue; const ux=(bx-ax)/l, uy=(by-ay)/l;
      while(soll<=c+l){ const s=soll-c; let best=-1, bs=1e9, bt=null; this.nah(ax+ux*s,ay+uy*s,nah,(a,b,t,d,kl)=>{ for(const [p,q,u] of [[a,b,t],[b,a,1-t]]){ const k=p*1e6+q, z=B.d.get(k); if(z===undefined) continue; if(((this.x[q]-this.x[p])*ux+(this.y[q]-this.y[p])*uy)/kl<.85) continue; const r=z-(1-u)*kl; if(r<1) continue; if(r+d*30<bs){ bs=r+d*30; best=k; bt=[p,q,u,d,r]; } } });
        if(best>=0&&bt[4]<soll*1.08+320){ const vor=B.v.get(best), w=vor>=0?this.weg(B,vor):[B.m[0],B.m[1]], [p,q,u,d]=bt; w.push(this.x[p]+(this.x[q]-this.x[p])*u,this.y[p]+(this.y[q]-this.y[p])*u);
          let k=i+2, frei=Math.max(12,d*9)-(l-s); while(frei>0&&k+3<P.length){ frei-=Math.hypot(P[k+2]-P[k],P[k+3]-P[k+1]); k+=2; } if(frei<0){ const L=Math.hypot(P[k]-P[k-2],P[k+1]-P[k-1])||1, f=Math.max(0,1+frei/L); w.push(P[k-2]+(P[k]-P[k-2])*f,P[k-1]+(P[k+1]-P[k-1])*f); } for(;k<P.length;k++) w.push(P[k]); return {p:w,ab:soll,quer:d}; }
        soll+=12; if(soll>3000) return null; }
      c+=l; } return null; }
}
const umgedreht=P=>{ const o=new Array(P.length); for(let i=0;i<P.length;i+=2){ o[P.length-2-i]=P[i]; o[P.length-1-i]=P[i+1]; } return o; };

/* Haltepunkte der Gleise, aus OpenStreetMap (railway=stop): Gleis:Länge,Breite. dbf = Name auf der Abfahrtstafel, re = Name bei Transitous */
const BAHNHOF={
  leipzig:{dbf:'Leipzig Hbf',re:/^Leipzig Hbf$/,g:'6:12.38115,51.34613 7:12.38134,51.34606 8:12.38143,51.34602 9:12.38161,51.34595 10:12.38170,51.34591 11:12.38187,51.34584 12:12.38198,51.34580 13:12.38214,51.34573 14:12.38224,51.34569 15:12.38242,51.34563 16:12.38253,51.34559 17:12.38271,51.34553 18:12.38278,51.34546 19:12.38295,51.34539 20:12.38303,51.34535 21:12.38321,51.34528 22:12.38332,51.34524 23:12.38349,51.34516 18a:12.38413,51.34662 8a:12.38279,51.34719'},
  hamburg:{dbf:'Hamburg Hbf',re:/^Hamburg Hbf$/,g:'5:10.00745,53.55250 6:10.00727,53.55248 7:10.00683,53.55316 8:10.00664,53.55313 11:10.00695,53.55186 12:10.00673,53.55183 13:10.00646,53.55217 14:10.00630,53.55215'},
  koeln:{dbf:'Köln Hbf',re:/^Köln Hbf$/,g:'1:6.95855,50.94254 2:6.95865,50.94258 3:6.95880,50.94267 4:6.95888,50.94270 5:6.95905,50.94277 6:6.95912,50.94280 7:6.95927,50.94287 8:6.95936,50.94290 9:6.95950,50.94296 10:6.95956,50.94298 11:6.95907,50.94365'},
  frankfurt:{dbf:'Frankfurt(Main)Hbf',re:/^Frankfurt \(Main\) Hauptbahnhof$/,g:'1:8.66335,50.10586 2:8.66330,50.10590 3:8.66321,50.10599 4:8.66316,50.10606 5:8.66307,50.10616 6:8.66305,50.10619 7:8.66296,50.10629 8:8.66292,50.10632 9:8.66283,50.10642 10:8.66278,50.10648 11:8.66269,50.10658 12:8.66264,50.10663 13:8.66255,50.10673 14:8.66250,50.10678 15:8.66242,50.10687 16:8.66237,50.10693 17:8.66228,50.10702 18:8.66223,50.10707 19:8.66215,50.10716 20:8.66211,50.10721 21:8.66203,50.10728 22:8.66196,50.10736 23:8.66187,50.10745 24:8.66139,50.10732 1a:8.66144,50.10500'},
  bonn:{dbf:'Bonn Hbf',re:/^Bonn Hbf$/,g:'1:7.09683,50.73212 2:7.09680,50.73209 3:7.09674,50.73200 4:7.09669,50.73192 5:7.09666,50.73189'},
  kiel:{dbf:'Kiel Hbf',re:/^Kiel Hbf$/,g:'1:10.13157,54.31376 2:10.13168,54.31427 3:10.13102,54.31331 4:10.13086,54.31334 5:10.13114,54.31404 6:10.13072,54.31351 6a:10.13122,54.31449 2b:10.13109,54.31310'},
  schwerin:{dbf:'Schwerin Hbf',re:/^Schwerin Hauptbahnhof$/,g:'1:11.40775,53.63475 2:11.40754,53.63545 3:11.40747,53.63531 4:11.40730,53.63448 1b:11.40772,53.63629 4b:11.40726,53.63615'},
  magdeburg:{dbf:'Magdeburg Hbf',re:/^Magdeburg Hbf$/,g:'1:11.62766,52.13058 2:11.62748,52.13059 3:11.62743,52.13060 4:11.62723,52.13062 5:11.62717,52.13063 6:11.62631,52.13042 7:11.62624,52.13042 8:11.62607,52.13070 9:11.62565,52.12884 6a:11.62624,52.13017 6b:11.62646,52.13092'},
  halle:{dbf:'Halle(Saale)Hbf',re:/^Halle \(Saale\) Hbf$/,g:'1:11.98611,51.47721 2:11.98651,51.47690 3:11.98668,51.47697 4:11.98679,51.47700 5:11.98697,51.47701 6:11.98707,51.47704 7:11.98723,51.47710 8:11.98778,51.47739 9:11.98796,51.47744 10:11.98807,51.47747 11:11.98822,51.47751 12:11.98831,51.47754 13:11.98847,51.47759'},
  erfurt:{dbf:'Erfurt Hbf',re:/^Erfurt Hbf$/,g:'1:11.03812,50.97262 2:11.03821,50.97253 3:11.03953,50.97284 4:11.03958,50.97275 5:11.03962,50.97272 6:11.03657,50.97184 7:11.03660,50.97180 8:11.03891,50.97240 9:11.03884,50.97228 10:11.03844,50.97206 3a:11.03657,50.97193 8a:11.03669,50.97173'},
  nuernberg:{dbf:'Nürnberg Hbf',re:/^Nürnberg Hbf$/,g:'1:11.08203,49.44581 2:11.08204,49.44578 3:11.08210,49.44567 4:11.08211,49.44564 5:11.08216,49.44553 6:11.08218,49.44550 7:11.08223,49.44539 8:11.08225,49.44535 9:11.08229,49.44525 12:11.08236,49.44514 13:11.08240,49.44504 14:11.08242,49.44500 15:11.08246,49.44491 16:11.08249,49.44486 17:11.08253,49.44477 18:11.08255,49.44473 19:11.08258,49.44465 20:11.08261,49.44460 21:11.08266,49.44453 22:11.08266,49.44449 23:11.08270,49.44440 30:11.08438,49.44632'},
  augsburg:{dbf:'Augsburg Hbf',re:/^Augsburg Hbf$/,g:'1:10.88606,48.36549 2:10.88600,48.36547 3:10.88587,48.36542 4:10.88582,48.36540 5:10.88569,48.36535 6:10.88564,48.36533 7:10.88551,48.36528 8:10.88546,48.36526 9:10.88533,48.36521 10:10.88527,48.36518 12:10.88514,48.36514 101:10.88720,48.36435 501:10.88692,48.36407 801:10.88415,48.36663 901:10.88655,48.36395'},
  berlin:{dbf:'Berlin Hbf',re:/^S\+U Berlin Hauptbahnhof$/,g:'1:13.36902,52.52475 2:13.36923,52.52481 3:13.36931,52.52481 4:13.36953,52.52483 5:13.36961,52.52485 6:13.36983,52.52488 7:13.36991,52.52489 8:13.37013,52.52492 11:13.36956,52.52474 12:13.36946,52.52491 13:13.36944,52.52494 14:13.36933,52.52510 15:13.37003,52.52518 16:13.36920,52.52528'},
  mainz:{dbf:'Mainz Hbf',re:/^Mainz, Hauptbahnhof$/,g:'1:8.25880,50.00136 2:8.25875,50.00134 3:8.25858,50.00128 4:8.25854,50.00126 5:8.25837,50.00121 6:8.25832,50.00119 8:8.25820,50.00114 11:8.25763,50.00293 6b:8.25803,50.00151 2b:8.25846,50.00167 8b:8.25790,50.00147 4b:8.25825,50.00159 1b:8.25851,50.00169 5b:8.25801,50.00161 8a:8.25841,50.00091 6a:8.25853,50.00095 5a:8.25858,50.00097 4a:8.25874,50.00103 3a:8.25879,50.00105 2a:8.25896,50.00111 1a:8.25901,50.00113'},
  darmstadt:{dbf:'Darmstadt Hbf',re:/^Darmstadt Hauptbahnhof$/,g:'1:8.63038,49.87214 3:8.63008,49.87333 4:8.62991,49.87333 5:8.62980,49.87333 6:8.62964,49.87332 7:8.62952,49.87331 8:8.62938,49.87332 9:8.62927,49.87330 10:8.62914,49.87330 11:8.62902,49.87328 12:8.62886,49.87326'},
  kassel:{dbf:'Kassel-Wilhelmshöhe',re:/Wilhelmsh/,g:'1:9.44693,51.31136 2:9.44722,51.31141 3:9.44728,51.31143 4:9.44752,51.31147 7:9.44775,51.31149 8:9.44800,51.31155 9:9.44807,51.31157 10:9.44834,51.31162'}
};

const gleisText=g=>String(g||'').replace(/^(Gleis|Gl\.?)\s*/i,'');
const Gleise={k:null,netz:null,B:null,laedt:false,dran:0,plan:null,versucht:false,
  leeren(){ this.k=Z.rk; this.b=BAHNHOF[Z.rk]||null; this.netz=null; this.B=null; this.laedt=false; this.dran=0; this.plan=null; this.versucht=false; this.lauf=(this.lauf||0)+1;
    if(this.b){ this.orte=this.b.g.split(' ').map(x=>{ const [g,o]=x.split(':'), [a,c]=o.split(',').map(Number); return [g,a,c]; }); const n=this.orte.length; this.c=[this.orte.reduce((s,o)=>s+o[1],0)/n,this.orte.reduce((s,o)=>s+o[2],0)/n]; this.xy=Geo.xy(...this.c); } },
  /* Läuft nebenbei: lädt erst, wenn man nah am Bahnhof ist, und fragt die Tafel höchstens alle drei Minuten */
  pflege(){ if(this.k!==Z.rk) this.leeren(); if(!this.b||Z.pause||document.hidden) return; const c=map.getCenter(), [x,y]=Geo.xy(c.lng,c.lat); if(map.getZoom()<13.8||Math.hypot(x-this.xy[0],y-this.xy[1])>2600) return;
    if(!this.netz&&!this.laedt) this.ladeNetz(); if(Date.now()>this.dran){ this.dran=Date.now()+18e4; this.ladeTafel(); } },
  async ladeNetz(){ const q=map.getSource('omt'), u=q&&q.tiles&&q.tiles[0], lauf=this.lauf; if(!u) return; this.laedt=true;
    try{ const N=new Gleisnetz(), n=16384, tx=Math.floor((this.c[0]+180)/360*n), ty=Math.floor(Geo.my(this.c[1])*n), K=[]; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) K.push([tx+a,ty+b]);
      const D=await Promise.all(K.map(async([a,b])=>{ const r=await fetch(u.replace('{z}',14).replace('{x}',a).replace('{y}',b)); if(r.status===204) return null; if(!r.ok) throw new Error('HTTP '+r.status); return new Uint8Array(await r.arrayBuffer()); }));
      if(lauf!==this.lauf) return; D.forEach((d,i)=>d&&d.length&&N.dazu(kachelSchienen(d),...K[i])); N.fertig(); this.B=new Map(); for(const [g,a,c] of this.orte){ const h=N.halt(Geo.xy(a,c)), B=h&&N.baum(h.m); if(B) this.B.set(g,B); } this.netz=N; this.alle();
    }catch(e){ console.warn('Gleisnetz:',e); if(lauf===this.lauf) setTimeout(()=>{ if(lauf===this.lauf) this.laedt=false; },6e4); } },
  async ladeTafel(){ const lauf=this.lauf; try{ const j=await holeJson(DBF+encodeURIComponent(this.b.dbf)+'.json?version=3&past=1'); if(lauf!==this.lauf) return; if(!j.departures) throw new Error(j.error||'leer');
      const nr=new Map(), zeit=new Map(), rein=(k,d)=>zeit.has(k)?zeit.get(k).push(d):zeit.set(k,[d]); for(const d of j.departures){ if(!d.platform) continue; if(d.trainNumber) nr.set(String(d.trainNumber),d); const l=String(d.train).split(' ').pop(); if(d.scheduledArrival) rein(l+'|an|'+d.scheduledArrival,d); if(d.scheduledDeparture) rein(l+'|ab|'+d.scheduledDeparture,d); }
      this.plan={nr,zeit};
    }catch(e){ console.warn('Abfahrtstafel:',e); if(lauf!==this.lauf) return; this.dran=Date.now()+6e5; } this.versucht=true; this.alle(); },
  /* Gleis laut Tafel: über die Zugnummer, sonst über Linie und Planzeit, wenn das eindeutig ist */
  tafel(linie,nr,san,sab){ if(!this.plan) return null; const n=nr||(/^[A-Za-z]+ (\d+)$/.exec(linie)||[])[1], d=n&&this.plan.nr.get(n); if(d) return d.platform; for(const [r,t] of [['ab',sab],['an',san]]){ const L=t&&this.plan.zeit.get(linie+'|'+r+'|'+uhr(t)); if(L&&L.length===1) return L[0].platform; } return null; },
  nummer(f){ return f&&f.gl&&f.gl.tafel||null; },
  halt(f){ const T=f.teile; if(!this.b||!T||!/^(REGIO|FERN|SUBURBAN)$/.test(f.art)) return null; for(let j=0;j<=T.length;j++){ const an=T[j-1], ab=T[j]; if(this.b.re.test(an?an.nach:ab.von)) return {an,ab,von:(an?an.an:ab.ab)-15e4,bis:(ab?ab.ab:an.an)+15e4,gleis:an?an.nachGl:ab.vonGl}; } return null; },
  probe(h,g){ const B=this.B.get(g), N=this.netz; if(!B) return null; let quer=0; const o={}; for(const s of ['an','ab']){ const t=h[s]; if(!t) continue; const w=N.umleiten(s==='an'?umgedreht(t.p0):t.p0,B); if(!w) return null; quer=Math.max(quer,w.quer); o[s]=s==='an'?umgedreht(w.p):w.p; } o.quer=quer; return o; },
  /* bekanntes Gleis auf die Teilstücke anwenden; true, wenn sich der Weg geändert hat */
  anwenden(f){ if(!this.netz) return false; const h=this.halt(f), g=f.gl&&!f.gl.fest?f.gl.g:null; if(!h) return false; let neu=false; const S=['an','ab'].filter(s=>h[s]); if(g&&S.some(s=>h[s].gk!==g)){ const o=this.probe(h,g); for(const s of S){ h[s].gk=g; h[s].pg=o?o[s]:null; } }
    const alle=g&&S.every(s=>h[s].pg); for(const s of S){ const p=alle?h[s].pg:h[s].p0; if(h[s].p!==p){ h[s].p=p; neu=true; } } return neu; },
  frei(g,h,f){ for(const o of fahrten.values()) if(o!==f&&o.gl&&o.gl.g&&parseInt(o.gl.g)===parseInt(g)&&o.gl.von<h.bis&&o.gl.bis>h.von) return false; return true; },
  /* Alle Züge zuordnen: erst die mit bekanntem Gleis, dann die übrigen auf freie Gleise */
  alle(){ if(!this.b||!this.netz||!this.versucht) return; const offen=[], jetzt=zeitJetzt(); for(const f of fahrten.values()){ const h=this.halt(f); if(!h) { f.gl=null; continue; }
      const t=this.tafel(f.linie,f.nr,h.an&&h.an.san,h.ab&&h.ab.sab); if(t){ const g=this.B.has(t)?t:(/^\d+/.exec(t)||[])[0]; f.gl={g:this.B.has(g)?g:null,tafel:t,von:h.von,bis:h.bis}; } else if(f.gl&&f.gl.tafel){ f.gl.von=h.von; f.gl.bis=h.bis; } else if(h.gleis) f.gl={g:gleisText(h.gleis),fest:true,tafel:null,von:h.von,bis:h.bis}; else if(f.art==='SUBURBAN') f.gl=null; else offen.push([f,h]); }
    for(const [f,h] of offen){ if(f.gl&&this.frei(f.gl.g,h,f)){ f.gl.von=h.von; f.gl.bis=h.bis; continue; } f.gl=null; const p=h.an?h.an.p0.slice(-2):h.ab.p0.slice(0,2); let best=null, bw=1e9;
      for(const [g,B] of this.B){ if(!/^\d\d?$/.test(g)||!this.frei(g,h,f)) continue; const o=this.probe(h,g); if(!o) continue; const w=Math.hypot(B.m[0]-p[0],B.m[1]-p[1])+o.quer*20; if(w<bw){ bw=w; best=g; } } if(best) f.gl={g:best,tafel:null,von:h.von,bis:h.bis}; }
    for(const f of fahrten.values()){ if(!f.weg||!this.anwenden(f)) continue; const a=ort(f,jetzt); baue(f); if(!f.weg) continue; f.ox=f.oy=0; const n=ort(f,jetzt), dx=a.x-n.x, dy=a.y-n.y; if(Math.hypot(dx,dy)<40){ f.ox=dx; f.oy=dy; f.ot=jetzt; } } }
};
