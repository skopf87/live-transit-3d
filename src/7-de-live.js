/* One compact same-origin rail snapshot, never a fan-out to Transitous. */
const deLive={an:false, generation:0,timer:0,data:null,error:false};
const DL_IDS=['dl-cluster','dl-count','dl-run'];
const dlNow=()=>Math.floor(Date.now()/1000);
function dlFresh(d,now=dlNow()){return d&&!d.archive&&d.timestamp<=now+60&&now-d.timestamp<=180;}
function dlValidate(raw){
  if(!raw||raw.schema!==1||raw.geometry!=='gtfs-shape'||!Number.isInteger(raw.timestamp)||raw.timestamp<1500000000||raw.timestamp>4102444800||
     !Number.isInteger(raw.unsupportedGeometry)||raw.unsupportedGeometry<0||!Array.isArray(raw.points)||raw.points.length>12000)throw Error('Ungültiger Datenstand');
  const points=raw.points.filter(p=>Array.isArray(p)&&p.length===7&&Number.isFinite(p[0])&&5.85<=p[0]&&p[0]<=15.1&&
    Number.isFinite(p[1])&&47.2<=p[1]&&p[1]<=55.15&&['fern','regional','s'].includes(p[2])&&[0,1].includes(p[3])&&
    p.slice(4).every(s=>typeof s==='string'&&s.length<=512));
  if(points.length!==raw.points.length)throw Error('Ungültiger Zugpunkt');
  return {...raw,points};
}
function dlEinrichten(){
  if(map.getSource('de-live'))return;
  map.addSource('de-live',{type:'geojson',data:LEER,cluster:true,clusterMaxZoom:8,clusterRadius:30,
    clusterProperties:{rtSum:['+',['get','rt']]},attribution:'<a href="https://gtfs.de/de/realtime/">GTFS.de Echtzeit (CC BY-SA 4.0)</a> · Fahrplan GTFS.de / DELFI · <a href="https://www.openstreetmap.org/copyright">© OSM</a> (ODbL)'});
  map.addLayer({id:'dl-cluster',type:'circle',source:'de-live',filter:['has','point_count'],paint:{
    'circle-radius':['step',['get','point_count'],9,12,12,60,16],'circle-color':['case',['>', ['get','rtSum'],0],'#145969','#52606d'],'circle-stroke-color':'white','circle-stroke-width':1}},'t-hst');
  map.addLayer({id:'dl-count',type:'symbol',source:'de-live',filter:['has','point_count'],layout:{
    'text-field':['to-string',['get','point_count']],'text-size':11,'text-font':['Noto Sans Regular'],'text-allow-overlap':true},paint:{'text-color':'white'}},'t-hst');
  map.addLayer({id:'dl-run',type:'circle',source:'de-live',filter:['!',['has','point_count']],paint:{
    'circle-color':['case',['==',['get','rt'],1],'#008897','#667685'],'circle-radius':['interpolate',['linear'],['zoom'],4,2.2,8,4.2,12,6.0],
    'circle-stroke-color':'white','circle-stroke-width':0.7}},'t-hst');
}
function dlRender(){
  if(!deLive.an)return;
  const d=deLive.data,fresh=dlFresh(d),mode=$('#de-live-filter').value,status=$('#de-live-status');
  const items=(d?.points||[]).filter(p=>(mode==='alle'||mode===p[2])&&(!$('#de-live-only').checked||p[3]===1));
  const live=items.filter(p=>p[3]===1).length;
  map.getSource('de-live').setData({type:'FeatureCollection',features:items.map(p=>({type:'Feature',geometry:{type:'Point',coordinates:p.slice(0,2)},
    properties:{kind:p[2],rt:fresh?p[3]:0,hadUpdate:p[3],line:p[4],from:p[5],to:p[6]}}))});
  if(!d){status.textContent=deLive.error?'Kein Deutschland-Snapshot verfügbar. Lokale Ansicht bleibt nutzbar.':'Datenstand wird geladen …';return;}
  const stamp=new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'}).format(d.timestamp*1000);
  status.textContent=(fresh?'Datenstand ':'Archivstand ')+stamp+' Uhr · '+live+' '+(fresh?'mit aktueller Meldung':'damals mit Meldung')+' · '+(items.length-live)+' nur Fahrplan'+(d.unsupportedGeometry?' · '+d.unsupportedGeometry+' ohne verlässliche Streckengeometrie ausgeblendet':'')+
    (deLive.error?' · Abruf fehlgeschlagen':'');
}
async function dlRefresh(){
  const generation=deLive.generation;
  clearTimeout(deLive.timer);
  if(!deLive.an)return;
  if(location.protocol==='file:'&&deLive.data?.archive)return;
  if(!document.hidden){
    try{
      const data=dlValidate(await holeJson('./rail-live-de.json',8000));
      if(generation!==deLive.generation)return;
      if(!deLive.data||deLive.data.timestamp<=data.timestamp)deLive.data=data;
      deLive.error=false;
    }catch(_){if(generation!==deLive.generation)return;deLive.error=true;}
    dlRender();
  }
  if(deLive.an&&generation===deLive.generation)deLive.timer=setTimeout(dlRefresh,45000);
}
function dlSchliesse(){
  if(!deLive.an)return;
  deLive.an=false;
  deLive.generation++;
  clearTimeout(deLive.timer);
  for(const id of DL_IDS)if(map.getLayer(id))map.setLayoutProperty(id,'visibility','none');
  $('#de-live-panel').hidden=true;
  $('#de-live-open').setAttribute('aria-pressed','false');
}
function dlWechsel(){
  if(Z.rk!==DE||dicht.an)return;
  if(deLive.an){dlSchliesse();deBedienung();schliesse();return;}
  if(Z.deGeladen)aktiviereRegion(DE,DE_KARTE);
  deLive.an=true;
  schliesse();
  dlEinrichten();
  for(const id of DL_IDS)map.setLayoutProperty(id,'visibility','visible');
  $('#de-live-panel').hidden=false;
  $('#de-live-open').setAttribute('aria-pressed','true');
  deBedienung();
  dlRender();
  dlRefresh();
}
function dlKlick(e){
  const {x,y}=e.point,hits=map.queryRenderedFeatures([[x-8,y-8],[x+8,y+8]],{layers:['dl-cluster','dl-run']});
  if(!hits.length){schliesse();return;}
  const f=hits[0],p=f.properties;
  if(f.layer.id==='dl-cluster'){
    const n=+p.point_count;
    blatt('de-live',h('div',{},h('h2',{},n+' Zugpunkte')),
      h('button',{class:'knopf',onclick:async()=>{const z=await map.getSource('de-live').getClusterExpansionZoom(p.cluster_id).catch(()=>null);
        if(z!==null&&deLive.an)map.easeTo({center:f.geometry.coordinates,zoom:z});schliesse();}},'Gruppe öffnen'));
    return;
  }
  const names={fern:'Fernverkehr',regional:'Regionalbahn',s:'S-Bahn'};
  blatt('de-live',h('div',{},h('h2',{},p.line),h('p',{class:'leise'},names[p.kind])),
    h('p',{},p.from+' → '+p.to),
    h('p',{class:'leise'},(p.rt===1?'Mit aktueller Echtzeitmeldung.':p.hadUpdate===1?'Archiv: damals mit Echtzeitmeldung.':'Nur Fahrplan.')+' Position entlang der Fahrplanstrecke geschätzt, keine GPS- oder Gleisposition.'));
}
function dlStart(){
  const archive=document.getElementById('de-live-archiv');
  if(archive){try{const d=JSON.parse(archive.textContent);if(d)deLive.data=dlValidate({...d,archive:true});}catch(_){}}
  $('#de-live-open').onclick=dlWechsel;
  $('#de-live-filter').onchange=dlRender;
  $('#de-live-only').onchange=dlRender;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&deLive.an)dlRefresh();});
}
