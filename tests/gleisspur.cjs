const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const snapshotPath=process.argv[2];
const snapshot=snapshotPath?JSON.parse(fs.readFileSync(snapshotPath,'utf8')):null;
const data=fs.readFileSync(path.join(__dirname,'../src/1-daten.js'),'utf8');
vm.runInNewContext(data+`
const fake=[0,0,-35,1,10,0,44,2,70,-3,100,0];
const clean=[0,0,10,0,44,2,70,-3,100,0];
const curve=[0,0,20,0,35,7,40,22,45,38,70,43];
const terminalIn=[-130,0,-85,0,0,0], terminalOut=[0,0,-60,0,-120,0];
const longTurn=[0,0,155,0,25,10,60,30];
const backToBack=[0,0,20,0,-13,15,39,-7,4,0,100,0];
const farMiddle=[0,0,22,0,44,0,65,0,86,0,50,8,105,4,127,3,155,2,177,1,199,0];
const fold=(ps)=>ps.reduce((s,n,i)=>i>=2&&i%2===0?s+Math.hypot(n-ps[i-2],ps[i+1]-ps[i-1]):s,0);
function intoGeo(ps){return punkte(encode(ps.reduce((a,x,i)=>i%2===0?a.concat([Geo.ll(x,ps[i+1])]):a,[])),5)}
function encode(ls){let out='',lon=0,lat=0;function enc(x){x=x<0?-2*x-1:2*x;while(x>=32){out+=String.fromCharCode((x&31)+95);x>>=5}out+=String.fromCharCode(x+63)}
 for(const [x,y] of ls){const a=Math.round(x*1e5),b=Math.round(y*1e5);enc(b-lat);enc(a-lon);lat=b;lon=a}return out}
for(const [id,r] of Object.entries(REGIONEN)){
  Geo.setze(r.c);
  const local=intoGeo(fake), fixed=ohneHalteSpitze(local,'SUBURBAN',(a,c)=>gleisKorridor([[-150,0,150,0]],a,c));
  assert.equal(fixed.length,clean.length,id);
  assert(fold(local)-fold(fixed)>40,id);
  assert.deepEqual(fixed.slice(0,2),local.slice(0,2),id);
  assert.deepEqual(fixed.slice(-2),local.slice(-2),id);
  const p=intoGeo(curve), q=ohneHalteSpitze(p,'REGIO');
  assert.equal(p,q,id);
}
assert.equal(ohneHalteSpitze(fake,'BUS',()=>true),fake);
assert.equal(ohneHalteSpitze(fake,'SUBURBAN'),fake);
assert.equal(ohneHalteSpitze(fake,'SUBURBAN',(a,c)=>gleisKorridor([[0,-50,0,50]],a,c)),fake);
assert.equal(ohneHalteSpitze(fake,'SUBURBAN',(a,c)=>gleisKorridor([[-150,18,150,18]],a,c)),fake);
assert.deepEqual(ohneHalteSpitze(fake,'SUBURBAN',(a,c)=>gleisKorridor([[-150,0,150,0]],a,c)),clean);
assert.equal(ohneHalteSpitze(longTurn,'FERN',()=>true),longTurn);
assert.equal(ohneHalteSpitze(backToBack,'SUBURBAN'),backToBack);
assert.equal(ohneHalteSpitze(farMiddle,'SUBURBAN',()=>true),farMiddle);
const f={art:'REGIO',teile:[
 {p:ohneHalteSpitze(terminalIn,'REGIO'),ab:50000,an:110000},
 {p:ohneHalteSpitze(terminalOut,'REGIO'),ab:170000,an:230000}]};
baue(f);assert.deepEqual(f.wende,[1]);
function shape(pt){return encode([Geo.ll(0,0),Geo.ll(50,pt),Geo.ll(100,0)])}
Geo.setze(REGIONEN.berlin.c);
const before=shape(8), after=shape(-8);
assert.equal(before.length,after.length); assert.notEqual(before,after);
const now=Date.parse('2026-12-27T13:00:00Z');
const trip={mode:'SUBURBAN',from:{stopId:'A',name:'A'},to:{stopId:'B',name:'B'},trips:[{displayName:'S5',tripId:'day_time_de-test'}],
 scheduledDeparture:'2026-12-27T13:00:00Z',scheduledArrival:'2026-12-27T13:02:00Z',
 departure:'2026-12-27T13:00:00Z',arrival:'2026-12-27T13:02:00Z'};
nimmTeile([{...trip,polyline:before}],now);
const old=fahrten.get(trip.trips[0].tripId).teile[0].p0;
nimmTeile([{...trip,polyline:after}],now);
const fresh=fahrten.get(trip.trips[0].tripId).teile[0].p0;
assert.notDeepEqual(old,fresh);assert.equal(fahrten.get(trip.trips[0].tripId).teile[0].nach,'B');
console.log(Object.keys(REGIONEN).length+' Stadtprofile mit derselben Schutzlogik geprüft (synthetische Eingaben). Negativtests und Cache-Regression grün.');
if(snapshot){
 const changed=[],expected=[/Tiergarten.*Bellevue/,/Friedrichstr.*Hackescher/,/Bellevue.*Tiergarten/];
 for(const x of snapshot){
   if(!x.polyline)continue;
   const p=punkte(x.polyline,5),q=ohneHalteSpitze(p,ART_VON[x.mode],()=>true); if(q===p)continue;
   assert.deepEqual(q.slice(0,2),p.slice(0,2));assert.deepEqual(q.slice(-2),p.slice(-2));
   changed.push([x.trips[0].displayName,x.from.name+' → '+x.to.name,fold(p)-fold(q)]);
 }
 for(const pattern of expected)assert(changed.some(([line,edge,s])=>line==='S5'&&pattern.test(edge)&&s>18),String(pattern));
 console.log(snapshot.length+' tatsächliche Berliner Abschnitte wiedergegeben; '+changed.length+' scharfe Kandidaten (Gleisprüfung im Test erzwungen). S5:',changed.filter(r=>r[0]==='S5').map(r=>[r[1],Math.round(r[2])]));
}
`,{console,assert,snapshot,Z:{region:{name:'Berlin'}},Gleise:{anwenden(){},alle(){}}});
