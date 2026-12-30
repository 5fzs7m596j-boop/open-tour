import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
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

test('Antes de empezar, el tiempo de ida incluye las paradas y coincide con la guía a 3 km/h',async()=>{
  const {segoviaPreview}=await import('../apps/walk/segovia.mjs')
  const {estimate}=await import('../segovia/tiempo.js')
  const guide=readFileSync('segovia/index.html','utf8')
  for(const {id} of collections){
    const w=model(id)
    const card=guide.split('href="#'+id+'" data-stops="')[1].split('</a>')[0]
    const meters=Number(card.match(/data-meters="(\d+)"/)[1])
    const minutes=estimate(meters,parseInt(card),3)
    const labels=new Set()
    for(const lang of ['es','fr','de','it','en','pt']){
      const info=segoviaPreview(meta,w,lang,paths)
      assert.equal(info.meters,meters)
      assert.equal(info.minutes,minutes)
      assert.match(info.stairs,/Postigo/)
      assert.match(info.pace,/3 km\/h/)
      labels.add(info.more)
    }
    assert.equal(labels.size,6)
    assert.equal(segoviaPreview({key:'madrid'},w,'es',paths),null)
    assert.equal(segoviaPreview(meta,{...w,preset:w.preset.slice(1)},'es',paths),null)
    assert.equal(segoviaPreview(meta,{...w,legs:new Map([['a>b',{}]])},'es',paths),null)
  }
})

test('El plano incluido deja leer al empezar y conserva la pregunta para paseos sin plano',()=>{
  const app=readFileSync('apps/walk/app.mjs','utf8')
  const line=app.split('\n').find(s=>s.includes("asked=true;$('base').click()"))
  assert.ok(line)
  for(const sketch of [null,{id:'agua'}]){
    const ctx={op:'begin',pub:true,asked:false,streets:false,storage:{},location:{},
      walkingReference:()=>sketch,readStreets:()=>'',streetsAllowed:()=>true,$:()=>({click(){ctx.clicked=true}})}
    vm.runInNewContext(line,ctx)
    assert.equal(!!ctx.clicked,!sketch)
  }
})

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
      if(id==='paseo-alcazar')assert.match(html,/Marqués del Arco → Plaza de la Merced → Daoíz → Plazuela de Juan Guas/)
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
      if(last==='alcazar')assert.match(html,/Juan Guas[^<]+Daoíz[^<]+Merced[^<]+Marqués del Arco/)
      assert.equal(html.includes('Juan Bravo'),last!=='postigo')
      assert.equal(html.includes('Santa Columba'),last==='postigo')
      assert.doesNotMatch(html,/undefined|NaN|https?:|<button|<script/)
      labels.add(html.match(/<summary>(.+?)<\/summary>/)[1])
    }
    assert.equal(labels.size,6)
  }
  assert.equal(places.find(p=>p.id==='alcazar').point[0],-4.1325)
})

test('las referencias del plano llevan al escudo, al libro, al patio y al frontón',()=>{
  assert.match(full.stops.picos.source,/PATIOS.*\.pdf#page=3$/)
  assert.match(full.stops['san-martin'].source,/segovia_SEGOVIA_II\.pdf#page=49$/)
  assert.match(full.stops.corpus.source,/sefarad\.revistas\.csic\.es\/.*\/655\/758\/0#page=15$/)
  assert.match(full.stops.alcazar.source,/casa-de-la-quimica.*\.pdf#page=69$/)
})

test('las pistas descargables distinguen el patio del Corpus y el edificio de las taquillas',()=>{
  for(const [lang,yard,tickets] of [
    ['es','patio','taquillas'],['en','courtyard','ticket office'],['fr','cour','guichets']
  ]){
    assert.ok(full.stops.corpus[lang].includes(yard))
    const clue=full.stops.alcazar[lang]
    assert.ok(clue.includes('Casa de la Química')&&clue.includes(tickets))
    assert.doesNotMatch(clue,/frente a|opposite|face aux/i)
  }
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

test('las guías avisan del acceso con perro y de la consigna antes de elegir el paseo largo',()=>{
  const locker='https://segoviagoodlockers.com/condiciones-generales-de-uso/'
  for(const [dir,guideDog,storage] of [['','perros guía','consigna'],['en/','guide dogs','luggage'],['fr/','chiens guides','consigne']]){
    const page=readFileSync(dir+'segovia/index.html','utf8')
    const walk=page.split('<article id="paseo-alcazar">')[1].split('</article>')[0]
    assert.match(walk,/href="#jardines"/)
    const gate=page.split('id="jardines"')[1].split('</section>')[0]
    for(const text of ['https://www.alcazardesegovia.com/',guideDog,'Juan Guas','Daoíz','08:00','22:00',storage,locker,'San Francisco','href="#volver"']){
      assert.ok(gate.includes(text),dir+' '+text)
    }
    assert.equal((page.match(/id="jardines"/g)||[]).length,1)
  }
})

test('el aviso del Alcázar se puede leer al salir de la Catedral, también sin conexión',()=>{
  const words={es:'perros guía',en:'guide dogs',fr:'chiens guides',de:'Blindenführhunde',it:'cani guida',pt:'cães-guia'}
  for(const route of ['paseo-alcazar','huellas','agua']){
    const w=model(route),ref=segoviaReference(meta,w,w.preset,paths)
    for(const [lang,exception] of Object.entries(words)){
      for(const stop of w.preset){
        const html=streetGuide(ref,lang,stop)
        const show=route==='paseo-alcazar'&&['catedral','alcazar'].includes(stop)
        assert.equal(html.includes(exception),show,lang+' '+stop)
        if(show){
          assert.match(html,/class="access"[^>]*>[^<]+Juan Guas[^<]+Daoíz/)
          assert.ok(html.includes('https://www.alcazardesegovia.com/'))
          assert.ok(html.indexOf(exception)<html.indexOf('<details'))
        }
      }
    }
  }
  assert.ok(readFileSync('apps/walk/app.mjs','utf8').includes('streetGuide(ref,LANG,id)'))
})

test('la pista exterior de la torre pide buscar el cambio de forma',()=>{
  assert.match(full.stops.catedral.es,/cuadrada/)
  assert.match(full.stops.catedral.en,/square/)
  assert.match(full.stops.catedral.fr,/carrée/)
})
