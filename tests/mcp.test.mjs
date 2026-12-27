import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {onRequest} from '../functions/mcp.js'
const env={ASSETS:{fetch:async u=>{try{return new Response(await readFile('publico'+new URL(u).pathname))}catch{return new Response('',{status:404})}}}}
const post=(body,method='POST')=>onRequest({env,request:new Request('https://x.example/mcp',{method,...method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{}})})
const rpc=async(method,params)=>(await post({jsonrpc:'2.0',id:1,method,params})).json()
const call=async(name,args={})=>(await rpc('tools/call',{name,arguments:args})).result
test('N60 handshake, version negotiation and read-only tools over HTTP',async()=>{
 assert.equal((await rpc('initialize',{protocolVersion:'2025-06-18'})).result.protocolVersion,'2025-06-18')
 assert.equal((await rpc('initialize',{protocolVersion:'1900-01-01'})).result.protocolVersion,'2025-11-25')
 const t=(await rpc('tools/list')).result.tools;assert.equal(t.length,7);assert(t.every(x=>x.annotations.readOnlyHint&&x.inputSchema.type==='object'))
 assert.equal((await post({jsonrpc:'2.0',method:'notifications/initialized'})).status,202)
 assert.equal((await post('','GET')).status,405);assert.equal((await post('{')).status,400);assert.equal((await post(' '.repeat(20001))).status,413)
})
test('N61 an agent finds a place, reads its sources and gets a walk',async()=>{
 const found=(await call('buscar_lugares',{texto:'diablo'})).structuredContent.places.map(p=>p.city);assert(found.includes('segovia')&&found.includes('munich'))
 const p=(await call('ver_lugar',{ciudad:'Múnich',lugar:'Frauenkirche'})).structuredContent;assert(p.stories.every(s=>s.sources.every(u=>u.startsWith('https://'))));assert(p.stories.some(s=>s.kind==='legend'))
 const w=(await call('ver_paseo',{ciudad:'madrid',paseo:'de-puerta-a-templo'})).structuredContent;assert.equal(w.stops.length,8)
 assert.equal((await call('cerca_de',{latitud:40.4155,longitud:-3.7074,limite:1})).structuredContent.places[0].id,'mayor')
 assert.equal((await call('formato_propuesta')).structuredContent.schema.title,'Propuesta de ciudad para Open Tour')
})
test('N62 bad input is refused with a useful message and nothing can be written over HTTP',async()=>{
 assert.match((await call('ver_ciudad',{ciudad:'../x'})).content[0].text,/Disponibles/)
 assert((await call('ver_ciudad')).isError);assert((await call('listar_ciudades',{x:1})).isError);assert((await call('cerca_de',{latitud:99,longitud:0})).isError)
 for(const n of ['integrar_propuesta','constructor'])assert.equal((await rpc('tools/call',{name:n})).error.code,-32602)
})
