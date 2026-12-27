const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const p=require('node:path');
const src=fs.readFileSync(p.resolve(__dirname,'../index.html'),'utf8');
const js=src.match(/<script>\s*'use strict';([\s\S]*)<\/script>/)[1];
const part=js.slice(js.indexOf('const TYPQUELLEN='),js.indexOf('/* ===== Kleine Helfer ===== */'));
const render=js.slice(js.indexOf('function zeigeFahrt(f){'),js.indexOf('function aktualisiereFahrt(){'));
const ctx={
 document:{createElementNS:(ns,node)=>({node,props:{},children:[],setAttribute(k,v){this.props[k]=String(v);},append(...parts){this.children.push(...parts);}})},
 Z:{rk:'berlin',region:{name:'Berlin'}}, E:{}, ARTEN:{REGIO:{name:'Regionalzug'},SUBURBAN:{name:'S-Bahn'}},
 zeitJetzt:()=>0,farbe:()=>'#ffffff',schildchen:(x)=>x,halt:(x)=>x,aktualisiereFahrt:()=>{},
 h:(node,props,...children)=>({node,props,children}),blatt:(...x)=>ctx.output=x,
};
vm.createContext(ctx);
vm.runInContext(part+render,ctx);
const find=(x,k)=>Array.isArray(x)?x.map(n=>find(n,k)).find(Boolean):x?.props?.id===k?x:x?.children?find(x.children,k):undefined;
const str=x=>JSON.stringify(x,(k,v)=>k==='onclick'?undefined:v);
const re={art:'REGIO',linie:'RE5',nr:'3515'}, sb={art:'SUBURBAN',linie:'S3'};
ctx.zeigeFahrt(re);
assert.match(str(find(ctx.output,'fahrzeugtyp')),/Regional-Express/);
ctx.Z.fd={f:re,betreiber:'DB Regio AG Nordost',ziel:'S Südkreuz Bhf'};
ctx.zeigeFahrt(re);
let row=find(ctx.output,'fahrzeugtyp');
assert.match(str(row),/Modernisierte Doppelstockwagen/);
assert.match(str(row),/Konkretes Fahrzeug nicht bestätigt/);
assert.equal(row.children.find(x=>x?.node==='a').props.href.startsWith('https://www.vbb.de/'),true);
ctx.zeigeFahrt(sb);
row=find(ctx.output,'fahrzeugtyp');
assert.match(str(row),/481 oder 483\/484/);
assert.doesNotMatch(str(row),/Doppelstock/);
const kopf=ctx.output[1], mini=kopf[1];
assert.equal(mini.node,'svg');
assert.equal(mini.props['aria-hidden'],'true');
assert.equal(mini.props['data-fahrzeugbild'],'berlin-s');
assert.equal(kopf[2].children[0].node,'h2');
ctx.zeigeFahrt({art:'__proto__',linie:'?'});
assert.equal(ctx.output[1][1].props['data-fahrzeugbild'],'unbekannt');
assert.equal(ctx.output[1][2].children[0].children[0],'Fahrzeug');
console.log('12 Fahrtdetail-Prüfungen im produktiven HTML bestanden.');
