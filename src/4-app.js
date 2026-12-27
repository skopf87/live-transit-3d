/* ===== Kleine Helfer ===== */
const $=s=>document.querySelector(s);
function h(tag,props,...kinder){ const e=document.createElement(tag); for(const k in props||{}){ const v=props[k]; if(v==null||v===false) continue; if(k.startsWith('on')) e.addEventListener(k.slice(2),v); else if(k==='style') e.style.cssText=v; else if(k==='class') e.className=v; else e.setAttribute(k,v===true?'':v); }
  for(const c of kinder.flat()) if(c!=null&&c!==false) e.append(c); return e; }
const SVG={zu:'M5 5l14 14M19 5L5 19',weiter:'M9 5l7 7-7 7',such:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21',info:'M12 11v6M12 7.2v.2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  fahr:'M7 4h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M8.5 14.8v.1M15.5 14.8v.1M8 18l-2 3M16 18l2 3',meld:'M12 4L2.8 20h18.4zM12 10v4.5M12 17.3v.2',
  licht:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',sicht:'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',nord:'M12 3l5 9H7zM12 21l-5-9h10z'};
const bild=(n,g=22)=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('width',g); s.setAttribute('height',g); s.setAttribute('aria-hidden','true'); const p=document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',SVG[n]); s.append(p); return s; };
const uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});
const speicher={lies(k){ try{ return JSON.parse(localStorage.getItem('oepnv3d.'+k)); }catch(e){ return null; } }, setze(k,v){ try{ localStorage.setItem('oepnv3d.'+k,JSON.stringify(v)); }catch(e){} }};
const rgb=c=>hex(c).map(v=>(v/255)**1.0);
const hell=c=>{ const [r,g,b]=hex(c); return (r*299+g*587+b*114)/1000; };
const aufFarbe=c=>hell(c)>150?'#14181c':'#ffffff';
const GROB=matchMedia('(pointer:coarse)').matches, SCHMAL=()=>innerWidth<760;

/* ===== Zustand ===== */
const E=Object.assign({faerbung:'linie',startMitfahrt:true,spur:true,typisch:true,flach:false,haus:!(navigator.connection&&navigator.connection.saveData)},speicher.lies('ansicht')||{});
const Z={region:null,rk:null,aus:new Set(),nurLinie:null,licht:null,wahl:null,folge:null,blatt:null,halte:[],meldungen:[],stau:[],letzter:0,fehler:0,marken:[],takt:0,welt:null,pause:false,maus:0};
let map, ebene, haeuser, cv, cx, DPR=1;

/* ===== Farben der Fahrzeuge ===== */
const SPAET=[[-99,'#2f7de1','zu früh'],[0,'#1f9d55','pünktlich'],[3,'#e0a100','ab 3 min'],[6,'#e8681a','ab 6 min'],[11,'#d11f2d','ab 11 min']];
const spaetFarbe=m=>{ if(m==null) return '#8a939c'; if(m<=-2) return SPAET[0][1]; let c=SPAET[1][1]; for(const [g,f] of SPAET.slice(2)) if(m>=g) c=f; return c; };
function farbe(f,t){ if(E.faerbung==='spaet') return spaetFarbe(verspaetung(f,t)); if(E.faerbung==='art') return ARTEN[f.art].farbe; return f.farbe||ARTEN[f.art].farbe; }
function lack(f,t,c){ if(!E.typisch) return [rgb(c),rgb(misch(c,'#ffffff',.55))];
  const r=Z.region.farben[f.art]; if(r) return [rgb(r[0]),rgb(r[1])];
  if(f.art==='REGIO'&&/^(RE50|RE15|RE18|RB31)$/.test(f.linie)) return [rgb('#d8121f'),rgb('#f2f2f2')];
  if(f.art==='FERN'&&!/^FLX/.test(f.linie)) return [rgb('#f4f5f5'),rgb('#d8121f')];
  if(f.art==='COACH'||/^FLX/.test(f.linie)) return [rgb(f.farbe||'#73d700'),rgb('#ffffff')];
  return [rgb(ARTEN[f.art].lack),rgb(f.farbe||ARTEN[f.art].farbe)]; }

/* ===== Region wechseln ===== */
const zeitJetzt=()=>Date.now();
function lichtZeit(){ if(Z.licht==null) return Date.now(); const d=new Date(); d.setHours(0,0,0,0); return +d+Z.licht*36e5; }
function gueltigeRegion(k){ return k===DE||Object.hasOwn(REGIONEN,k); }
function aktiviereRegion(k,r,deGeladen=false){
  clearTimeout(taktTimer); clearTimeout(Z.mt);
  Z.autoFahrt=0; loese(); schliesse(); Z.rk=k; Z.region=r; Z.deGeladen=deGeladen; Z.letzter=0; Z.fehler=0; Z.zahl=Z.live=0;
  Z.grenze=null; Z.marken.length=0; Z.nurLinie=null; Z.halte=[]; Z.halt=null; Z.meldungen=[]; Z.stau=[]; Z.lauf=(Z.lauf||0)+1;
  fahrten.clear(); Abstand.leeren(); Geo.setze(r.c); haeuser.leeren(); Gleise.leeren();
  for(const q of ['hst','linie','stau']) map.getSource(q)?.setData(LEER);
  $('#arten').replaceChildren(); hinweis(null); beleuchte(true); stand(); badge();
}
function setzeRegion(k,{start=false}={}){
  dlSchliesse();
  if(!gueltigeRegion(k)) k='berlin';
  const land=k===DE,r=land?DE_KARTE:REGIONEN[k];
  aktiviereRegion(k,r);
  Z.autoFahrt=start&&!startBedient&&!land&&E.startMitfahrt?zeitJetzt()+25000:0;
  $('#region').value=k; document.title='Nahverkehr live in 3D: '+r.name;
  try{ history.replaceState(null,'','#'+k); }catch(e){}
  speicher.setze('region',k);
  const [s,w,n,o]=r.bb, m=land?.6:.12;
  map.setMaxBounds(null); map.setMinZoom(land?4.7:9.5);
  map.setMaxBounds([[w-m*1.6,s-m],[o+m*1.6,n+m]]);
  if(land) map.fitBounds([[w,s],[o,n]],{padding:24,pitch:0,bearing:0,duration:0});
  else{
    map.jumpTo({padding:{top:0,bottom:0,left:0,right:0},center:r.c,zoom:r.z-(SCHMAL()?.7:0),pitch:E.flach?0:52,bearing:E.flach?0:-18});
    ladeFahrten(); ladeHalte(); ladeMeldungen();
  }
  deBedienung();
}
function deSicht(){
  const c=map.getCenter(), xy=[c.lng,c.lat], zoom=map.getZoom();
  let innerhalb=Z.deGeladen&&deImAusschnitt(xy,Z.region.bb);
  if(Z.deGeladen&&zoom<DE_ZOOM&&!innerhalb){
    const v=map.getBounds(), [s,w,n,o]=Z.region.bb;
    innerhalb=v.getWest()<=o&&v.getEast()>=w&&v.getSouth()<=n&&v.getNorth()>=s;
  }
  return {r:deAusschnitt(xy,zoom),innerhalb};
}
function deBedienung(){
  const b=$('#de-laden'); b.hidden=Z.rk!==DE||dicht.an||deLive.an;
  $('#de-live-open').hidden=Z.rk!==DE||dicht.an;
  $('#stand').hidden=deLive.an;
  if(b.hidden) return;
  const {r,innerhalb}=deSicht(), warte=Math.ceil((DE_WARTE-(zeitJetzt()-(Z.deAbruf||0)))/1000);
  b.disabled=!r||innerhalb||warte>0;
  const t=innerhalb?(r?'Ausschnitt aktiv':'Nur geladener Ausschnitt'):!r?'Für Fahrzeuge heranzoomen':warte>0?'Nächster Ausschnitt in '+warte+' s':'Fahrzeuge hier laden';
  if(b.textContent!==t) b.textContent=t;
}
function ladeDeutschland(){
  if(Z.rk!==DE||document.hidden||dicht.an||deLive.an) return;
  const {r,innerhalb}=deSicht();
  if(!r||innerhalb||zeitJetzt()-(Z.deAbruf||0)<DE_WARTE) return;
  Z.deAbruf=zeitJetzt(); aktiviereRegion(DE,r,true); deBedienung(); ladeFahrten(); ladeHalte();
}
function pruefeDeutschland(){
  if(Z.rk!==DE||Z.folge||dicht.an) return;
  const {innerhalb}=deSicht();
  if(Z.deGeladen&&!innerhalb) aktiviereRegion(DE,DE_KARTE);
  deBedienung();
}

