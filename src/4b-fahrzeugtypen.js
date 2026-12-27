/* Flottenbeispiele aus Betreiber-/Herstellerquellen. Keine Echtzeit-Umlaufdaten. */
const TYPQUELLEN={
  ice:'https://www.bahn.de/service/ueber-uns/zugtypen/ice-4',
  ic:'https://www.bahn.de/service/ueber-uns/zugtypen/ic-2',
  vbb:'https://www.vbb.de/news/umfangreiche-aenderungen-im-regional-und-s-bahn-verkehr/',
  sb:'https://sbahn.berlin/das-unternehmen/fahrzeugpark/',
  ub:'https://www.bvg.de/de/unternehmen/ueber-uns/news-und-stories/neue-u-bahn-jk',
  tram:'https://www.alstom.com/press-releases-news/2026/7/alstom-and-bvg-celebrate-entry-commercial-service-berlins-new-extra-long-tram',
  bus:'https://www.daimlertruck.com/newsroom/pressemitteilung/mercedes-benz-ecitaro-emissionsfrei-durch-berlin-der-erste-von-15-vollelektrisch-angetriebenen-mercedes-benz-ecitaro-wird-an-die-berliner-verkehrsbetriebe-bvg-ausgeliefert-42901000'
};
function fahrzeugtyp(f,region,betreiber=''){
  const l=String(f.linie||'').trim().toUpperCase().replace(/\s+/g,'');
  const beispiel=(name,key)=>({titel:'Beispielmodell',name,quelle:TYPQUELLEN[key]});
  const linie=(name,key)=>({titel:'Für diese Linie dokumentiert',name,quelle:TYPQUELLEN[key]});
  const gattung=name=>({titel:'Fahrzeugtyp',name});
  if(f.art==='FERN'){
    if(/^ICE(?:\d|$)/.test(l)) return beispiel('ICE 4','ice');
    if(/^IC(?:\d|$)/.test(l)) return beispiel('Intercity 2 (Doppelstockzug)','ic');
    if(/^RJX?(?:\d|$)/.test(l)) return gattung('Railjet');
    if(/^FLX(?:\d|$)/.test(l)) return gattung('FlixTrain-Fernzug');
    return gattung('Fernverkehrszug');
  }
  if(f.art==='REGIO'){
    if(region==='berlin'&&/^(RE4|RE5)$/.test(l)&&/^DB Regio(?:\s|$)/i.test(betreiber))
      return linie('Modernisierte Doppelstockwagen','vbb');
    if(region==='berlin'&&/^(RB24|RB32)$/.test(l)&&/^DB Regio(?:\s|$)/i.test(betreiber))
      return linie('Talent 2 (Baureihe 442), übergangsweise','vbb');
    if(/^RE\d+$/.test(l)) return gattung('Regional-Express');
    if(/^RB\d+$/.test(l)) return gattung('Regionalbahn');
    return gattung('Regionalzug');
  }
  if(region==='berlin'){
    if(f.art==='SUBURBAN') return beispiel('Baureihe 481 oder 483/484','sb');
    if(f.art==='SUBWAY') return beispiel('Stadler J oder JK','ub');
    if(f.art==='TRAM'&&l==='M4'&&/Berliner Verkehrsbetriebe|^BVG\b/i.test(betreiber))
      return linie('Alstom Flexity Urbanliner','tram');
    if(f.art==='TRAM') return beispiel('Alstom Flexity','tram');
    if(f.art==='BUS') return beispiel('Mercedes-Benz eCitaro','bus');
  }
  const typen={SUBURBAN:'S-Bahn-Triebzug',SUBWAY:'U-Bahn-Triebzug',TRAM:'Straßenbahn',BUS:'Linienbus',COACH:'Fernbus',FERRY:'Fähre',FUNICULAR:'Bergbahn'};
  return gattung(Object.hasOwn(typen,f.art)?typen[f.art]:'Nicht bekannt');
}
