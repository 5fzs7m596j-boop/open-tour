const $=id=>document.getElementById(id)
const el=(tag,text='')=>{const node=document.createElement(tag);node.textContent=text;return node}
const say=text=>{$('status').textContent=text}
const run=async action=>{try{await action()}catch(e){say(e.message)}}
const button=(text,action)=>{const node=el('button',text);node.onclick=()=>run(action);return node}
const api=async(path,opt={})=>{const r=await fetch(path,{...opt,headers:{Authorization:'Bearer '+$('token').value,'Content-Type':'application/json',...(opt.headers||{})}});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||r.status);return j}
const send=async(method,kind,id,action,body,done)=>{await api('/api/v1/admin/'+kind+'/'+encodeURIComponent(id)+action,{method,body:JSON.stringify(body)});say(done)}

function editor(kind,id,title,value,field,saved,archivable){
  const box=el('article'),area=el('textarea')
  area.value=value??''
  box.append(el('b',title),area,
    button('Guardar',()=>send('PUT',kind,id,'',{[field]:area.value},saved)),
    button('Publicar',()=>send('POST',kind,id,'/publish',{},'Publicado')))
  if(archivable)box.append(button('Archivar',()=>send('POST',kind,id,'/archive',{},'Archivado')))
  return box
}

async function showCities(){
  const {cities}=await api('/api/v1/admin/cities')
  $('app').replaceChildren(button('Lista de espera',showWaitlist),button('Valoraciones',showRatings),...cities.map(c=>{
    const box=el('article')
    box.append(el('strong',c.name),el('span',' · '+c.status+' · rev '+c.revision+' '),button('Editar',()=>showCity(c.id)))
    return box
  }))
  say(cities.length+' ciudades')
}

async function showCity(city){
  const {catalog:c}=await api('/api/v1/admin/cities/'+encodeURIComponent(city))
  const id=item=>c.meta.key+':'+item.id
  const changes=el('div')
  const history=async()=>{
    const h=await api('/api/v1/admin/changes')
    changes.replaceChildren(...(h.changes||[]).map(x=>el('p',x.id+' · '+x.action+' · '+x.entity_type+' '+x.entity_id)))
  }
  $('app').replaceChildren(
    button('← Ciudades',showCities),el('h2',c.meta.key),
    el('h3','Lugares'),...c.places.map(p=>editor('pois',id(p),p.name,p.name,'name','Lugar guardado',true)),
    el('h3','Tours'),...c.collections.map(t=>editor('tours',id(t),t.title,t.title,'title','Tour guardado')),
    el('h3','Relatos'),...c.contexts.map(s=>editor('stories',id(s),s.title,s.short,'short','Relato guardado')),
    el('h3','Historial'),button('Ver cambios',history),changes)
}

async function showRatings(){
  const {ratings}=await api('/api/v1/admin/feedback')
  $('app').replaceChildren(button('← Ciudades',showCities),el('h2','¿Harías otro paseo así?'),
    el('p','Últimos 30 días (UTC). Respuestas voluntarias. Las marcas de la guía no verifican visitas físicas ni personas únicas.'),
    ...ratings.map(r=>{
      const row=el('article')
      row.append(el('strong',r.tour+' · '+r.locale),el('p',r.completion==='all'?'Todas las paradas marcadas como vistas':'Con paradas omitidas'),
        el('p','Sí '+r.yes+' · Quizá '+r.maybe+' · No '+r.no))
      return row
    }))
  say(ratings.length?'Valoraciones por paseo e idioma':'Todavía no hay valoraciones')
}

async function showWaitlist(){
  const {requests}=await api('/api/v1/admin/waitlist')
  $('app').replaceChildren(button('← Ciudades',showCities),el('h2','Lista de espera'),
    ...requests.map(r=>el('p',r.createdAt+' · '+(r.email??'no se puede descifrar')+' · '+r.status)))
  say(requests.length+' solicitudes')
}

$('open').onclick=()=>run(async()=>{
  sessionStorage.setItem('ot-admin',$('token').value)
  await showCities()
})
$('token').value=sessionStorage.getItem('ot-admin')||''
