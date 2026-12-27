import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {destination,globalId,within,resolveLocale} from '../packages/core/atlas.mjs'
import {catalog} from '../packages/core/catalog.mjs'
import {start,reduce} from '../packages/core/walk.mjs'
const load=file=>JSON.parse(readFileSync('fixtures/atlas/'+file+'.json'))
const atlas=load('index').packages.map(meta=>({meta,translations:Object.fromEntries(meta.locales.map(l=>[l,Object.assign({},...['places','routes','editorial'].map(part=>load([meta.key,l,part].join('/'))))]))}))
test('N14 same engine in three regions',()=>{
 const keys=new Set(),ids=new Set()
 for(const {meta} of atlas){
  const c=destination(atlas,meta.key,'fr-CA')
  assert.equal(c.locale,meta.defaultLocale)
  assert.equal(c.format.resolvedOptions().timeZone,meta.zone)
  for(const r of c.collections){
    const w=catalog(c,r.id)
    keys.add(w.key)
    assert.equal(reduce(w,start(w),{type:'visit'}).visited.length,1)
  }
  ids.add(globalId(meta,'poi','arco'))
 }
 assert.equal(keys.size,atlas.reduce((n,e)=>n+e.translations[e.meta.defaultLocale].collections.length,0))
 assert.equal(ids.size,atlas.length)
 assert.equal(destination(atlas,'sora','es-ES').places[0].name,'紙の門')
})
test('N15 locale fallback and date-only metadata',()=>{
 const meta={locales:['pt-BR','en-US'],defaultLocale:'en-US'}
 assert.equal(resolveLocale(meta,'pt-PT'),'pt-BR')
 assert.equal(resolveLocale(meta,'ja-JP'),'en-US')
 assert.equal(resolveLocale(meta,'en-US@posix'),'en-US')
 assert.notEqual(destination(atlas,'tinta','pt').date('2026-12-26'),destination(atlas,'sora','ja').date('2026-12-26'))
})
test('N16 bounds across date line',()=>{
 assert.ok(within([172,-10,-172,10],[-175,3]))
 assert.ok(!within([172,-10,-172,10],[0,0]))
 const broken=structuredClone(atlas)
 broken.find(x=>x.meta.key==='tinta').translations['pt-BR'].places[0].point=[0,0]
 assert.throws(()=>destination(broken,'tinta','pt-BR'))
})
