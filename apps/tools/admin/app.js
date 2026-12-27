const $=id=>document.getElementById(id)
const api=async(path,opt={})=>{const r=await fetch(path,{...opt,headers:{Authorization:'Bearer '+$('token').value,'Content-Type':'application/json',...(opt.headers||{})}});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||r.status);return j}
$('open').onclick=async()=>{
  try{
    sessionStorage.setItem('ot-admin',$('token').value)
    const {cities}=await api('/api/v1/admin/cities')
    $('app').innerHTML=cities.map(c=>'<article><strong>'+c.name+'</strong> · '+c.status+' · rev '+c.revision+' <button data-city="'+c.id+'">Editar</button></article>').join('')
    $('status').textContent=cities.length+' ciudades'
  }catch(e){$('status').textContent=e.message}
}
$('app').onclick=async e=>{
  const id=e.target.dataset.city; if(!id)return
  const data=await api('/api/v1/admin/cities/'+id)
  const c=data.catalog
  $('app').innerHTML='<p><button id="back">← Ciudades</button></p><h2>'+c.meta.key+'</h2>'+
    '<h3>Lugares</h3>'+c.places.map(p=>'<article><b>'+p.name+'</b><textarea data-poi="'+c.meta.key+':'+p.id+'">'+p.name+'</textarea><button data-savepoi="'+c.meta.key+':'+p.id+'">Guardar</button> <button data-pub="pois/'+c.meta.key+':'+p.id+'">Publicar</button> <button data-arch="pois/'+c.meta.key+':'+p.id+'">Archivar</button></article>').join('')+
    '<h3>Tours</h3>'+c.collections.map(t=>'<article><b>'+t.title+'</b><textarea data-tour="'+c.meta.key+':'+t.id+'">'+t.title+'</textarea><button data-savetour="'+c.meta.key+':'+t.id+'">Guardar</button> <button data-pub="tours/'+c.meta.key+':'+t.id+'">Publicar</button></article>').join('')+
    '<h3>Relatos</h3>'+c.contexts.map(s=>'<article><b>'+s.title+'</b><textarea data-story="'+c.meta.key+':'+s.id+'">'+s.short+'</textarea><button data-savestory="'+c.meta.key+':'+s.id+'">Guardar</button> <button data-pub="stories/'+c.meta.key+':'+s.id+'">Publicar</button></article>').join('')+
    '<h3>Historial</h3><button id="hist">Ver cambios</button><div id="changes"></div>'
  $('back').onclick=()=>$('open').click()
  $('hist').onclick=async()=>{const h=await api('/api/v1/admin/changes');$('changes').innerHTML=(h.changes||[]).map(x=>'<p>'+x.id+' · '+x.action+' · '+x.entity_type+' '+x.entity_id+'</p>').join('')}
}
$('app').addEventListener('click',async e=>{
  try{
    if(e.target.dataset.savepoi){const id=e.target.dataset.savepoi;await api('/api/v1/admin/pois/'+id,{method:'PUT',body:JSON.stringify({name:document.querySelector('[data-poi="'+id+'"]').value})});$('status').textContent='Lugar guardado'}
    if(e.target.dataset.savetour){const id=e.target.dataset.savetour;await api('/api/v1/admin/tours/'+id,{method:'PUT',body:JSON.stringify({title:document.querySelector('[data-tour="'+id+'"]').value})});$('status').textContent='Tour guardado'}
    if(e.target.dataset.savestory){const id=e.target.dataset.savestory;await api('/api/v1/admin/stories/'+id,{method:'PUT',body:JSON.stringify({short:document.querySelector('[data-story="'+id+'"]').value})});$('status').textContent='Relato guardado'}
    if(e.target.dataset.pub){await api('/api/v1/admin/'+e.target.dataset.pub+'/publish',{method:'POST',body:'{}'});$('status').textContent='Publicado'}
    if(e.target.dataset.arch){await api('/api/v1/admin/'+e.target.dataset.arch+'/archive',{method:'POST',body:'{}'});$('status').textContent='Archivado'}
  }catch(err){$('status').textContent=err.message}
})
$('token').value=sessionStorage.getItem('ot-admin')||''
