// Pure state machine. Package data is schema-checked offline at build time.
export function prepare(pkg){
  const {route,places,stories,revision}=pkg
  const index=xs=>Object.fromEntries(xs.map(x=>[x.id,x]))
  const unique=xs=>Array.isArray(xs)&&xs.length&&new Set(xs.map(x=>x.id)).size===xs.length&&xs.every(x=>/^[a-z][a-z0-9-]*$/.test(x.id))
  if(pkg.schemaVersion!=='1.0'||![route.stops,places,stories].every(unique)||!Number.isInteger(revision.number))throw Error('Paquete inválido')
  const p=index(places),s=index(stories)
  const stops=route.stops.map(stop=>{
    const place=p[stop.placeId],story=s[stop.storyIds[0]]
    if(!place||!story||stop.storyIds.some(id=>!Object.hasOwn(s,id))||!Number.isFinite(stop.dwellMin)) throw Error('Falta una referencia')
    return {...stop,place,story}
  })
  if(route.events.some(e=>!Object.hasOwn(s,e.storyId)||(e.stopId&&!stops.some(x=>x.id===e.stopId))))throw Error('Hito sin referencia')
  return {key:['ot2',route.id,route.locale,revision.number].join(':'),route,stops:index(stops),ids:stops.map(x=>x.id),stories:s}
}
export function start(w){return {order:[...(w.preset||w.ids)],selected:(w.preset||w.ids)[0],visited:[],skipped:[]}}
export function validateState(w,s){
  if(!s||!w.ids.includes(s.selected)||Object.keys(s).sort().join()!= 'order,selected,skipped,visited')return false
  const ok=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>w.ids.includes(x))
  return ok(s.order)&&s.order.includes(s.selected)&&(w.preset||s.order.length===w.ids.length)&&ok(s.visited)&&ok(s.skipped)&&ok([...s.visited,...s.skipped])
}
export function progress(w,s){
  const pending=s.order.filter(x=>!s.visited.includes(x)&&!s.skipped.includes(x))
  const at=s.order.indexOf(s.selected)
  const next=[...s.order.slice(at+1),...s.order.slice(0,at)].find(x=>pending.includes(x))
  return {pending,next,minutes:pending.reduce((n,id)=>n+w.stops[id].dwellMin,0)}
}
export function reduce(w,s,action){
  const {type,id=s.selected,order}=action
  if(!s.order.includes(id))throw Error('Parada desconocida')
  if(type==='reset')return start(w)
  if(type==='select')return {...s,selected:id}
  if(type==='edit'&&w.preset){
    const result={...s,order:[...order],selected:order.includes(s.selected)?s.selected:order[0]}
    if(!validateState(w,result))throw Error('Plan inválido')
    return result
  }
  if(type==='order'){
    if(order.length!==s.order.length||order.some(x=>!s.order.includes(x)))throw Error('Orden inválido')
    if(!validateState(w,{...s,order}))throw Error('Orden inválido')
    return {...s,order:[...order]}
  }
  if(!['visit','skip','restore'].includes(type))throw Error('Acción desconocida')
  const result={...s,selected:id,visited:s.visited.filter(x=>x!==id),skipped:s.skipped.filter(x=>x!==id)}
  if(type!=='restore'){
    result[type==='visit'?'visited':'skipped'].push(id)
    result.selected=progress(w,result).next||id
  }
  return result
}
// Adapts a plan saved against an older catalogue. Never invents or reorders places.
export function reconcile(w,old){
  const lists=['order','visited','skipped']
  if(!old||typeof old!=='object'||!lists.every(k=>Array.isArray(old[k])))return null
  const keep=k=>[...new Set(old[k])].filter(id=>w.ids.includes(id))
  const order=keep('order'),visited=keep('visited'),skipped=keep('skipped').filter(id=>!visited.includes(id))
  if(!order.length)return null
  const state={order,selected:order.includes(old.selected)?old.selected:order[0],visited,skipped}
  if(!validateState(w,state))return null
  return {state,dropped:new Set(old.order.filter(id=>!w.ids.includes(id))).size,added:(w.preset||w.ids).filter(id=>!old.order.includes(id)).length}
}
