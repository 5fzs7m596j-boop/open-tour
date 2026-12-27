import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,legBetween,walkingMinutes,search} from '../packages/core/catalog.mjs'
import {scopeWalk} from '../packages/core/access.mjs'
import {reconcile,validateState} from '../packages/core/walk.mjs'
import {findOlder,loadState,writeState,week,loadVisit,writeVisit} from '../packages/io/store.mjs'
const read=p=>JSON.parse(readFileSync('content/pilots/segovia/'+p+'.json','utf8'))
const meta=JSON.parse(readFileSync('content/pilots/index.json','utf8')).packages[0]
const pack=()=>Object.assign({meta},...['places','routes','editorial'].map(x=>read('es-ES/'+x)))
const at=(revision,owner='demo-a')=>{const c=pack();c.revision=revision;return scopeWalk(catalog(c,'agua'),owner)}
const db=()=>{const m=new Map();return ()=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})}
const plan={order:['mayor','azoguejo'],selected:'azoguejo',visited:['mayor'],skipped:[]}
test('N24 Reconciling keeps order and visits, drops retired places and rejects garbage',()=>{
 const w=at(2)
 assert.deepEqual(reconcile(w,plan),{state:plan,dropped:0,added:1})
 const r=reconcile(w,{order:['gone','mayor'],selected:'gone',visited:['gone','mayor'],skipped:['mayor'],gps:[1,2]})
 assert.deepEqual(r.state,{order:['mayor'],selected:'mayor',visited:['mayor'],skipped:[]});assert.equal(r.dropped,1)
 assert.ok(validateState(w,r.state))
 for(const bad of [null,{},'x',{order:['gone'],visited:[],skipped:[]},{order:'mayor',visited:[],skipped:[]}])assert.equal(reconcile(w,bad),null)
})
test('N25 An older copy is offered, never silently lost, mixed across profiles or resurrected after expiry',()=>{
 const s=db(),old=at(1),now=at(3)
 assert.ok(writeState(old,plan,s,10,true));assert.ok(writeState(at(2),{...plan,visited:[]},s,10,true))
 assert.equal(loadState(now,s,20).saved,false)
 const found=findOlder(now,s,20);assert.equal(found.revision,2);assert.deepEqual(found.state.visited,[])
 assert.equal(findOlder(at(3,'demo-b'),s,20),null)
 assert.equal(findOlder(at(1),s,20),null)
 assert.equal(findOlder(now,s,10+week),null)
 assert.equal(s().length,2)
 s().setItem(at(2).key,'{broken');assert.equal(findOlder(now,s,20).revision,1)
 assert.equal(findOlder(now,()=>{throw Error()},20),null)
})
test('N26 Access notes must cite a known source',()=>{
 const c=pack();assert.ok(c.places.some(p=>p.access));catalog(c,'agua')
 c.places.find(p=>p.access).access.sourceId='nada'
 assert.throws(()=>catalog(c,'agua'),/Aviso de acceso/)
})
test('N27 Anonymous visits are validated and scoped to one route',()=>{
 const s=db(),w=scopeWalk(catalog(pack(),'agua'),'visitor'),other=scopeWalk(catalog(pack(),'huellas'),'visitor')
 const v={order:['azoguejo','postigo','mayor'],selected:'postigo',visited:['azoguejo'],skipped:[]}
 assert.ok(writeVisit(w,v,s));assert.deepEqual(loadVisit(w,s),v);assert.equal(loadVisit(other,s),null)
 assert.equal(writeVisit(w,{...v,gps:1},s),false);assert.equal(loadVisit(w,()=>{throw Error()}),null)
})
test('N28 Walking legs are directed, exact and validated',()=>{
 const c=pack(),l=(from,to)=>({from,to,minutes:3,steps:0});c.legs=[l('azoguejo','postigo')]
 const w=catalog(c,'agua');assert.equal(legBetween(w,'azoguejo','postigo').minutes,3)
 assert.equal(legBetween(w,'postigo','azoguejo'),null);assert.equal(legBetween(w,'azoguejo','mayor'),null)
 assert.equal(walkingMinutes(c,['azoguejo','postigo']),3);assert.equal(walkingMinutes(c,['azoguejo','postigo','mayor']),null)
 for(const bad of [l('azoguejo','azoguejo'),l('azoguejo','nada'),l('azoguejo','postigo')]){const d=pack();d.legs=[l('azoguejo','postigo'),bad];assert.throws(()=>catalog(d,'agua'),/Tramo/)}
})
test('N29 Visits in an open tab survive a corrected edition without changing the preset',()=>{
 const s=db(),v={order:['azoguejo','postigo','mayor'],selected:'mayor',visited:['azoguejo'],skipped:[]}
 writeVisit(at(1,'visitor'),v,s);assert.deepEqual(loadVisit(at(2,'visitor'),s),v);assert.equal(loadVisit(at(2),s),null)
})
test('N30 Search gives the same places as a plain scan',()=>{
 const c=pack(),n=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 for(const q of ['','agua','ACUEDUCTO','piedra ','plaza','diabló','zzz'])for(const t of ['','Leyendas','Historia'])
  assert.deepEqual(search(c,q,t).map(p=>p.id),c.places.filter(p=>c.contexts.some(x=>(!t||x.topic===t)&&x.placeIds.includes(p.id)&&n(p.name+' '+x.title+' '+x.short).includes(n(q.trim())))).map(p=>p.id),q+t)
})
