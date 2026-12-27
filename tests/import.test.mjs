import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog} from '../packages/core/catalog.mjs'
import {scopeWalk,needsProfile} from '../packages/core/access.mjs'
import {readPlan,planLimit,sweep,writeState,week} from '../packages/io/store.mjs'
const read=p=>JSON.parse(readFileSync('content/pilots/'+p+'.json','utf8')),meta=read('index').packages[0]
const pack=Object.assign({meta},...['places','routes','editorial'].map(x=>read('segovia/es-ES/'+x)),{revision:5})
const find=(ns,preset)=>ns===meta.namespace&&pack.collections.some(r=>r.id===preset)?scopeWalk(catalog(pack,preset),'demo-a'):null
const good=()=>({version:1,namespace:meta.namespace,revision:5,locale:'es-ES',preset:'agua',state:{order:['mayor','azoguejo'],selected:'azoguejo',visited:['mayor'],skipped:[]}})
const run=(edit,from=good())=>{edit(from);return readPlan(JSON.stringify(from),find)}
test('N31 An exported plan comes back identical',()=>{
 const r=run(()=>{});assert.deepEqual(r.state,good().state);assert.equal(r.w.route.id,'agua');assert.equal(r.dropped,0)
 assert.ok(needsProfile('import')&&needsProfile('bring'))
})
test('N32 Anything that is not exactly a plan is refused with a reason',()=>{
 const bad={
  'clave de más':d=>{d.gps=[1,2]},'falta clave':d=>{delete d.locale},'clave en el estado':d=>{d.state.gps=1},'estado nulo':d=>{d.state=null},'lista como estado':d=>{d.state=[]},
  'revisión texto':d=>{d.revision='5'},'revisión cero':d=>{d.revision=0},'revisión decimal':d=>{d.revision=4.5},
  'sin paradas':d=>{d.state.order=[]},'parada repetida':d=>{d.state.order=['mayor','mayor'];d.state.selected='mayor'},'parada inventada':d=>{d.state.order.push('nada')},
  'visita inventada':d=>{d.state.visited=['nada']},'visitada y omitida':d=>{d.state.skipped=['mayor']},'selección fuera':d=>{d.state.selected='postigo'},'selección objeto':d=>{d.state.selected={}},
  'identificador con HTML':d=>{d.state.order=['<img src=x>'];d.state.selected='<img src=x>'},'orden texto':d=>{d.state.order='mayor'},'demasiadas':d=>{d.state.order=Array.from({length:501},(_,i)=>'a'+i);d.state.selected='a0'},
  'tour heredado':d=>{d.preset='__proto__'},'idioma número':d=>{d.locale=1}}
 for(const [name,edit] of Object.entries(bad)){const r=run(edit);assert.match(r.error||'',/dañado/,name);assert.equal(r.state,undefined)}
 for(const text of ['','{','null','[]','5','"x"',JSON.stringify(good()).replace('{','{"__proto__":{},')])assert.match(readPlan(text,find).error,/dañado/,text)
 assert.match(readPlan(null,find).error,/grande/);assert.match(readPlan(JSON.stringify(good())+' '.repeat(planLimit),find).error,/grande/)
 assert.match(run(d=>{d.version=2}).error,/versión/)
 assert.match(run(d=>{d.namespace='otro'}).error,/destino/);assert.match(run(d=>{d.preset='otro'}).error,/destino/)
 assert.match(run(d=>{d.revision=6}).error,/más nueva/)
})
test('N33 A plan from an older edition is adapted and says what was lost',()=>{
 const r=run(d=>{d.revision=4;d.state.order.push('retirado')});assert.deepEqual(r.state,good().state);assert.equal(r.dropped,1)
 assert.match(run(d=>{d.revision=4;d.state={order:['x'],selected:'x',visited:[],skipped:[]}}).error,/Ninguno/)
})
test('N34 Expired copies leave the disk, live and foreign keys stay',()=>{
 const m=new Map(),s=()=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})
 const w=find(meta.namespace,'agua'),other=find(meta.namespace,'huellas')
 writeState(w,good().state,s,0,true);writeState(other,{order:['postigo'],selected:'postigo',visited:[],skipped:[]},s,100,true);m.set('ajena','{"expires":1}');m.set('ot31:rota','{')
 assert.deepEqual([...sweep(s,week)],[w.key]);assert.deepEqual([...m.keys()],[other.key,'ajena','ot31:rota']);assert.equal(sweep(()=>{throw Error()},1).size,0)
})
