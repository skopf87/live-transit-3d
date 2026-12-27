/* Eigene Fahrplanansicht. Die Punktkarte und ihre Live-Abfragen bleiben getrennt. */
const DICHTE_ZEIT=['Ganzer Tag','00–04 Uhr','04–08 Uhr','08–12 Uhr','12–16 Uhr','16–20 Uhr','20–24 Uhr'];
const DICHTE_FARBEN=['#3c82c4','#23a493','#db9725','#d94540'];
const DICHTE_STUFEN=[2,6,12];
const dicht={an:false,vorher:DE,daten:null,fenster:0,typ:'beide'};
function dichtDaten(){
  if(!dicht.daten){
    const src=$('#fahrplandaten');
    dicht.daten=(src&&JSON.parse(src.textContent))||{meta:null,lines:[]};
  }
  return dicht.daten;
}
function dichtAusdruck(typ, w){
  const wert=i=>['get',(i?'f':'n')+w];
  return typ==='nah'?wert(0):typ==='fern'?wert(1):['+',wert(0),wert(1)];
}
function dichtGeo(d){
  return {type:'FeatureCollection',features:d.lines.map(([line,...profil],id)=>{
    const coords=dekodiere(line,5), p={}, xy=[];
    for(let i=0;i<coords.length;i+=2)xy.push([coords[i],coords[i+1]]);
    for(const [i,k] of [[0,'n'],[6,'f']]){
      p[k+0]=0;
      for(let j=1;j<=6;j++){p[k+j]=profil[i+j-1]; p[k+0]+=p[k+j];}
    }
    return {type:'Feature',id,properties:p,geometry:{type:'LineString',coordinates:xy}};
  })};
}
function dichtStil(){
  if(!dicht.an) return;
  const w=dicht.fenster, stunden=w?4:24, total=dichtAusdruck(dicht.typ,w), rate=['/',total,stunden];
  map.setFilter('dichte',['>',total,0]);
  map.setPaintProperty('dichte','line-color',['step',rate,DICHTE_FARBEN[0],...DICHTE_STUFEN.flatMap((x,i)=>[x,DICHTE_FARBEN[i+1]])]);
  map.setPaintProperty('dichte','line-width',['interpolate',['linear'],['zoom'],5,['step',rate,1,2,1.8,6,2.7,12,4.0],13,['step',rate,2,2,3.8,6,5.5,12,8]]);
  $('#dichte-skala').replaceChildren(...DICHTE_FARBEN.map((c,i)=>h('span',{},h('i',{style:'background:'+c}),['<2','2–<6','6–<12','12+'][i])));
}
function dichtWechsel(an, wechselRegion=true){
  if(an===dicht.an) return;
  const d=dichtDaten();
  if(an&&!d.meta){hinweis('Die Fahrplandaten sind in dieser Vorschau nicht enthalten.');return;}
  if(an){
    dicht.vorher=Z.rk||DE;
    dicht.an=true;
    setzeRegion(DE);
    if(!map.getSource('dichte')){
      map.addSource('dichte',{type:'geojson',data:dichtGeo(d),tolerance:0.25,maxzoom:13,
        attribution:'Fahrplan: <a href="https://gtfs.de/">GTFS.de / DELFI e. V.</a> · Geometrie: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a> (ODbL)'});
      map.addLayer({id:'dichte',type:'line',source:'dichte',layout:{'line-join':'round','line-cap':'round'},paint:{'line-opacity':.88}},'t-hst');
    }
    zpAnsicht($('#fahrplan-darstellung').value);
  }else{
    zpSichtbarkeit(false);
    dicht.an=false;
    if(map.getLayer('dichte'))map.setLayoutProperty('dichte','visibility','none');
    if(wechselRegion)setzeRegion(dicht.vorher);
    else schliesse();
  }
  $('#dichte-auswahl').hidden=!an;
  $('#dichte-modus').setAttribute('aria-pressed',String(an));
  $('#dichte-modus').textContent=an?'Zur Live-Karte':'Streckendichte';
  document.body.classList.toggle('dicht',an);
  deBedienung(); stand();
}
function dichtKlick(e){
  if(zugpunkte.an){zpKlick(e);return;}
  const {x,y}=e.point,w=dicht.fenster,k=dicht.typ;
  const sum=p=> (k!=='fern'?+p['n'+w]:0)+(k!=='nah'?+p['f'+w]:0);
  const hits=map.queryRenderedFeatures([[x-5,y-5],[x+5,y+5]],{layers:['dichte']}).sort((a,b)=>sum(b.properties)-sum(a.properties));
  if(!hits.length){schliesse();return;}
  const p=hits[0].properties, n=+p['n'+w],f=+p['f'+w], total=sum(p), rate=total/(w?4:24);
  blatt('dichte',h('div',{},h('h2',{},'Streckenabschnitt'),h('p',{class:'leise'},DICHTE_ZEIT[w]+' · beide Fahrtrichtungen')),
    h('p',{},h('strong',{},total.toLocaleString('de-DE')+' geplante Fahrten'), ' · Ø '+rate.toLocaleString('de-DE',{maximumFractionDigits:1})+' pro Stunde'),
    h('p',{},'Nahverkehr: '+n+' · Fernverkehr: '+f),
    h('p',{class:'leise'},'Bei eng benachbarten Linien zählt die Karte den am stärksten befahrenen getroffenen Abschnitt; getrennt kartierte Gleise werden hier nicht addiert. Keine Live-Zählung.'));
}
function dichtStart(){
  const time=$('#dichte-zeit');
  DICHTE_ZEIT.forEach((v,i)=>time.append(h('option',{value:i},v)));
  time.onchange=()=>{dicht.fenster=+time.value;if(Z.blatt==='dichte')schliesse();dichtStil();};
  $('#dichte-typ').onchange=e=>{dicht.typ=e.target.value;if(Z.blatt==='dichte'||Z.blatt==='zugpunkte')schliesse();if(zugpunkte.an)zpAktualisiere();else dichtStil();};
  zpStart();
  $('#dichte-modus').onclick=()=>dichtWechsel(!dicht.an);
}