/* ===== Daten laden ===== */
let taktTimer=0;
async function ladeFahrten(){
  clearTimeout(taktTimer); if(dicht.an||(Z.rk===DE&&!Z.deGeladen)) return;
  const lauf=Z.lauf, b=Z.region.bb, t=zeitJetzt();
  try{
    const j=await holeJson(`${API}v5/map/trips?zoom=16&min=${b[0]},${b[1]}&max=${b[2]},${b[3]}&startTime=${iso(t-VOR)}&endTime=${iso(t+NACH)}`);
    if(lauf!==Z.lauf) return; nimmTeile(j,zeitJetzt()); Z.gross=j.length>1800; Z.letzter=zeitJetzt(); Z.fehler=0; hinweis(null); arten(); stand(); starteMitfahrt();
  }catch(e){
    if(lauf!==Z.lauf) return; Z.fehler++; console.warn('Abruf fehlgeschlagen:',e);
    if(!Z.letzter||zeitJetzt()-Z.letzter>150e3) hinweis(Z.letzter?'Die Live-Daten kommen gerade nicht nach. Ich versuche es weiter.':(/^https?:$/.test(location.protocol)&&self===top?'Keine Verbindung zu den Live-Daten. Bitte die Internetverbindung prüfen.':'Keine Verbindung zu den Live-Daten. In der Vorschau sind sie gesperrt: Datei herunterladen und in Chrome öffnen.'),'Neu laden',()=>{ hinweis(null); ladeFahrten(); ladeHalte(); ladeMeldungen(); });
    stand();
  }
  if(!document.hidden&&!Z.pause) taktTimer=setTimeout(ladeFahrten,Z.fehler?Math.min(3e5,2e4*2**Z.fehler):Z.gross?90e3:TAKT);
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) clearTimeout(taktTimer); else if(Z.region&&!Z.pause&&zeitJetzt()-Z.letzter>TAKT*.8) ladeFahrten(); });
// Nach 40 Minuten ohne Bedienung pausieren, um den ehrenamtlich betriebenen Dienst zu schonen
let zuletzt=Date.now(), startBedient=false; for(const e of ['pointerdown','keydown','wheel']) addEventListener(e,()=>{ zuletzt=Date.now(); startBedient=true; Z.autoFahrt=0; },{passive:true,capture:true});
setInterval(()=>{ if(!dicht.an&&!Z.pause&&!document.hidden&&Date.now()-zuletzt>40*60e3){ Z.pause=true; clearTimeout(taktTimer); hinweis('Pausiert, weil länger nichts passiert ist. Das schont den freien Datendienst.','Weiter',()=>{ Z.pause=false; hinweis(null); ladeFahrten(); }); } },30e3);

const ifopt=id=>{ const m=/de:[^:]+:[^:]+/.exec(id); return m?m[0]:null; };
async function ladeHalte(){
  if(dicht.an||(Z.rk===DE&&!Z.deGeladen)) return;
  const lauf=Z.lauf, k=Z.rk===DE?null:'halte2.'+Z.rk, c=k&&speicher.lies(k); let L=c&&Date.now()-c.t<7*864e5?c.l:null;
  if(!L){ try{
    const b=Z.region.bb, j=await holeJson(`${API}v1/map/stops?min=${b[0]},${b[1]}&max=${b[2]},${b[3]}`,40000), g=new Map();
    for(const s of j){ if(!/^de-/.test(s.stopId)) continue; const key=ifopt(s.stopId)||s.name; let a=g.get(key); if(!a) g.set(key,a={n:s.name,x:0,y:0,z:0,w:0,id:s.stopId,m:new Set()}); a.x+=s.lon; a.y+=s.lat; a.z++; if((s.importance||0)>=a.w){ a.w=s.importance||0; a.id=s.stopId; a.n=s.name; } (s.modes||[]).forEach(m=>ART_VON[m]&&a.m.add(ART_VON[m])); }
    L=[...g.values()].filter(a=>a.m.size).map(a=>[a.n,+(a.x/a.z).toFixed(5),+(a.y/a.z).toFixed(5),a.id,+(a.w*1e5).toFixed(1),[...a.m].join()]);
    if(lauf!==Z.lauf) return; if(k) speicher.setze(k,{t:Date.now(),l:L});
  }catch(e){ console.warn('Haltestellen:',e); return; } }
  if(lauf!==Z.lauf) return;
  Z.halte=L.map(a=>({name:halt(a[0],Z.region),voll:a[0],lon:a[1],lat:a[2],id:a[3],w:a[4],arten:a[5]?a[5].split(','):[]}));
  setzeHalte();
}
function setzeHalte(){ const s=map.getSource('hst'); if(!s) return;
  s.setData({type:'FeatureCollection',features:Z.halte.map((a,i)=>({type:'Feature',id:i,geometry:{type:'Point',coordinates:[a.lon,a.lat]},properties:{k:i,n:a.name,w:a.w,i:/REGIO|FERN|SUBURBAN/.test(a.arten)?2:/TRAM|FERRY|FUNI/.test(a.arten)?1:0}}))}); }

const nurText=html=>{ const d=new DOMParser().parseFromString(String(html||'').replace(/<\/(p|li|h\d|tr|div)>|<br\s*\/?>/gi,'$&\n'),'text/html'); return d.body.textContent.replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim(); };
async function ladeMeldungen(){
  const lauf=Z.lauf, r=Z.region, [s,w,n,o]=r.bb, stau=[];
  await Promise.all((r.ab||[]).flatMap(a=>['warning','closure'].map(async d=>{ try{ const j=await holeJson(`https://verkehr.autobahn.de/o/autobahn/${a}/services/${d}`);
    for(const m of j[d]||[]){ const c=m.coordinate; if(!c||m.future||+c.lat<s-.05||+c.lat>n+.05||+c.long<w-.08||+c.long>o+.08) continue; stau.push({titel:m.title,unter:(m.subtitle||'').trim(),text:(m.description||[]).filter(Boolean).join('\n'),min:+m.delayTimeValue||0,sperre:d==='closure',lon:+c.long,lat:+c.lat,geo:m.geometry}); } }catch(e){ console.warn('Autobahn',a,e); } })));
  if(lauf!==Z.lauf) return; Z.stau=stau.sort((a,b)=>b.min-a.min);
  const q=map.getSource('stau'); q&&q.setData({type:'FeatureCollection',features:stau.filter(x=>x.geo&&x.geo.type).map(x=>({type:'Feature',geometry:x.geo,properties:{}}))});
  if(r.vvo) try{ const j=await holeJson('https://webapi.vvo-online.de/rc?format=json&shortterm=true'); if(lauf!==Z.lauf) return;
    const nr=Object.fromEntries((j.Lines||[]).map(l=>[l.Id,l.Name])); Z.meldungen=(j.Changes||[]).map(c=>({titel:nurText(c.Title),text:nurText(c.Description),kurzfristig:c.Type!=='Scheduled',linien:[...new Set((c.LineIds||[]).map(i=>nr[i]).filter(Boolean))]})).sort((a,b)=>b.kurzfristig-a.kurzfristig); }catch(e){ console.warn('VVO',e); }
  if(Z.blatt==='meldungen') zeigeMeldungen(); badge();
  clearTimeout(Z.mt); Z.mt=setTimeout(()=>{ if(lauf===Z.lauf&&!document.hidden) ladeMeldungen(); },10*60e3);
}

/* ===== Licht ===== */
function beleuchte(){
  const t=lichtZeit(), s=sonne(t,Z.region.c[0],Z.region.c[1]), p=farbwelt(s.alt); Z.welt=p; Z.sonne=s;
  if(map.isStyleLoaded()||map.getLayer('haus')) faerbeKarte(map,p,s);
  const r=Math.PI/180, a=Math.max(s.alt,34)*r, N=p.nacht, tag=1-N, tief=Math.max(0,1-Math.abs(s.alt)/12);
  ebene.licht={S:[Math.sin(s.az*r)*Math.cos(a),-Math.cos(s.az*r)*Math.cos(a),Math.sin(a)],
    sc:[.46*tag+.08*N,(.44-.1*tief)*tag+.1*N,(.4-.16*tief)*tag+.15*N],am:[.78*tag+.56*N,.78*tag+.57*N,.8*tag+.64*N],nacht:N};
  document.documentElement.dataset.licht=s.alt<-1?'nacht':'tag'; map.triggerRepaint();
}
setInterval(()=>{ if(map&&Z.region&&Z.licht==null&&!document.hidden) beleuchte(); },60e3);

