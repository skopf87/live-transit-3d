/* ===== Echte Häuser mit Dächern =====
   Amtliche LoD2-Gebäude von basemap.de (BKG) als Kacheln von 1000 Mercator-Metern (~630 m).
   Die Geometrie geht unverändert auf die Grafikkarte; Fassaden, Fenster, Dachfarben, Licht und
   Schatten rechnet der Shader. Außerhalb des geladenen Fensters bleiben die einfachen Klötze. */
const BKG='https://sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/', ERDE=6378137, HOEHE0=573.385;
const VSH=`#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 b;
uniform mat4 M; uniform vec2 T; uniform vec3 O; uniform float k; uniform mat4 L;
out vec3 P; out vec3 W; out vec3 N; flat out vec2 B; out vec3 Q;
void main(){ P=vec3((p.x-T.x)*k,(p.z-T.y)*k,(p.y+${HOEHE0})*k); W=P+O; N=vec3(n.x,n.z,n.y); B=b; Q=(L*vec4(W+N*.35,1.)).xyz*.5+.5; gl_Position=M*vec4(W,1.); }`;
const SCHATTEN=`uniform highp sampler2DShadow D; uniform vec4 sch;
float licht(vec3 q){ if(sch.x<.01) return 1.; vec2 r=abs(q.xy-.5); if(max(r.x,r.y)>.495||q.z>1.) return 1.; float s=0.; for(int i=0;i<9;i++) s+=texture(D,vec3(q.xy+vec2(float(i%3)-1.,float(i/3)-1.)*sch.y,q.z-sch.z)); float rand=smoothstep(.495,.42,max(r.x,r.y)); return mix(1.,s/9.,rand); }`;
const HALLE=`uniform float auf; uniform vec4 hm[8]; uniform vec2 hg[8];
bool frei(int k,vec2 p){ if(k<1) return false; if(k<2) return true; int i=min(k-1,7); vec2 d=p-hm[i].xy; return abs(dot(d,hm[i].zw))<hg[i].x&&abs(dot(d,vec2(-hm[i].w,hm[i].z)))<hg[i].y; }`;
const FSH=`#version 300 es
precision highp float; precision highp int;
in vec3 P; in vec3 W; in vec3 N; flat in vec2 B; in vec3 Q; uniform vec3 S; uniform vec3 sc; uniform vec3 am; uniform vec3 hz; uniform float nacht; uniform float an; uniform int art; uniform vec2 auge; ${HALLE} ${SCHATTEN} out vec4 o;
float z1(vec2 a){ vec3 q=fract(vec3(a.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 putz(float h){ float i=floor(h*8.); return i<1.?vec3(.93,.90,.82):i<2.?vec3(.89,.85,.77):i<3.?vec3(.95,.93,.89):i<4.?vec3(.90,.81,.66):i<5.?vec3(.84,.80,.74):i<6.?vec3(.91,.84,.78):i<7.?vec3(.80,.69,.60):vec3(.86,.87,.86); }
vec3 ziegel(float h){ float i=floor(h*6.); return i<2.?vec3(.66,.36,.27):i<3.?vec3(.57,.31,.25):i<4.?vec3(.48,.33,.28):i<5.?vec3(.39,.38,.39):vec3(.70,.43,.32); }
float kasten(float f,float a,float b,float w){ return smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f)); }
void main(){ int hk=int(floor(B.y*.5)); bool halle=hk>0; float hy=B.y-2.*float(hk);
 if(auf>0.&&frei(hk,P.xy)){ float muster=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if((art==0||W.z>4.2)&&auf>muster*.98+.01) discard; }
 vec3 n=normalize(N); float h2=fract(hy*57.31), H=B.x; vec3 c, glut=vec3(0.); float glas=0.;
 if(art==0){ bool flach=n.z>.955; c=flach?mix(vec3(.74,.73,.70),vec3(.84,.81,.75),h2):ziegel(h2); if(halle&&H>9.) c=vec3(.66,.69,.70); c*=.985+.03*z1(floor(P.xy/3.));
   if(!flach){ float s=P.z*2.6/max(.25,sqrt(1.-n.z*n.z)), w=fwidth(s); c*=1.-.16*(1.-smoothstep(.15,.6,w))*smoothstep(.55,.95,fract(s)); } }
 else if(art==1){ c=putz(hy); vec2 t=normalize(vec2(-n.y,n.x)+1e-5); float u=dot(P.xy,t), G=max(1.,floor(H/3.35)), fh=H/G; bool haus=H>4.6; vec2 q=vec2(u/(2.5+h2*.9),P.z/fh), w=fwidth(q)*.7, id=floor(q), f=fract(q);
   c*=mix(.86,1.,smoothstep(0.,3.5,P.z)); if(haus&&H>8.) c=mix(c,c*vec3(.80,.79,.78),1.-smoothstep(fh*.97,fh*1.0,P.z));
   if(haus){ bool laden=id.y<.5&&H>10.5&&hy<.45; float nahe=1.-smoothstep(.35,.95,max(w.x,w.y)); float f1=laden?kasten(f.x,.07,.93,w.x)*kasten(f.y,.12,.80,w.y):kasten(f.x,.29,.71,w.x)*kasten(f.y,.27,.77,w.y); float rahm=laden?0.:kasten(f.x,.24,.76,w.x)*kasten(f.y,.22,.82,w.y)-f1;
     float mittel=laden?.58:.21; glas=mix(mittel,f1,nahe); c=mix(c,min(c*1.13,vec3(.97)),clamp(rahm,0.,1.)*nahe*.8);
     float r=z1(id+floor(hy*4096.)); float hellF=step(r,laden?an*1.5+.12:an); vec3 ton=mix(vec3(1.,.74,.42),vec3(1.,.90,.72),fract(r*37.)); glut=ton*mix(mittel*an*.85,f1*hellF*(.55+.45*fract(r*91.)),nahe)*nacht;
     vec3 gl=mix(vec3(.16,.20,.24),vec3(.42,.52,.60),.35+.4*z1(id*1.7+hy))*(1.-.75*nacht); c=mix(c,gl,glas*.9); } }
 else c=vec3(.66,.65,.63);
 float d=max(dot(n,S),0.), l=d>0.?mix(1.-sch.w*.9,1.,licht(Q)):1.; vec3 e=am*(.80+.20*n.z)+sc*d*l; c=c*e+glut; float dist=length(W.xy-auge); c=mix(c,hz,(1.-exp(-dist*dist*7e-8))*.55); o=vec4(c,1.); }`;
