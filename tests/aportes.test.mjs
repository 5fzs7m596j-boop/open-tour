import test from 'node:test'
import assert from 'node:assert/strict'
import {onRequestPost} from '../functions/api/aportar.js'
import {onRequestGet} from '../functions/api/aportes.js'
import {onRequest as moderar} from '../functions/api/moderar.js'
import {onRequest as mcp} from '../functions/mcp.js'
import {readFile} from 'node:fs/promises'
const KEY='una-clave-larga-de-prueba'
function box(){const m=new Map();return {m,get:async k=>m.get(k)??null,put:async(k,v)=>{m.set(k,v)},delete:async k=>{m.delete(k)},list:async({prefix})=>({keys:[...m.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true})}}
const env=()=>({APORTES:box(),OT_MODERAR:KEY,ASSETS:{fetch:async u=>{try{return new Response(await readFile('publico'+new URL(u).pathname))}catch{return new Response('',{status:404})}}}})
const story=x=>({tipo:'historia',ciudad:'segovia',lugar:'azoguejo',idioma:'pl',idiomaEscrito:'polski',titulo:'Zażółć gęślą',texto:'Mój dziadek opowiadał o tym miejscu.',fuente:'https://przyklad.pl/a',firma:'Ola',acepta:true,web:'',...x})
const send=(e,d,h={})=>onRequestPost({env:e,request:new Request('https://x.example/api/aportar',{method:'POST',headers:{'CF-Connecting-IP':'1.2.3.4',...h},body:typeof d==='string'?d:JSON.stringify(d)})})
const mod=(e,d,key=KEY,q='')=>moderar({env:e,request:new Request('https://x.example/api/moderar'+q,{method:d?'POST':'GET',headers:{Authorization:'Bearer '+key},...d?{body:JSON.stringify(d)}:{}})})
const shown=async e=>(await (await onRequestGet({env:e,request:new Request('https://x.example/api/aportes?ciudad=segovia')})).json()).historias
test('N80 anyone can write in any language, and nothing shows until a person approves it',async()=>{
 const e=env(),r=await send(e,story());assert.equal(r.status,201);const {id}=await r.json();assert.deepEqual(await shown(e),[])
 assert.equal((await mod(e,null,'otra-clave-cualquiera')).status,401);const {pendientes}=await (await mod(e)).json();assert.equal(pendientes[0].texto,'Mój dziadek opowiadał o tym miejscu.')
 assert.equal((await mod(e,{id,accion:'aceptar',cambios:{titulo:'Zażółć'}})).status,200);const [x]=await shown(e);assert.deepEqual([x.idioma,x.titulo,x.firma,x.lugar],['pl','Zażółć','Ola','azoguejo']);assert(!('ip' in x))
 assert.equal((await (await mod(e)).json()).pendientes.length,0);await mod(e,{id,accion:'retirar',ciudad:'segovia'});assert.deepEqual(await shown(e),[])
})
test('N81 rejects what is malformed, unsafe, forged or too much',async()=>{
 const e=env();for(const bad of [{acepta:false},{web:'bot'},{titulo:''},{texto:'corto'},{texto:'x'.repeat(1501)},{fuente:'javascript:alert(1)'},{fuente:'http://a.b'},{idioma:'???'},{ciudad:'../x'},{tipo:'otro'},{ciudad:'',donde:''}])assert.equal((await send(e,story(bad))).status,400,JSON.stringify(bad))
 assert.equal((await send(e,'{')).status,400);assert.equal((await send(e,story(),{Origin:'https://otro.example'})).status,403);assert.equal((await onRequestPost({env:{},request:new Request('https://x.example/',{method:'POST',body:'{}'})})).status,503)
 for(let i=0;i<15;i++)assert.equal((await send(e,story())).status,201);assert.equal((await send(e,story())).status,429);assert.equal((await send(e,story(),{'CF-Connecting-IP':'5.6.7.8'})).status,201)
 assert(![...e.APORTES.m].flat().some(v=>v.includes('1.2.3.4')),'la IP no se guarda');assert.equal((await mod({...e,OT_MODERAR:'corta'},null,'corta')).status,401)
})
test('N82 a translation waits for the repository and an agent uses the same mailbox',async()=>{
 const e=env(),{id}=await (await send(e,{tipo:'traduccion',ciudad:'segovia',idioma:'pl',idiomaEscrito:'polski',textos:{'city.name':'Segowia','walk.agua.title':' '},acepta:true})).json()
 await mod(e,{id,accion:'aceptar'});const {traducciones}=await (await mod(e)).json();assert.deepEqual(traducciones[0].textos,{'city.name':'Segowia'});await mod(e,{id,accion:'traida'});assert.equal((await (await mod(e)).json()).traducciones.length,0)
 const call=async(name,args)=>(await (await mcp({env:e,request:new Request('https://x.example/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})})})).json()).result
 assert.match((await call('enviar_aportacion',{ciudad:'segovia',lugar:'alcazar',idioma:'ja',titulo:'城',texto:'この城についての短い話です。'})).structuredContent.status,/revisión/);assert.equal((await (await mod(e)).json()).pendientes[0].idioma,'ja')
 const p=(await call('ver_lugar',{ciudad:'segovia',lugar:'alcazar',idioma:'de'})).structuredContent;assert.equal(p.name,'Alcázar von Segovia');assert.equal((await call('ver_ciudad',{ciudad:'madrid',idioma:'de'})).structuredContent.key,'madrid')
})
