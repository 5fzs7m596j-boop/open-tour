import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,filterPieces,search} from '../packages/core/catalog.mjs'
import {start,reduce,progress} from '../packages/core/walk.mjs'
const c=Object.assign({},...['places','editorial','routes'].map(k=>JSON.parse(readFileSync('fixtures/atlas/bruma/es-ES/'+k+'.json')))),a=catalog(c,'puertas'),b=catalog(c,'oficios')
test('N10 shared piece, separate progress',()=>{
 assert.equal(a.stops.reloj.story,b.stops.reloj.story)
 assert.notEqual(a.key,b.key);assert.deepEqual(start(b).visited,[])
})
test('N11 local plan, remove, reorder, add back',()=>{
 const s=reduce(a,start(a),{type:'visit'})
 const v=reduce(a,s,{type:'edit',order:['jardin','faro']})
 assert.equal(progress(a,v).minutes,10)
 const r=reduce(a,v,{type:'edit',order:['faro','arco','reloj']})
 assert.deepEqual(r.visited,['arco']);assert.deepEqual(start(a).order,['arco','reloj','jardin'])
 assert.throws(()=>reduce(a,r,{type:'edit',order:[]}))
 assert.throws(()=>reduce(a,r,{type:'edit',order:['reloj','reloj']}))
})
test('N12 theme, period, accents and multiple POIs',()=>{
 assert.equal(search(c,'jardin')[0].id,'jardin')
 assert.ok(search(c,'','Leyendas').some(x=>x.id==='reloj'))
 assert.equal(filterPieces(c,'','Historia','Siglo XVIII')[0].id,'papel')
 assert.equal(search(c,'imposible').length,0)
})
test('N13 dangling links, classification, geography',()=>{
 for(const change of [d=>d.destinations[0].parentId='ribera',d=>d.contexts[0].kind='history',d=>d.contexts[0].topic='Leyendas',d=>d.contexts[0].sourceIds=['ghost'],d=>d.collections[0].placeIds=['wrong']]){
  const d=structuredClone(c);change(d);assert.throws(()=>catalog(d,'puertas'))
 }
})
