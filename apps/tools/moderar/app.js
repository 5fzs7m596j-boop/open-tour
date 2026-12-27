const $=id=>document.getElementById(id)
const api=async(method,data)=>{const r=await fetch('/api/moderar',{method,headers:{Authorization:'Bearer '+$('key').value,'Content-Type':'application/json'},body:data&&JSON.stringify(data)});const j=await r.json().catch(()=>({error:'Sin respuesta'}));if(!r.ok)throw Error(j.error||r.status);return j}
// Contributions come from anyone: they only ever reach the page as text nodes.
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node}
$('open').onclick=async()=>{
  try{
    sessionStorage.setItem('ot-mod',$('key').value)
    const d=await api('GET')
    $('list').replaceChildren()
    for(const x of d.pendientes){
      const box=document.createElement('article')
      box.append(el('p',x.fecha+' · '+(x.ciudad||'')+' · '+(x.lugar||x.donde||'')),el('h2',x.titulo||x.tipo),el('p',x.texto||''))
      const yes=el('button','Publicar')
      const no=el('button','Descartar')
      yes.onclick=async()=>{await api('POST',{id:x.id,accion:'aceptar',ciudad:x.ciudad,lugar:x.lugar});box.remove()}
      no.onclick=async()=>{await api('POST',{id:x.id,accion:'rechazar'});box.remove()}
      box.append(yes,no); $('list').append(box)
    }
    $('status').textContent=d.pendientes.length+' por revisar'
  }catch(e){$('status').textContent=e.message}
}
$('key').value=sessionStorage.getItem('ot-mod')||''
