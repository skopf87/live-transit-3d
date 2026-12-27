/* ===== Regionen =====
   Eine neue Stadt braucht nur eine Zeile: stadt(Name, Länge, Breite, [Autobahnen], {Farben}).
   Autobahnen werden für Staumeldungen abgefragt;
   farben = typische Fahrzeugfarben [Lack, Zweitfarbe]. */
const rahmen=(c,a=.085,b=.14)=>[c[1]-a,c[0]-b,c[1]+a,c[0]+b].map(x=>+x.toFixed(3));
const stadt=(name,lon,lat,ab,farben={},x={})=>({name,c:[lon,lat],z:13.1,bb:rahmen([lon,lat]),ab,farben,gelenk:/^$/,...x});
const ROT=['#d8121f','#f4f4f0'], BLAU=['#f2f4f6','#1c63b7'];
const REGIONEN = {
  dresden:  {name:'Dresden',  c:[13.7385,51.0530], z:13.1, bb:[50.97,13.57,51.14,13.95], ab:['A4','A13','A17'], vvo:true,
             farben:{TRAM:['#ffd21a','#2b2e33'], BUS:['#ffd21a','#f4f4f0'], SUBURBAN:['#d8121f','#f2f2f2'], FERRY:['#f4f4f0','#ffd21a'], FUNICULAR:['#ffd21a','#f4f4f0']}, gelenk:/^6\d$/},
  leipzig:  {name:'Leipzig',  c:[12.3790,51.3405], z:13.1, bb:[51.25,12.22,51.45,12.56], ab:['A9','A14','A38'],
             farben:{TRAM:['#f7cf1d','#1d4f9e'], BUS:['#f7cf1d','#1d4f9e'], SUBURBAN:['#cfd5d8','#3a9d4b']}, gelenk:/^(60|70|80|90)$/},
  chemnitz: {name:'Chemnitz', c:[12.9210,50.8335], z:13.1, bb:[50.75,12.78,50.91,13.04], ab:['A4','A72'], farben:{}, gelenk:/^$/},
  zwickau:  {name:'Zwickau',  c:[12.4950,50.7185], z:13.2, bb:[50.65,12.40,50.80,12.60], ab:['A4','A72'], farben:{}, gelenk:/^$/},
  plauen:   {name:'Plauen',   c:[12.1355,50.4955], z:13.2, bb:[50.44,12.04,50.55,12.23], ab:['A72'], farben:{}, gelenk:/^$/},
  goerlitz: {name:'Görlitz',  c:[14.9850,51.1500], z:13.2, bb:[51.08,14.88,51.22,15.04], ab:['A4'], farben:{}, gelenk:/^$/}
,
  berlin:      stadt('Berlin',13.4000,52.5170,['A10','A100','A111','A113','A115'],{TRAM:['#f2d11f','#f4f4f0'],BUS:['#f2d11f','#2b2e33'],SUBWAY:['#f2d11f','#2b2e33'],SUBURBAN:['#b8322a','#e8b730']},{gelenk:/^(M|X)?\d*[02468]$/}),
  hamburg:     stadt('Hamburg',9.9930,53.5530,['A1','A7','A23','A24','A255'],{SUBWAY:['#d3d8db','#d8121f'],BUS:['#f4f4f0','#d8121f']}),
  muenchen:    stadt('München',11.5750,48.1390,['A8','A9','A94','A95','A96','A99'],{TRAM:BLAU,SUBWAY:BLAU,BUS:BLAU}),
  koeln:       stadt('Köln',6.9560,50.9400,['A1','A3','A4','A57','A59','A555'],{TRAM:['#f4f4f0','#d8121f'],SUBWAY:['#f4f4f0','#d8121f'],BUS:['#f4f4f0','#d8121f']}),
  frankfurt:   stadt('Frankfurt',8.6780,50.1120,['A3','A5','A66','A648','A661'],{TRAM:['#0a9ba5','#f4f4f0'],SUBWAY:['#0a9ba5','#f4f4f0']}),
  stuttgart:   stadt('Stuttgart',9.1800,48.7800,['A8','A81','A831'],{SUBWAY:['#f7c600','#f4f4f0']}),
  duesseldorf: stadt('Düsseldorf',6.7830,51.2250,['A3','A44','A46','A52','A57','A59']),
  dortmund:    stadt('Dortmund',7.4650,51.5130,['A1','A2','A40','A45']),
  essen:       stadt('Essen',7.0120,51.4560,['A2','A40','A42','A44','A52']),
  bochum:      stadt('Bochum',7.2190,51.4810,['A40','A42','A43','A44','A448']),
  bonn:        stadt('Bonn',7.1000,50.7330,['A59','A555','A562','A565']),
  bielefeld:   stadt('Bielefeld',8.5320,52.0230,['A2','A33']),
  muenster:    stadt('Münster',7.6270,51.9610,['A1','A43']),
  hannover:    stadt('Hannover',9.7360,52.3750,['A2','A7','A37','A352'],{SUBWAY:['#9cc22d','#2b2e33'],TRAM:['#9cc22d','#2b2e33']}),
  kiel:        stadt('Kiel',10.1330,54.3220,['A210','A215']),
  rostock:     stadt('Rostock',12.1250,54.0980,['A19','A20']),
  schwerin:    stadt('Schwerin',11.4130,53.6300,['A14','A24']),
  potsdam:     stadt('Potsdam',13.0600,52.3960,['A10','A115']),
  magdeburg:   stadt('Magdeburg',11.6330,52.1300,['A2','A14']),
  halle:       stadt('Halle',11.9700,51.4830,['A14','A38','A143']),
  erfurt:      stadt('Erfurt',11.0300,50.9780,['A4','A71']),
  jena:        stadt('Jena',11.5870,50.9270,['A4']),
  gera:        stadt('Gera',12.0820,50.8790,['A4','A9']),
  nuernberg:   stadt('Nürnberg',11.0770,49.4520,['A3','A6','A9','A73'],{TRAM:ROT,SUBWAY:ROT,BUS:ROT}),
  augsburg:    stadt('Augsburg',10.8960,48.3680,['A8']),
  wuerzburg:   stadt('Würzburg',9.9330,49.7920,['A3','A7','A81']),
  ulm:         stadt('Ulm',9.9900,48.3990,['A7','A8']),
  karlsruhe:   stadt('Karlsruhe',8.4040,49.0090,['A5','A8','A65']),
  mannheim:    stadt('Mannheim',8.4680,49.4880,['A5','A6','A61','A650','A656']),
  freiburg:    stadt('Freiburg',7.8480,47.9960,['A5']),
  mainz:       stadt('Mainz',8.2650,49.9990,['A60','A63','A66','A643','A671']),
  darmstadt:   stadt('Darmstadt',8.6510,49.8730,['A5','A67']),
  kassel:      stadt('Kassel',9.4940,51.3150,['A7','A44','A49']),
  saarbruecken:stadt('Saarbrücken',6.9950,49.2350,['A1','A6','A620','A623'])
};

