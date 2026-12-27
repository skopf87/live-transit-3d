/* Eigene schematische Seitenansichten, keine Fahrzeuginventardaten. */
const FAHRT_GRAFIK_FAMILIEN={
  FERN:'fern', REGIO:'regio', SUBURBAN:'sbahn', SUBWAY:'ubahn', TRAM:'tram',
  BUS:'bus', COACH:'fernbus', FERRY:'faehre', FUNICULAR:'bergbahn'
};
const FAHRT_GRAFIK_STIL={
  fern:['fern','#e1e9f1','#506e9c'],
  ice:['ice','#f3f5f8','#cf293e'],
  ic2:['dosto','#f2f4f7','#cf293e'],
  regio:['regio','#e05a5d','#f2e7e4'],
  dosto:['dosto','#c73444','#f4e3e7'],
  talent:['talent','#ba3444','#f2e5e9'],
  sbahn:['sbahn','#5a9a77','#e6efe6'],
  'berlin-s':['sbahn','#862b39','#eab850'],
  ubahn:['ubahn','#638bb5','#e7edf4'],
  'berlin-u':['ubahn','#d8a624','#f4db85'],
  tram:['tram','#905db2','#ede1f7'],
  urbanliner:['tram','#dca923','#fcde82'],
  'berlin-tram':['tram','#dca923','#fcde82'],
  bus:['bus','#3e889e','#e7f2f3'],
  ecitaro:['bus','#dca923','#f7df88'],
  fernbus:['fernbus','#52963b','#e2f0df'],
  faehre:['faehre','#367ea2','#e1eef7'],
  bergbahn:['bergbahn','#a45656','#f3e7dd'],
  unbekannt:['unbekannt','#69778b','#e7ebf1']
};
function fahrzeugbild(f,typ){
  const bekannt=Object.hasOwn(FAHRT_GRAFIK_FAMILIEN,f.art)?FAHRT_GRAFIK_FAMILIEN[f.art]:'unbekannt';
  const key=typ?.quelle&&Object.hasOwn(FAHRT_GRAFIK_STIL,typ.grafik)?typ.grafik:bekannt;
  const [form,lack,zierteil]=FAHRT_GRAFIK_STIL[key];
  const svg=(tag,a)=>{ const n=document.createElementNS('http://www.w3.org/2000/svg',tag); for(const [k,v] of Object.entries(a)) n.setAttribute(k,v); return n; };
  const n=svg('svg',{class:'fahrt-mini','data-fahrzeugbild':key,viewBox:'0 0 96 48',width:75,height:38,'aria-hidden':'true',focusable:'false'});
  const pf=(d,fill,stroke,sw)=>n.append(svg('path',{d,fill,...(stroke?{stroke,'stroke-width':sw||1.1,'stroke-linecap':'round','stroke-linejoin':'round'}:{})}));
  const box=(x,y,w,h,fill,rx=1)=>n.append(svg('rect',{x,y,width:w,height:h,fill,rx}));
  const rad=(cx,cy,r)=>{ n.append(svg('circle',{cx,cy,r,fill:'#202e40'}),svg('circle',{cx,cy,r:r*.44,fill:'#93a3b6'})); };
  const linie=(d,c='#738499',w=1.1)=>pf(d,'none',c,w);
  const glas='#253b50', lich='#bcc9d8';
  const fenster=(x,y,anzahl,schritt,w,h)=>{ for(let i=0;i<anzahl;i++) box(x+i*schritt,y,w,h,glas,1.3); };
  box(3,3,90,42,'var(--flaeche)',9);
  if(form==='unbekannt'){
    box(25,11,46,24,lack,5); box(30,16,36,14,zierteil,3);
    linie('M44 21q0-3 4-3t4 3q0 2-4 3v2m0 2v.1','#293748',1.7);
    return n;
  }
  if(form==='faehre'){
    pf('M10 31H86l-9 9H22Z',lack,'#24364d'); box(25,17,49,14,zierteil,2);
    box(57,12,10,5,zierteil); linie('M57 12V8h9','#4f6275');
    fenster(29,20,6,7,5,6); linie('M10 42q5-2 10 0t10 0t10 0t10 0t10 0t10 0t10 0','#578eac');
    return n;
  }
  if(form==='bergbahn'){
    linie('M10 41L86 29','#66768a',2);
    pf('M22 30l7-14h44l3 16-52 8z',lack,'#26384d'); pf('M30 19h40v9l-44 7z',zierteil);
    fenster(33,21,5,7,5,6); rad(32,38,3); rad(65,33,3);
    return n;
  }
  const istBus=form==='bus'||form==='fernbus';
  linie(istBus?'M8 37H88':'M8 38H88','#8897aa');
  if(!istBus) linie('M13 41H83','#a6b1be');
  if(form==='ice'||form==='fern'){
    pf('M9 33Q15 16 32 15h48q6 0 7 6v12z',lack,'#44566b');
    pf('M15 27h70v3H13z',zierteil);
    pf('M17 23q5-4 12-5l-3 5z',glas); fenster(32,19,7,7,5,4);
    rad(30,34,2.4); rad(78,34,2.4);
  } else if(form==='dosto'){
    pf('M10 32V16l7-8h66q4 0 4 5v19z',lack,'#334357');
    pf('M12 14l6-4h5v6H12z',glas); box(11,23,75,2,zierteil);
    fenster(28,11,7,8,6,6); fenster(20,25,8,8,6,5);
    rad(21,34,3); rad(76,34,3);
  } else if(form==='talent'||form==='regio'){
    pf('M10 34l2-14 8-7h63q4 0 4 5v16z',lack,'#34465a');
    pf('M13 22l7-6h5v8H13z',glas); box(12,27,73,3,zierteil);
    fenster(28,17,7,8,6,7);
    linie('M52 17v16M72 17v16',lich,.8); rad(22,35,3.3); rad(75,35,3.3);
  } else if(form==='sbahn'||form==='ubahn'){
    const s=form==='sbahn';
    pf(s?'M11 33V20q2-6 10-7h63l3 4v16z':'M11 34V19q0-6 5-6h64q6 0 7 6v15z',lack,'#354658');
    box(12,16,74,s?10:4,zierteil); box(15,18,8,7,glas);
    fenster(28,18,s?7:6,s?8:9,s?5:7,7);
    linie(s?'M43 18v14M65 18v14':'M35 17v15M53 17v15M71 17v15',lich,.8);
    rad(21,34,3); rad(78,34,3);
  } else if(form==='tram'){
    pf('M9 33l2-12q3-6 10-6h54q8 0 12 7v11z',lack,'#34465a');
    linie('M40 15l9-8h10l-9 8','#536477',1.4);
    box(11,25,74,3,zierteil); fenster(14,18,9,8,6,6);
    linie(key==='urbanliner'?'M28 17v15M46 17v15M64 17v15':'M34 17v15M60 17v15','#46576a');
    rad(20,34,2.7); rad(76,34,2.7);
  } else {
    const reise=form==='fernbus';
    pf(reise?'M9 33V16q0-4 5-4h60q12 0 14 12v9z':'M11 33V16q0-4 5-4h65q5 0 5 5v16z',lack,'#354658');
    if(key==='ecitaro') box(40,9,33,4,'#58697c',2);
    fenster(15,16,reise?6:7,reise?11:9,reise?9:7,reise?8:9);
    box(13,27,71,2,zierteil); if(!reise) linie('M25 16v16M57 16v16',lich,.8);
    rad(24,33,4); rad(74,33,4);
  }
  return n;
}
