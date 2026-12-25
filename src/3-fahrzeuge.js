/* ===== 3D-Fahrzeuge: eigene, vereinfachte Modelle, instanziert mit WebGL2 gezeichnet =====
   Teile: 0 Lack, 1 Zweitfarbe, 2 Glas, 3 dunkel, 4 Dach, 5 Frontlicht, 6 Rücklicht */
function modell(o){
  const V=[], quad=(a,b,c,d,t)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; const m=Math.hypot(...n)||1; n=n.map(x=>x/m);
    const mx=(a[0]+c[0])/2-(o.cx||0),my=(a[1]+c[1])/2,mz=(a[2]+c[2])/2-1.6; // Normale nach außen drehen
    const dx=Math.abs(n[0])>.6?mx:0, s=(dx*n[0]+my*n[1]+(Math.abs(n[2])>.5?mz*n[2]:0))<0?-1:1; n=n.map(x=>x*s);
    for(const p of [a,b,c,a,c,d]) V.push(p[0],p[1],p[2],n[0],n[1],n[2],t); };
  const kasten=(x0,x1,y0,y1,z0,z1,t)=>{ const P=(x,y,z)=>[x,y,z];
    quad(P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),t); quad(P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),t); quad(P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1),t);
    quad(P(x0,y0,z0),P(x0,y1,z0),P(x0,y1,z1),P(x0,y0,z1),t); quad(P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1),t); };
  const h=o.L/2, st=[];                       // Querschnitte entlang x: [x, Breitenfaktor, Höhenfaktor, Fensterfeld]
  const nase=(dir,n)=>{ const r=[[h-n.d,1,1],[h-n.d*.35,.96,n.m],[h,n.w,n.h]]; return dir>0?r:r.map(a=>[-a[0],a[1],a[2]]).reverse(); };
  const hint=o.hinten?nase(-1,o.hinten):[[-h,1,1]], vorn=o.vorn?nase(1,o.vorn):[[h,1,1]];
  hint.forEach(a=>st.push([...a,o.hinten?'n':'']));
  const a=hint[hint.length-1][0], b=vorn[0][0], nF=Math.max(1,Math.round((b-a)/o.feld)), fw=(b-a)/nF;
  for(let i=0;i<nF;i++){ if(i) st.push([a+i*fw-.13,1,1,'f']); st.push([a+i*fw+.13,1,1,'p']); }
  st[hint.length-1][3]='p';
  vorn.forEach((v,i)=>st.push([...v,i<vorn.length-1?'n':'']));
  st.sort((p,q)=>p[0]-q[0]);
  for(let i=0;i<st.length-1;i++){ const A=st[i],B=st[i+1]; if(B[0]-A[0]<.01) continue; const breit=B[0]-A[0]>.4, nas=(A[0]<a-.01||B[0]>b+.01);
    for(let j=0;j<o.lv.length;j++){ const [z0,w0,t0]=o.lv[j], nx=o.lv[j+1]; let t=t0; if(t0===2&&!breit&&!nas) t=o.saeule??3;
      const Z=(z,f)=>z<1?z:1+(z-1)*f;
      if(nx){ const [z1,w1]=nx; for(const y of [-1,1]) quad([A[0],y*w0*A[1]*o.W/2,Z(z0,A[2])],[B[0],y*w0*B[1]*o.W/2,Z(z0,B[2])],[B[0],y*w1*B[1]*o.W/2,Z(z1,B[2])],[A[0],y*w1*A[1]*o.W/2,Z(z1,A[2])],t); }
      else quad([A[0],-w0*A[1]*o.W/2,Z(z0,A[2])],[B[0],-w0*B[1]*o.W/2,Z(z0,B[2])],[B[0],w0*B[1]*o.W/2,Z(z0,B[2])],[A[0],w0*A[1]*o.W/2,Z(z0,A[2])],4); } }
  for(const [C,s] of [[st[0],-1],[st[st.length-1],1]]) for(let j=0;j<o.lv.length-1;j++){ const [z0,w0,t]=o.lv[j],[z1,w1]=o.lv[j+1], Z=z=>z<1?z:1+(z-1)*C[2], offen=s>0?o.vorn:o.hinten, g=offen||o.stirnglas;
    quad([C[0],-w0*C[1]*o.W/2,Z(z0)],[C[0],w0*C[1]*o.W/2,Z(z0)],[C[0],w1*C[1]*o.W/2,Z(z1)],[C[0],-w1*C[1]*o.W/2,Z(z1)],g?t:(t===2?0:t)); }
  if(o.licht){ const w=(o.vorn?o.vorn.w:1)*o.W/2; for(const y of [-1,1]) kasten(h-.05,h+.06,y*w*.8-.22,y*w*.8+.22,.75,1.02,5); }
  if(o.rueck){ const w=(o.hinten?o.hinten.w:1)*o.W/2; for(const y of [-1,1]) kasten(-h-.06,-h+.05,y*w*.82-.18,y*w*.82+.18,.8,1.05,6); }
  if(o.balg) kasten(-h-.45,-h,-o.W*.42,o.W*.42,.45,o.lv[o.lv.length-1][0]-.12,3);
  (o.extra||[]).forEach(k=>kasten(...k));
  return new Float32Array(V);
}
const TRAMLV=[[.28,.94,3],[.55,1,0],[1.05,1,2],[2.35,.98,0],[2.72,.94,0],[3.05,.72,4]];
const ZUGLV=[[.5,.86,3],[1.05,1,0],[1.95,1,2],[2.85,.99,0],[3.3,.95,0],[3.95,.62,4]];
const MODELLE={
  tram: ()=>modell({L:9.6,W:2.55,lv:TRAMLV,feld:1.75,vorn:{d:2.2,m:.93,w:.8,h:.72},licht:1,extra:[[-3.4,.6,-.75,.75,3.02,3.32,4]]}),
  tramM:()=>modell({L:8.4,W:2.55,lv:TRAMLV,feld:1.7,balg:1,extra:[[-2.2,2.2,-.8,.8,3.02,3.34,4],[-.12,.12,-.75,.75,3.6,3.68,3],[-.08,.08,-.08,.08,3.3,3.62,3]]}),
  tramE:()=>modell({L:9.6,W:2.55,lv:TRAMLV,feld:1.75,vorn:{d:2.2,m:.93,w:.8,h:.72},extra:[[-3.4,.6,-.75,.75,3.02,3.32,4],[4.76,4.86,-.95,-.6,.78,1.02,6],[4.76,4.86,.6,.95,.78,1.02,6]]}),
  bus:  ()=>modell({L:12,W:2.55,lv:[[.32,.96,3],[.55,1,0],[1.2,1,2],[2.45,.98,0],[2.8,.93,0],[3.05,.8,4]],feld:1.65,vorn:{d:.7,m:.99,w:.94,h:.95},stirnglas:1,licht:1,rueck:1,extra:[[-4.6,-1.6,-.8,.8,3.03,3.28,4]]}),
  busH: ()=>modell({L:7.4,W:2.55,lv:[[.32,.96,3],[.55,1,0],[1.2,1,2],[2.45,.98,0],[2.8,.93,0],[3.05,.8,4]],feld:1.65,rueck:1,extra:[[3.7,4.2,-1.05,1.05,.45,2.9,3]]}),
  lok:  ()=>modell({L:18.9,W:2.95,lv:[[.5,.86,3],[1.0,1,0],[2.5,1,1],[2.7,1,0],[3.5,.93,0],[3.95,.66,4]],feld:20,saeule:0,vorn:{d:1.6,m:.94,w:.86,h:.84},hinten:{d:1.6,m:.94,w:.86,h:.84},licht:1,extra:[[8.35,9.12,-1.05,1.05,2.35,3.05,2],[-3,-1.6,-.9,.9,3.95,4.35,3]]}),
  dosto:()=>modell({L:26.8,W:2.85,lv:[[.35,.9,3],[.75,1,0],[1.05,1,2],[1.85,1,1],[2.75,1,2],[3.55,.93,0],[4.35,.6,4]],feld:1.9,saeule:0}),
  zug:  ()=>modell({L:18.5,W:2.9,lv:ZUGLV,feld:2.1,vorn:{d:3,m:.92,w:.78,h:.66},licht:1}),
  zugE: ()=>modell({L:18.5,W:2.9,lv:ZUGLV,feld:2.1,vorn:{d:3,m:.92,w:.78,h:.66},extra:[[9.2,9.32,-.95,-.55,.95,1.2,6],[9.2,9.32,.55,.95,.95,1.2,6]]}),
  zugM: ()=>modell({L:17,W:2.9,lv:ZUGLV,feld:2.1,balg:1,extra:[[-3,3,-.7,.7,3.9,4.15,4]]}),
  ice:  ()=>modell({L:25.8,W:2.95,lv:[[.4,.86,3],[.95,1,0],[1.5,1,1],[1.72,1,0],[1.95,1,2],[2.8,.99,0],[3.25,.94,0],[3.85,.6,4]],feld:2.0,vorn:{d:6,m:.86,w:.6,h:.38},licht:1}),
  iceE: ()=>modell({L:25.8,W:2.95,lv:[[.4,.86,3],[.95,1,0],[1.5,1,1],[1.72,1,0],[1.95,1,2],[2.8,.99,0],[3.25,.94,0],[3.85,.6,4]],feld:2.0,vorn:{d:6,m:.86,w:.6,h:.38},extra:[[12.85,12.97,-.8,-.45,.9,1.15,6],[12.85,12.97,.45,.8,.9,1.15,6]]}),
  iceM: ()=>modell({L:25,W:2.95,lv:[[.4,.86,3],[.95,1,0],[1.5,1,1],[1.72,1,0],[1.95,1,2],[2.8,.99,0],[3.25,.94,0],[3.85,.6,4]],feld:2.0}),
  faehre:()=>modell({L:22,W:6.4,lv:[[.05,.8,1],[.5,.96,0],[1.25,1,0],[1.3,.98,4]],feld:5,saeule:0,vorn:{d:5,m:1,w:.35,h:1.6},hinten:{d:3,m:1,w:.7,h:1.2},extra:[[-6,3.5,-2.2,2.2,1.3,1.9,0],[-6,3.5,-2.15,2.15,1.9,2.9,2],[-6.5,4.2,-2.5,2.5,2.9,3.05,0],[1.2,3,-1.1,1.1,3.05,4.4,2],[1,3.2,-1.3,1.3,4.4,4.5,0]]})
};
const MASS={tram:9.6,tramE:9.6,tramM:8.4,bus:12,busH:7.4,lok:18.9,dosto:26.8,zug:18.5,zugE:18.5,zugM:17,ice:25.8,iceE:25.8,iceM:25,faehre:22};

