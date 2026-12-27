const $=id=>document.getElementById(id)
$('start').onclick=async()=>{
  const city=$('pack').value
  const cat=city==='interfaz'?null:await (await fetch('/api/v1/cities/'+city)).json()
  const rows=city==='interfaz'?[['city.help','Elige un paseo']]:[['city.name',cat.destinations.find(d=>d.id===city).name],...cat.places.map(p=>['place.'+p.id+'.name',p.name]),...cat.contexts.map(s=>['story.'+s.id+'.title',s.title])]
  $('list').innerHTML=rows.map(([k,es])=>'<p>'+es+'</p><textarea data-key="'+k+'" rows="2"></textarea>').join('')
}
$('go').onclick=async()=>{
  if(!$('ok').checked){$('status').textContent='Falta marcar la casilla.';return}
  const textos={}; for(const a of document.querySelectorAll('textarea[data-key]')) if(a.value.trim()) textos[a.dataset.key]=a.value.trim()
  const r=await fetch('/api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo:'traduccion',ciudad:$('pack').value,idioma:$('lang').value,idiomaEscrito:$('lang').value,firma:'',textos,acepta:true,web:''})})
  $('status').textContent=r.ok?'Gracias. Lo leeremos.':'No se pudo enviar'
}