/* Deutschlandkarte: Übersicht ohne Abfragen; Details nur für einen lokalen Ausschnitt. */
const DE='deutschland', DE_BB=[47.2,5.85,55.15,15.10];
const DE_KARTE={name:'Deutschland',c:[10.4,51.15],z:5.7,bb:DE_BB,ab:[],farben:{},gelenk:/^$/};
const DE_ZOOM=10.5, DE_WARTE=15e3;
function deAusschnitt(c,z){
  if(!Number.isFinite(z)||z<DE_ZOOM||!c.every(Number.isFinite)) return null;
  const [x,y]=c,[s,w,n,o]=DE_BB;
  if(x<w||x>o||y<s||y>n) return null;
  const bb=rahmen([x,y],.14,.24).map((v,i)=>i<2?Math.max(v,DE_BB[i]):Math.min(v,DE_BB[i]));
  return {...DE_KARTE,c:[x,y],bb};
}
function deImAusschnitt(c,b){ return c[0]>=b[1]&&c[0]<=b[3]&&c[1]>=b[0]&&c[1]<=b[2]; }

/* ===== Verkehrsmittel =====
   vmax in m/s, halt = angenommene Haltezeit in s, wagen = Längen der Wagen in m */
const ARTEN = {
  TRAM:     {name:'Straßenbahn', farbe:'#c8102e', vmax:17, halt:18, lack:'#f1f1ec'},
  BUS:      {name:'Bus',         farbe:'#8e3a8e', vmax:18, halt:14, lack:'#f1f1ec'},
  SUBURBAN: {name:'S-Bahn',      farbe:'#2e8b3a', vmax:40, halt:40, lack:'#d8121f'},
  SUBWAY:   {name:'U-/Stadtbahn',      farbe:'#115d91', vmax:22, halt:25, lack:'#f1f1ec'},
  REGIO:    {name:'Regionalzug', farbe:'#d9601a', vmax:44, halt:50, lack:'#e9ebec'},
  FERN:     {name:'Fernzug',     farbe:'#5b6b7b', vmax:75, halt:80, lack:'#f4f5f5'},
  FERRY:    {name:'Fähre',       farbe:'#0e86c4', vmax:4,  halt:60, lack:'#f4f4f0'},
  FUNICULAR:{name:'Bergbahn',    farbe:'#a0522d', vmax:6,  halt:60, lack:'#f1f1ec'},
  COACH:    {name:'Fernbus',     farbe:'#00897b', vmax:29, halt:120,lack:'#f1f1ec'}
};
const ART_VON = {TRAM:'TRAM',BUS:'BUS',SUBURBAN:'SUBURBAN',METRO:'SUBURBAN',SUBWAY:'SUBWAY',REGIONAL_RAIL:'REGIO',REGIONAL_FAST_RAIL:'REGIO',
  HIGHSPEED_RAIL:'FERN',LONG_DISTANCE:'FERN',NIGHT_RAIL:'FERN',FERRY:'FERRY',FUNICULAR:'FUNICULAR',AERIAL_LIFT:'FUNICULAR',AREAL_LIFT:'FUNICULAR',COACH:'COACH'};

