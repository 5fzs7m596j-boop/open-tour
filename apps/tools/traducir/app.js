import {t,LANG,setI18n} from '../../../packages/core/i18n.mjs'
const $=id=>document.getElementById(id)
async function loadWords(){
  if(LANG==='es')return
  try{setI18n({dict:(await (await fetch('/api/v1/i18n?locale='+LANG)).json()).strings})}catch{}
}
const ready=loadWords()
$('start').onclick=async()=>{
  const city=$('pack').value
  const cat=city==='interfaz'?null:await (await fetch('/api/v1/cities/'+city)).json()
  const rows=city==='interfaz'?[['city.help','Elige un paseo']]:[['city.name',cat.destinations.find(d=>d.id===city).name],...cat.places.map(p=>['place.'+p.id+'.name',p.name]),...cat.contexts.map(s=>['story.'+s.id+'.title',s.title])]
  $('list').replaceChildren(...rows.flatMap(([k,es])=>{
    const text=document.createElement('p'),area=document.createElement('textarea')
    text.textContent=es;area.dataset.key=k;area.rows=2
    return [text,area]
  }))
}
$('go').onclick=async()=>{
  await ready
  if(!$('ok').checked){$('status').textContent=t('Falta marcar la casilla.');return}
  const textos={}; for(const a of document.querySelectorAll('textarea[data-key]')) if(a.value.trim()) textos[a.dataset.key]=a.value.trim()
  const r=await fetch('/api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo:'traduccion',ciudad:$('pack').value,idioma:$('lang').value,idiomaEscrito:$('lang').value,firma:'',textos,acepta:true,web:''})})
  $('status').textContent=r.ok?t('Gracias. Lo leeremos.'):t('No se pudo enviar')
}
