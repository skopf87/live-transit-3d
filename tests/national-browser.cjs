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
  const trips=[],stops=[],errs=[];let delay=null, release=null, failNext=false;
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
  assert.deepEqual(errs,[]);
  console.log(width+': Deutschland ohne Abfragen, 5 Ausschnittgrenzen, Meerane, Echtzeit/Fahrplan, Schwenk, Drosselung, neuer Ausschnitt, Leipzig, Layout, Fehler, Wiederholen, verspätete Antwort');
  await p.close();
 }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
