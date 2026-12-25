/* ===== Abstand =====
   Die Zeiten sind auf ganze Minuten gerundet, deshalb liegen Fahrzeuge rechnerisch oft am selben Fleck. Hier hält das hintere
   an, bis das vordere Platz macht, und holt danach wieder auf. f.a.d = Meter hinter der berechneten Lage, f.a.q = seitlicher
   Versatz beim Vorbeifahren, f.a.weg = ausgeblendet, weil am Start noch oder am Ziel schon ein anderes Fahrzeug steht. */
const Abstand={t:0,P:[],G:new Map(),LUECKE:1.8,
  breite:f=>f.art==='TRAM'||f.art==='BUS'||f.art==='COACH'?2.55:2.9,
  gruppe:{TRAM:3,BUS:1,COACH:1,SUBWAY:2,SUBURBAN:4,REGIO:4,FERN:4},   // nur wer sich wirklich einen Fahrweg teilt; Brücken und Tunnel zählen nicht
  quer:f=>(f.art==='BUS'||f.art==='COACH'?1.7:0)+(f.a?f.a.q:0),
  leeren(){ if(this.t){ this.t=0; for(const f of fahrten.values()) f.a=null; } },
  /* Punkte entlang aller sichtbaren Fahrzeuge in ein Raster legen */
  belegen(L){ const P=this.P, G=this.G, o=_a1, u=_a2; P.length=0; G.clear(); for(const f of L){ const a=f.a; if(a.weg) continue; const h=a.h, n=Math.max(1,Math.ceil(2*h/6)), q=this.quer(f);
      for(let i=0;i<=n;i++){ const s=a.s-h+2*h*i/n; anWeg(f,s+.5,o); anWeg(f,s-.5,u); const l=Math.hypot(o.x-u.x,o.y-u.y)||1, c=(o.x-u.x)/l, e=(o.y-u.y)/l, x=(o.x+u.x)/2-e*q, y=(o.y+u.y)/2+c*q; if(i===(n>>1)){ a.x=x; a.y=y; a.c=c; a.e=e; }
        const k=(Math.floor(x/12)+9000)*20000+Math.floor(y/12)+9000, z=G.get(k); z?z.push(P.length):G.set(k,[P.length]); P.push(x,y,c,e,f); } } },
  /* Wer ist vorn? Einmal entschieden bleibt es dabei, solange beide beieinander sind. */
  paar(f,g,t){ let p=f.a.p.get(g); if(p&&t-p.z<4e3&&g.a.p.get(f)===p){ p.z=t; return p; } const a=f.a, b=g.a, v=(b.x-a.x)*(a.c+b.c)/2+(b.y-a.y)*(a.e+b.e)/2; let l=v>0?g:f;
    if(Math.abs(v)<5){ const d=f.A[f.k]-g.A[g.k]||f.D[f.k]-g.D[g.k]||f.hash-g.hash; l=d>0?g:f; } p={l,frei:false,z:t}; a.p.set(g,p); b.p.set(f,p); return p; },
  /* Wie weit darf f vor? Tastet den eigenen Weg vor sich ab. */
  grenze(f,t,vor){ const a=f.a, P=this.P, o=_a1, u=_a2, q=this.quer(f), wf=this.breite(f), T=_at; T.clear(); a.lim=1e9; a.vorn=null; a.zieh=0; let aus=0; const gr=this.gruppe[f.art]; const bug=a.s+a.h;
    for(let s=a.s-a.h-3, e=a.s+a.h+vor;s<=e;s+=6){ anWeg(f,s+.5,o); anWeg(f,s-.5,u); const l=Math.hypot(o.x-u.x,o.y-u.y)||1, c=(o.x-u.x)/l, z=(o.y-u.y)/l, x=(o.x+u.x)/2-z*q, y=(o.y+u.y)/2+c*q, i0=Math.floor(x/12)+9000, j0=Math.floor(y/12)+9000;
      for(let i=i0-1;i<=i0+1;i++) for(let j=j0-1;j<=j0+1;j++){ const N=this.G.get(i*20000+j); if(N) for(const n of N){ const g=P[n+4]; if(g===f||!(gr&this.gruppe[g.art])) continue; const w=P[n+2]*c+P[n+3]*z, dx=P[n]-x, dy=P[n+1]-y, la=dx*c+dy*z; if(la>3.1||la<-3.1) continue; const lq=Math.abs(dy*c-dx*z); if(lq>6.5) continue; const b=(wf+this.breite(g))/2;
          if(w<-.6){ const m=b+.2, l0=dy*c-dx*z+a.q+g.a.q; if(Math.abs(l0)<m){ const e=l0>.6?(l0-m)/2:(l0+m)/2; if(Math.abs(e)>Math.abs(aus)) aus=e; } continue; }   // Gegenverkehr auf derselben Linie: jeder weicht zur Hälfte aus, möglichst nach rechts
          if(w<.3){ if(gr<4&&lq<b+1&&s>bug&&g.a.vorn!==f){ const q=a.p.get(g); if(!q||q.l!==g) a.p.set(g,{l:g,frei:false,z:t}); else q.z=t; if(!(q&&q.frei)&&s-3-a.h-1.5<a.lim&&s-3-bug>-1){ a.lim=s-3-a.h-1.5; a.vorn=g; } } continue; }   // steht quer im Weg: davor warten
          let r=T.get(g); if(!r) T.set(g,r={m:1e9}); if(lq<b+.12&&s+la<r.m) r.m=s+la; } } }
    for(const [g,r] of T){ if(r.m>1e8&&!a.p.has(g)) continue; const p=this.paar(f,g,t); if(p.l!==g) continue; if(p.frei) a.zieh=Math.min(a.zieh,this.quer(g)-2.85-(q-a.q)); const m=r.m-a.h-this.LUECKE; if(m<a.lim){ a.lim=m; a.vorn=g; } } if(!a.zieh) a.zieh=aus; },
  schritt(t,x,y,r){ const dt=(t-this.t)/1e3, alle=!(dt>0&&dt<2), L=[], neu=[]; this.t=t;
    for(const f of fahrten.values()){ if(!f.weg||f.art==='FERRY'||f.art==='FUNICULAR'||!sichtbar(f,t)){ f.a=null; continue; } const h=laenge(f)/2, roh=mitte(f,strecke(f,t),t); anWeg(f,roh,_a1); if(Math.abs(_a1.x-x)>r||Math.abs(_a1.y-y)>r){ f.a=null; continue; }
      let a=f.a; const erst=!a||alle; if(erst) a=f.a={d:0,q:0,v:0,p:new Map(),warte:0,ende:false,weg:false,s:roh,roh,pfad:f.weg};
      const gleich=a.pfad===f.weg; a.vr=gleich&&!alle&&!erst?Math.max(0,(roh-a.roh)/dt):0; a.s0=gleich?a.s:roh-a.d; a.pfad=f.weg; a.roh=roh; a.h=h; a.lo=0; for(const k of f.wende||[]) if(roh>=f.S[k]+h-.5) a.lo=f.S[k];
      if(a.p.size>12) for(const [g,p] of a.p) if(t-p.z>6e3) a.p.delete(g);
      a.neu=erst||a.weg; if(a.neu){ a.s=roh; a.weg=a.ende; neu.push(f); } else a.s=a.s0; L.push(f); }
    this.belegen(L);
    // Neu im Bild: gleich an die richtige Stelle hinter dem Vordermann setzen
    for(let n=0;n<14&&neu.length;n++){ let anders=false; for(const f of neu){ const a=f.a; if(a.weg) continue; this.grenze(f,t,0); if(a.lim>=a.s-.05) continue; anders=true; a.s=a.lim; if(a.s<a.lo+a.h-.5||a.roh-a.s>320) a.weg=true; } if(!anders) break; this.belegen(L); }
    for(const f of neu){ const a=f.a; if(a.weg){ a.s=a.roh; a.v=0; a.warte+=alle?0:dt; } a.d=a.roh-a.s; }
    if(!alle) for(const f of L){ const a=f.a; if(a.neu) continue; const vm=ARTEN[f.art].vmax; this.grenze(f,t,10+a.v*a.v/3+a.v); const g=a.vorn, s0=a.s0, platz=a.lim-s0;
      let v=a.d>.05?Math.min(vm,a.v+1.2*dt,Math.sqrt(2.4*Math.max(0,a.roh-s0))+a.vr):1e3; if(g) v=Math.min(v,Math.sqrt(3*Math.max(0,platz))+g.a.v*.95);
      let s=Math.min(a.roh,s0+v*dt); if(platz<-5&&a.p.has(g)) a.p.get(g).frei=true; if(s>a.lim) s=Math.max(s0,a.lim);   /* steckt schon tief drin: daneben vorbei, nie rückwärts */
      s=Math.min(a.roh,s); if(a.roh-s<.02) s=a.roh;
      a.s1=s; if(g&&platz<4&&a.roh-s>1){ a.warte+=dt; const n=g.A.length-1; if(g!==Z.wahl&&t>g.A[n]+8e3) g.a.ende=true; if(a.warte>100||a.roh-s>320){ const p=a.p.get(g); if(p) p.frei=true; a.warte=60; } } else if(a.roh-s<1) a.warte=0;
      const z=a.zieh-a.q; a.q+=Math.sign(z)*Math.min(Math.abs(z),1.7*dt); }
    if(!alle) for(const f of L){ const a=f.a; if(a.neu) continue; a.v+=((a.s1-a.s0)/dt-a.v)*Math.min(1,dt*6); a.s=a.s1; a.d=a.roh-a.s; if(a.ende) a.weg=true; }
    return L; }
};
const _a1={x:0,y:0}, _a2={x:0,y:0}, _at=new Map();
