const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const pth=require('node:path');
const app=fs.readFileSync(pth.resolve(__dirname,'../index.html'));
const maplibre=fs.readFileSync(process.env.MAPLIBRE_JS_PATH);
const fixture={schema:1,timestamp:Math.floor(Date.now()/1000),geometry:'gtfs-shape',unsupportedGeometry:6,points:[
  [13.3,52.4,'s',1,'S5','Station A','Station B'],[7,50.9,'regional',0,'RB 24','Station C','Station D'],[11,48.9,'fern',1,'ICE 10','Station E','Station F']
]};
const mapFixture={tilejson:'3.0.0',tiles:['https://mock.invalid/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,vector_layers:[]};
(async()=>{
 let response=fixture,snapshots=0,transits=0;
 const server=http.createServer((req,res)=>{
   if(req.url.startsWith('/rail-live-de.json')){
     snapshots++;
     res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(response));return;
   }
   res.writeHead(200,{'content-type':'text/html'});res.end(app);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const width of [320,1280]){
  const p=await b.newPage({viewport:{width,height:820},hasTouch:width===320});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    if(u.pathname.endsWith('/maplibre-gl.js'))return r.fulfill({contentType:'text/javascript',body:maplibre});
    if(u.pathname.endsWith('/maplibre-gl.css'))return r.fulfill({contentType:'text/css',body:''});
    if(u.hostname==='tiles.openfreemap.org'&&u.pathname==='/planet')return r.fulfill({json:mapFixture});
    if(u.hostname==='api.transitous.org'){transits++;return r.fulfill({json:[]});}
    if(u.hostname==='mock.invalid')return r.fulfill({body:''});
    return r.fulfill({json:{}});
  });
  const base=snapshots, tbase=transits;
  response=width===320?fixture:{...fixture,timestamp:fixture.timestamp-650};
  await p.goto('http://127.0.0.1:'+server.address().port+'/#deutschland');
  await p.locator('#de-live-open').click();
  await p.waitForFunction(()=>deLive.data?.points.length===3);
  assert.equal(snapshots,base+1);
  assert.equal(transits,tbase);
  const panel=p.locator('#de-live-status');
  assert.match(await panel.innerText(),width===320?/2 mit aktueller Meldung · 1 nur Fahrplan/:/Archivstand .*2 damals mit Meldung/);
  assert.match(await panel.innerText(),/6 ohne verlässliche Streckengeometrie/);
  await p.locator('#de-live-filter').selectOption('s');
  assert.match(await panel.innerText(),/1 (mit aktueller Meldung|damals mit Meldung) · 0 nur Fahrplan/);
  await p.locator('#de-live-filter').selectOption('regional');
  await p.locator('#de-live-only').check();
  assert.match(await panel.innerText(),/0 nur Fahrplan/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.locator('#dichte-modus').click();
  assert.equal(await p.locator('#de-live-panel').isHidden(),true);
  assert.equal(await p.evaluate(()=>deLive.an),false);
  assert.equal(transits,tbase);
  assert.deepEqual(errors,[]);
  console.log(width+': API isolation, freshness/archive, geometry count, filters, layout, density handoff passed');
  await p.close();
 }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
