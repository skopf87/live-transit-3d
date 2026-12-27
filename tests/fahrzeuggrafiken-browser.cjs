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
const cssPath=process.env.MAPLIBRE_CSS_PATH||process.env.MAPLIBRE_JS_PATH.replace(/\.js$/,'.css');
const css=fs.readFileSync(cssPath);
const cases=[
  ['REGIONAL_FAST_RAIL','RE5','DB Regio AG Nordost','dosto'],
  ['REGIONAL_RAIL','RB32','DB Regio AG Nordost','talent'],
  ['SUBURBAN','S3','','berlin-s'], ['SUBWAY','U5','','berlin-u'],
  ['TRAM','M4','BVG','urbanliner'], ['BUS','100','','ecitaro'],
  ['COACH','B13','','fernbus'], ['HIGHSPEED_RAIL','ICE351','','ice'],
  ['LONG_DISTANCE','IC2400','','ic2'], ['FERRY','F10','','faehre'],
  ['FUNICULAR','B1','','bergbahn']
];
(async()=>{
  const srv=http.createServer((_,res)=>{res.setHeader('content-type','text/html');res.end(app);});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+srv.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const width of [320,1280]){
      const p=await browser.newPage({viewport:{width,height:820},hasTouch:width===320,
        timezoneId:'Europe/Berlin',reducedMotion:'reduce'});
      const errs=[];
      p.on('pageerror',e=>errs.push(e.message));
      await p.addInitScript(()=>localStorage.setItem('oepnv3d.ansicht',JSON.stringify({startMitfahrt:false})));
      await p.route('**/*',async r=>{
        const u=new URL(r.request().url());
        if(u.hostname==='127.0.0.1')return r.continue();
        if(u.pathname.endsWith('/maplibre-gl.js'))return r.fulfill({contentType:'text/javascript',body:lib});
        if(u.pathname.endsWith('/maplibre-gl.css'))return r.fulfill({contentType:'text/css',body:css});
        if(u.hostname==='tiles.openfreemap.org'&&u.pathname==='/planet')return r.fulfill({json:{tilejson:'3.0.0',tiles:['https://mock.invalid/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,vector_layers:[]}});
        if(u.hostname==='mock.invalid')return r.fulfill({body:''});
        if(u.pathname.endsWith('/map/trips')){
          return r.fulfill({json:cases.map(([mode,name],i)=>fixture(mode,name,'veh'+i,true))});
        }
        if(u.pathname.endsWith('/map/stops'))return r.fulfill({json:[]});
        if(u.pathname.endsWith('/v5/trip')){
          const i=+u.searchParams.get('tripId').split('veh').at(-1);
          const [mode,name,agencyName]=cases[i];
          const {from,to}=fixture(mode,name,'veh'+i,true);
          return r.fulfill({json:{legs:[{from,to,mode,agencyName,headsign:name+' bis Sachsenhausen Nordring',legGeometry:{points:poly(pts,6),precision:6}}]}});
        }
        return r.fulfill({json:{}});
      });
      await p.goto(url);
      await p.waitForFunction(()=>map?.getSource('linie')&&fahrten.size>=11);
      // The first selection exercises the actual map click handler. The route
      // fixture shares one line, so isolate the RE5 label for deterministic hits.
      await p.evaluate(()=>{ Z.nurLinie='RE5'; const f=[...fahrten.values()].find(f=>f.linie==='RE5'), q=ort(f,zeitJetzt()); map.jumpTo({center:Geo.ll(q.x,q.y),pitch:0,zoom:14}); });
      await p.waitForFunction(()=>Z.marken.some(f=>f.linie==='RE5'&&f.sx>=0&&f.sy>=0&&fahrzeugBei(f.sx,f.sy)===f));
      const tap=await p.evaluate(()=>{
        const f=Z.marken.find(f=>f.linie==='RE5'), r=map.getCanvasContainer().getBoundingClientRect();
        return [r.left+f.sx,r.top+f.sy];
      });
      if(width===320) await p.touchscreen.tap(...tap);
      else await p.mouse.click(...tap);
      await p.waitForFunction(()=>Z.fd?.betreiber==='DB Regio AG Nordost');
      for(const [i,[,,,key]] of cases.entries()){
        if(i!==0) await p.evaluate(i=>waehle([...fahrten.values()].find(f=>f.id.endsWith('-veh'+i))),i);
        const info=await p.locator('#blatt header').evaluate(header=>{
          const svg=header.querySelector('.fahrt-mini'), heading=header.querySelector('h2'), button=header.querySelector('button');
          const a=svg.getBoundingClientRect(), b=heading.getBoundingClientRect(), c=button.getBoundingClientRect();
          return {key:svg.dataset.fahrzeugbild,hidden:svg.getAttribute('aria-hidden'),
            ok:a.width>=45&&a.right<=b.left+.5&&b.right<=c.left+.5,
            count:header.querySelectorAll('.fahrt-mini').length};
        });
        assert.deepEqual(info,{key,hidden:'true',ok:true,count:1});
        assert.match(await p.locator('#fahrzeugtyp').innerText(),/Konkretes Fahrzeug nicht bestätigt/);
      }
      await p.evaluate(()=>{ Z.wahl=null; Z.fd=null; zeigeFahrt({art:'__proto__',linie:'?'}); });
      assert.equal(await p.locator('#blatt .fahrt-mini').getAttribute('data-fahrzeugbild'),'unbekannt');
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual(errs,[]);
      console.log(width+': detail-panel map click, 11 differentiated illustrations and safe unknown fallback');
      await p.close();
    }
  }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
