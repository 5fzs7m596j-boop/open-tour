import {start,validateState,reconcile} from '../core/walk.mjs'
export const week=7*86400000
export function loadState(w,storage,now){
  const blank={state:start(w),saved:false}
  try{
    const raw=storage().getItem(w.key)
    if(!raw)return blank
    const row=JSON.parse(raw)
    if(!Number.isFinite(row.expires)||row.expires>now+week||!validateState(w,row.state))throw Error()
    if(row.expires<=now){storage().removeItem(w.key);return {...blank,warning:'El progreso guardado caducó.'}}
    return {state:row.state,saved:true}
  }catch{return {...blank,warning:'No se pudo leer el progreso. Seguimos en memoria.'}}
}
export function writeState(w,state,storage,now,save){
  try{
    if(save){
      if(!validateState(w,state))throw Error()
      storage().setItem(w.key,JSON.stringify({state,expires:now+week}))
    }else forget(w,storage())
    return true
  }catch{return false}
}
// Erasing a plan means every edition of it, or the reader would be offered it again.
function forget(w,db){
  const base=w.key.slice(0,w.key.lastIndexOf(':')+1)
  db.removeItem(w.key)
  for(const key of keysOf(db))if(key.startsWith(base)&&/^\d+$/.test(key.slice(base.length)))db.removeItem(key)
}
const keysOf=db=>Array.from({length:db.length},(_,i)=>db.key(i)).filter(Boolean)
// Seven days is a promise about the disk, not only about what is shown. Returns what was removed.
export function sweep(storage,now){
  const gone=new Set()
  try{
    const db=storage()
    for(const key of keysOf(db))if(key.startsWith('ot31:'))try{
      const {expires}=JSON.parse(db.getItem(key))
      if(Number.isFinite(expires)&&expires<=now){db.removeItem(key);gone.add(key)}
    }catch{}
  }catch{}
  return gone
}
// Most recent unexpired copy of the same plan from an older revision. Read only.
export function findOlder(w,storage,now){
  try{
    const db=storage(),cut=w.key.lastIndexOf(':')+1,base=w.key.slice(0,cut),current=Number(w.key.slice(cut))
    let best=null
    for(let i=0;i<db.length;i++){
      const key=db.key(i)
      if(!key?.startsWith(base)||!/^\d+$/.test(key.slice(cut)))continue
      const revision=Number(key.slice(cut))
      if(revision>=current||best&&revision<best.revision)continue
      try{
        const row=JSON.parse(db.getItem(key))
        if(!Number.isFinite(row.expires)||row.expires<=now||row.expires>now+week)continue
        const result=reconcile(w,row.state)
        if(result)best={key,revision,...result}
      }catch{}
    }
    return best
  }catch{return null}
}
// Anonymous progress for this tab only. Closing the tab forgets it.
export function loadVisit(w,session){
  try{
    const db=session(),s=JSON.parse(db.getItem('visita:'+w.key))
    if(s)return validateState(w,s)?s:null
    // Same tab, corrected edition: carry the visits over, but always walk the current preset.
    const cut=w.key.lastIndexOf(':')+1,base='visita:'+w.key.slice(0,cut),current=Number(w.key.slice(cut))
    let best=null,rev=-1
    for(let i=0;i<db.length;i++){
      const key=db.key(i),n=key?.startsWith(base)?Number(key.slice(base.length)):NaN
      if(!Number.isInteger(n)||n>=current||n<=rev)continue
      const old=reconcile(w,JSON.parse(db.getItem(key)))
      if(old){const fresh=start(w),order=fresh.order;rev=n
        best={order,selected:order.includes(old.state.selected)?old.state.selected:fresh.selected,visited:old.state.visited,skipped:old.state.skipped}}
    }
    return best
  }catch{return null}
}
export function writeVisit(w,state,session){
  try{if(!validateState(w,state))return false;session().setItem('visita:'+w.key,JSON.stringify(state));return true}catch{return false}
}
// Reads an exported plan. The file is untrusted: exact shape, known tour, known places, nothing else survives.
// find(namespace,preset) returns the reader's own model of that tour, or null.
export const planLimit=65536
export function readPlan(text,find){
  const no=error=>({error}),strange=no('Este archivo no es un plan de esta guía o está dañado.')
  if(typeof text!=='string'||text.length>planLimit)return no('El archivo es demasiado grande para ser un plan.')
  let d
  try{d=JSON.parse(text)}catch{return strange}
  const shape=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join()===keys
  const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(x)
  const ids=a=>Array.isArray(a)&&a.length<=500&&a.every(id)&&new Set(a).size===a.length
  if(!shape(d,'locale,namespace,preset,revision,state,version')||!shape(d.state,'order,selected,skipped,visited'))return strange
  if(d.version!==1)return no('El archivo es de una versión que esta guía no sabe leer.')
  const {order,selected,visited,skipped}=d.state
  if(typeof d.namespace!=='string'||typeof d.locale!=='string'||!id(d.preset)||!Number.isSafeInteger(d.revision)||d.revision<1)return strange
  if(!ids(order)||!ids(visited)||!ids(skipped)||!order.includes(selected)||visited.some(x=>skipped.includes(x)))return strange
  const w=find(d.namespace,d.preset)
  if(!w)return no('El plan es de un destino o de un tour que no está en esta guía.')
  const current=Number(w.key.slice(w.key.lastIndexOf(':')+1)),state={order,selected,visited,skipped}
  if(d.revision>current)return no('El plan es de una edición más nueva que esta guía. Ábrelo en la guía actualizada.')
  if(d.revision===current)return validateState(w,state)?{w,state,dropped:0}:strange
  const old=reconcile(w,state)
  return old?{w,state:old.state,dropped:old.dropped}:no('Ninguno de los lugares del plan sigue en esta guía.')
}