/* ===== Zeichnen ===== */
// Fahrzeuge weiter weg nur breiter und höher zeigen, nie länger: so bleiben Bug und Heck beim Zoomen an ihrem Ort
const sanft=(a,b,x)=>{ const u=Math.min(1,Math.max(0,(x-a)/(b-a))); return u*u*(3-2*u); };
const groesse=zo=>1+1.1*(1-sanft(14.4,16.6,zo));
const koerper=zo=>zo>=14.2&&!(E.flach&&zo<15);
const hub=zo=>koerper(zo)?sanft(14.4,16.2,zo):0;      // Schilder heben sich beim Heranzoomen gleitend vom Fahrzeug ab
const pk={x:0,y:0}, pl={x:0,y:0}, po={x:0,y:0,w:0};
function inRegion(x,y){ const g=Z.grenze; return x>g[0]&&x<g[2]&&y>g[1]&&y<g[3]; }
function aktiv(f){ return !Z.aus.has(f.art)&&(!Z.nurLinie||f.linie===Z.nurLinie||f===Z.wahl); }
function stelle(t){
  const zo=map.getZoom(), g=groesse(zo), nah=koerper(zo); ebene.leeren(); Z.zahl=0; Z.live=0; const M=Z.marken; M.length=0;
  const [s,w,n,o]=Z.region.bb, a=Geo.xy(w,n), b=Geo.xy(o,s); Z.grenze=[a[0]-1500,a[1]-1500,b[0]+1500,b[1]+1500];
  if(nah){ const c=map.getCenter(), m=Z.folge&&Z.folge.f.p?[Z.folge.f.p.x,Z.folge.f.p.y]:Geo.xy(c.lng,c.lat); Abstand.schritt(t,m[0],m[1],2200); } else Abstand.leeren();
  for(const f of fahrten.values()){
    if(!sichtbar(f,t)) continue; const p=ort(f,t); if(!inRegion(p.x,p.y)&&f!==Z.wahl) continue;
    f.p=p; if(f.kp) f.kp.length=0; const sp=verspaetung(f,t); Z.zahl++; if(sp!=null) Z.live++; if(!aktiv(f)||(f.a&&f.a.weg&&f!==Z.wahl)) continue; const c=farbe(f,t); M.push(f); f.c=c;
    if(!nah) { anWeg(f,p.s+6,pk); anWeg(f,p.s-6,pl); const d=Math.hypot(pk.x-pl.x,pk.y-pl.y)||1; f.cs=(pk.x-pl.x)/d; f.sn=(pk.y-pl.y)/d; continue; }
    if(Z.folge&&Z.folge.f===f&&Z.folge.art==='fahrer'&&Z.folge.u>=1){ const L=laenge(f); anWeg(f,p.s+L/2+7,pk); anWeg(f,p.s+L/2-3,pl); const d=Math.hypot(pk.x-pl.x,pk.y-pl.y); if(d>.1){ f.cs=(pk.x-pl.x)/d; f.sn=(pk.y-pl.y)/d; } continue; }
    const L=laenge(f), wg=f.wagen, [c1,c2]=lack(f,t,c), hl=f===Z.wahl?1:0, kp=f.kp||(f.kp=[]); kp.length=0;
    const quer=Abstand.quer(f); let q=p.s+L/2, nr=0;
    for(const [k,len,dir] of wg){ const l=len; anWeg(f,q-l*.12,pk); anWeg(f,q-l*.88,pl); let cs=pk.x-pl.x, sn=pk.y-pl.y; const d=Math.hypot(cs,sn);
      if(d>.05){ cs/=d; sn/=d; } else { cs=f.cs||1; sn=f.sn||0; } const m=(l*.5-l*.12)/(l*.76), x=pk.x+(pl.x-pk.x)*m+p.ex-sn*quer, y=pk.y+(pl.y-pk.y)*m+p.ey+cs*quer;
      kp.push(x+cs*l*.5,y+sn*l*.5,x-cs*l*.5,y-sn*l*.5); if(!nr++){ f.cs=cs; f.sn=sn; } const r=dir===-1; ebene.wagen(r?k+'E':k,x,y,r?-cs:cs,r?-sn:sn,len/g,g,hl,c1,c2); q-=l+.4; }
  }
}
const pillen=new Map();
function pille(text,c,gross){ const k=text+c+gross+DPR; let p=pillen.get(k); if(p) return p; if(pillen.size>900) pillen.clear();
  const F=(gross?15:12.5)*DPR, H=(gross?25:19)*DPR, e=document.createElement('canvas'), x=e.getContext('2d'); x.font=`700 ${F}px "Barlow Semi Condensed",sans-serif`; const B=Math.max(H,Math.ceil(x.measureText(text).width+(gross?16:11)*DPR)), r=2*DPR;
  e.width=B+2*r; e.height=H+2*r; x.font=`700 ${F}px "Barlow Semi Condensed",sans-serif`; x.fillStyle='#fff'; x.beginPath(); x.roundRect(0,0,B+2*r,H+2*r,6*DPR); x.fill(); x.fillStyle=c; x.beginPath(); x.roundRect(r*.75,r*.75,B+r*.5,H+r*.5,5*DPR); x.fill();
  x.fillStyle=aufFarbe(c); x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,e.width/2,e.height/2+F*.06); pillen.set(k,p={e,b:e.width,h:e.height}); return p; }
function marken(){
  const W=cv.width,H=cv.height; cx.clearRect(0,0,W,H); if(!ebene.M) return; const zo=map.getZoom(), g=groesse(zo), text=zo>=12.35, nah=koerper(zo), auf=hub(zo), frei=new Set(), Zs=30*DPR;
  const F=Z.folge&&Z.folge.u>=1?Z.folge:null, weit=F?(F.art==='fahrer'?700:F.p>50?2600:1e9):1e9;   // beim Mitfahren keine Schilder am Horizont
  const reihe=(F?Z.marken.filter(f=>Math.hypot(f.p.x-F.f.p.x,f.p.y-F.f.p.y)<weit):Z.marken.slice()).sort((a,b)=>(b===Z.wahl)-(a===Z.wahl)||(b.art!=='BUS')-(a.art!=='BUS')||a.hash-b.hash);
  for(const f of Z.marken) f.sx=-1e4;
  const punkte=[], schilder=[];
  for(const f of reihe){ if(Z.folge&&Z.folge.f===f&&Z.folge.u>=1&&Z.folge.art!=='oben') continue; const hoch=(f.art==='FERRY'?5.4:4.2)*auf; if(!ebene.punkt(f.p.x,f.p.y,hoch,W,H,po)) continue;
    if(po.x<-40||po.y<-40||po.x>W+40||po.y>H+40) continue; f.sx=po.x/DPR; f.sy=po.y/DPR; const wahl=f===Z.wahl;
    let schild=text||wahl||Z.nurLinie; if(schild&&!wahl){ const kx=Math.round(po.x/Zs),ky=Math.round(po.y/(Zs*.72)); const k=kx+','+ky; if(frei.has(k)||(!Z.nurLinie&&frei.has((kx+1)+','+ky)&&frei.has((kx-1)+','+ky))) schild=false; else frei.add(k); }
    (schild?schilder:punkte).push([f,po.x,po.y,wahl]); }
  for(const [f,x,y] of punkte){ const r=(nah?3.4:text?4.2:3.7)*DPR; cx.beginPath(); cx.arc(x,y,r+1.3*DPR,0,7); cx.fillStyle='#fff'; cx.fill(); cx.beginPath(); cx.arc(x,y,r,0,7); cx.fillStyle=f.c; cx.fill(); }
  for(const [f,x,y0,wahl] of schilder.reverse()){ const p=pille(f.kurz,f.c,wahl), y=y0-p.h/2-auf*(p.h/2+7*DPR); if(auf>.35){ cx.strokeStyle='#fff'; cx.lineWidth=3.4*DPR; cx.beginPath(); cx.moveTo(x,y+p.h-DPR); cx.lineTo(x,y0); cx.stroke(); cx.strokeStyle=f.c; cx.lineWidth=1.8*DPR; cx.stroke(); }
    cx.drawImage(p.e,Math.round(x-p.b/2),Math.round(y)); f.sy=(y+p.h/2)/DPR; }
}
let vorher=0, naechst=0, warten=false;
function schleife(jetzt){
  requestAnimationFrame(schleife); if(document.hidden||!Z.region||!ebene.gl) return;
  const zo=map.getZoom(), eil=Z.folge||map.isMoving(), fps=eil?60:zo>16?30:zo>14.5?20:zo>13?12:7; if(jetzt<naechst) return; naechst=jetzt+1000/fps-4;
  const dt=Math.min(.1,(jetzt-vorher)/1000); vorher=jetzt; const t=zeitJetzt(); stelle(t); if(Z.folge) kamera(dt,t); map.triggerRepaint();
}
setInterval(()=>{ if(Z.region&&!document.hidden){ deBedienung(); stand(); arten(); if(Z.blatt==='fahrt') aktualisiereFahrt(); zeichneFahrtspur(zeitJetzt()); } },1000);

