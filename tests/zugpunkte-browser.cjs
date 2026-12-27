/* NODE_PATH or npm-installed Playwright, Chromium, and MAPLIBRE_JS_PATH for the pinned library. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const app=fs.readFileSync(require('node:path').resolve(__dirname,'../index.html'));
const maplibre=fs.readFileSync(process.env.MAPLIBRE_JS_PATH);
(async()=>{
 const server=http.createServer((_,res)=>{res.setHeader('content-type','text/html');res.end(app);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const width of [360,1280]){
  const p=await b.newPage({viewport:{width,height:800},hasTouch:width===360});
  const trips=[],stops=[],errs=[];p.on('console',m=>{if(m.type()==='warning'&&/^Karte:/.test(m.text())&&/dichte|expression|line-width/.test(m.text()))errs.push(m.text());});let delay=null, release=null, failNext=false;
  p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='127.0.0.1')return r.continue();
   if(u.pathname.endsWith('/maplibre-gl.js'))return r.fulfill({contentType:'text/javascript',body:maplibre});
   if(u.pathname.endsWith('/maplibre-gl.css'))return r.fulfill({contentType:'text/css',body:''});
   if(u.hostname==='tiles.openfreemap.org'&&u.pathname==='/planet')return r.fulfill({json:{tilejson:'3.0.0',tiles:['https://mock.invalid/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,vector_layers:[]}});
   if(u.hostname==='mock.invalid')return r.fulfill({body:''});
   if(u.pathname.endsWith('/map/trips')){
    trips.push(u); if(delay) await delay; if(failNext){failNext=false;return r.fulfill({status:503,json:{}});} return r.fulfill({json:[]});
   }
   if(u.pathname.endsWith('/map/stops')){
    stops.push(u);return r.fulfill({json:[]});
   }
   return r.fulfill({json:{}});
  });
  const val=s=>p.locator(s).innerText();
  await p.goto('http://127.0.0.1:'+server.address().port+'/#deutschland');
  await p.waitForFunction(()=>window.maplibregl&&document.querySelector('#de-laden').offsetWidth>0);
  assert.equal(await p.locator('#region').inputValue(),'deutschland');
  assert.equal(trips.length,0);
  assert.equal(stops.length,0);
  assert.equal(await p.locator('#de-laden').isDisabled(),true);
  assert.equal(await p.evaluate(()=>deAusschnitt([10,51],5)),null);
  for(const [lon,lat] of [[6.05,50.77],[12.35,51.35],[13.37,54.1],[9.7,47.48],[6.02,51.9]]){
   const b=await p.evaluate(([x,y])=>deAusschnitt([x,y],13).bb,[lon,lat]);
   assert.ok(b[2]-b[0]<.281&&b[3]-b[1]<.481);
  }
  await p.evaluate(()=>map.jumpTo({center:[12.465,50.848],zoom:13}));
  await p.locator('#de-laden').click();
  await p.waitForFunction(()=>document.querySelector('#stand').textContent.includes('Keine Fahrten'));
  assert.equal(trips.length,1);
  assert.equal(stops.length,1);
  assert.match(trips[0].searchParams.get('min'),/^50\.708,12\.225$/);
  await p.evaluate(()=>{ Z.zahl=3;Z.live=1;stand(); });
  assert.match(await val('#stand'),/1 mit Echtzeit · 2 nur Fahrplan/);
  await p.evaluate(()=>map.jumpTo({zoom:6}));
  assert.equal(await p.evaluate(()=>Z.deGeladen),true);
  assert.match(await val('#de-laden'),/Nur geladener Ausschnitt/);
  assert.equal(trips.length,1);
  await p.evaluate(()=>map.jumpTo({center:[7.12,53.35],zoom:13}));
  assert.match(await val('#stand'),/Ausschnitt laden/);
  assert.equal(trips.length,1);
  assert.equal(await p.locator('#de-laden').isDisabled(),true);
  await p.evaluate(()=>{Z.deAbruf=Date.now()-20000;deBedienung();});
  await p.locator('#de-laden').click();
  await p.waitForFunction(()=>document.querySelector('#stand').textContent.includes('Keine Fahrten'));
  assert.equal(trips.length,2);
  assert.match(trips[1].searchParams.get('min'),/^53\.21,6\.88$/);
  await p.locator('#region').selectOption('leipzig');
  await p.waitForFunction(()=>document.querySelector('#stand').textContent.includes('Keine Fahrten'));
  assert.equal(trips.length,3);
  assert.equal(trips[2].searchParams.get('min'),'51.25,12.22');
  assert.equal(await p.locator('#de-laden').isHidden(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.locator('#region').selectOption('deutschland');
  await p.evaluate(()=>{map.jumpTo({center:[8.41,48.46],zoom:13});Z.deAbruf=Date.now()-20000;deBedienung();});
  failNext=true;
  await p.locator('#de-laden').click();
  await p.waitForFunction(()=>document.querySelector('#stand').textContent==='Abruf fehlgeschlagen');
  delay=new Promise(resolve=>{release=resolve;});
  await p.locator('#hinweis button').click();
  await p.waitForFunction(()=>document.querySelector('#hinweis').hidden);
  await p.locator('#region').selectOption('leipzig');
  const pending=p.waitForResponse(r=>r.url().includes('map/trips')&&new URL(r.url()).searchParams.get('min')==='48.32,8.17');
  release(); delay=null;
  await pending;
  await p.waitForFunction(()=>document.querySelector('#stand').textContent==='Keine Fahrten im Ausschnitt gefunden.');
  assert.equal(await p.locator('#region').inputValue(),'leipzig');
  const before=trips.length, beforeStops=stops.length;
  await p.locator('#dichte-modus').click();
  await p.waitForFunction(()=>map.getSource('dichte')&&map.isSourceLoaded('dichte')&&document.querySelector('#stand').textContent.includes('12. Januar 2027'));
  assert.equal(await p.locator('#de-laden').isHidden(),true);
  assert.equal(await p.locator('#dichte-skala span').count(),4);
  assert.equal(await p.evaluate(()=>dicht.daten.meta.features),76792);
  await p.locator('#dichte-typ').selectOption('fern');
  await p.locator('#dichte-zeit').selectOption('4');
  assert.deepEqual(await p.evaluate(()=>map.getFilter('dichte')),['>',['get','f4'],0]);
  await p.evaluate(()=>map.jumpTo({center:[8.104,50.375],zoom:13}));
  await p.evaluate(async()=>{for(let n=0;n<100;n++){if(map.isSourceLoaded('dichte')&&map.queryRenderedFeatures({layers:['dichte']}).length)return;await new Promise(r=>setTimeout(r,80));}throw Error('No density features');});
  const xy=await p.evaluate(()=>{
   const line=map.queryRenderedFeatures({layers:['dichte']}).find(f=>+f.properties.f4>0&&f.geometry.type==='LineString'&&f.geometry.coordinates.length>1);
   if(!line) throw Error('No showable ICE line');
   const [a,b]=line.geometry.coordinates, q=map.project([(a[0]+b[0])/2,(a[1]+b[1])/2]);
   // Fire the actual click handler on the map point; UI panels may cover it at mobile widths.
   map.fire('click',{point:q});return [q.x,q.y];
  });
  assert.equal(xy.length,2);
  assert.match(await val('#blatt'),/geplante Fahrten/);
  assert.match(await val('#blatt'),/12–16 Uhr/);
  assert.equal(trips.length,before);
  assert.equal(stops.length,beforeStops);
  await p.locator('#dichte-typ').selectOption('beide');
  await p.locator('#fahrplan-darstellung').selectOption('punkte');
  await p.evaluate(()=>{const [s,w,n,o]=DE_BB;map.fitBounds([[w,s],[o,n]],{padding:24,bearing:0,pitch:0,duration:0});});
  await p.waitForFunction(()=>map.getZoom()<7&&map.isSourceLoaded('zugpunkte')&&map.queryRenderedFeatures({layers:['zp-gruppe']}).length>0);
  assert.match(await val('#zp-anzahl'),/2.400 Zugpunkte/);
  const grp=await p.evaluate(()=>{
    const f=map.queryRenderedFeatures({layers:['zp-gruppe']})[0];
    const n=+f.properties.point_count;
    map.fire('click',{point:map.project(f.geometry.coordinates)});
    return n;
  });
  assert.ok(grp>1);
  assert.match(await val('#blatt'),/Gruppe öffnen/);
  await p.locator('#zp-gruppen').uncheck();
  await p.waitForFunction(()=>map.isSourceLoaded('zugpunkte')&&map.queryRenderedFeatures({layers:['zp-gruppe']}).length===0&&map.queryRenderedFeatures({layers:['zp-zug']}).length>0);
  assert.equal(await p.evaluate(()=>zpGeo(8,'beide').features.length),2400);
  await p.locator('#zp-zeit').selectOption('3');
  assert.match(await val('#zp-anzahl'),/68 Zugpunkte/);
  await p.locator('#dichte-typ').selectOption('fern');
  assert.equal(await p.evaluate(()=>zpGeo(3,'fern').features.length),await p.evaluate(()=>zpDaten().counts[3][1]));
  await p.locator('#fahrplan-darstellung').selectOption('linien');
  assert.equal(await p.evaluate(()=>map.getLayoutProperty('zp-zug','visibility')),'none');
  assert.equal(trips.length,before);
  await p.locator('#dichte-modus').click();
  await p.waitForFunction(()=>!dicht.an&&document.querySelector('#stand').textContent.includes('Keine Fahrten'));
  assert.equal(await p.locator('#region').inputValue(),'leipzig');
  assert.equal(await p.evaluate(()=>map.getLayoutProperty('dichte','visibility')),'none');
  assert.equal(trips.length,before+1);
  assert.deepEqual(errs,[]);
  console.log(width+': Deutschland ohne Abfragen, 5 Ausschnittgrenzen, Meerane, Echtzeit/Fahrplan, Schwenk, Drosselung, neuer Ausschnitt, Leipzig, Layout, Fehler, Wiederholen, verspätete Antwort, Deutschland-Dichte, Zeitraum/Zugtyp, Streckendetail, keine Live-Anfragen, zurück nach Leipzig, auszoomende Zugpunkte mit und ohne Gruppierung, Stunden- und Typfilter');
  await p.close();
 }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
