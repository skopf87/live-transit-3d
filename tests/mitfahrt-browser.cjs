const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const app=fs.readFileSync(require('node:path').resolve(__dirname,'../index.html'));
const lib=fs.readFileSync(process.env.MAPLIBRE_JS_PATH);
function poly(rows,precision){
 const f=10**precision;let a=0,b=0,out='';
 function add(x){let c=x<0?-2*x-1:2*x;while(c>=32){out+=String.fromCharCode((c&31)+95);c>>=5;}out+=String.fromCharCode(c+63);}
 for(const [x,y] of rows){const p=Math.round(y*f),q=Math.round(x*f);add(p-a);add(q-b);a=p;b=q;}
 return out;
}
const pts=[[13.377,52.517],[13.385,52.518],[13.398,52.519],[13.419,52.523],[13.434,52.526]];
function fixture(mode,name,id,realTime){
 const iso=d=>new Date(Date.now()+d).toISOString();
 const from={name:'Erster Halt',stopId:'de-test_1',lon:pts[0][0],lat:pts[0][1],departure:iso(-50000),scheduledDeparture:iso(realTime?-290000:-50000)};
 const to={name:'Nächster Halt',stopId:'de-test_2',lon:pts.at(-1)[0],lat:pts.at(-1)[1],arrival:iso(170000),scheduledArrival:iso(realTime?-70000:170000)};
 return {mode,trips:[{displayName:name,tripId:'0_0_de-test-'+id}],polyline:poly(pts,5),from,to,departure:from.departure,arrival:to.arrival,scheduledDeparture:from.scheduledDeparture,scheduledArrival:to.scheduledArrival,realTime};
}
(async()=>{
 const srv=http.createServer((_,res)=>{res.setHeader('content-type','text/html');res.end(app);});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+srv.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const width of [360,1280]){
  const p=await browser.newPage({viewport:{width,height:820},hasTouch:width===360,timezoneId:'Europe/Berlin',reducedMotion:width===360?'reduce':'no-preference'});
  const errs=[],tripDetails=[]; let requests=0, noTrains=false, release=null, blocked=null;
  p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{ if(/Karte:.*fahrtspur/i.test(m.text())) errs.push(m.text()); });
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='127.0.0.1')return r.continue();
   if(u.pathname.endsWith('/maplibre-gl.js'))return r.fulfill({contentType:'text/javascript',body:lib});
   if(u.pathname.endsWith('/maplibre-gl.css'))return r.fulfill({contentType:'text/css',body:''});
   if(u.hostname==='tiles.openfreemap.org'&&u.pathname==='/planet')return r.fulfill({json:{tilejson:'3.0.0',tiles:['https://mock.invalid/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,vector_layers:[]}});
   if(u.hostname==='mock.invalid')return r.fulfill({body:''});
   if(u.pathname.endsWith('/map/trips')){
    requests++; if(blocked) await blocked;
    const rows=[fixture('BUS','100','bus',true)];
    if(!noTrains)rows.push(fixture('SUBURBAN','S3','s3',true),fixture('REGIONAL_FAST_RAIL','RE 1','re1',false));
    return r.fulfill({json:rows});
   }
   if(u.pathname.endsWith('/map/stops'))return r.fulfill({json:[]});
   if(u.pathname.endsWith('/v5/trip')){
    const id=u.searchParams.get('tripId');tripDetails.push(id);
    const {from,to,mode}=fixture(id.endsWith('s3')?'SUBURBAN':'REGIONAL_FAST_RAIL','',id,true);
    return r.fulfill({json:{legs:[{from,to,mode,headsign:'Testziel',legGeometry:{points:poly(pts,6),precision:6}}]}});
   }
   return r.fulfill({json:{}});
  });
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  await p.goto(url);
  await p.waitForFunction(()=>Z.folge?.f.linie==='S3'&&Z.folge.u===1&&map.getZoom()>16);
  assert.equal(await p.locator('#region').inputValue(),'berlin');
  assert.equal(await p.locator('#mitfahrt-label').innerText(),'Stopp');
  assert.ok(await p.evaluate(()=>map.getZoom()>16&&map.getCenter().lng>13.37&&map.getCenter().lng<13.45));
  assert.equal(tripDetails[0],'0_0_de-test-s3');
  await p.waitForFunction(()=>Z.spurSichtbar);
  const ptsCount=await p.evaluate(()=>fahrtspur(Z.folge.f,Date.now()).length);assert.ok(ptsCount>=2);
  await click('Fahrtspur');assert.equal(await p.evaluate(()=>Z.spurSichtbar),false);
  await click('Fahrtspur');await p.waitForFunction(()=>Z.spurSichtbar);
  await click('Licht: Auto');assert.equal(await p.evaluate(()=>Z.licht),12);
  await click('Licht: Tag');assert.equal(await p.evaluate(()=>Z.licht),0);
  await click('Licht: Nacht');assert.equal(await p.evaluate(()=>Z.licht),null);
  assert.equal(await p.evaluate(()=>Z.folge.f.linie),'S3');
  await click('Nächste Bahn');await p.waitForFunction(()=>Z.folge?.f.id.endsWith('-re1'));
  assert.equal(await p.locator('#w-spaet').innerText(),'nur Fahrplan');
  await click(width===360?'Schließen':'Stopp');assert.equal(await p.evaluate(()=>Z.folge),null);
  assert.equal(await p.evaluate(()=>map.getPadding().bottom+map.getPadding().left),0);
  await click('Ansicht');await click('Nur Karte');
  await p.reload();await p.waitForFunction(()=>Z.letzter>0);
  assert.equal(await p.evaluate(()=>Z.folge),null);
  await p.evaluate(()=>localStorage.removeItem('oepnv3d.ansicht'));
  noTrains=true;
  await p.reload();await p.waitForFunction(()=>Z.letzter>0);
  assert.equal(await p.evaluate(()=>Z.folge),null);
  noTrains=false;blocked=new Promise(r=>release=r);
  await p.reload();await p.waitForFunction(()=>Z.autoFahrt>0);
  await p.keyboard.press('Escape');
  release();blocked=null;
  await p.waitForFunction(()=>Z.letzter>0);
  assert.equal(await p.evaluate(()=>Z.folge),null);
  await p.goto(url+'?land=1#deutschland');
  await p.waitForFunction(()=>Z.rk==='deutschland');
  const vorher=requests;
  await click('Streckendichte');
  await p.locator('#fahrplan-darstellung').selectOption('punkte');
  await p.waitForFunction(()=>map.getSource('zugpunkte'));
  assert.equal(requests,vorher);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errs,[]);
  console.log(width+': Berlin auto, actual camera, rail-only fallback, next train, light, trail, stop, opt-out, cancellation, density');
  await p.close();
 }
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