const API = 'https://api.transitous.org/api/';
const TAKT = 60e3;                       // Abruf alle 60 s, nur solange die Seite sichtbar ist
const VOR = 90e3, NACH = 210e3;          // Zeitfenster vor und nach jetzt

const iso = t => new Date(t).toISOString().slice(0,19)+'Z';
async function holeJson(url, ms=20000){
  const ac = new AbortController(), tm = setTimeout(()=>ac.abort(), ms);
  try{ const r = await fetch(url,{signal:ac.signal}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ clearTimeout(tm); }
}

/* ===== Lokale Ebene: Meter rund um den Regionsmittelpunkt (x nach Osten, y nach Süden) ===== */
const Geo = {ox:0,oy:0,mpu:1,
  setze(c){ this.ox=(c[0]+180)/360; this.oy=this.my(c[1]); this.mpu=1/(40075016.686*Math.cos(c[1]*Math.PI/180)); },
  my(lat){ return .5-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/(2*Math.PI); },
  xy(lon,lat){ return [((lon+180)/360-this.ox)/this.mpu,(this.my(lat)-this.oy)/this.mpu]; },
  ll(x,y){ const mx=this.ox+x*this.mpu,my=this.oy+y*this.mpu; return [mx*360-180, Math.atan(Math.sinh(Math.PI*(1-2*my)))*180/Math.PI]; }};

function dekodiere(s, prec){            // Google-Polyline -> [lon,lat,lon,lat,…]
  const f=10**prec,o=[]; let i=0,lat=0,lon=0;
  while(i<s.length){ for(let k=0;k<2;k++){ let b,sh=0,r=0; do{ b=s.charCodeAt(i++)-63; r+=(b&31)*2**sh; sh+=5; }while(b>=32&&i<s.length); const d=r%2?-(r+1)/2:r/2; if(k)lon+=d; else lat+=d; } o.push(lon/f,lat/f); }
  return o;
}
function punkte(s, prec){               // -> Float64Array mit lokalen Metern, ohne Doppelpunkte
  const g=dekodiere(s,prec), o=[]; let lx=1e18,ly=0;
  for(let i=0;i<g.length;i+=2){ const [x,y]=Geo.xy(g[i],g[i+1]); if(Math.hypot(x-lx,y-ly)>.4){ o.push(x,y); lx=x; ly=y; } }
  return o;
}

/* Kurze Rückläufer direkt an der Haltekoordinate: nur dann korrigieren,
   wenn das kurze Verbindungsstück einem geladenen Gleis folgt. Lange
   Weichenwege, Kehrten und fehlende Kartenabdeckung bleiben unangetastet. */
function gleisKorridor(linien, a, c){
  const u=c[0]-a[0],v=c[1]-a[1],l=Math.hypot(u,v);
  if(l<1) return false;
  const punkte=[0,.25,.5,.75,1].map(t=>[a[0]+u*t,a[1]+v*t]);
  return linien.some(p=>{
    const nah=punkte.map(()=>false);
    for(let i=0;i+3<p.length;i+=2){
      const x=p[i],y=p[i+1],dx=p[i+2]-x,dy=p[i+3]-y,len2=dx*dx+dy*dy;
      if(len2<.5||Math.abs(dx*u+dy*v)<.78*Math.sqrt(len2)*l) continue;
      for(let j=0;j<punkte.length;j++){
        const [px,py]=punkte[j],t=Math.max(0,Math.min(1,((px-x)*dx+(py-y)*dy)/len2));
        if((px-x-t*dx)**2+(py-y-t*dy)**2<=81) nah[j]=true;
      }
    }
    return nah.every(Boolean);
  });
}
function geladenerGleisKorridor(){
  let linien;
  return (a,c)=>{
    if(!linien){
      linien=[];
      try{
        const f=typeof map!=='undefined'&&map?.querySourceFeatures('omt',{sourceLayer:'transportation',filter:['==',['get','class'],'rail']});
        for(const e of f||[]){
          const g=e.geometry;
          for(const l of g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[]){
            linien.push(l.flatMap(p=>Geo.xy(p[0],p[1])));
          }
        }
      }catch(e){ return false; }
    }
    return gleisKorridor(linien,a,c);
  };
}
function ohneHalteSpitze(p, art, amGleis){
  if(!['SUBURBAN','SUBWAY','REGIO','FERN','TRAM'].includes(art)||p.length<8||!amGleis) return p;
  const n=p.length/2, weg=[], max=art==='TRAM'?25:65;
  // Nur jeweils der einzelne Punkt direkt nach/vor dem unveränderten Halt.
  for(const i of [1,n-2]){
    const k=2*i, ax=p[k-2], ay=p[k-1], bx=p[k], by=p[k+1], cx=p[k+2], cy=p[k+3];
    const ux=bx-ax,uy=by-ay,vx=cx-bx,vy=cy-by;
    const a=Math.hypot(ux,uy),b=Math.hypot(vx,vy),direkt=Math.hypot(cx-ax,cy-ay);
    if(Math.min(a,b)<7||Math.max(a,b)>max||direkt<3||direkt>16||
       a+b-direkt<22||ux*vx+uy*vy>-.96*a*b) continue;
    if(amGleis([ax,ay],[cx,cy])) weg.push(i);
  }
  // Nicht bei einer beidseitig unsicheren Form mit direkt benachbarten Spitzen.
  if(!weg.length||weg.length===2&&weg[1]===weg[0]+1) return p;
  return p.filter((_,k)=>!weg.includes(k>>1));
}

/* ===== Linie, Haltestellenname ===== */
function linieVon(name){ const m=/^(.*?)\s*\((\d+)\)$/.exec(name||''); return m?{linie:m[1],nr:m[2]}:{linie:name||'?',nr:''}; }
function kurz(linie){ return linie.replace(/^FlixBus .*/,'Flix').replace(/^(ICE|IC|ECE|EC|RJ|rj|railjet|FLX|NJ|EN)\b.*/,'$1').slice(0,7); }
function halt(name, region){ const n=region.name; let s=(name||'').replace(new RegExp(' \\('+n+'\\)$'),'');
  s=s.replace(new RegExp('^'+n+'(?: \\([^)]*\\)| am Main)?,? +(?=\\S)'),''); return s||name; }

/* ===== Fahrten =====
   Die Schnittstelle liefert Teilstücke Halt -> Halt mit ganzen Minuten. Wir setzen sie je Fahrt zu einem
   Weg zusammen und glätten daraus eine Bewegung mit Anfahren, Bremsen und Haltezeit. */
const fahrten = new Map();
const FEEDS = /^(de-|eu-flixbus)/;       // Doppelte aus Nachbarländern (z. B. dk-rejseplanen) weglassen

function nimmTeile(liste, jetzt){
  const neu=new Map(), amGleis=geladenerGleisKorridor();
  for(const x of liste){
    const t=x.trips&&x.trips[0], art=ART_VON[x.mode]; if(!t||!art||!x.polyline) continue;
    if(!FEEDS.test(t.tripId.split('_').slice(2).join('_'))) continue;
    if(!neu.has(t.tripId)) neu.set(t.tripId,[]);
    neu.get(t.tripId).push(x);
  }
  for(const [id,teile] of neu){
    let f=fahrten.get(id); const alt=f&&f.weg?ort(f,jetzt):null;
    if(!f){ const n=linieVon(teile[0].trips[0].displayName), art=ART_VON[teile[0].mode];
      f={id,art,linie:n.linie,nr:n.nr,kurz:kurz(n.linie),farbe:teile[0].routeColor?'#'+teile[0].routeColor:null,teile:[],hash:streu(id),ox:0,oy:0,ot:0}; fahrten.set(id,f); }
    const bekannt=new Map(f.teile.map(s=>[s.k,s]));
    const frisch=teile.map(x=>{
      const k=x.from.stopId+'>'+x.to.stopId+'@'+x.scheduledDeparture, a=bekannt.get(k);
      const gleich=a&&a.pl===x.polyline, roh=gleich?a.roh:punkte(x.polyline,5);
      const p=gleich&&a.p0!==roh?a.p0:ohneHalteSpitze(roh,f.art,amGleis), pfadGleich=gleich&&a.p0===p;
      return {k,p,p0:p,roh,gk:pfadGleich?a.gk:null,pg:pfadGleich?a.pg:null,vonGl:x.from.track,nachGl:x.to.track,pl:x.polyline,von:x.from.name,nach:x.to.name,vonId:x.from.stopId,nachId:x.to.stopId,
        ab:+new Date(x.departure),an:+new Date(x.arrival),sab:+new Date(x.scheduledDeparture),san:+new Date(x.scheduledArrival),rt:!!x.realTime};
    }).filter(s=>s.p.length>=4||s.an>=s.ab).sort((a,b)=>a.sab-b.sab||a.san-b.san||a.ab-b.ab);
    if(!frisch.length){ if(!f.teile.length) fahrten.delete(id); continue; }
    // bis zu zwei frühere Teilstücke behalten, damit lange Züge hinten Gleis haben
    const ks=new Set(frisch.map(s=>s.k)); let vorher=f.teile.filter(s=>!ks.has(s.k)&&s.san<=frisch[0].sab).slice(-2);
    while(vorher.length&&vorher[vorher.length-1].nachId!==frisch[0].vonId) vorher=[];
    f.teile=vorher.concat(frisch); f.gesehen=jetzt; Gleise.anwenden(f); baue(f);
    if(alt&&f.weg){ const n=ort(f,jetzt), dx=alt.x-n.x, dy=alt.y-n.y; if(Math.hypot(dx,dy)<700){ f.ox=dx; f.oy=dy; f.ot=jetzt; } else f.ox=f.oy=0; }
  }
  for(const [id,f] of fahrten) if(jetzt-f.gesehen>4*60e3||(f.D&&jetzt>f.D[f.D.length-1]+60e3)) fahrten.delete(id);
  Gleise.alle();
}
function streu(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0)/4294967296; }