/* Welches Fahrzeug liegt unter dem Finger? Zuerst das Schild, dann der Wagenkasten selbst. */
function fahrzeugBei(x,y){ let b=null, bd=GROB?26:18; for(const f of Z.marken){ const d=Math.hypot(f.sx-x,(f.sy-y)*.9); if(d<bd){ bd=d; b=f; } } if(b) return b;
  const W=cv.width/DPR, H=cv.height/DPR, a={x:0,y:0}, c={x:0,y:0}, o={x:0,y:0}, g=groesse(map.getZoom()); bd=GROB?12:5;
  for(const f of Z.marken){ const k=f.kp; if(!k||!k.length||(Z.folge&&Z.folge.f===f&&Z.folge.art==='fahrer')) continue; for(let i=0;i<k.length;i+=4){ if(!ebene.punkt(k[i],k[i+1],1.7*g,W,H,a)||!ebene.punkt(k[i+2],k[i+3],1.7*g,W,H,c)||!ebene.punkt(k[i],k[i+1],3.4*g,W,H,o)) continue;
      const dx=c.x-a.x, dy=c.y-a.y, u=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/((dx*dx+dy*dy)||1))), halb=Math.abs(o.y-a.y)+ebeneBreite(k[i],k[i+1],g,W,H,a), d=Math.hypot(a.x+dx*u-x,a.y+dy*u-y)-halb; if(d<bd){ bd=d; b=f; } } }
  return b; }
function ebeneBreite(x,y,g,W,H,a){ const e={x:0,y:0}; return ebene.punkt(x+1*g,y+1*g,1.7*g,W,H,e)?Math.hypot(e.x-a.x,e.y-a.y)*.8:0; }

/* ===== Mitfahren ===== */
const nice=u=>u*u*(3-2*u), dreh=(a,b)=>((b-a+540)%360)-180;
function folge(f,art){ if(!f.p) return; const c=map.getCenter(), [x,y]=Geo.xy(c.lng,c.lat); map.stop(); const ziel={hinten:[18.2,66],fahrer:[19.6,81],oben:[16.6,E.flach?0:12]}[art], lang=/REGIO|FERN|SUBURBAN/.test(f.art);
  Z.folge={f,art,u:0,x0:x,y0:y,z0:map.getZoom(),b0:map.getBearing(),p0:map.getPitch(),z:ziel[0]-(lang&&art==='hinten'?.9:0),p:ziel[1],gier:0,b:null,fern:Math.hypot(x-f.p.x,y-f.p.y)}; if(matchMedia('(prefers-reduced-motion: reduce)').matches) Z.folge.u=1; griffe(false); strassennamen(art!=='fahrer'); $('#leiste-fahr').setAttribute('aria-pressed','true'); $('#mitfahrt-label').textContent='Stopp'; if(Z.blatt==='fahrt') zeigeFahrt(f); }
function loese(){ if(!Z.folge) return; const o=Z.folge; Z.folge=null; griffe(true); strassennamen(true); $('#leiste-fahr').setAttribute('aria-pressed','false'); $('#mitfahrt-label').textContent='Mitfahren'; map.getSource('fahrtspur')?.setData(LEER); Z.spurSichtbar=false; const padding={top:0,bottom:0,left:0,right:0}; if(o.art==='fahrer') map.easeTo({zoom:17.2,pitch:60,padding,duration:900}); else map.jumpTo({padding}); if(Z.blatt==='fahrt'&&Z.wahl) zeigeFahrt(Z.wahl); }
const strassennamen=an=>{ for(const l of ['t-str','t-hst']) map.getLayer(l)&&map.setLayoutProperty(l,'visibility',an||l==='t-hst'?'visible':'none'); };
function griffe(an){ for(const k of ['dragPan','scrollZoom','touchZoomRotate','dragRotate','touchPitch','doubleClickZoom','keyboard']) map[k]&&map[k][an?'enable':'disable'](); }
function kamera(dt,t){
  const F=Z.folge,f=F.f; if(!sichtbar(f,t)||!fahrten.has(f.id)){ loese(); hinweis('Die Fahrt ist hier zu Ende.','Nächste',()=>{ hinweis(null); zufall(); }); return; }
  const kurs=(Math.atan2(f.cs,-f.sn)*180/Math.PI+360)%360; if(F.b==null) F.b=kurs; F.b+=dreh(F.b,kurs)*(1-Math.exp(-dt*(F.art==='fahrer'?3:1.7)));
  F.u=Math.min(1,F.u+dt/(F.fern>4000?2.8:1.9)); const e=nice(F.u); let vor=F.art==='hinten'?8:0, bx=f.p.x, by=f.p.y;
  if(F.art==='fahrer'){ const pxm=512*2**F.z*Geo.mpu, dist=1.5*map.getContainer().clientHeight/pxm; const L=laenge(f); anWeg(f,f.p.s+L/2-1,pk); bx=pk.x+f.p.ex; by=pk.y+f.p.ey; vor=dist*Math.sin(F.p*Math.PI/180); }
  const r=F.b*Math.PI/180, zx=bx+Math.sin(r)*vor, zy=by-Math.cos(r)*vor, dip=Math.min(3.2,Math.log2(1+F.fern/900))*Math.sin(Math.PI*e), bz=F.art==='oben'?F.gier:F.b+F.gier;
  const c=Geo.ll(F.x0+(zx-F.x0)*e,F.y0+(zy-F.y0)*e); const unten=SCHMAL()&&Z.blatt?Math.min(320,innerHeight*.36):0;
  map.jumpTo({center:c,zoom:F.z0+(F.z-F.z0)*e-dip,pitch:F.p0+(F.p-F.p0)*e,bearing:F.b0+dreh(F.b0,bz)*e,padding:{top:0,bottom:unten*e,left:!SCHMAL()&&Z.blatt?380*e:0,right:0}});
}
function kameraGriffe(el){                // während der Mitfahrt: ziehen = umsehen, zwei Finger oder Rad = Abstand
  const P=new Map(); let ab=0;
  el.addEventListener('pointerdown',e=>{ if(!Z.folge) return; P.set(e.pointerId,[e.clientX,e.clientY]); ab=0; });
  addEventListener('pointermove',e=>{ if(!Z.folge||!P.has(e.pointerId)) return; const a=P.get(e.pointerId), F=Z.folge, dx=e.clientX-a[0], dy=e.clientY-a[1]; P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===1){ F.gier-=dx*.35; if(F.art!=='fahrer') F.p=Math.max(0,Math.min(80,F.p+dy*-.22)); }
    else { const [p,q]=[...P.values()], d=Math.hypot(p[0]-q[0],p[1]-q[1]); if(ab) F.z=Math.max(12.5,Math.min(20.5,F.z+Math.log2(d/ab))); ab=d; } });
  for(const n of ['pointerup','pointercancel']) addEventListener(n,e=>{ P.delete(e.pointerId); ab=0; });
  el.addEventListener('wheel',e=>{ if(!Z.folge) return; e.preventDefault(); Z.folge.z=Math.max(12.5,Math.min(20.5,Z.folge.z-e.deltaY*.0022)); },{passive:false});
}
function zufall(){ const t=zeitJetzt(), c=map.getCenter(), [x,y]=Geo.xy(c.lng,c.lat); const L=[...fahrten.values()].filter(f=>f.p&&sichtbar(f,t)&&aktiv(f)&&inRegion(f.p.x,f.p.y)&&f!==Z.wahl&&f.D[f.D.length-1]-t>60e3&&f.art!=='COACH');
  if(!L.length){ hinweis('Gerade ist kein passendes Fahrzeug unterwegs.'); setTimeout(()=>hinweis(null),3500); return; }
  L.sort((a,b)=>(Math.hypot(a.p.x-x,a.p.y-y)*(a.art==='BUS'?2.2:1)*(tempo(a,t)>3?1:1.8))-(Math.hypot(b.p.x-x,b.p.y-y)*(b.art==='BUS'?2.2:1)*(tempo(b,t)>3?1:1.8))); waehle(L[Math.floor(Math.random()*Math.min(5,L.length))],'hinten'); }

