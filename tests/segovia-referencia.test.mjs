import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {segoviaReference,streetGuide,returnGuide} from '../apps/walk/segovia.mjs'

const read=path=>JSON.parse(readFileSync(path,'utf8'))
const base='content/pilots/segovia/es-ES/'
const {places}=read(base+'places.json')
const {collections}=read(base+'routes.json')
const full=read('scripts/segovia-track.json')
const water=read('scripts/segovia-agua.json')
const back=read('scripts/segovia-return.json')
const indexes=Object.fromEntries(Object.entries(full.stops).map(([k,v])=>[k,v.point]))
const paths={full:full.lonLat,water:water.lonLat,postigo:indexes.postigo,indexes,back:back.lonLat,square:back.stops.mayor.point}
const meta={key:'segovia',fictional:false}
const model=id=>{
  const route=collections.find(r=>r.id===id)
  return {route,preset:route.placeIds,legs:new Map(),stops:Object.fromEntries(places.map(place=>[place.id,{place}]))}
}

test('El plano reproduce los recorridos originales y distingue la bifurcación del Postigo',()=>{
  const short=paths.full.slice(0,paths.postigo+1)
  assert.deepEqual(short,paths.water.slice(0,short.length))
  for(const [id,line,clue] of [['agua',paths.water,'Conde Gazzola'],['huellas',short,'Santa Columba'],['paseo-alcazar',paths.full,'Daoíz']]){
    const w=model(id)
    const ref=segoviaReference(meta,w,w.preset,paths)
    assert.deepEqual(ref.line,line)
    assert.equal(ref.rows.length,w.preset.length-1)
    const labels=new Set()
    for(const lang of ['es','fr','de','it','en','pt']){
      const html=streetGuide(ref,lang,'postigo')
      assert.ok(html.includes(clue)&&html.includes('Santa Columba'))
      assert.equal(html.includes('Juan Bravo'),id==='paseo-alcazar')
      assert.equal(html.includes('Conde Gazzola'),id==='agua')
      assert.doesNotMatch(html,/class="leg"|class="chosen"|undefined|<a |<button/)
      if(id==='agua')assert.ok(html.includes('Adolfo Suárez')&&html.includes('Domingo de Soto'))
      if(id==='paseo-alcazar')assert.ok(html.indexOf('Daoíz')<html.indexOf('Plaza de la Merced'))
      labels.add(html.match(/<summary>(.+?)<\/summary>/)[1])
    }
    assert.equal(labels.size,6)
    assert.equal(w.legs.size,0)
  }
})
test('El plano no inventa conexiones para rutas personalizadas, nuevas o con indicaciones verificadas',()=>{
  const w=model('agua')
  for(const city of [{key:'toledo'},{...meta,fictional:true}])assert.equal(segoviaReference(city,w,w.preset,paths),null)
  for(const order of [w.preset.slice(1),[...w.preset].reverse(),[...w.preset,'alcazar']]){
    assert.equal(segoviaReference(meta,w,order,paths),null)
    assert.equal(segoviaReference(meta,{...w,preset:order},w.preset,paths),null)
  }
  assert.equal(segoviaReference(meta,{...w,route:{...w.route,id:'nuevo'}},w.preset,paths),null)
  assert.equal(segoviaReference(meta,w,w.preset),null)
  w.legs.set('azoguejo>postigo',{})
  assert.equal(segoviaReference(meta,w,w.preset,paths),null)
  w.legs.clear()
  w.stops.mayor.place={point:[-4.1,40.95]}
  assert.equal(segoviaReference(meta,w,w.preset,paths),null)
})
test('Los seis lectores llevan la ida y la vuelta en la copia local',()=>{
  for(const prefix of ['','fr/','de/','it/','en/','pt/']){
    const html=readFileSync('public/'+prefix+'index.html','utf8')
    for(const line of [paths.full,paths.water,paths.back])assert.ok(html.includes(JSON.stringify(line)))
  }
})

