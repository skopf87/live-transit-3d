/* ===== Sonnenstand (vereinfachte NOAA-Formel) ===== */
function sonne(t, lon, lat){
  const r=Math.PI/180, d=t/864e5-10957.5, g=(357.529+.98560028*d)*r, q=280.459+.98564736*d,
    l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*r, e=(23.439-36e-8*d)*r,
    ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)), dec=Math.asin(Math.sin(e)*Math.sin(l)),
    st=(280.46061837+360.98564736629*d+lon)*r, h=st-ra;
  const alt=Math.asin(Math.sin(lat*r)*Math.sin(dec)+Math.cos(lat*r)*Math.cos(dec)*Math.cos(h));
  const az=Math.atan2(-Math.sin(h),Math.tan(dec)*Math.cos(lat*r)-Math.sin(lat*r)*Math.cos(h));
  return {alt:alt/r, az:(az/r+360)%360};
}

/* ===== Farbwelten: Nacht, Dämmerung, Tag ===== */
const FARBEN = {
  land:  ['#181f27','#958b93','#ebe7dd'], wohn:  ['#1c242d','#9c9198','#e4dfd3'], gruen: ['#1a2d27','#7d8874','#cfdfb6'],
  wald:  ['#172821','#6a786a','#b3cd9e'], wasser:['#11364d','#a08fae','#8fc1da'], str:   ['#3b4754','#cdbfbb','#ffffff'],
  rand:  ['#10161c','#7d747f','#cdc7ba'], haupt: ['#57606a','#e3d1c4','#fff4d6'], weg:   ['#2a343e','#aba0a4','#d9d0c0'],
  bahn:  ['#74808c','#615c6a','#87857f'], tram:  ['#6b7783','#776f7b','#aaa294'], haus:  ['#36424f','#bdadaa','#ece4d6'],
  hausL: ['#7a654b','#d9b493','#efe6d6'], text:  ['#b9c4d0','#2a242e','#33393b'], halo:  ['#121920','#d2c6c4','#f6f3ec'],
  wtext: ['#5f8ba6','#4b4263','#2c6d90'], himmel:['#0a1120','#4d6096','#5a9fd6'], horiz: ['#263a55','#f2a583','#dcebf3'],
  dunst: ['#1a2532','#cfa39c','#e9ecea'], hstUm: ['#c7d2dd','#2a242e','#33393b'], hstIn: ['#10151b','#f3e9e4','#ffffff']
};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const misch=(a,b,u)=>{ const x=hex(a),y=hex(b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*u).toString(16).padStart(2,'0')).join(''); };
function farbwelt(alt){                 // alt = Sonnenhöhe in Grad
  const o={}, nd=Math.min(1,Math.max(0,(alt+9)/8)), dt=Math.min(1,Math.max(0,(alt-0)/9));
  for(const k in FARBEN){ const [n,d,t]=FARBEN[k]; o[k]=alt<0?misch(n,d,nd):misch(d,t,dt); }
  o.nacht=1-Math.min(1,Math.max(0,(alt+6)/8)); return o;
}