/* ===== Automatische Mitfahrt und Fahrtspur ===== */
const BAHNARTEN=['SUBURBAN','REGIO','FERN','SUBWAY','TRAM'];
function passendeBahn(t,c,auslassen){
  const [s,w,n,o]=Z.region.bb, [cx,cy]=Geo.xy(c[0],c[1]);
  const kandidaten=[];
  for(const f of fahrten.values()){
    if(f===auslassen||!BAHNARTEN.includes(f.art)||!sichtbar(f,t)||!aktiv(f)||f.D.at(-1)-t<45e3) continue;
    const p=ort(f,t), [lon,lat]=Geo.ll(p.x,p.y);
    if(lon<w||lon>o||lat<s||lat>n||!Number.isFinite(p.x+p.y)) continue;
    const rt=verspaetung(f,t);
    const rang=(f.art==='SUBWAY'?24000:f.art==='TRAM'?10500:0)+(Number.isFinite(rt)?0:6000)+(tempo(f,t)>3?0:2800)+Math.hypot(p.x-cx,p.y-cy);
    kandidaten.push({f,p,rang});
  }
  kandidaten.sort((a,b)=>a.rang-b.rang||a.f.hash-b.f.hash);
  return kandidaten[0]||null;
}
function starteMitfahrt(){
  const t=zeitJetzt();
  if(!Z.autoFahrt||t>Z.autoFahrt||document.hidden||Z.rk===DE||Z.blatt||Z.folge||dicht.an) return;
  Z.autoFahrt=0;
  const a=passendeBahn(t,Z.region.c);
  if(a){ a.f.p=a.p; waehle(a.f,'hinten'); }
}
function waechsleBahn(){
  const c=map.getCenter(), a=passendeBahn(zeitJetzt(),[c.lng,c.lat],Z.wahl);
  if(a){ hinweis(null); a.f.p=a.p; waehle(a.f,Z.folge?.art||'hinten'); }
  else hinweis('Keine weitere Bahn im geladenen Ausschnitt.','OK',()=>hinweis(null));
}
// Nutzt nur den aktuell zusammenhängenden Abschnitt der geladenen Fahrt.
// Die Spur ist eine berechnete Position, keine GPS-Aufzeichnung.
function fahrtspur(f,t){
  const ende=strecke(f,t), i=f.k, start=Math.max(strecke(f,t-90e3),f.S[i-(t<=f.D[i]&&i>0?1:0)],ende-1800);
  if(ende-start<6) return [];
  const koord=[], o={};
  anWeg(f,start,o); koord.push(Geo.ll(o.x,o.y));
  for(let j=f.i+1; j<f.cum.length&&f.cum[j]<ende; j++) koord.push(Geo.ll(f.weg[j*2],f.weg[j*2+1]));
  anWeg(f,ende,o); koord.push(Geo.ll(o.x,o.y));
  return koord;
}
function zeichneFahrtspur(t){
  const s=map.getSource('fahrtspur'), f=Z.folge?.f;
  if(!s) return;
  const k=E.spur&&!dicht.an&&f&&sichtbar(f,t)&&fahrten.get(f.id)===f&&t-Z.letzter<150e3?fahrtspur(f,t):[];
  if(k.length>1){ s.setData({type:'Feature',geometry:{type:'LineString',coordinates:k},properties:{}}); Z.spurSichtbar=true; }
  else if(Z.spurSichtbar){ s.setData(LEER); Z.spurSichtbar=false; }
}

/* ===== Auswahl und Blätter ===== */
const schildchen=(linie,c,gross)=>h('span',{class:'schild'+(gross?' gross':''),style:`background:${c};color:${aufFarbe(c)}`},linie);
function blatt(art,kopf,...inhalt){ const b=$('#blatt'), neu=Z.blatt!==art; Z.blatt=art; b.hidden=false; const alt=b.querySelector('.inhalt'), sc=!neu&&alt?alt.scrollTop:0;
  b.replaceChildren(h('header',{},h('div',{class:'titel'},kopf),h('button',{class:'rund','aria-label':'Schließen',onclick:()=>{ loese(); schliesse(); }},bild('zu',20))),h('div',{class:'inhalt'},...inhalt)); b.querySelector('.inhalt').scrollTop=sc; document.body.dataset.blatt=art; leiste(); }
function schliesse(){ Z.blatt=null; Z.wahl=null; Z.fd=null; $('#blatt').hidden=true; delete document.body.dataset.blatt; map&&map.getSource('linie')&&map.getSource('linie').setData(LEER); clearInterval(Z.abT); leiste(); }
function leiste(){ for(const [id,b] of [['meld','meldungen'],['licht','licht'],['sicht','ansicht']]) $('#leiste-'+id).setAttribute('aria-pressed',String(Z.blatt===b)); }
const spaetText=m=>m==null?'nach Fahrplan, ohne Echtzeit':m<=-1?`${-m} min früher`:m<1?'pünktlich':`${m} min später`;

