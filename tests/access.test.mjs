import test from 'node:test'
import assert from 'node:assert/strict'
import {needsProfile,scopeWalk,authorizeChange} from '../packages/core/access.mjs'
import {readFileSync} from 'node:fs'
import {catalog,search} from '../packages/core/catalog.mjs'
test('N17 Public visits and perspectives remain public',()=>{
 for(const op of ['visit','skip','reset','select','lens','piece','join','begin','offline']){
   assert.equal(needsProfile(op),false);assert.ok(authorizeChange('visitor',null,op))
 }
})
test('N18 Every plan mutation and persistence requires its own profile',()=>{
 for(const op of ['plan','save','up','down','toggle','add','original','download','erase','confirm','sync','resume']){
   for(const [owner,profile] of [['visitor',null],['visitor','visitor'],['demo-a','demo-b'],['other','other']])
     assert.equal(authorizeChange(owner,profile,op),false)
   assert.ok(authorizeChange('demo-a','demo-a',op))
 }
})
test('N19 Profile-specific storage namespaces are disjoint and do not change preset',()=>{
 const a={key:'r1'}
 assert.equal(new Set(['demo-a','demo-b','visitor'].map(x=>scopeWalk(a,x).key)).size,3)
 assert.throws(()=>scopeWalk(a,'fake'))
 assert.equal(a.key,'r1')
})
test('N20 Pilot data integrity, sources, geography and search by place',()=>{
 const read=p=>JSON.parse(readFileSync('content/pilots/'+p+'.json','utf8'))
 const index=read('index').packages
 for(const meta of index){
   const c=Object.assign({meta},...['places','routes','editorial'].map(x=>read([meta.key,meta.defaultLocale,x].join('/'))))
   assert.ok(c.contexts.some(x=>!x.placeIds.length))
   assert.ok(c.collections.length>=2)
   for(const r of c.collections)assert.equal(catalog(c,r.id).preset.length,r.placeIds.length)
   for(const p of c.places){
     assert.ok(search(c,p.name).some(x=>x.id===p.id))
     assert.ok(p.point.every(Number.isFinite)&&p.geo.checked&&p.geo.license&&p.geo.link.startsWith('https://'))
     assert.ok(c.contexts.filter(x=>x.placeIds.includes(p.id)).length>=2)
   }
   for(const x of c.contexts){
     assert.equal(x.status,'draft');assert.ok(x.license&&x.verifiedOn&&x.sourceIds.length)
     assert.ok(x.sourceIds.every(id=>c.sources.some(s=>s.id===id&&s.url.startsWith('https://'))))
     if(x.topic==='Leyendas')assert.equal(x.kind,'legend')
   }
 }
})
