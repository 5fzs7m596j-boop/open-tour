import {t,LANG,setI18n} from '../../../packages/core/i18n.mjs'
const $=id=>document.getElementById(id)
async function loadWords(){
  if(LANG==='es')return
  try{setI18n({dict:(await (await fetch('/api/v1/i18n?locale='+LANG)).json()).strings})}catch{}
}
const ready=loadWords()
const say=key=>{$('status').textContent=t(key)}
const storageWarning=()=>{$('storage').textContent=t('No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.')}
const fallback=new Map()
let active=null
function reset(){
  active=null
  $('list').replaceChildren()
  $('ok').checked=false
  $('go').disabled=true
  $('storage').textContent=''
  say('')
}
$('pack').onchange=reset
$('lang').oninput=reset

// Keep each phrase separate. A corrected source must never inherit an old translation.
function row(batch,key,es){
  const slot='ot-trad:v1:'+JSON.stringify([batch.city,batch.lang,key,es])
  const text=document.createElement('p'),area=document.createElement('textarea')
  text.textContent=es;area.dataset.key=key;area.rows=2
  area.lang=batch.lang;area.dir='auto';area.maxLength=2500
  area.setAttribute('aria-label',es)
  if(fallback.has(slot)){area.value=fallback.get(slot);storageWarning()}
  else try{area.value=localStorage.getItem(slot)??''}catch{storageWarning()}
  area.oninput=()=>{
    try{
      if(area.value)localStorage.setItem(slot,area.value)
      else localStorage.removeItem(slot)
      fallback.delete(slot)
    }catch{fallback.set(slot,area.value);storageWarning()}
  }
  batch.fields.push({slot,key,area})
  return [text,area]
}

$('start').onclick=async()=>{
  reset()
  const batch={city:$('pack').value,fields:[]}
  active=batch
  await ready
  if(active!==batch)return
  try{batch.lang=Intl.getCanonicalLocales($('lang').value.trim())[0]}catch{}
  if(!batch.lang||batch.lang==='und')return say('Escribe en qué idioma está.')
  say('Cargando…')
  const {city}=batch
  let rows=[['city.help','Elige un paseo']]
  if(city!=='interfaz')try{
    const r=await fetch('/api/v1/cities/'+city)
    if(!r.ok)throw Error(r.status)
    const cat=await r.json()
    rows=[['city.name',cat.destinations.find(d=>d.id===city).name],...cat.places.map(p=>['place.'+p.id+'.name',p.name]),...cat.contexts.map(s=>['story.'+s.id+'.title',s.title])]
  }catch{if(active===batch)say('Comprueba la conexión y vuelve a intentarlo.');return}
  if(active!==batch)return
  say('')
  $('list').replaceChildren(...rows.flatMap(([key,es])=>row(batch,key,es)))
  $('go').disabled=false
}
$('go').onclick=async()=>{
  if(!active||$('go').disabled)return
  if(!$('ok').checked)return say('Falta marcar la casilla.')
  const {city,lang,fields}=active
  const filled=fields.filter(f=>f.area.value.trim())
  if(!filled.length)return say('Todavía no has traducido nada.')
  const textos=Object.fromEntries(filled.map(f=>[f.key,f.area.value.trim()]))
  const controls=[$('go'),$('ok'),$('pack'),$('lang'),$('start'),...fields.map(f=>f.area)]
  controls.forEach(el=>el.disabled=true)
  say('Enviando…')
  try{
    const r=await fetch('/api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo:'traduccion',ciudad:city,idioma:lang,idiomaEscrito:lang,firma:'',textos,acepta:true,web:''})})
    if(!r.ok||!(await r.json()).ok)return say('No se pudo enviar')
    $('ok').checked=false
    say('Gracias. Lo leeremos.')
    for(const {slot,area} of filled){
      fallback.delete(slot)
      // Another tab may already have written a new draft.
      try{if(localStorage.getItem(slot)===area.value)localStorage.removeItem(slot)}catch{storageWarning()}
      area.value=''
    }
  }catch{say('No se pudo enviar')}
  finally{controls.forEach(el=>el.disabled=false)}
}