test('El plano de la guía lleva a la copia local del lector y reproduce sus avisos reales',()=>{
  const texts=[
    ['','Textos y plano sin conexión','Calles del paseo sin GPS'],
    ['en/','Text and map saved offline','Streets along the walk · No GPS'],
    ['fr/','Textes et plan hors ligne','Les rues du parcours sans GPS']
  ]
  for(const [dir,confirmation,menu] of texts){
    const page=readFileSync(dir+'segovia/index.html','utf8')
    const block=page.split('id="sin-red"')[1]?.split('</aside>')[0]
    assert.ok(block,'Faltan instrucciones sin conexión en '+(dir||'es'))
    const href='https://freeselftour.webs-en-revision.workers.dev/'+dir+'?via=plano#/segovia/paseo-alcazar/azoguejo'
    assert.ok(block.includes('href="'+href+'"'))
    assert.ok(block.includes('✓ '+confirmation)&&block.includes(menu))
    const shell=readFileSync('public/'+dir+'index.html','utf8')
    assert.ok(shell.includes(confirmation)&&shell.includes(menu))
  }
})

test('el lector apunta a la calle del GPX y prepara la vuelta sin cambiar el monumento',()=>{
  for(const [id,last,minutes] of [['agua','mayor',15],['paseo-alcazar','alcazar',30],['huellas','postigo',5]]){
    const w=model(id)
    const original=structuredClone(w.stops)
    const ref=segoviaReference(meta,w,w.preset,paths)
    assert.deepEqual(Object.keys(ref.pins),w.preset)
    for(const k of w.preset)assert.deepEqual(ref.pins[k],full.lonLat[indexes[k]])
    assert.deepEqual(ref.pins[last],ref.line.at(-1))
    assert.deepEqual(w.stops,original)
    const route=id==='huellas'?[...ref.line].reverse():id==='agua'?back.lonLat.slice(paths.square):back.lonLat
    assert.deepEqual(ref.back,route)
    assert.deepEqual(ref.back.at(-1),ref.pins.azoguejo)
    const meters=route.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot((route[i][0]-x)*84190,(route[i][1]-y)*111050),0)
    assert.equal(Math.ceil(meters/50/5)*5,minutes)
    const labels=new Set()
    for(const lang of ['es','fr','de','it','en','pt']){
      const html=returnGuide(ref,lang)
      assert.ok(html.includes('Azoguejo')&&html.includes(minutes+' min'))
      assert.ok(html.includes('/img/segovia-centro.svg')&&html.includes('OpenStreetMap'))
      assert.equal(html.includes('Daoíz'),last==='alcazar')
      assert.equal(html.includes('Juan Bravo'),last!=='postigo')
      assert.equal(html.includes('Santa Columba'),last==='postigo')
      assert.doesNotMatch(html,/undefined|NaN|https?:|<button|<script/)
      labels.add(html.match(/<summary>(.+?)<\/summary>/)[1])
    }
    assert.equal(labels.size,6)
  }
  assert.equal(places.find(p=>p.id==='alcazar').point[0],-4.1325)
})

test('las tres guías ofrecen ida y regreso juntos y explican el acceso a los jardines',()=>{
  for(const dir of ['','en/','fr/']){
    const page=readFileSync(dir+'segovia/index.html','utf8')
    const block=page.split('<div class="tracks">')[1].split('</section>')[0]
    const files=[...block.matchAll(/href="([^"]+\.(?:gpx|kml))" download/g)].map(m=>m[1])
    assert.equal(new Set(files).size,4)
    for(const f of files)assert.ok(readFileSync(dir+'segovia/'+f).length>100)
    assert.ok(block.includes('Juan Guas')&&block.includes('Reina Victoria Eugenia'))
    const end=page.split('id="volver"')[1].split('</section>')[0]
    assert.ok(end.includes('id="return-time" datetime="PT30M"')&&end.includes('id="square-time" datetime="PT15M"'))
  }
})