async function waehle(f,art){
  Z.autoFahrt=0; clearInterval(Z.abT); map.getSource('linie')?.setData(LEER); map.getSource('fahrtspur')?.setData(LEER); Z.spurSichtbar=false; Z.wahl=f; Z.fd=null; if(!f.p){ const t=zeitJetzt(); f.p=ort(f,t); f.cs=1; f.sn=0; } if(art) folge(f,art); else if(Z.folge&&Z.folge.f!==f) loese(); zeigeFahrt(f);
  try{ const j=await holeJson(API+'v5/trip?tripId='+encodeURIComponent(f.id)); if(Z.wahl!==f) return; const l=(j.legs||[]).find(x=>x.mode!=='WALK'); if(!l) return;
    const H=[l.from,...(l.intermediateStops||[]),l.to].map(s=>({n:s.name,id:s.stopId,lon:s.lon,lat:s.lat,an:s.arrival?+new Date(s.arrival):null,ab:s.departure?+new Date(s.departure):null,san:s.scheduledArrival?+new Date(s.scheduledArrival):null,sab:s.scheduledDeparture?+new Date(s.scheduledDeparture):null,gleis:s.track,aus:s.cancelled}));
    Z.fd={f,ziel:l.headsign||l.to.name,betreiber:l.agencyName||'',H}; const c=farbe(f,zeitJetzt()), g=dekodiere(l.legGeometry.points,l.legGeometry.precision||6), k=[]; for(let i=0;i<g.length;i+=2) k.push([g[i],g[i+1]]);
    map.getSource('linie').setData({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'LineString',coordinates:k},properties:{t:'w',c}},...H.map(s=>({type:'Feature',geometry:{type:'Point',coordinates:[s.lon,s.lat]},properties:{t:'h',c}}))]}); zeigeFahrt(f);
  }catch(e){ console.warn('Fahrt:',e); if(Z.wahl===f){ Z.fd={f,fehler:true,H:[]}; zeigeFahrt(f); } }
}
function zeigeFahrt(f){
  const t=zeitJetzt(), bekannt=Object.hasOwn(ARTEN,f.art), c=bekannt?farbe(f,t):'#69778b', d=Z.fd&&Z.fd.f===f?Z.fd:null, F=Z.folge&&Z.folge.f===f?Z.folge.art:null;
  const typ=fahrzeugtyp(f,Z.rk,d?.betreiber), artname=bekannt?ARTEN[f.art].name:'Fahrzeug';
  const knopf=(a,n)=>h('button',{'aria-pressed':String(F===a),onclick:()=>{ if(F===a) loese(); else folge(f,a); }},n);
  blatt('fahrt',[schildchen(f.linie,c,1),fahrzeugbild(f,typ),h('div',{class:'fahrt-kopftext'},h('h2',{},d&&d.ziel?halt(d.ziel,Z.region):artname),h('p',{class:'leise'},[artname,f.nr?'Zug '+f.nr:null,d&&d.betreiber&&!/^DVB-|^LVB/.test(d.betreiber)?d.betreiber:null].filter(Boolean).join(' · ')))],
    h('p',{class:'fahrzeugtyp',id:'fahrzeugtyp'},h('span',{},typ.titel+': '),h('strong',{},typ.name),
      typ.quelle?h('a',{href:typ.quelle,target:'_blank',rel:'noopener noreferrer','aria-label':'Quelle zum Fahrzeugmodell'},'Quelle'):null,
      h('small',{},'Konkretes Fahrzeug nicht bestätigt')),
    h('div',{class:'werte'},h('div',{},h('b',{id:'w-spaet'},''),h('span',{},'gegenüber Plan')),h('div',{},h('b',{id:'w-tempo'},''),h('span',{},'geschätzt'))),
    h('div',{class:'wahl',role:'group','aria-label':'Mitfahren'},knopf('hinten','Hinterher'),knopf('fahrer','Fahrersicht'),knopf('oben','Von oben')),
    h('div',{class:'wahl fahrt-extra',role:'group','aria-label':'Fahrterlebnis'},
      h('button',{onclick:()=>waechsleBahn()},'Nächste Bahn'),
      h('button',{'aria-pressed':String(E.spur),onclick:()=>{ E.spur=!E.spur; speicher.setze('ansicht',E); zeichneFahrtspur(zeitJetzt()); zeigeFahrt(f); }},'Fahrtspur'),
      h('button',{onclick:()=>{ Z.licht=Z.licht==null?12:Z.licht===12?0:null; beleuchte(); zeigeFahrt(f); }},'Licht: '+(Z.licht==null?'Auto':Z.licht===12?'Tag':Z.licht===0?'Nacht':'Manuell'))),
    h('ol',{id:'laufweg',class:'laufweg',style:`--c:${c}`},d&&!d.fehler?null:h('li',{class:'leise'},d?'Der Laufweg ließ sich nicht laden.':'Laufweg wird geladen …')));
  Z.lwK=''; aktualisiereFahrt();
}
function aktualisiereFahrt(){
  const f=Z.wahl; if(!f||!$('#w-spaet')) return; const t=zeitJetzt(), v=verspaetung(f,t), b=$('#w-spaet'); b.textContent=v==null?'nur Fahrplan':v>0?`+${v} min`:v<0?`−${-v} min`:'pünktlich'; b.style.color=''; b.dataset.s=v==null?'x':v>=6?'rot':v>=3?'gelb':'gut';
  const v0=tempo(f,t); $('#w-tempo').textContent=v0<2?'hält':Math.round(v0/5)*5+' km/h';
  const d=Z.fd; if(!d||d.f!==f||d.fehler) return; const H=d.H; let i=H.findIndex(s=>(s.ab??s.an)>t-15e3); if(i<0) i=H.length-1; const tg=Gleise.nummer(f), gl=s=>/^(REGIO|FERN|SUBURBAN)$/.test(f.art)?(Gleise.b&&Gleise.b.re.test(s.n)&&tg)||gleisText(s.gleis):'', k=i+'|'+uhr(t)+'|'+tg; if(k===Z.lwK) return; Z.lwK=k;
  const L=$('#laufweg'); if(!L) return; const von=Math.max(0,i-1);
  L.replaceChildren(...H.slice(von).map((s,j)=>{ const e=s.an??s.ab, p=s.san??s.sab, m=Math.round((e-p)/60e3), da=von+j<i, n=Math.round((e-t)/60e3);
    return h('li',{class:(da?'vorbei ':'')+(von+j===i?'naechst':'')},h('button',{onclick:()=>zeigeHaltId(s)},h('span',{class:'n'},halt(s.n,Z.region),gl(s)?h('small',{},'Gleis '+gl(s)):null),s.aus?h('span',{class:'spaet'},'entfällt'):null,h('span',{class:'t'},uhr(p),m?h('em',{class:m>=3?'spaet':'leicht'},` ${m>0?'+':'−'}${Math.abs(m)}`):null),h('span',{class:'m'},da?'':n<1?'jetzt':n<60?n+' min':''))); }));
}
function zeigeHaltId(s){ const g=ifopt(s.id), a=Z.halte.find(x=>g&&ifopt(x.id)===g)||{name:halt(s.n,Z.region),lon:s.lon,lat:s.lat,id:s.id,arten:[]}; loese(); zeigeHalt(a,true); }
const gleis=(s,n,art,p)=>/REGIO|FERN|SUBURBAN/.test(art)?(Gleise.b&&Gleise.b.re.test(s.place.name||'')&&Gleise.tafel(n.linie,n.nr,0,p))||gleisText(s.place.track):'';
async function zeigeHalt(a,flieg){
  clearInterval(Z.abT); Z.wahl=null; Z.halt=a; map.getSource('linie').setData(LEER); if(flieg) map.flyTo({center:[a.lon,a.lat],zoom:Math.max(map.getZoom(),16),duration:1400,padding:{bottom:SCHMAL()?260:0,left:SCHMAL()?0:380,top:0,right:0}});
  const kopf=()=>[h('div',{},h('h2',{},a.name),h('p',{class:'leise'},'Abfahrten'+(a.arten.length?' · '+a.arten.map(x=>ARTEN[x].name).join(', '):'')))];
  blatt('halt',kopf(),h('p',{class:'leise'},'Abfahrten werden geladen …'));
  const lade=async()=>{ try{ const j=await holeJson(`${API}v5/stoptimes?stopId=${encodeURIComponent(a.id)}&n=24`); if(Z.halt!==a||Z.blatt!=='halt') return; const t=zeitJetzt(), da=new Set();
      const L=(j.stopTimes||[]).filter(s=>s.place.departure&&ART_VON[s.mode]).map(s=>({s,ab:+new Date(s.place.departure),p:+new Date(s.place.scheduledDeparture)})).filter(x=>{ const k=x.s.displayName+x.p+x.s.headsign; if(x.ab<t-30e3||da.has(k)) return false; da.add(k); return true; });
      blatt('halt',kopf(),L.length?h('ul',{class:'abfahrten'},L.map(({s,ab,p})=>{ const n=linieVon(s.displayName||s.routeShortName), art=ART_VON[s.mode], c=s.routeColor?'#'+s.routeColor:ARTEN[art].farbe, m=Math.round((ab-p)/60e3), mi=Math.round((ab-t)/60e3), aus=s.cancelled||s.tripCancelled, f=fahrten.get(s.tripId);
        return h('li',{},h('button',{disabled:!f,onclick:()=>waehle(f,'hinten')},schildchen(kurz(n.linie),c),h('span',{class:'n'},halt(s.headsign,Z.region),h('small',{},[gleis(s,n,art,p)?'Gleis '+gleis(s,n,art,p):null,f?'auf der Karte':null].filter(Boolean).join(' · '))),h('span',{class:'t'},uhr(p),s.realTime?h('em',{class:m>=3?'spaet':m?'leicht':'gut'},m?` ${m>0?'+':'−'}${Math.abs(m)}`:' ±0'):null),h('span',{class:'m'},aus?h('span',{class:'spaet'},'fällt aus'):mi<1?'jetzt':mi<60?mi+' min':''))); })):h('p',{class:'leise'},'In nächster Zeit fährt hier nichts.'));
    }catch(e){ if(Z.halt===a&&Z.blatt==='halt') blatt('halt',kopf(),h('p',{class:'leise'},'Die Abfahrten ließen sich nicht laden.'),h('button',{class:'knopf',onclick:lade},'Noch einmal versuchen')); } };
  lade(); Z.abT=setInterval(()=>{ if(!document.hidden&&Z.blatt==='halt') lade(); },45e3);
}
function zeigeMeldungen(){
  Z.wahl=null; const t=zeitJetzt(), S=[...fahrten.values()].filter(f=>f.p&&sichtbar(f,t)&&inRegion(f.p.x,f.p.y)).map(f=>({f,m:verspaetung(f,t)})).filter(x=>x.m>=3).sort((a,b)=>b.m-a.m).slice(0,12);
  blatt('meldungen',h('div',{},h('h2',{},'Was gerade hakt'),h('p',{class:'leise'},Z.region.name+', '+uhr(t)+' Uhr')),
    h('h3',{},'Größte Verspätungen'),S.length?h('ul',{class:'abfahrten'},S.map(({f,m})=>h('li',{},h('button',{onclick:()=>waehle(f,'hinten')},schildchen(f.kurz,f.farbe||ARTEN[f.art].farbe),h('span',{class:'n'},'nach '+halt(teilJetzt(f,t).nach,Z.region),h('small',{},'nächster Halt')),h('span',{class:'m'},h('em',{class:'spaet'},`+${m} min`)))))):h('p',{},!Z.letzter?'Für diesen Ausschnitt liegen keine aktuellen Fahrtdaten vor.':'Keine Verspätung ab 3 Minuten in den geladenen Echtzeitdaten.'),
    h('h3',{},'Autobahn'),Z.stau.length?h('ul',{class:'meld'},Z.stau.map(s=>h('li',{},h('details',{},h('summary',{},s.titel,s.min?h('em',{class:'spaet'},` +${s.min} min`):null),h('p',{},s.text)),h('button',{class:'link',onclick:()=>map.flyTo({center:[s.lon,s.lat],zoom:13.5})},'Auf der Karte')))):h('p',{},Z.rk===DE?'Autobahnmeldungen gibt es in den Stadtansichten.':`Keine Staus oder Sperrungen rund um ${Z.region.name} gemeldet.`),
    Z.region.vvo?[h('h3',{},'Meldungen des Verkehrsverbunds Oberelbe'),Z.meldungen.length?h('ul',{class:'meld'},Z.meldungen.slice(0,40).map(m=>h('li',{},h('details',{},h('summary',{},m.titel,m.linien.length?h('small',{},'Linien '+m.linien.slice(0,12).join(', ')+(m.linien.length>12?' …':'')):null),h('p',{},m.text))))):h('p',{},'Gerade nichts geladen.')]:null);
}
function badge(){ const n=Z.stau.length+Z.meldungen.filter(m=>m.kurzfristig).length, b=$('#leiste-meld .zahl'); b.textContent=n||''; b.hidden=!n; }
function zeigeLicht(){
  Z.wahl=null; const c=Z.region.c, d=new Date(); d.setHours(0,0,0,0); let auf=null,unter=null,a=sonne(+d,c[0],c[1]).alt; for(let m=2;m<1440;m+=2){ const b=sonne(+d+m*6e4,c[0],c[1]).alt; if(a<-.8&&b>=-.8) auf=+d+m*6e4; if(a>=-.8&&b<-.8) unter=+d+m*6e4; a=b; }
  const w=()=>Z.licht==null?(new Date().getHours()+new Date().getMinutes()/60):Z.licht, txt=()=>{ const v=w(); return String(Math.floor(v)).padStart(2,'0')+':'+String(Math.floor(v%1*60)).padStart(2,'0'); };
  const aus=h('b',{class:'grosszahl'},txt()), echt=h('button',{class:'knopf',onclick:()=>{ Z.licht=null; beleuchte(); zeigeLicht(); }},'Zurück zur echten Uhrzeit'), rg=h('input',{type:'range',id:'lichtregler',min:0,max:23.9,step:.1,value:w(),'aria-label':'Tageszeit',oninput:e=>{ Z.licht=+e.target.value; aus.textContent=txt(); echt.hidden=false; if(!warten){ warten=true; requestAnimationFrame(()=>{ warten=false; beleuchte(); }); } }}); echt.hidden=Z.licht==null;
  blatt('licht',h('div',{},h('h2',{},'Tageslicht'),h('p',{class:'leise'},`Sonne heute ${uhr(auf)} bis ${uhr(unter)} Uhr`)),aus,rg,h('p',{class:'leise'},'Ändert nur das Licht. Fahrzeugpositionen beruhen auf Fahrplan und verfügbaren Echtzeitmeldungen.'),echt);
}
function zeigeAnsicht(){
  Z.wahl=null; const merk=()=>{ speicher.setze('ansicht',E); zeigeAnsicht(); }, w=(k,v,n)=>h('button',{'aria-pressed':String(E[k]===v),onclick:()=>{ E[k]=v; if(k==='flach'){ map.easeTo({pitch:v?0:55,bearing:v?0:-18,duration:900}); } merk(); }},n);
  const leg=E.faerbung==='spaet'?[...SPAET.map(s=>[s[1],s[2]]),['#8a939c','ohne Echtzeit']]:E.faerbung==='art'?Object.values(ARTEN).map(a=>[a.farbe,a.name]):null;
  blatt('ansicht',h('div',{},h('h2',{},'Ansicht')),h('h3',{},'Schilder färben nach'),h('div',{class:'wahl'},w('faerbung','linie','Linie'),w('faerbung','art','Art'),w('faerbung','spaet','Verspätung')),leg?h('ul',{class:'legende'},leg.map(([c,n])=>h('li',{},h('i',{style:'background:'+c}),n))):null,
    h('h3',{},'Beim Öffnen einer Stadt'),h('div',{class:'wahl'},w('startMitfahrt',true,'Bahn folgen'),w('startMitfahrt',false,'Nur Karte')),
    h('h3',{},'Fahrzeuge'),h('div',{class:'wahl'},w('typisch',true,'Typische Farben'),w('typisch',false,'Wie die Schilder')),h('h3',{},'Karte'),h('div',{class:'wahl'},w('flach',false,'3D'),w('flach',true,'Draufsicht')), h('h3',{},'Häuser'),h('div',{class:'wahl'},w('haus',true,'Mit Dächern'),w('haus',false,'Einfach')),h('p',{class:'leise',style:'margin-top:6px'},'Echte Dächer und Fassaden erscheinen beim Heranzoomen und brauchen mehr Datenvolumen.'));
}
function zeigeInfo(){
  Z.wahl=null; const a=(u,n)=>h('a',{href:u,target:'_blank',rel:'noopener'},n);
  blatt('info',h('div',{},h('h2',{},'Über diese Karte'),h('p',{class:'leise'},'Deutschlandweite Karte · '+Object.keys(REGIONEN).length+' Stadt-Schnelleinstiege')),
    h('p',{},'Jedes Fahrzeug steht dort, wo es nach Fahrplan und aktueller Verspätung gerade sein müsste. Tippe ein Fahrzeug oder sein Schild an, um mitzufahren, oder eine Haltestelle für die Abfahrten.'),
    h('h3',{},'Wie genau ist das?'),h('p',{},'Die offenen Daten für Deutschland enthalten Verspätungen, aber keine GPS-Positionen. Die Karte berechnet den Ort deshalb zwischen zwei Halten. Die Zeiten sind auf ganze Minuten gerundet, darum kann ein Fahrzeug real etwas weiter vorn oder hinten sein. Tempo, Haltezeit, Fahrzeugtyp und Länge sind geschätzt, die Modelle vereinfacht. Hausformen sind amtlich, Fassadenfarben, Fenster und Dachfarben erfunden. Tunnel werden an der Oberfläche gezeigt.'),
    h('h3',{},'Datenquellen'),h('ul',{class:'quellen'},h('li',{},'Fahrplan und Echtzeit: ',a('https://transitous.org/sources/','Transitous'),' mit Daten von DELFI e. V. und FlixBus'),h('li',{},'Karte und Gebäude: ',a('https://openfreemap.org','OpenFreeMap'),', ',a('https://www.openmaptiles.org/','OpenMapTiles'),', ',a('https://www.openstreetmap.org/copyright','© OpenStreetMap-Mitwirkende')),h('li',{},'Gleise an großen Bahnhöfen: ',a('https://dbf.finalrewind.org','DBF'),' mit Daten der Deutschen Bahn. Ohne Angabe steht der Zug auf einem freien Gleis.'),h('li',{},'Häuser mit Dachform: ',a('https://basemap.de/produkte-und-dienste/3d','basemap.de 3D'),', © GeoBasis-DE / ',a('https://www.bkg.bund.de','BKG'),' (2026) ',a('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'),', Farben und Fenster ergänzt'),h('li',{},'Meldungen Dresden: ',a('https://www.vvo-online.de','Verkehrsverbund Oberelbe')),h('li',{},'Autobahn: ',a('https://verkehr.autobahn.de','Autobahn GmbH des Bundes'))),
    h('p',{},'Transitous wird ehrenamtlich betrieben und ist für freie, nicht kommerzielle Projekte gedacht. Die Seite lädt nur einen lokalen Ausschnitt. Automatische Fahrzeugupdates erfolgen frühestens nach einer Minute; ohne aktiven Ausschnitt und im Hintergrund pausiert der Abruf.'),
    h('h3',{},'Datenschutz und Kontakt'),h('p',{},'Die Seite speichert nur Ansicht, Stadt und Haltestellenliste in deinem Browser. Karte, Fahrplan und Meldungen lädt dein Browser direkt bei den genannten Diensten und die Kartenbibliothek bei jsDelivr, die dabei deine IP-Adresse sehen.'),
    h('p',{},'Fragen und Fehler bitte über ',a('https://github.com/skopf87/live-transit-3d/issues','GitHub'),'. Dort liegt auch der ',a('https://github.com/skopf87/live-transit-3d','offene Quellcode'),' (MIT-Lizenz).'),
    h('p',{},'Idee nach ',a('https://ovnl.matttimmermans.com/','OVNL'),' von Matt Timmermans für die Niederlande. Code, Modelle und Gestaltung sind eigenständig.'),
    h('p',{},'Beim Öffnen einer Stadt folgt die Kamera auf Wunsch automatisch einer Bahn. Die Fahrtspur zeigt den zuletzt berechneten Weg (bis etwa 90 Sekunden), keine GPS-Spur.'),
    SCHMAL()?null:h('p',{class:'leise'},'Tasten: / Suche, M mitfahren, N nach Norden, H Oberfläche ausblenden, Esc schließen'));
}

