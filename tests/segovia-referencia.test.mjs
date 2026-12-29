import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {segoviaReference,streetGuide} from '../apps/walk/segovia.mjs'

const read=path=>JSON.parse(readFileSync(path,'utf8'))
const base='content/pilots/segovia/es-ES/'
const {places}=read(base+'places.json')
const {collections}=read(base+'routes.json')
const full=read('scripts/segovia-track.json')
const water=read('scripts/segovia-agua.json')
const paths={full:full.lonLat,water:water.lonLat,postigo:full.stops.postigo.point}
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
function firstControls(){
  const app=readFileSync('apps/walk/app.mjs','utf8')
  const ctx=vm.createContext({LANG:'es',t:key=>key,nameOf:id=>id,btn:(op,label,id)=>({op,label,id})})
  vm.runInContext(app.slice(app.indexOf('function walkControls('),app.indexOf('function render(')),ctx)
  return {ctx,panel:app.slice(app.indexOf('function render('))}
}
test('El primer paso del Azoguejo precede a la navegación en los tres paseos y seis idiomas',()=>{
  const {ctx,panel}=firstControls()
  for(const id of ['agua','huellas','paseo-alcazar']){
    const w=model(id)
    const ref=segoviaReference(meta,w,w.preset,paths)
    const hints=new Set(),labels=new Set()
    for(const lang of ['es','fr','de','it','en','pt']){
      ctx.LANG=lang
      const {hint,visit,preview}=ctx.walkControls(w.preset,'azoguejo','postigo',true,ref,'visitor')
      assert.match(hint,/Santa Columba/)
      assert.match(hint,/Postigo del Consuelo/)
      assert.equal(visit.op,'visit')
      assert.equal(visit.id,'azoguejo')
      assert.match(visit.label,/Postigo/)
      assert.equal(preview.op,'select')
      assert.equal(preview.id,'postigo')
      hints.add(hint)
      labels.add(visit.label)
    }
    assert.equal(hints.size,6)
    assert.equal(labels.size,6)
  }
  assert.match(panel,/controls\.hint.*visitAction[\s\S]*wayTo\(id\)[\s\S]*controls\.hint\?'':visitAction/)
})

test('El primer paso del Azoguejo respeta las pendientes, las vistas previas y los planes personales',()=>{
  const {ctx}=firstControls()
  const w=model('agua'),ref=segoviaReference(meta,w,w.preset,paths)
  for(const args of [
    ['azoguejo','postigo',false,ref,'visitor'],['azoguejo','mayor',true,ref,'visitor'],
    ['postigo','mayor',true,ref,'visitor'],['azoguejo','postigo',true,null,'visitor'],
    ['azoguejo','postigo',true,ref,'personal']
  ]){
    const {hint,visit}=ctx.walkControls(w.preset,...args)
    assert.ok(!hint)
    assert.equal(visit.op,args[2]?'visit':'restore')
    assert.doesNotMatch(visit.label,/Postigo/)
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
test('Los seis lectores llevan los dos trazados en la copia local',()=>{
  for(const prefix of ['','fr/','de/','it/','en/','pt/']){
    const html=readFileSync('public/'+prefix+'index.html','utf8')
    for(const line of [paths.full,paths.water])assert.ok(html.includes(JSON.stringify(line)))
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