function baue(f){
  const xy=[],S=[0]; let lx=1e18,ly=0;
  const cum=[]; let L=0;
  for(const s of f.teile){
    for(let i=0;i<s.p.length;i+=2){ const x=s.p[i],y=s.p[i+1]; if(xy.length){ const d=Math.hypot(x-lx,y-ly); if(d<.4) continue; L+=d; } xy.push(x,y); cum.push(L); lx=x; ly=y; }
    S.push(L);
  }
  if(xy.length<4){ f.weg=null; return; }
  f.weg=Float64Array.from(xy); f.cum=Float64Array.from(cum); f.S=S;
  const n=f.teile.length, art=ARTEN[f.art], w=art.halt*1e3, A=[],D=[];
  A[0]=f.teile[0].ab-w-12e3; D[0]=f.teile[0].ab;
  for(let k=1;k<=n;k++){ A[k]=f.teile[k-1].an; D[k]=k<n?Math.max(f.teile[k].ab,A[k]):A[k]+w+12e3;
    if(k<n&&D[k]-A[k]<w){ const c=(A[k]+D[k])/2; A[k]=c-w/2; D[k]=c+w/2; } }
  // Ganze Minuten ergeben teils 0 s Fahrzeit: Halte sanft auseinanderziehen, bis die Fahrt machbar ist
  const rampe=f.art==='BUS'||f.art==='TRAM'?9:28;
  for(let it=0;it<14;it++){ let ok=true;
    for(let k=0;k<n;k++){ const need=((S[k+1]-S[k])/art.vmax+rampe)*1e3, have=A[k+1]-D[k]; if(have<need-50){ const e=(need-have)/2; A[k]-=e; D[k]-=e; A[k+1]+=e; D[k+1]+=e; ok=false; } }
    if(ok) break; }
  f.A=A; f.D=D; f.i=0; f.k=0;
  // Wo wendet die Fahrt (Kopfbahnhof)? Dort darf der Zug nicht über den Halt hinausragen.
  f.wende=[]; const p={x:0,y:0}, q={x:0,y:0}, m={x:0,y:0};
  if(schiene(f)) for(let k=1;k<n;k++){ if(S[k]<40||L-S[k]<40) continue; anWeg(f,S[k]-40,p); anWeg(f,S[k],m); anWeg(f,S[k]+40,q); const a=m.x-p.x,b=m.y-p.y,c=q.x-m.x,d=q.y-m.y; if((a*c+b*d)/((Math.hypot(a,b)*Math.hypot(c,d))||1)<-.3) f.wende.push(k); }
}
const profil=(u,r)=>u<=0?0:u>=1?1:u<r?u*u/(2*r*(1-r)):u>1-r?1-(1-u)*(1-u)/(2*r*(1-r)):(u-r/2)/(1-r);

