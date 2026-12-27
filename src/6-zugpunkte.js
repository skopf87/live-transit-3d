/* Vorberechnete Sollpositionen, auf Landesebene unabhängig von Live-Abrufen. */
const zugpunkte={daten:null,stunde:8,gruppen:true,an:false};
const ZPFARBEN=['#16978d','#784dde'];
const ZPID=['zp-gruppe','zp-zahl','zp-zug'];
const zpUhr=h=>String(h).padStart(2,'0')+':00';
function zpDaten(){
  return zugpunkte.daten||=(JSON.parse($('#zugpunktdaten').textContent)||{frames:[]});
}
function zpGeo(h,k){
  const d=zpDaten(), features=[];
  for(const [i,name] of [[0,'nah'],[1,'fern']]){
    if(k!=='beide'&&k!==name)continue;
    const s=atob(d.frames[h][i]);
    for(let n=0;n<s.length;n+=4){
      const x=s.charCodeAt(n)+256*s.charCodeAt(n+1), y=s.charCodeAt(n+2)+256*s.charCodeAt(n+3);
      features.push({type:'Feature',geometry:{type:'Point',coordinates:[5.85+x/5000,47.2+y/5000]},properties:{fern:i}});
    }
  }
  return {type:'FeatureCollection',features};
}
function zpEinrichten(){
  const quelle='zugpunkte';
  if(map.getSource(quelle))return;
  map.addSource(quelle,{type:'geojson',data:LEER,cluster:zugpunkte.gruppen,clusterMaxZoom:7,clusterRadius:30,
    clusterProperties:{fernSum:['+',['get','fern']]},maxzoom:14,
    attribution:'Sollfahrplan: <a href="https://gtfs.de/">GTFS.de / DELFI e. V.</a> · Geometrie: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a> (ODbL)'});
  map.addLayer({id:'zp-gruppe',type:'circle',source:quelle,filter:['has','point_count'],paint:{
    'circle-radius':['step',['get','point_count'],9,10,12,30,15,80,19],
    'circle-color':'#304a63','circle-stroke-color':'#ffffff','circle-stroke-width':1.4,'circle-opacity':.94}},'t-hst');
  map.addLayer({id:'zp-zahl',type:'symbol',source:quelle,filter:['has','point_count'],layout:{
    'text-field':['to-string',['get','point_count']],'text-size':11,'text-font':['Noto Sans Regular'],
    'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffffff'}},'t-hst');
  map.addLayer({id:'zp-zug',type:'circle',source:quelle,filter:['!',['has','point_count']],paint:{
    'circle-color':['case',['==',['get','fern'],1],ZPFARBEN[1],ZPFARBEN[0]],
    'circle-radius':['interpolate',['linear'],['zoom'],4,2.1,7,3.8,12,6.6],
    'circle-opacity':.94,'circle-stroke-color':'#ffffff','circle-stroke-width':.62}},'t-hst');
}
function zpAktualisiere(){
  if(!zugpunkte.an)return;
  const h=zugpunkte.stunde,k=dicht.typ;
  const g=zpGeo(h,k);
  map.getSource('zugpunkte').setData(g);
  $('#zp-anzahl').textContent=g.features.length.toLocaleString('de-DE')+' Zugpunkte im Datengebiet';
  $('#zp-gruppen').checked=zugpunkte.gruppen;
}
function zpSichtbarkeit(an){
  zugpunkte.an=an;
  if(an)zpEinrichten();
  for(const id of ZPID)if(map.getLayer(id))map.setLayoutProperty(id,'visibility',an?'visible':'none');
  if(an)zpAktualisiere();
}
function zpAnsicht(a){
  const an=a==='punkte';
  if(!dicht.an|| (an&&!zpDaten().frames.length))return;
  if(Z.blatt==='dichte'||Z.blatt==='zugpunkte')schliesse();
  map.setLayoutProperty('dichte','visibility',an?'none':'visible');
  $('#dichte-linien').hidden=an; $('#zp-ui').hidden=!an;
  zpSichtbarkeit(an);
  if(!an)dichtStil();
}
function zpKlick(e){
  const {x,y}=e.point;
  const hits=map.queryRenderedFeatures([[x-8,y-8],[x+8,y+8]],{layers:['zp-gruppe','zp-zug']});
  if(!hits.length){schliesse();return;}
  const f=hits.find(q=>q.layer.id==='zp-gruppe')||hits[0], n=+f.properties.point_count||1, fern=+(f.properties.fernSum??f.properties.fern??0), q=f.geometry.coordinates;
  blatt('zugpunkte',h('div',{},h('h2',{},n===1?'Zugpunkt':n+' Zugpunkte'),h('p',{class:'leise'},'Sollposition · '+zpUhr(zugpunkte.stunde)+' Uhr')),
    h('p',{},'Nahverkehr: '+(n-fern)+' · Fernverkehr: '+fern),
    n>1?h('button',{class:'knopf',onclick:async()=>{const z=await map.getSource('zugpunkte').getClusterExpansionZoom(f.properties.cluster_id).catch(()=>null);if(z!==null&&zugpunkte.an)map.easeTo({center:q,zoom:z});schliesse();}},'Gruppe öffnen'):null,
    h('p',{class:'leise'},'Aus Fahrplanzeiten berechnet; keine GPS-Position.'));
}
function zpStart(){
  const option=$('#zp-zeit');
  for(let i=0;i<24;i++)option.append(h('option',{value:i},zpUhr(i)+' Uhr'));
  option.value=String(zugpunkte.stunde);
  option.onchange=()=>{zugpunkte.stunde=+option.value;if(Z.blatt==='zugpunkte')schliesse();zpAktualisiere();};
  $('#zp-gruppen').onchange=e=>{
    zugpunkte.gruppen=e.target.checked;if(Z.blatt==='zugpunkte')schliesse();
    map.getSource('zugpunkte')?.setClusterOptions({cluster:zugpunkte.gruppen,clusterMaxZoom:7,clusterRadius:30});
  };
  $('#fahrplan-darstellung').onchange=e=>zpAnsicht(e.target.value);
  $('#fahrplan-darstellung option[value=punkte]').disabled=!zpDaten().frames.length;
}
