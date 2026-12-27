import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,start,progress,reduce,validateState} from '../packages/core/walk.mjs'
import {loadState,writeState,week} from '../packages/io/store.mjs'
const pkg=id=>JSON.parse(readFileSync(new URL('../fixtures/'+id+'.json',import.meta.url)))
const w=prepare(pkg('bruma')),t=prepare(pkg('tinta')),b=start(w)
const act=(s,type,id)=>reduce(w,s,{type,id})
test('N01 dos paquetes independientes',()=>{
 assert.equal(w.ids.length,3);assert.equal(t.ids.length,2);assert.notEqual(w.key,t.key)
 assert.deepEqual(start(t).visited,[])
})
test('N02 errores de entrada',()=>{
 for(const mutate of [p=>p.stories.pop(),p=>p.places.pop(),p=>p.route.stops.push(p.route.stops[0]),p=>p.schemaVersion='2',p=>p.route.events[0].stopId='wrong']){
 const p=pkg('bruma');mutate(p);assert.throws(()=>prepare(p))}
 assert.throws(()=>reduce(w,b,{type:'order',order:[w.ids[0],...w.ids.slice(0,2)]}))
 assert.throws(()=>act(b,'visit','s-other'))
})
test('N03 selección y deshacer tras ordenar',()=>{
 const s=act(b,'select','s-p2');assert.equal(s.visited.length,0)
 const v=act(s,'visit');assert.equal(v.selected,'s-p3');assert.equal(v.visited.length,1)
 const r=reduce(w,v,{type:'order',order:[...w.ids].reverse()})
 assert.deepEqual(r.visited,['s-p2']);assert.deepEqual(act(r,'restore','s-p2').visited,[])
 assert.deepEqual(b,start(w))
})
test('N04 omitir y recuperar',()=>{
 const s=act(b,'skip');assert.equal(progress(w,s).minutes,8)
 assert.deepEqual(act(s,'restore','s-p1'),b)
})
test('N05 última vuelve a primera y termina',()=>{
 let s=act(b,'visit','s-p3');assert.equal(s.selected,'s-p1')
 s=act(act(s,'skip'),'visit');assert.deepEqual(progress(w,s).pending,[])
 assert.equal(s.visited.length,2);assert.deepEqual(act(s,'reset'),b)
})
test('N06 invariantes en 500 transiciones',()=>{
 let s=b
 for(let n=0;n<500;n++){s=act(s,['visit','restore','skip','select'][n%4],w.ids[n%3]);assert.ok(validateState(w,s))}
})
const memory=()=>{const m=new Map();return ()=>({getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})}
test('N07 TTL y ámbitos',()=>{
 const db=memory(),v=act(b,'visit')
 assert.ok(writeState(w,v,db,1,true));assert.deepEqual(loadState(w,db,2).state,v)
 assert.equal(loadState(t,db,2).saved,false)
 const p=pkg('bruma');p.revision.number++;assert.equal(loadState(prepare(p),db,2).saved,false)
 assert.equal(loadState(w,db,1+week).saved,false);assert.equal(db().getItem(w.key),undefined)
})
test('N08 corrupción, campos extra y cuota',()=>{
 const db=memory();db().setItem(w.key,'{');assert.ok(loadState(w,db,0).warning)
 assert.equal(writeState(w,{...b,gps:true},db,1,true),false)
 assert.equal(writeState(w,b,()=>{throw Error()},1,true),false)
 assert.ok(loadState(w,()=>{throw Error()},1).warning)
})
test('N09 retirar permiso',()=>{
 const db=memory();writeState(w,b,db,0,true);assert.ok(writeState(w,b,db,1,false));assert.equal(loadState(w,db,1).saved,false)
})