function strecke(f,t){                   // zurückgelegter Weg in m zum Zeitpunkt t
  const {A,D,S}=f,n=S.length-1; let k=f.k||0;
  while(k<n&&t>=A[k+1]) k++; while(k>0&&t<A[k]) k--; f.k=k;
  if(t<=D[k]||k>=n) return S[k];
  const T=A[k+1]-D[k], bahn=f.art!=='BUS'&&f.art!=='TRAM', r=Math.min(.5,Math.max(.04,(bahn?28e3:9e3)/T));
  return S[k]+(S[k+1]-S[k])*profil((t-D[k])/T,r);
}
function anWeg(f,s,o){                   // Punkt auf dem Weg, an den Enden geradeaus verlängert
  const c=f.cum,w=f.weg,n=c.length; let i=f.i; if(i>n-2) i=n-2;
  while(i<n-2&&c[i+1]<s) i++; while(i>0&&c[i]>s) i--; f.i=i;
  const d=c[i+1]-c[i]||1,u=(s-c[i])/d; o.x=w[2*i]+(w[2*i+2]-w[2*i])*u; o.y=w[2*i+1]+(w[2*i+3]-w[2*i+1])*u; return o;
}
const _p={x:0,y:0};
const schiene=f=>f.art!=='BUS'&&f.art!=='COACH'&&f.art!=='FERRY';
function laenge(f){ if(!f.wagen){ f.wagen=wagenVon(f,Z.region); f.lang=0; for(const w of f.wagen) f.lang+=w[1]+.4; } return f.lang; }
/* Lage der Zugmitte: Am Anfang, am Ende und an Wendestellen liegt der ganze Zug auf dem Gleis davor bzw. dahinter,
   statt mittig über dem Haltepunkt. Unterwegs geht das gleitend in die normale Lage über. */
