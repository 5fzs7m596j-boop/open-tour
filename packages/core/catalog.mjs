export function catalog(c,presetId){
  const index=rows=>{
    const result=new Map(rows.map(o=>[o.id,o]))
    if(!rows.length||result.size!==rows.length)throw Error('Identidad ambigua')
    return result
  }
  if(c.schemaVersion!=='2.0')throw Error('Versión no compatible')
  const dest=index(c.destinations),places=index(c.places),stories=index(c.contexts),routes=index(c.collections),sources=index(c.sources)
  function check(ids,set){if(!ids.every(k=>set.has(k))||ids.length!==new Set(ids).size)throw Error('Relación inválida')}
  for(const d of c.destinations){
    const seen=new Set([d.id])
    let parent=d.parentId
    while(parent){if(seen.has(parent)||!dest.has(parent))throw Error('Geografía inválida');seen.add(parent);parent=dest.get(parent).parentId}
  }
  for(const a of [...c.collections,...c.places,...c.contexts])check(a.destinationIds,dest)
  for(const r of c.collections)check(r.placeIds,places)
  for(const p of c.places)if(p.access&&!sources.has(p.access.sourceId))throw Error('Aviso de acceso sin fuente')
  for(const x of c.contexts){
    check(x.placeIds,places);check(x.collectionIds,routes);check(x.sourceIds,sources)
    if((x.topic==='Leyendas'&&x.kind!=='legend')||x.kind==='history'&&!x.verifiedOn)throw Error('Clasificación sin verificar')
  }
  const stops={}
  for(const p of c.places){
    const story=stories.get(p.primaryContextId)
    if(!story?.placeIds.includes(p.id))throw Error('Pieza principal ausente')
    stops[p.id]={id:p.id,place:p,story,dwellMin:p.dwellMin}
  }
  const legs=new Map()
  for(const l of c.legs||[]){
    const key=l.from+'>'+l.to
    if(l.from===l.to||!places.has(l.from)||!places.has(l.to)||legs.has(key))throw Error('Tramo inválido')
    legs.set(key,l)
  }
  const route=routes.get(presetId)
  if(!route?.placeIds.length)throw Error('Ruta ausente')
  return {route,stops,legs,ids:[...places.keys()],preset:route.placeIds,key:['ot2',c.meta?.namespace||'catalog',route.id,c.locale,c.revision].join(':')}
}
export function filterPieces(c,q='',topic='',period=''){
  const plain=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  return c.contexts.filter(x=>(!topic||x.topic===topic)&&(!period||x.period===period)&&plain(x.title+' '+x.short).includes(plain(q.trim())))
}
export function search(c,q='',topic='',period=''){
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const matches=filterPieces(c,'',topic,period)
  const want=norm(q.trim()),byPlace=new Map()
  for(const x of matches){
    const text=want&&norm(x.title+' '+x.short)
    for(const id of x.placeIds)byPlace.has(id)?byPlace.get(id).push(text):byPlace.set(id,[text])
  }
  return c.places.filter(p=>{
    const texts=byPlace.get(p.id)
    if(!texts)return false
    const name=want&&norm(p.name)
    return !want||texts.some(t=>(name+' '+t).includes(want))
  })
}

// A leg is directed and only valid for that exact pair. Never infer the way back or a shortcut.
export function legBetween(w,from,to){return w.legs?.get(from+'>'+to)||null}
export function walkingMinutes(c,order){
  let total=0
  for(let i=1;i<order.length;i++){
    const leg=(c.legs||[]).find(l=>l.from===order[i-1]&&l.to===order[i])
    if(!leg)return null
    total+=leg.minutes
  }
  return total
}