/* ===== Kopf, Filter, Suche, Hinweise ===== */
function stand(){
  const e=$('#stand');
  const t=dicht.an?'Sollfahrplan · '+new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(dicht.daten.meta.day)):
    Z.rk===DE&&!Z.deGeladen?'Karte verschieben und einen Ausschnitt laden.':
    !Z.letzter?(Z.fehler?'Abruf fehlgeschlagen':'Lade Fahrten …'):
    zeitJetzt()-Z.letzter>150e3?'Daten nicht aktuell · letzter Abruf '+uhr(Z.letzter):
    Z.zahl?Z.live+' mit Echtzeit · '+(Z.zahl-Z.live)+' nur Fahrplan':
    'Keine Fahrten im Ausschnitt gefunden.';
  if(e.textContent!==t) e.textContent=t;
}
let artenK='';
function arten(){ if(!Z.grenze) return; const t=zeitJetzt(), n={}; for(const f of fahrten.values()) if(f.p&&sichtbar(f,t)&&inRegion(f.p.x,f.p.y)) n[f.art]=(n[f.art]||0)+1; const k=JSON.stringify([n,[...Z.aus],Z.nurLinie,Z.rk]); if(k===artenK) return; artenK=k;
  $('#arten').replaceChildren(...(Z.nurLinie?[h('button',{class:'chip','aria-pressed':'true',onclick:()=>{ Z.nurLinie=null; arten(); }},'Nur Linie '+Z.nurLinie,bild('zu',14))]:[]),...Object.keys(ARTEN).filter(a=>n[a]).map(a=>h('button',{class:'chip','aria-pressed':String(!Z.aus.has(a)),onclick:()=>{ Z.aus.has(a)?Z.aus.delete(a):Z.aus.add(a); arten(); }},h('i',{style:'background:'+ARTEN[a].farbe}),ARTEN[a].name,h('b',{},n[a])))); }