const VSB=`#version 300 es
precision highp float; layout(location=0) in vec2 e; uniform mat4 M; uniform vec4 r; uniform mat4 L; out vec3 Q; void main(){ vec3 W=vec3(r.xy+e*r.z,0.); Q=(L*vec4(W,1.)).xyz*.5+.5; gl_Position=M*vec4(W,1.); }`;
const FSB=`#version 300 es
precision highp float; in vec3 Q; ${SCHATTEN} out vec4 o; void main(){ o=vec4(0.,0.,0.,(1.-licht(Q))*sch.w*.44); }`;
const FSD=`#version 300 es
precision highp float; precision highp int; in vec3 P; in vec3 W; flat in vec2 B; uniform int art; ${HALLE} void main(){ if(auf>.5&&(art==0||W.z>4.2)&&frei(int(floor(B.y*.5)),P.xy)) discard; }`;

class Haeuserebene{
  constructor(){ this.id='haeuser'; this.type='custom'; this.renderingMode='3d'; this.k=new Map(); this.aktiv=null; this.ix={}; this.lauf=0; this.offen=0; this.sk=''; this.gross=GROB?1:2; this.gleis=new Set(); this.netz=new Map(); this.fehl=0; this.takt=0; }
  onAdd(map,gl){ this.map=map; this.gl=gl;
    const prog=(v,f)=>{ const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) console.error('Häuser:',gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.linkProgram(p);
      const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0; for(let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i).name; u[a]=gl.getUniformLocation(p,a); } return {p,u}; };
    this.h=prog(VSH,FSH); this.b=prog(VSB,FSB); this.d=prog(VSH,FSD);
    this.eck=gl.createBuffer(); this.ev=gl.createVertexArray(); gl.bindVertexArray(this.ev); gl.bindBuffer(gl.ARRAY_BUFFER,this.eck); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
    this.st=GROB?16:Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)); this.tex=gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.tex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,this.st,this.st);
    for(const [a,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,a,v);
    const alt=gl.getParameter(gl.FRAMEBUFFER_BINDING); this.fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.tex,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER,alt); gl.bindTexture(gl.TEXTURE_2D,null); }

  /* --- Laden --- */
  leeren(){ this.lauf++; for(const t of this.k.values()) this.weg(t); this.k.clear(); this.gleis.clear(); this.netz.clear(); this.setze(null); this.sk=''; }
  weg(t){ if(!t.teile) return; const gl=this.gl; for(const p of t.teile){ gl.deleteVertexArray(p.va); gl.deleteBuffer(p.ib); } gl.deleteBuffer(t.vb); gl.deleteBuffer(t.hb); t.teile=null; t.dx=t.db=t.nr=t.hd=null; }
  async wurzel(){ if(!this.w) this.w=holeJson(BKG+'lod2_3857_null.json').then(j=>{ const r=j?.root; if(!Array.isArray(r?.box)||!r.box.slice(0,2).every(Number.isFinite)||r.box.length<2||!Array.isArray(r.children)) throw new Error('Ungültiger Gebäudeindex'); return r; }).catch(e=>{ this.w=null; throw e; }); return this.w; }
  async kennung(tx,ty){                   // Kachelnummer aus dem Verzeichnis; null = dort steht nichts
    const r=await this.wurzel(); for(const c of r.children){ const b=c.box; if(Math.abs(tx+r.box[0]-b[0])>b[2]/2+1||Math.abs(ty+r.box[1]-b[1])>b[3]/2+1) continue;
      const u=b[5]; if(!this.ix[u]) this.ix[u]=holeJson(BKG+u,30000).then(j=>new Map(j.root.children.map(x=>[x.b[0]+'/'+x.b[1],x.b[2]]))).catch(e=>{ delete this.ix[u]; throw e; });
      const q=await this.ix[u]; for(const i of [0,1]) for(const l of [0,1]){ const id=q.get((tx+i)+'/'+(ty+l)); if(id) return id; } } return null; }   // negative Werte sind im Dienst zur Null hin gerundet
  async pflege(){                         // wird regelmäßig gerufen: welche Kacheln braucht der Ausschnitt?
    if(!this.gl||!Z.region) return; const zo=this.map.getZoom(), an=E.haus!==false&&!E.flach&&zo>=(GROB?15.3:14.9)-(this.aktiv?.2:0);
    if(!an){ if(this.aktiv) this.setze(null); return; }
    if(Date.now()<this.fehl) return; let r; try{ r=await this.wurzel(); }catch(e){ this.fehl=Date.now()+60e3; return; } const lauf=this.lauf, c=this.map.getCenter(), a=this.map.getBearing()*Math.PI/180, v=Math.min(300,this.map.getPitch()*4), co=Math.cos(c.lat*Math.PI/180);
    this.X0=r.box[0]; this.Y0=r.box[1]; const X=c.lng*Math.PI/180*ERDE-this.X0+Math.sin(a)*v/co, Y=Math.log(Math.tan(Math.PI/4+c.lat*Math.PI/360))*ERDE-this.Y0+Math.cos(a)*v/co;
    const gx=Math.round((X-259)/1000), gy=Math.round((Y-859)/1000); this.m=[gx,gy];
    const L=[]; for(let i=-this.gross;i<=this.gross;i++) for(let j=-this.gross;j<=this.gross;j++) L.push([gx+i,gy+j,Math.hypot((gx+i)*1000+259-X,(gy+j)*1000+859-Y)]); L.sort((p,q)=>p[2]-q[2]);
    this.waehle(); this.gleise(); for(const [x,y] of L){ if(this.offen>=(GROB?2:4)) break; const k=x+'/'+y, t=this.k.get(k); if(t){ t.zuletzt=Date.now(); continue; } this.lade(x,y,k,lauf); }
    const max=GROB?14:40; if(this.k.size>max){ const noetig=new Set(L.map(l=>l[0]+'/'+l[1])); if(this.aktiv) for(const t of this.aktiv.t) noetig.add(t.key); for(const [k,t] of [...this.k].filter(([k,t])=>t.fertig&&!noetig.has(k)).sort((p,q)=>p[1].zuletzt-q[1].zuletzt).slice(0,this.k.size-max)){ this.weg(t); this.k.delete(k); } } }
  async lade(x,y,k,lauf){ const t={key:k,x,y,zuletzt:Date.now()}; this.k.set(k,t); this.offen++;
    try{ const id=await this.kennung(x*1000+259,y*1000+859); if(id&&lauf===this.lauf){ const ac=new AbortController(), tm=setTimeout(()=>ac.abort(),45e3); try{ const q=await fetch(BKG+'lod2_3857_null_data/tiles/'+id+'.b3dm',{signal:ac.signal}); if(!q.ok) throw new Error('HTTP '+q.status); const b=await q.arrayBuffer(); if(lauf===this.lauf) this.packe(t,b); }finally{ clearTimeout(tm); } }
      if(lauf===this.lauf){ t.fertig=true; this.waehle(); } }
    catch(e){ console.warn('Häuser:',e); if(this.k.get(k)===t) this.k.delete(k); this.fehl=Date.now()+15e3; }
    this.offen--; if(lauf===this.lauf&&!document.hidden) this.pflege(); }
  packe(t,buf){ const gl=this.gl, dv=new DataView(buf), [fj,fb,bj,bb]=[12,16,20,24].map(i=>dv.getUint32(i,true)), td=new TextDecoder(), txt=(o,l)=>td.decode(new Uint8Array(buf,o,l));
    let ids=null; try{ ids=JSON.parse(txt(28+fj+fb,bj)).gml_id; }catch(e){} const g0=28+fj+fb+bj+bb, jl=dv.getUint32(g0+12,true), g=JSON.parse(txt(g0+20,jl)), bin=g0+20+jl+8;
    const nr=[], num=new Map(); (ids||[]).forEach((s,i)=>{ if(!num.has(s)) num.set(s,num.size); nr[i]=num.get(s); });
    const prims=g.meshes.flatMap(m=>m.primitives); if(!prims.length) return; const A=g.accessors, bv=g.bufferViews[A[prims[0].attributes.POSITION].bufferView], S=(bv.byteStride||28)/4, vo=bin+(bv.byteOffset||0), roh=new Float32Array(buf.slice(vo,vo+(bv.byteLength&~3)));
    const farbe=p=>{ const c=(((g.materials||[])[p.material]||{}).pbrMetallicRoughness||{}).baseColorFactor||[1,1,1]; return c[0]>.9&&c[1]<.6?0:c[0]>.9?1:2; };
    const st=p=>[A[p.attributes.POSITION],(A[p.attributes.POSITION].byteOffset||0)/4,farbe(p)], k=Math.cos(Math.atan(Math.sinh((t.y*1000+859+this.Y0)/ERDE))), hoch=[];
    for(const p of prims){ const [a,o,f]=st(p); if(f===0) continue; for(let i=0,q=o;i<a.count;i++,q+=S){ const b=nr[roh[q+6]|0]??(roh[q+6]|0), z=(roh[q+1]+HOEHE0)*k; if(!(hoch[b]>z)) hoch[b]=z; } }
    const hb=new Float32Array(roh.length/S*2); for(const p of prims){ const [a,o]=st(p); for(let i=0,q=o,w=o/S*2;i<a.count;i++,q+=S,w+=2){ const b=nr[roh[q+6]|0]??(roh[q+6]|0); hb[w]=hoch[b]||6; hb[w+1]=((b*7919+t.x*31+t.y*17)*.6180339887%1+1)%1; } }
    // Dachflächen im Grundriss merken, um Hallen über Gleisen zu finden
    t.nr=new Uint32Array(roh.length/S); for(let i=0,q=6;i<t.nr.length;i++,q+=S) t.nr[i]=nr[roh[q]|0]??(roh[q]|0); t.hd=hb; t.gz=-1; t.hallen=new Map(); t.box=[null]; const dx=[], db=[];
    for(const p of prims){ const [,o,f]=st(p); if(f!==0) continue; const i=A[p.indices], iv=g.bufferViews[i.bufferView], gr=i.componentType===5125?4:2, io=bin+(iv.byteOffset||0)+(i.byteOffset||0); for(let j=0;j+2<i.count;j+=3){ let b0=0; for(let e=0;e<3;e++){ const v=gr===4?dv.getUint32(io+(j+e)*4,true):dv.getUint16(io+(j+e)*2,true), q=o+v*S; dx.push(roh[q],-roh[q+2]); b0=t.nr[q/S|0]; } db.push(b0); } }
    t.dx=Float32Array.from(dx); t.db=Uint32Array.from(db);
    gl.bindVertexArray(null); t.vb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,t.vb); gl.bufferData(gl.ARRAY_BUFFER,roh,gl.STATIC_DRAW); t.hb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,t.hb); gl.bufferData(gl.ARRAY_BUFFER,hb,gl.STATIC_DRAW);
    t.teile=prims.map(p=>{ const [,o,f]=st(p), i=A[p.indices], iv=g.bufferViews[i.bufferView], gr=i.componentType===5125?4:2, io=bin+(iv.byteOffset||0)+(i.byteOffset||0), va=gl.createVertexArray(), ib=gl.createBuffer(); gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER,t.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,S*4,o*4); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,S*4,o*4+12); gl.bindBuffer(gl.ARRAY_BUFFER,t.hb); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,2,gl.FLOAT,false,8,o/S*8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(buf,io,i.count*gr),gl.STATIC_DRAW); gl.bindVertexArray(null); return {va,ib,f,n:i.count,t:i.componentType}; });
    gl.bindBuffer(gl.ARRAY_BUFFER,null); t.ecken=roh.length/S; }

  /* --- Bahnhofshallen: Gebäude, unter deren Dach mindestens 24 m Gleis liegen --- */
  gleise(){ if(!this.aktiv||Date.now()-(this.gt||0)<1500) return; this.gt=Date.now(); let F; try{ F=this.map.querySourceFeatures('omt',{sourceLayer:'transportation',filter:['all',['==',['get','class'],'rail'],['!=',['get','brunnel'],'tunnel']]}); }catch(e){ return; }
    const k=1/(Geo.mpu*2*Math.PI*ERDE); if(this.gleis.size>60000){ this.gleis.clear(); this.netz.clear(); }
    for(const f of F){ const g=f.geometry; if(!g) continue; for(const c of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[]) for(let i=1;i<c.length;i++){ const P=[c[i-1],c[i]].map(p=>[p[0]*Math.PI/180*ERDE-this.X0,Math.log(Math.tan(Math.PI/4+p[1]*Math.PI/360))*ERDE-this.Y0]), n=Math.max(1,Math.ceil(Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1])*k/8));
      for(let m=0;m<n;m++){ const x=P[0][0]+(P[1][0]-P[0][0])*m/n, y=P[0][1]+(P[1][1]-P[0][1])*m/n, id=Math.round(x/3)+'/'+Math.round(y/3); if(this.gleis.has(id)) continue; this.gleis.add(id); const z=Math.floor(x/25)+'/'+Math.floor(y/25); const a=this.netz.get(z); a?a.push(x,y):this.netz.set(z,[x,y]); } } }
    for(const t of this.aktiv.t) if(t.teile&&t.gz!==this.gleis.size) this.pruefe(t); }
  pruefe(t){ t.gz=this.gleis.size; const D=t.dx, treffer=new Map(), N=this.netz; if(!N.size) return;
    for(let i=0,j=0;i<D.length;i+=6,j++){ const b=t.db[j]; if(t.hallen.get(b)===0) continue; const ax=D[i],ay=D[i+1],bx=D[i+2],by=D[i+3],cx=D[i+4],cy=D[i+5], ar=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax); if(Math.abs(ar)<.5) continue;
      const u1=Math.floor(Math.max(ax,bx,cx)/25), v0=Math.floor(Math.min(ay,by,cy)/25), v1=Math.floor(Math.max(ay,by,cy)/25); for(let u=Math.floor(Math.min(ax,bx,cx)/25);u<=u1;u++) for(let v=v0;v<=v1;v++){ const p=N.get(u+'/'+v); if(p) for(let q=0;q<p.length;q+=2){ const x=p[q],y=p[q+1], w1=((bx-x)*(cy-y)-(by-y)*(cx-x))/ar, w2=((cx-x)*(ay-y)-(cy-y)*(ax-x))/ar; if(w1>=0&&w2>=0&&w1+w2<=1) { const a=treffer.get(b); a?a.push(x,y):treffer.set(b,[x,y]); } } } }
    // Große Bahnhöfe: nur das Rechteck um die Gleise öffnen, damit das Empfangsgebäude stehen bleibt
    const neu=new Map(), k=1/(Geo.mpu*2*Math.PI*ERDE), TX=t.x*1000+259, TY=t.y*1000+859;
    for(const [b,q] of treffer){ const n=q.length/2; if(n<3) continue; let i=0; if(n>=60&&(t.hallen.get(b)||t.box.length<8)){ i=t.hallen.get(b)||t.box.push(null)-1; const X=[],Y=[]; let mx=0,my=0; for(let j=0;j<q.length;j+=2){ X.push((q[j]-TX)*k); Y.push((TY-q[j+1])*k); mx+=X[j/2]/n; my+=Y[j/2]/n; }
        let xx=0,xy=0,yy=0; for(let j=0;j<n;j++){ const u=X[j]-mx,v=Y[j]-my; xx+=u*u; xy+=u*v; yy+=v*v; } const w=.5*Math.atan2(2*xy,xx-yy), c=Math.cos(w), s=Math.sin(w), A=[],B=[]; for(let j=0;j<n;j++){ A.push(X[j]*c+Y[j]*s); B.push(-X[j]*s+Y[j]*c); }
        const a0=Math.min(...A),a1=Math.max(...A),b0=Math.min(...B),b1=Math.max(...B), a=(a0+a1)/2, d=(b0+b1)/2; t.box[i]=[a*c-d*s,a*s+d*c,c,s,(a1-a0)/2+7,(b1-b0)/2+15]; }
      if(t.hallen.get(b)!==i){ neu.set(b,i); t.hallen.set(b,i); } }
    this.sk=''; this.map.triggerRepaint(); if(!neu.size) return; for(let i=0;i<t.nr.length;i++){ const v=neu.get(t.nr[i]); if(v===undefined) continue; const h=t.hd[2*i+1]; t.hd[2*i+1]=h-2*Math.floor(h/2)+2+2*v; }
    const gl=this.gl; gl.bindBuffer(gl.ARRAY_BUFFER,t.hb); gl.bufferData(gl.ARRAY_BUFFER,t.hd,gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER,null); }
  offenheit(){ return Z.folge&&Z.folge.art==='fahrer'?0:sanft(15.8,16.6,this.map.getZoom()); }   // in der Fahrersicht bleibt das Dach zu

  /* --- Fenster aktivieren: erst wenn ein Quadrat vollständig ist, Klötze darin ausblenden --- */
  waehle(){ if(!this.m) return; const [gx,gy]=this.m, voll=r=>{ const o=[]; for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){ const t=this.k.get((gx+i)+'/'+(gy+j)); if(!t||!t.fertig) return null; o.push(t); } return o; };
    for(let r=this.gross;r>=0;r--){ const o=voll(r); if(!o) continue; const a=this.aktiv; if(a&&a.r>r&&Math.max(Math.abs(a.x-gx),Math.abs(a.y-gy))<a.r+(r?0:1)) return; if(a&&a.r===r&&a.x===gx&&a.y===gy) return; this.setze({r,x:gx,y:gy,t:o}); return; }
    const a=this.aktiv; if(a&&Math.max(Math.abs(a.x-gx),Math.abs(a.y-gy))>a.r+1) this.setze(null); }
  setze(a){ if(!a&&!this.aktiv) return; this.aktiv=a; this.sk=''; const basis=['!=',['get','hide_3d'],true]; if(!this.map.getLayer('haus')) return;
    if(!a){ this.map.setFilter('haus',basis); return; } const u=9, x0=(a.x-a.r)*1000+259-500+u+this.X0, x1=(a.x+a.r)*1000+259+500-u+this.X0, y0=(a.y-a.r)*1000+859-500+u+this.Y0, y1=(a.y+a.r)*1000+859+500-u+this.Y0, g=(x,y)=>[x/ERDE*180/Math.PI,Math.atan(Math.sinh(y/ERDE))*180/Math.PI];
    this.map.setFilter('haus',['all',basis,['>',['distance',{type:'Polygon',coordinates:[[g(x0,y0),g(x1,y0),g(x1,y1),g(x0,y1),g(x0,y0)]]}],0]]); this.map.triggerRepaint(); }

  /* --- Zeichnen --- */
  lage(t){ const r=Z.region.c, k=1/(Geo.mpu*2*Math.PI*ERDE), X=t.x*1000+259, Y=t.y*1000+859, RX=r[0]*Math.PI/180*ERDE-this.X0, RY=Math.log(Math.tan(Math.PI/4+r[1]*Math.PI/360))*ERDE-this.Y0; return {k,T:[X,-Y],O:[(X-RX)*k,(RY-Y)*k,0]}; }
  sonnenmatrix(){ const s=Z.sonne, r=Math.PI/180, a=Math.max(s.alt,7)*r, S=[Math.sin(s.az*r)*Math.cos(a),-Math.cos(s.az*r)*Math.cos(a),Math.sin(a)], q=Math.hypot(S[0],S[1])||1, R=[-S[1]/q,S[0]/q,0], U=[S[1]*R[2]-S[2]*R[1],S[2]*R[0]-S[0]*R[2],S[0]*R[1]-S[1]*R[0]];
    const c=this.map.getCenter(), b=this.map.getBearing()*r, v=this.map.getPitch()*6, m=Geo.xy(c.lng,c.lat); m[0]+=Math.sin(b)*v; m[1]-=Math.cos(b)*v; const C=[Math.round(m[0]/220)*220,Math.round(m[1]/220)*220,0], w=950, t=1700, d=x=>-(x[0]*C[0]+x[1]*C[1]);
    return {S,C,w,key:C.join()+'|'+s.alt.toFixed(1)+'|'+s.az.toFixed(1)+'|'+(this.aktiv?this.aktiv.x+','+this.aktiv.y+','+this.aktiv.r:'')+Z.rk,L:new Float32Array([R[0]/w,U[0]/w,-S[0]/t,0,R[1]/w,U[1]/w,-S[1]/t,0,R[2]/w,U[2]/w,-S[2]/t,0,d(R)/w,d(U)/w,-d(S)/t,1])}; }
  prerender(gl){ if(!this.aktiv||GROB||!Z.sonne) return; const m=this.sonnenmatrix(), auf=this.offenheit(); m.key+=auf>.5?'|auf':''; this.sm=m; if(m.key===this.sk) return; this.sk=m.key;
    const alt=gl.getParameter(gl.FRAMEBUFFER_BINDING), vp=gl.getParameter(gl.VIEWPORT); gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.viewport(0,0,this.st,this.st); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.depthRange(0,1); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5,2);
    gl.useProgram(this.d.p); gl.uniformMatrix4fv(this.d.u.M,false,m.L); gl.uniform1f(this.d.u.auf,auf); this.teile(gl,this.d.u,null); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER,alt); gl.viewport(...vp); }
  teile(gl,u,M){ for(const t of this.aktiv.t){ if(!t.teile) continue; const l=this.lage(t); if(M&&!this.sieht(M,l)) continue; gl.uniform2f(u.T,...l.T); gl.uniform3f(u.O,...l.O); gl.uniform1f(u.k,l.k); if(t.box&&t.box.length>1){ const m=new Float32Array(32), g=new Float32Array(16); t.box.forEach((b,i)=>{ if(b){ m.set(b.slice(0,4),i*4); g.set(b.slice(4),i*2); } }); gl.uniform4fv(u['hm[0]'],m); gl.uniform2fv(u['hg[0]'],g); } for(const p of t.teile){ if(u.art) gl.uniform1i(u.art,p.f); gl.bindVertexArray(p.va); gl.drawElements(gl.TRIANGLES,p.n,p.t,0); } } }
  sieht(M,l){ const h=380, s=[0,0,0,0]; for(const x of [-h,h]) for(const y of [-h,h]) for(const z of [0,170]){ const X=l.O[0]+x,Y=l.O[1]+y,w=M[3]*X+M[7]*Y+M[11]*z+M[15],a=M[0]*X+M[4]*Y+M[8]*z+M[12],b=M[1]*X+M[5]*Y+M[9]*z+M[13]; s[0]+=a<-w;s[1]+=a>w;s[2]+=b<-w;s[3]+=b>w; } return !s.some(v=>v===8); }
  render(gl,args){ if(!this.aktiv||!Z.sonne||!Z.welt) return; const m=args.defaultProjectionData.mainMatrix, k=Geo.mpu, M=new Float64Array(16); for(let i=0;i<4;i++){ M[i]=m[i]*k; M[4+i]=m[4+i]*k; M[8+i]=m[8+i]*k; M[12+i]=m[i]*Geo.ox+m[4+i]*Geo.oy+m[12+i]; }
    const F=new Float32Array(M), s=this.sm||this.sonnenmatrix(), L=ebene.licht, tag=1-L.nacht, kraft=GROB?0:Math.min(1,Math.max(0,(Z.sonne.alt+1)/5)), sch=[kraft,1/this.st,.0011,kraft*.85], std=new Date(lichtZeit()).getHours(), an=std>=23||std<5?.10:std<7?.22:.36, c=this.map.getCenter();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this.tex); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
    if(kraft>.01){ gl.useProgram(this.b.p); gl.uniformMatrix4fv(this.b.u.M,false,F); gl.uniformMatrix4fv(this.b.u.L,false,s.L); gl.uniform4f(this.b.u.r,s.C[0],s.C[1],1300,0); gl.uniform4f(this.b.u.sch,...sch); gl.uniform1i(this.b.u.D,0); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.ev); gl.drawArrays(gl.TRIANGLES,0,6); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); const u=this.h.u; gl.useProgram(this.h.p); gl.uniformMatrix4fv(u.M,false,F); gl.uniformMatrix4fv(u.L,false,s.L); { const q=Math.PI/180, h=Math.max(Z.sonne.alt,30)*q, z=Z.sonne.az*q; gl.uniform3f(u.S,Math.sin(z)*Math.cos(h),-Math.cos(z)*Math.cos(h),Math.sin(h)); } /* zum Schattieren etwas höher, sonst versinken die Dächer im Winter */ gl.uniform3f(u.sc,L.sc[0]*1.05,L.sc[1]*1.05,L.sc[2]*1.05); gl.uniform3f(u.am,L.am[0]*(1.0*tag+.56*L.nacht),L.am[1]*(1.0*tag+.62*L.nacht),L.am[2]*(1.02*tag+.68*L.nacht)); gl.uniform3fv(u.hz,rgb(Z.welt.dunst)); gl.uniform1f(u.nacht,L.nacht); gl.uniform1f(u.an,an); gl.uniform1f(u.auf,this.offenheit()); gl.uniform4f(u.sch,...sch); gl.uniform1i(u.D,0); gl.uniform2f(u.auge,...Geo.xy(c.lng,c.lat));
    this.teile(gl,u,M); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D,null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); }
}
