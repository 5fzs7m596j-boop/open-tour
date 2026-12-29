const $=id=>document.getElementById(id)
async function api(method,data){
  const r=await fetch('/api/moderar',{method,headers:{Authorization:'Bearer '+$('key').value,'Content-Type':'application/json'},body:data&&JSON.stringify(data)})
  const j=await r.json().catch(()=>null)
  if(!r.ok||!j||(method==='POST'&&!j.ok))throw Error(j?.error||'No se pudo confirmar la operación. Revisa el buzón antes de repetirla.')
  return j
}
// Contributions come from anyone: they only ever reach the page as text nodes.
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node}
const option=(id,name)=>Object.assign(el('option',name),{value:id})
const label=(name,field)=>{const node=el('label',name);node.append(field);return node}
const categories=new Map([['historia','Historia'],['correccion','Corrección'],['consejo','Consejo']])

// Each opening gets a fresh catalogue. Concurrent cards share reads, never the moderation key.
function catalogue(){
  const pending=new Map()
  return city=>{
    if(!pending.has(city)){
      const path='/api/v1/cities'+(city?'/'+encodeURIComponent(city):'')
      const task=fetch(path,{credentials:'omit'}).then(async r=>{
        if(!r.ok)throw Error()
        const data=await r.json(),rows=city?data.places:data.cities
        if(!Array.isArray(rows)||!rows.length)throw Error()
        return rows
      }).catch(e=>{pending.delete(city);throw e})
      pending.set(city,task)
    }
    return pending.get(city)
  }
}

function storyFields(box,x){
  const details=el('details'),fields={}
  details.append(el('summary','Corregir antes de publicar'))
  for(const [key,name,max] of [['titulo','Título',90],['texto','Texto',1500],['fuente','Fuente HTTPS',400],['firma','Firma pública',60]]){
    const field=el(key==='texto'?'textarea':'input')
    field.value=x[key]||'';field.dir='auto';field.maxLength=max
    fields[key]=field
    details.append(label(name,field))
  }
  box.append(details)
  return ()=>Object.fromEntries(Object.entries(fields)
    .filter(([key,field])=>field.value!==(x[key]||''))
    .map(([key,field])=>[key,field.value.trim()]))
}

async function review(x,load,done){
  const box=el('article'),translation=x.tipo==='traduccion'
  const kind=translation?'Traducción':categories.get(x.categoria)||'Historia'
  box.append(el('small',[kind,x.fecha,x.idiomaEscrito||x.idioma,x.ciudad,x.lugar,x.donde].filter(Boolean).join(' · ')))
  const title=el('h2',x.titulo||kind);title.dir='auto';box.append(title)
  if(translation){
    const phrases=el('details'),entries=Object.entries(x.textos||{})
    phrases.append(el('summary','Revisar traducción ('+entries.length+')'))
    for(const [key,text] of entries)phrases.append(el('small',key),el('p',text))
    box.append(phrases)
  }else{
    const text=el('p',x.texto);text.dir='auto';box.append(text)
    box.append(el('p',x.fuente?'Fuente · '+x.fuente:'Sin enlace. Comprueba el dato antes de publicarlo.'))
  }
  box.append(el('p',x.firma?'Firma · '+x.firma:'Sin firma'))
  const changes=translation?null:storyFields(box,x)
  const city=el('select'),place=el('select'),retry=el('button','Recargar destinos')
  const yes=el('button',translation?'Aceptar traducción':'Publicar'),no=el('button','Descartar')
  const status=el('p');status.setAttribute('role','status')
  no.className='secondary';retry.className='secondary';retry.hidden=true
  if(!translation){
    const destinations=el('div');destinations.className='targets'
    destinations.append(label('Ciudad',city),label('Parada',place))
    box.append(destinations,retry)
  }
  box.append(status,yes,no)
  $('list').append(box)
  let busy=false,version=0,places=[]
  const ready=()=>translation||places.some(row=>row.id===place.value)
  const update=()=>{yes.disabled=busy||!ready();no.disabled=busy}
  const decide=async accept=>{
    if(busy||(accept&&!ready()))return
    const data={id:x.id,accion:accept?'aceptar':'rechazar'}
    if(accept&&!translation){
      data.ciudad=city.value;data.lugar=place.value
      const edits=changes()
      if(Object.keys(edits).length)data.cambios=edits
    }
    busy=true;update();status.textContent='Guardando…'
    try{await api('POST',data);box.remove();done()}
    catch(e){status.textContent=e.message}
    finally{busy=false;update()}
  }
  yes.onclick=()=>decide(true)
  no.onclick=()=>decide(false)
  update()
  if(translation)return
  place.onchange=update
  async function fill(refresh=false){
    const turn=++version
    places=[];place.replaceChildren(option('','Elige la parada'));place.value='';place.disabled=true
    retry.hidden=true;status.textContent='';update()
    try{
      if(refresh){
        city.disabled=true
        const cities=await load('')
        if(turn!==version)return
        city.replaceChildren(option('','Elige la ciudad'),...cities.map(c=>option(c.id,c.name)))
        city.value=cities.some(c=>c.id===x.ciudad)?x.ciudad:''
        city.disabled=false
      }
      if(!city.value)return
      status.textContent='Cargando paradas…'
      const rows=await load(city.value)
      if(turn!==version)return
      places=rows;place.append(...rows.map(p=>option(p.id,p.name)))
      if(city.value===x.ciudad&&rows.some(p=>p.id===x.lugar))place.value=x.lugar
      place.disabled=false;status.textContent='';update()
    }catch{
      if(turn!==version)return
      status.textContent='No se pudieron cargar los destinos. Tu texto sigue aquí.'
      retry.hidden=false
    }
  }
  city.onchange=()=>fill()
  retry.onclick=()=>fill(city.disabled)
  await fill(true)
}

$('open').onclick=async()=>{
  $('open').disabled=true
  $('status').textContent='Abriendo el buzón…'
  try{
    const d=await api('GET')
    $('list').replaceChildren()
    const load=catalogue()
    let remaining=d.pendientes.length
    const show=()=>{$('status').textContent=remaining+' por revisar'}
    show()
    await Promise.all(d.pendientes.map(x=>review(x,load,()=>{remaining--;show()})))
  }catch(e){$('status').textContent=e.message}
  finally{$('open').disabled=false}
}
