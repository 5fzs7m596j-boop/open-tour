'use strict'
const $=id=>document.getElementById(id),C=/*CONF*/{}
const el=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text??''},props)
const api=async(method,data)=>{const r=await fetch('../api/moderar',{method,headers:{Authorization:'Bearer '+$('key').value,'Content-Type':'application/json'},body:data&&JSON.stringify(data)}),j=await r.json().catch(()=>({error:'Sin respuesta del buzón'}));if(!r.ok)throw Error(j.error||r.status);return j}
const act=(box,data)=>async()=>{try{await api('POST',data());box.remove()}catch(e){alert(e.message)}}
function story(x){
 const box=el('article'),city=el('select'),place=el('select'),f={}
 for(const c of Object.keys(C.cities))city.append(el('option',c,{value:c,selected:c===x.ciudad}))
 const fill=()=>{place.innerHTML='';place.append(el('option','Elige lugar',{value:''}));for(const [id,n] of C.cities[city.value]||[])place.append(el('option',n,{value:id,selected:id===x.lugar}))};fill();city.onchange=fill
 box.append(el('small',`${x.fecha} · ${x.idioma} (${x.idiomaEscrito}) · ${x.donde||''}`),city,place)
 for(const [k,rows] of [['titulo',1],['texto',6],['fuente',1],['firma',1]]){f[k]=el('textarea','',{value:x[k]||'',rows,dir:'auto'});box.append(el('label',k),f[k])}
 if(/^https:/.test(x.fuente||''))box.append(el('a','Abrir la fuente',{href:x.fuente,target:'_blank',rel:'noreferrer noopener'}))
 const yes=el('button','Publicar'),no=el('button','Descartar',{className:'no'})
 yes.onclick=act(box,()=>({id:x.id,accion:'aceptar',ciudad:city.value,lugar:place.value,cambios:Object.fromEntries(Object.entries(f).map(([k,a])=>[k,a.value]))}))
 no.onclick=()=>confirm('¿Descartar esta aportación? No se puede recuperar.')&&act(box,()=>({id:x.id,accion:'rechazar'}))()
 box.append(yes,no);return box
}
function translation(x){
 const box=el('article'),d=el('details');d.append(el('summary',`${x.ciudad} en ${x.idiomaEscrito||x.idioma}: ${Object.keys(x.textos).length} textos. ${x.firma||'Sin firma'}`))
 for(const [k,v] of Object.entries(x.textos))d.append(el('small',k),el('p',v,{dir:'auto',lang:x.idioma}))
 const yes=el('button','Aceptar'),no=el('button','Descartar',{className:'no'});yes.onclick=act(box,()=>({id:x.id,accion:'aceptar'}));no.onclick=()=>confirm('¿Descartar esta traducción? No se puede recuperar.')&&act(box,()=>({id:x.id,accion:'rechazar'}))();box.append(d,yes,no);return box
}
$('open').onclick=async()=>{
 try{const d=await api('GET');sessionStorage.setItem('ot-mod',$('key').value);$('list').innerHTML='';for(const x of d.pendientes)$('list').append(x.tipo==='traduccion'?translation(x):story(x));$('status').textContent=`${d.pendientes.length} por revisar. ${d.traducciones.length} traducciones aceptadas a la espera de entrar en el repositorio.`}catch(e){$('status').textContent=e.message}
}
$('key').value=sessionStorage.getItem('ot-mod')||''