function hinweis(text,knopf,tu){ const e=$('#hinweis'); if(!text){ e.hidden=true; return; } e.replaceChildren(h('span',{},text),...(knopf?[h('button',{class:'knopf',onclick:tu},knopf)]:[])); e.hidden=false; }
const glatt=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/str\.|strasse/g,'str');
function suche(an){ $('#suche').hidden=!an; if(an){ const i=$('#suchfeld'); i.value=''; treffer(''); i.focus(); } }
function treffer(q){ q=glatt(q.trim()); const L=[], t=zeitJetzt(), linien=new Map(); for(const f of fahrten.values()) if(f.p&&sichtbar(f,t)&&inRegion(f.p.x,f.p.y)&&f.art!=='COACH'&&f.art!=='FERN'){ const o=linien.get(f.linie)||{f,n:0}; o.n++; linien.set(f.linie,o); }
  const zu=()=>suche(false);
  for(const [l,o] of [...linien].sort((a,b)=>a[0].localeCompare(b[0],'de',{numeric:true}))) if(q?glatt(l)===q||(q.length>1&&glatt(l).startsWith(q)):o.f.art==='TRAM') L.push(h('li',{},h('button',{onclick:()=>{ zu(); Z.nurLinie=l; arten(); zeigeLinie(l); }},schildchen(l,o.f.farbe||ARTEN[o.f.art].farbe),h('span',{class:'n'},'Linie '+l,h('small',{},ARTEN[o.f.art].name)),h('span',{class:'m'},o.n+' unterwegs'))));
  if(q){ const T=Z.halte.map(a=>{ const n=glatt(a.name), i=n.indexOf(q); return i<0?null:[a,(i===0?0:/[\s-]/.test(n[i-1])?1:2)*100-a.w]; }).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,12); for(const [a] of T) L.push(h('li',{},h('button',{onclick:()=>{ zu(); loese(); zeigeHalt(a,true); }},h('span',{class:'hzeichen'},'H'),h('span',{class:'n'},a.name,h('small',{},a.arten.map(x=>ARTEN[x].name).join(', ')))))); 
    for(const k in REGIONEN) if(k!==Z.rk&&glatt(REGIONEN[k].name).startsWith(q)) L.push(h('li',{},h('button',{onclick:()=>{ zu(); setzeRegion(k); }},h('span',{class:'n'},REGIONEN[k].name,h('small',{},'Stadt wechseln'))))); }
  $('#treffer').replaceChildren(...(L.length?L:[h('li',{class:'leise'},q?'Nichts gefunden.':'Haltestelle, Linie oder Stadt eingeben')])); }
function zeigeLinie(l){ const P=[...fahrten.values()].filter(f=>f.linie===l&&f.p&&inRegion(f.p.x,f.p.y)); if(!P.length) return; let a=1e9,b=1e9,c=-1e9,d=-1e9; for(const f of P){ a=Math.min(a,f.p.x);b=Math.min(b,f.p.y);c=Math.max(c,f.p.x);d=Math.max(d,f.p.y); } loese(); map.fitBounds([Geo.ll(a-300,d+300),Geo.ll(c+300,b-300)],{padding:SCHMAL()?{top:150,bottom:120,left:40,right:40}:120,maxZoom:15,duration:1300}); }

/* ===== Start ===== */
function start(){
  if(!window.maplibregl){ hinweis('Die Kartenbibliothek ließ sich nicht laden. Bitte Internetverbindung prüfen und neu laden.','Neu laden',()=>location.reload()); return; }
  $('#region').append(h('option',{value:DE},'Deutschland'));
  for(const k of Object.keys(REGIONEN).sort((a,b)=>REGIONEN[a].name.localeCompare(REGIONEN[b].name,'de'))) $('#region').append(h('option',{value:k},REGIONEN[k].name));
  const k=[location.hash.slice(1),speicher.lies('region')].find(gueltigeRegion)||'berlin', r=k===DE?DE_KARTE:REGIONEN[k]; Geo.setze(r.c); $('#region').value=k;
  const s=sonne(Date.now(),r.c[0],r.c[1]);
  try{ map=new maplibregl.Map({container:'karte',style:ganzerStil(farbwelt(s.alt)),center:r.c,zoom:r.z,pitch:52,maxPitch:83,minZoom:k===DE?4.7:9.5,maxZoom:21,attributionControl:false,canvasContextAttributes:{antialias:!GROB||devicePixelRatio<2.5},pixelRatio:Math.min(devicePixelRatio||1,GROB?2:2),fadeDuration:150}); }
  catch(e){ console.error(e); hinweis('Dieser Browser kann die 3D-Karte nicht anzeigen (WebGL 2 fehlt oder ist abgeschaltet).'); return; }
  map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://transitous.org/sources/" target="_blank" rel="noopener">Transitous</a> © GeoBasis-DE / <a href="https://www.bkg.bund.de" target="_blank" rel="noopener">BKG</a> (2026) <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>'}),SCHMAL()?'top-right':'bottom-right');
  ebene=new Fahrzeugebene(); haeuser=new Haeuserebene(); cv=$('#marken'); cx=cv.getContext('2d');
  const mass=()=>{ DPR=Math.min(devicePixelRatio||1,2.5); cv.width=innerWidth*DPR; cv.height=innerHeight*DPR; }; mass(); addEventListener('resize',mass);
  map.on('load',()=>{ map.addLayer(haeuser,'haus'); map.addLayer(ebene,'hst'); map.on('moveend',()=>{ if(!Z.folge){ haeuser.pflege(); if(Z.region) pruefeDeutschland(); } }); setInterval(()=>{ if(!document.hidden){ haeuser.pflege(); Gleise.pflege(); } },700); setzeRegion(k,{start:true}); map.on('render',marken); requestAnimationFrame(schleife); });
  map.on('error',e=>console.warn('Karte:',e&&e.error&&e.error.message));
  map.on('click',e=>{ if(dicht.an){dichtKlick(e);return;} if(deLive.an){dlKlick(e);return;} const {x,y}=e.point, b=fahrzeugBei(x,y); if(b){ waehle(b,Z.folge?Z.folge.art:null); return; }
    if(Z.folge) return; const w=GROB?16:8, q=map.queryRenderedFeatures([[x-w,y-w],[x+w,y+w]],{layers:['t-hst','hst']}); if(q.length){ q.sort((a,b)=>b.properties.w-a.properties.w); zeigeHalt(Z.halte[q[0].properties.k]); } else if(Z.blatt&&Z.blatt!=='licht'&&Z.blatt!=='ansicht') schliesse(); });
  if(!GROB) map.on('mousemove',e=>{ let n=!!fahrzeugBei(e.point.x,e.point.y); if(!n&&map.getZoom()>13) n=map.queryRenderedFeatures(e.point,{layers:['hst','t-hst']}).length>0; map.getCanvas().style.cursor=n?'pointer':''; });
  map.on('rotate',()=>{ $('#nord svg').style.transform=`rotate(${-map.getBearing()}deg)`; });
  kameraGriffe(map.getCanvasContainer());
  $('#de-laden').onclick=ladeDeutschland;
  dichtStart();
  dlStart();
  $('#region').onchange=e=>{ const k=e.target.value; if(dicht.an)dichtWechsel(false,false); setzeRegion(k); };
  $('#b-suche').onclick=()=>suche($('#suche').hidden); $('#b-info').onclick=()=>Z.blatt==='info'?schliesse():(loese(),zeigeInfo()); $('#suchfeld').oninput=e=>treffer(e.target.value); $('#suchzu').onclick=()=>suche(false);
  $('#suchform').onsubmit=e=>{ e.preventDefault(); const b=$('#treffer button'); b&&b.click(); };
  $('#leiste-fahr').onclick=()=>Z.folge?loese():zufall(); const um=(n,f)=>()=>Z.blatt===n?schliesse():(loese(),clearInterval(Z.abT),f());
  $('#leiste-meld').onclick=um('meldungen',zeigeMeldungen); $('#leiste-licht').onclick=um('licht',zeigeLicht); $('#leiste-sicht').onclick=um('ansicht',zeigeAnsicht);
  $('#plus').onclick=()=>Z.folge?Z.folge.z=Math.min(20.5,Z.folge.z+.6):map.zoomIn(); $('#minus').onclick=()=>Z.folge?Z.folge.z=Math.max(12.5,Z.folge.z-.6):map.zoomOut(); $('#nord').onclick=()=>Z.folge?Z.folge.gier=0:map.easeTo({bearing:0,duration:600});
  addEventListener('keydown',e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){ if(e.key==='Escape') suche(false); return; } if(dicht.an&&e.key!=='Escape'&&e.key.toLowerCase()!=='n')return; if(e.metaKey||e.ctrlKey||e.altKey) return; const t=e.key.toLowerCase(); if(t==='/'){ e.preventDefault(); suche(true); } else if(t==='m') $('#leiste-fahr').click(); else if(t==='n') $('#nord').click(); else if(t==='h') document.body.classList.toggle('blank'); else if(t==='escape'){ if(!$('#suche').hidden) suche(false); else if(Z.folge) loese(); else schliesse(); } });
  document.fonts&&document.fonts.ready.then(()=>pillen.clear());
}
