// Setzt src/ zu index.html zusammen: node build.js
const fs=require('fs'),p=require('path'),S=p.join(__dirname,'src'),r=f=>fs.readFileSync(p.join(S,f),'utf8');
const N=p.join(__dirname,'node_modules/@fontsource'), F=[['Barlow','barlow/files/barlow-latin-400-normal.woff2',400],['Barlow','barlow/files/barlow-latin-600-normal.woff2','500 600'],['Barlow Semi Condensed','barlow-semi-condensed/files/barlow-semi-condensed-latin-500-normal.woff2',500],['Barlow Semi Condensed','barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2','600 700']];
const schrift=F.map(([n,f,w])=>`@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(p.join(N,f)).toString('base64')}) format("woff2")}`).join('\n');
let h=r('index.src.html'); h=h.replace('/*SCHRIFT*/',()=>schrift).replace('/*CSS*/',()=>r('stil.css')).replace('/*JS*/',()=>['1-daten.js','1b-gleise.js','1c-abstand.js','2-karte.js','3-fahrzeuge.js','3b-haeuser.js','4b-fahrzeugtypen.js','4c-fahrzeuggrafiken.js','4-app.js','5-dichte.js','6-zugpunkte.js','7-de-live.js'].map(r).join('\n')+'\nstart();\n');
const d=p.join(__dirname,'data','streckendichte.json');
h=h.replace('/*DICHTE*/',()=>fs.existsSync(d)?fs.readFileSync(d,'utf8').replace(/</g,'\\u003c'):'null');
const zp=p.join(__dirname,'data','zugpunkte.json');
h=h.replace('/*ZUGPUNKTE*/',()=>fs.existsSync(zp)?fs.readFileSync(zp,'utf8'):'null');
const rt=process.env.RAIL_LIVE_DE_ARCHIVE;
h=h.replace('/*DE_LIVE_ARCHIV*/',()=>rt?JSON.stringify(JSON.parse(fs.readFileSync(rt,'utf8'))).replace(/</g,'\\u003c'):'null');
new Function(h.match(/<script>\n'use strict';([\s\S]*)<\/script>/)[1]);   // bricht bei Syntaxfehlern ab
fs.writeFileSync(process.env.RAIL_LIVE_DE_OUTPUT||p.join(__dirname,'index.html'),h); console.log((h.length/1024).toFixed(0)+' KB');