/* ===== Kartenstil auf Basis der offenen OpenFreeMap-Kacheln (OpenMapTiles-Schema) ===== */
const NAME=['coalesce',['get','name:de'],['get','name']];
const z=(...a)=>['interpolate',['exponential',1.5],['zoom'],...a];
const LAUT=['Noto Sans Regular'], FETT=['Noto Sans Bold'];
function stil(p){
  const L=[], q=(id,type,sl,filter,paint,layout,x)=>L.push(Object.assign({id,type,source:'omt','source-layer':sl,filter,paint,layout:layout||{}},x||{}));
  const cl=(...c)=>['in',['get','class'],['literal',c]], kein=['!=',['get','brunnel'],'tunnel'], tun=['==',['get','brunnel'],'tunnel'];
  const tramF=['in',['get','subclass'],['literal',['tram','light_rail']]];
  const rund={'line-cap':'round','line-join':'round'};
  L.push({id:'land',type:'background',paint:{'background-color':p.land}});
  q('wohn','fill','landuse',cl('residential','commercial','industrial','retail','railway','school','hospital'),{'fill-color':p.wohn});
  q('wald','fill','landcover',cl('wood'),{'fill-color':p.wald});
  q('wiese','fill','landcover',cl('grass','wetland'),{'fill-color':p.gruen});
  q('park','fill','landuse',cl('cemetery','pitch','stadium','playground','zoo','park'),{'fill-color':p.gruen});
  q('wasser','fill','water',['!=',['get','brunnel'],'tunnel'],{'fill-color':p.wasser});
  q('bach','line','waterway',kein,{'line-color':p.wasser,'line-width':z(10,.6,14,2,18,10)},rund);
  q('rollbahn','line','aeroway',['==',['geometry-type'],'LineString'],{'line-color':p.str,'line-width':z(11,1.5,15,14,18,60)});
  q('tunnel','line','transportation',['all',tun,cl('motorway','trunk','primary','secondary','tertiary','minor','rail','transit')],{'line-color':p.rand,'line-width':z(12,1,18,8),'line-dasharray':[2,2],'line-opacity':.5});
  q('weg','line','transportation',['all',kein,cl('path','track')],{'line-color':p.weg,'line-width':z(13,.5,18,5)},rund,{minzoom:13.5});
  const klein=['all',kein,cl('minor','service','busway')], mittel=['all',kein,cl('secondary','tertiary')], gross=['all',kein,cl('motorway','trunk','primary')];
  q('kleinR','line','transportation',klein,{'line-color':p.rand,'line-width':z(12,.6,14,3.2,18,27)},rund,{minzoom:12});
  q('mittelR','line','transportation',mittel,{'line-color':p.rand,'line-width':z(9,.8,14,6,18,36)},rund,{minzoom:9});
  q('grossR','line','transportation',gross,{'line-color':p.rand,'line-width':z(6,.8,12,4,14,8.5,18,46)},rund);
  q('klein','line','transportation',klein,{'line-color':p.str,'line-width':z(12,.4,14,2.2,18,24)},rund,{minzoom:12});
  q('mittel','line','transportation',mittel,{'line-color':p.str,'line-width':z(9,.5,14,4.6,18,33)},rund,{minzoom:9});
  q('gross','line','transportation',gross,{'line-color':p.haupt,'line-width':z(6,.5,12,2.8,14,6.8,18,42)},rund);
  q('bahn','line','transportation',['all',kein,cl('rail'),['!',['in',['get','service'],['literal',['yard','siding','spur']]]]],{'line-color':p.bahn,'line-width':z(9,.7,14,1.6,18,4.5)});
  q('neben','line','transportation',['all',kein,cl('rail'),['in',['get','service'],['literal',['yard','siding','spur']]]],{'line-color':p.bahn,'line-opacity':.55,'line-width':z(13,.4,18,3)},{},{minzoom:13});
  q('schwelle','line','transportation',['all',kein,cl('rail')],{'line-color':p.bahn,'line-opacity':.55,'line-dasharray':[.18,.5],'line-width':z(15,3,18,14)},{},{minzoom:15});
  q('tram','line','transportation',['all',kein,cl('transit'),tramF],{'line-color':p.tram,'line-width':z(11,.6,14,1.4,18,5)},rund,{minzoom:11});
  L.push({id:'linie-rand',type:'line',source:'linie',filter:['==',['get','t'],'w'],paint:{'line-color':p.halo,'line-width':z(10,5,14,8,18,18),'line-opacity':.8},layout:rund});
  L.push({id:'linie',type:'line',source:'linie',filter:['==',['get','t'],'w'],paint:{'line-color':['get','c'],'line-width':z(10,2.5,14,4.5,18,11)},layout:rund});
  L.push({id:'fahrtspur-rand',type:'line',source:'fahrtspur',paint:{'line-color':p.nacht>.5?'#162529':'#f2ffff','line-width':z(11,4,18,8),'line-opacity':.88},layout:rund});
  L.push({id:'fahrtspur',type:'line',source:'fahrtspur',paint:{'line-color':p.nacht>.5?'#91feeb':'#00766f','line-width':z(11,2,18,4),'line-opacity':.94,'line-dasharray':[2,1.3]},layout:rund});
  L.push({id:'stau',type:'line',source:'stau',paint:{'line-color':'#e2231a','line-width':z(8,3,14,7,18,20),'line-opacity':.85},layout:rund});
  const txt=(c,h,w)=>({'text-color':c,'text-halo-color':h,'text-halo-width':w||1.4});
  q('t-str','symbol','transportation_name',cl('primary','secondary','tertiary','minor','trunk'),txt(p.text,p.halo,1.2),{'symbol-placement':'line','text-field':NAME,'text-font':LAUT,'text-size':z(14,10,18,15),'symbol-spacing':420},{minzoom:14.6});   // vor den Häusern, damit Straßennamen nicht auf Dächern liegen
  q('haus','fill-extrusion','building',['!=',['get','hide_3d'],true],{
    'fill-extrusion-color':['case',['==',['%',['to-number',['id'],1],4],0],p.hausL,p.haus],
    'fill-extrusion-height':['interpolate',['linear'],['zoom'],13.4,0,14.4,['coalesce',['get','render_height'],7]],
    'fill-extrusion-base':['interpolate',['linear'],['zoom'],13.4,0,14.4,['coalesce',['get','render_min_height'],0]],
    'fill-extrusion-opacity':1,'fill-extrusion-vertical-gradient':true},{},{minzoom:13.4});
  L.push({id:'hst',type:'circle',source:'hst',minzoom:12.6,filter:['any',['>=',['zoom'],14],['>=',['get','i'],2]],paint:{'circle-color':p.hstIn,'circle-stroke-color':p.hstUm,
    'circle-radius':z(12.5,1.6,14,3,17,6.5),'circle-stroke-width':z(12.5,.8,14,1.5,17,3),'circle-pitch-alignment':'map'}});
  L.push({id:'linie-hst',type:'circle',source:'linie',filter:['==',['get','t'],'h'],paint:{'circle-color':p.hstIn,'circle-stroke-color':['get','c'],'circle-radius':z(10,2,14,4.5,17,8),'circle-stroke-width':z(10,1.4,14,2.4,17,4),'circle-pitch-alignment':'map'}});
  q('t-wasser','symbol','waterway',['==',['get','class'],'river'],txt(p.wtext,p.halo,1),{'symbol-placement':'line','text-field':NAME,'text-font':['Noto Sans Italic'],'text-size':14,'text-letter-spacing':.15,'symbol-spacing':500},{minzoom:11});
  L.push({id:'t-hst',type:'symbol',source:'hst',minzoom:13.6,filter:['any',['>=',['zoom'],15],['>=',['get','i'],2],['all',['>=',['zoom'],14.3],['>=',['get','i'],1]]],paint:txt(p.text,p.halo,1.6),
    layout:{'text-field':['get','n'],'text-font':FETT,'text-size':z(13.5,11,17,14),'text-anchor':'top','text-offset':[0,.7],'text-max-width':9,'symbol-sort-key':['-',0,['get','w']],'text-padding':4}});
  q('t-teil','symbol','place',cl('suburb','quarter','neighbourhood'),txt(p.text,p.halo),{'text-field':NAME,'text-font':LAUT,'text-size':z(11,11,14,14),'text-letter-spacing':.06,'text-max-width':7},{minzoom:11.2,maxzoom:14.6});
  q('t-ort','symbol','place',cl('city','town','village'),txt(p.text,p.halo,1.6),{'text-field':NAME,'text-font':FETT,'text-size':['interpolate',['linear'],['zoom'],8,['match',['get','class'],'city',16,'town',12,10],13,['match',['get','class'],'city',24,'town',17,13]]},{maxzoom:13.6});
  return L;
}
const LEER={type:'FeatureCollection',features:[]};
function ganzerStil(p){
  return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{omt:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'},
      hst:{type:'geojson',data:LEER}, linie:{type:'geojson',data:LEER,lineMetrics:false}, fahrtspur:{type:'geojson',data:LEER}, stau:{type:'geojson',data:LEER}},
    layers:stil(p), transition:{duration:0,delay:0}};
}
function faerbeKarte(map,p,s){
  for(const l of stil(p)) for(const k in l.paint) if(/color/.test(k)) map.setPaintProperty(l.id,k,l.paint[k]);
  map.setSky({'sky-color':p.himmel,'horizon-color':p.horiz,'fog-color':p.dunst,'sky-horizon-blend':.7,'horizon-fog-blend':.6,'fog-ground-blend':.72});
  const pol=Math.min(52,Math.max(20,90-s.alt));   // tiefe Wintersonne etwas anheben, sonst werden Dächer zu dunkel
  map.setLight({anchor:'map',position:[1.2,s.az,pol],color:s.alt>12?'#fffaf0':s.alt>-3?'#fff0e2':'#b9c8e2',intensity:s.alt>8?.24:s.alt>-4?.24:.3});
}