const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float t;
layout(location=3) in vec4 ip; layout(location=4) in vec4 id; layout(location=5) in vec3 c1; layout(location=6) in vec3 c2;
uniform mat4 M; out vec3 N; out vec3 A; out vec3 B; out float hell; flat out int T; out float zz;
void main(){ vec3 q=vec3(p.x*id.z,p.y,p.z)*ip.w; gl_Position=M*vec4(ip.x+q.x*id.x-q.y*id.y, ip.y+q.x*id.y+q.y*id.x, ip.z+q.z, 1.);
 N=vec3(n.x*id.x-n.y*id.y, n.x*id.y+n.y*id.x, n.z); A=c1; B=c2; T=int(t+.5); hell=id.w; zz=p.z; }`;
const FS=`#version 300 es
precision highp float; in vec3 N; in vec3 A; in vec3 B; in float hell; flat in int T; in float zz;
uniform vec3 S; uniform vec3 sc; uniform vec3 am; uniform float nacht; out vec4 o;
void main(){ vec3 b=T==0?A:T==1?B:T==2?vec3(.10,.13,.16):T==3?vec3(.09,.095,.1):T==4?mix(A,vec3(.74,.76,.78),.5):T==5?vec3(1.,.97,.88):vec3(.75,.04,.03);
 vec3 n=normalize(N); float d=max(dot(n,S),0.); vec3 c=b*(am*(.72+.28*n.z)+sc*d);
 if(T==2){ c+=vec3(.16,.2,.24)*(1.-nacht)*(.5+.5*n.z+.35*abs(n.x)); c=mix(c,vec3(1.,.83,.55),nacht*.92); }
 if(T==5) c=mix(c,vec3(1.,.96,.84),.35+.65*nacht); if(T==6) c=mix(c,vec3(1.,.1,.06),.3+.7*nacht);
 c=mix(c,c*1.18+.06,hell); o=vec4(c,1.); }`;
const VS2=`#version 300 es
precision highp float; layout(location=0) in vec2 e; layout(location=3) in vec4 ip; layout(location=4) in vec4 id;
uniform mat4 M; uniform vec4 r; out vec2 u; flat out float h;
void main(){ u=e; h=id.w; vec2 q=vec2(mix(r.x,r.y,e.x)*id.z, e.y*mix(r.z,r.w,e.x))*ip.w; gl_Position=M*vec4(ip.x+q.x*id.x-q.y*id.y, ip.y+q.x*id.y+q.y*id.x, ip.z+.06, 1.); }`;
const FS2=`#version 300 es
precision highp float; in vec2 u; flat in float h; uniform vec4 k; uniform int art; out vec4 o;
void main(){ float a; if(art==0){ vec2 d=smoothstep(vec2(0.),vec2(.12,.3),vec2(min(u.x,1.-u.x),1.-abs(u.y))); a=d.x*d.y; } else a=(1.-u.x)*(1.-u.x)*(1.-abs(u.y)*abs(u.y))*smoothstep(0.,.06,u.x);
 o=vec4(k.rgb*a*k.a,art==0?a*k.a:0.); }`;

class Fahrzeugebene{
  constructor(){ this.id='fahrzeuge'; this.type='custom'; this.renderingMode='3d'; this.inst={}; this.licht={S:[.3,.3,.9],sc:[1,1,1],am:[.6,.6,.6],nacht:0}; this.M=null; }
  onAdd(map,gl){ this.map=map; this.gl=gl;
    const prog=(v,f)=>{ const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.linkProgram(p); return p; };
    const ort=(p,...n)=>Object.fromEntries(n.map(x=>[x,gl.getUniformLocation(p,x)]));
    this.p1=prog(VS,FS); this.u1=ort(this.p1,'M','S','sc','am','nacht'); this.p2=prog(VS2,FS2); this.u2=ort(this.p2,'M','r','k','art');
    const eck=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,eck); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,1,-1,1,1,0,-1,1,1,0,1]),gl.STATIC_DRAW);
    this.mod={}; const S=52;
    for(const k in MODELLE){ const d=MODELLE[k](), vb=gl.createBuffer(), ib=gl.createBuffer(), va=gl.createVertexArray(), va2=gl.createVertexArray();
      const inst=voll=>{ gl.bindBuffer(gl.ARRAY_BUFFER,ib); [[3,4,0],[4,4,16],[5,3,32],[6,3,44]].slice(0,voll?4:2).forEach(([l,n,o])=>{ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,56,o); gl.vertexAttribDivisor(l,1); }); };
      gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); [[0,3,0],[1,3,12],[2,1,24]].forEach(([l,n,o])=>{ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,28,o); }); inst(true);
      gl.bindVertexArray(va2); gl.bindBuffer(gl.ARRAY_BUFFER,eck); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0); inst(false);
      this.mod[k]={va,va2,ib,n:d.length/7,a:new Float32Array(14*64),z:0,b:k==='faehre'?3.4:1.45}; }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,null); }
  leeren(){ for(const k in this.mod) this.mod[k].z=0; }
  wagen(k,x,y,c,s,len,g,hell,c1,c2){ const m=this.mod[k]; if(!m) return; if((m.z+1)*14>m.a.length){ const b=new Float32Array(m.a.length*2); b.set(m.a); m.a=b; }
    const o=m.z++*14,a=m.a; a[o]=x;a[o+1]=y;a[o+2]=0;a[o+3]=g;a[o+4]=c;a[o+5]=s;a[o+6]=len/MASS[k];a[o+7]=hell;a[o+8]=c1[0];a[o+9]=c1[1];a[o+10]=c1[2];a[o+11]=c2[0];a[o+12]=c2[1];a[o+13]=c2[2]; }
  render(gl,args){
    const m=args.defaultProjectionData?args.defaultProjectionData.mainMatrix:args, k=Geo.mpu, M=new Float64Array(16);
    for(let i=0;i<4;i++){ M[i]=m[i]*k; M[4+i]=m[4+i]*k; M[8+i]=m[8+i]*k; M[12+i]=m[i]*Geo.ox+m[4+i]*Geo.oy+m[12+i]; }
    this.M=M; const F=new Float32Array(M), L=this.licht; let da=false; for(const n in this.mod) if(this.mod[n].z) da=true; if(!da) return;
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.STENCIL_TEST);
    for(const n in this.mod){ const o=this.mod[n]; if(!o.z) continue; gl.bindBuffer(gl.ARRAY_BUFFER,o.ib); gl.bufferData(gl.ARRAY_BUFFER,o.a.subarray(0,o.z*14),gl.DYNAMIC_DRAW); }
    // Schatten
    gl.useProgram(this.p2); gl.uniformMatrix4fv(this.u2.M,false,F); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(this.u2.art,0); gl.uniform4f(this.u2.k,0,0,0,.42);
    for(const n in this.mod){ const o=this.mod[n]; if(!o.z) continue; const h=MASS[n]/2+.7; gl.bindVertexArray(o.va2); gl.uniform4f(this.u2.r,-h,h,o.b*1.35,o.b*1.35); gl.drawArraysInstanced(gl.TRIANGLES,0,6,o.z); }
    // Körper
    gl.useProgram(this.p1); gl.disable(gl.BLEND); gl.depthMask(true); gl.uniformMatrix4fv(this.u1.M,false,F); gl.uniform3fv(this.u1.S,L.S); gl.uniform3fv(this.u1.sc,L.sc); gl.uniform3fv(this.u1.am,L.am); gl.uniform1f(this.u1.nacht,L.nacht);
    for(const n in this.mod){ const o=this.mod[n]; if(!o.z) continue; gl.bindVertexArray(o.va); gl.drawArraysInstanced(gl.TRIANGLES,0,o.n,o.z); }
    // Scheinwerferkegel bei Dunkelheit
    if(L.nacht>.15){ gl.useProgram(this.p2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false); gl.uniform1i(this.u2.art,1); gl.uniform4f(this.u2.k,1,.9,.68,.34*L.nacht);
      for(const n of ['tram','bus','lok','zug','ice']){ const o=this.mod[n]; if(!o.z) continue; const h=MASS[n]/2; gl.bindVertexArray(o.va2); gl.uniform4f(this.u2.r,h-.3,h+24,1.1,5); gl.drawArraysInstanced(gl.TRIANGLES,0,6,o.z); } }
    gl.depthMask(true); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  punkt(x,y,h,W,H,o){ const M=this.M; if(!M) return null; const w=M[3]*x+M[7]*y+M[11]*h+M[15]; if(w<=0) return null;
    o.x=((M[0]*x+M[4]*y+M[8]*h+M[12])/w*.5+.5)*W; o.y=(.5-(M[1]*x+M[5]*y+M[9]*h+M[13])/w*.5)*H; o.w=w; return o; }
}