function mitte(f,s,t){
  if(!schiene(f)) return s; const S=f.S; let lo=0, hi=S[S.length-1]; const h=laenge(f)/2;
  for(const k of f.wende||[]){ const b=S[k]; if(s<b-.01||(s<b+.01&&t<(f.A[k]+f.D[k])/2)){ hi=b; break; } lo=b; }
  const T=hi-lo; if(T<=2*h) return s-lo<T/2?lo+h:hi-h;                      // sehr kurzes Stück: an einem Ende ausrichten
  const r=Math.min(4*h,T/2), e=s+h*Math.max(0,1-(s-lo)/r)-h*Math.max(0,1-(hi-s)/r); return Math.min(hi-h,Math.max(lo+h,e)); }
function ort(f,t){ const s=mitte(f,strecke(f,t),t)-(f.a?f.a.d:0); anWeg(f,s,_p); const e=f.ot?Math.exp(-(t-f.ot)/2500):0; return {s,x:_p.x+f.ox*e,y:_p.y+f.oy*e,ex:f.ox*e,ey:f.oy*e}; }
function sichtbar(f,t){ return f.weg&&t>=f.A[0]&&t<=f.D[f.D.length-1]; }
function tempo(f,t){ if(f.a&&f.a.d>.5) return Math.max(0,f.a.v*3.6); return Math.max(0,(strecke(f,t+500)-strecke(f,t-500))*3.6); }
function teilJetzt(f,t){ strecke(f,t); return f.teile[Math.min(f.k,f.teile.length-1)]; }
function verspaetung(f,t){ const s=teilJetzt(f,t); if(!s||!s.rt) return null; return Math.round((t<s.ab?s.ab-s.sab:s.an-s.san)/60e3); }
function wagenVon(f,region){
  switch(f.art){
    case 'TRAM': return [['tram',9.6,1],['tramM',8.4],['tramM',8.4],['tramM',8.4],['tram',9.6,-1]];
    case 'BUS': return region.gelenk.test(f.linie)?[['bus',10.4,1],['busH',7.4]]:[['bus',12,1]];
    case 'COACH': return [['bus',13.4,1]];
    case 'SUBURBAN': return region.name!=='Dresden'?[['zug',19,1],['zugM',17],['zugM',17],['zug',19,-1]]:[['lok',18.9,1],['dosto',26.8],['dosto',26.8],['dosto',26.8],['dosto',26.8]];
    case 'SUBWAY': return [['zug',18,1],['zugM',18],['zugM',18],['zug',18,-1]];
    case 'REGIO': return [['zug',18.5,1],['zugM',17],['zug',18.5,-1]];
    case 'FERN': return /^(ICE|RJ|rj|railjet)/.test(f.linie)?[['ice',25.8,1],['iceM',25],['iceM',25],['iceM',25],['iceM',25],['iceM',25],['ice',25.8,-1]]:[['lok',18.9,1],['iceM',26.4],['iceM',26.4],['iceM',26.4],['iceM',26.4],['iceM',26.4]];
    case 'FERRY': return [['faehre',22,1]];
    default: return [['tram',9,1]];
  }
}
