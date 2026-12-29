// A visitor entering mid-walk can reach the last stop with earlier stops still open.
// Keep the reader at the destination until they choose to go back or finish.
function hasEarlierStops(s,pending){
 const i=s.order.indexOf(s.selected)
 return pending.length>0&&pending.every(id=>s.order.indexOf(id)<i)
}
function walkStep(w,s,change){
 const id=change.id??s.selected
 if(change.type==='finishHere'){
   const {pending}=progress(w,s)
   if(id!==s.selected||!hasEarlierStops(s,pending))return s
   return {...s,skipped:[...s.skipped,...pending]}
 }
 const result=reduce(w,s,change)
 if((change.type==='visit'||change.type==='skip')&&s.order.indexOf(result.selected)<s.order.indexOf(id)){
   return {...result,selected:id}
 }
 return result
}

function earlierStops(pending,id,review){
 const count=pending.length
 const labels={
   es:['¿Terminas aquí?','Terminar y omitir 1 parada','Terminar y omitir '+count+' paradas'],
   en:['Finish here?','Finish and skip 1 stop','Finish and skip '+count+' stops'],
   de:['Hier aufhören?','Beenden und 1 Station auslassen','Beenden und '+count+' Stationen auslassen'],
   fr:['Terminer ici ?','Terminer et passer 1 étape','Terminer et passer '+count+' étapes'],
   it:['Finisci qui?','Termina e salta 1 tappa','Termina e salta '+count+' tappe'],
   pt:['Terminar aqui?','Terminar e saltar 1 paragem','Terminar e saltar '+count+' paragens']
 }
 const [heading,one,many]=labels[LANG]||labels.es
 return '<div class="guest" id="earlier" tabindex="-1"><strong>'+heading+'</strong><p>'+pending.slice(0,3).map(nameOf).join(' · ')+(count>3?' …':'')+'</p>'+
   btn('finishHere',count===1?one:many,id,'primary full')+btn('list',review,'','link full')+'</div>'
}

// Fixed interface copy bundled with the guide, available offline even with an older D1 dictionary.
const ratingCopy={
 es:['¿Harías otro paseo así?', 'Sí','Quizá','No','Gracias por tu opinión.','No se pudo enviar. Vuelve a intentarlo.','Enviando…','Al pulsar envías tu respuesta, paseo, idioma y si omitiste paradas. Sin cuenta ni GPS. Usamos un código derivado de tu IP para limitar abusos.','Compartir paseo','Enlace copiado'],
 en:['Would you take another walk like this?', 'Yes','Maybe','No','Thanks for your feedback.','Could not send. Please try again.','Sending…','Tap to send your answer, walk, language and whether you skipped stops. No account or GPS. We use a code derived from your IP to prevent abuse.','Share walk','Link copied'],
 de:['Würdest du so einen Spaziergang wieder machen?', 'Ja','Vielleicht','Nein','Danke für deine Meinung.','Senden fehlgeschlagen. Versuch es erneut.','Senden…','Mit einem Tipp sendest du Antwort, Spaziergang, Sprache und ob du Stationen ausgelassen hast. Ohne Konto oder GPS. Ein Code aus deiner IP schützt vor Missbrauch.','Spaziergang teilen','Link kopiert'],
 fr:['Referais-tu une balade de ce genre ?', 'Oui','Peut-être','Non','Merci pour ton avis.','Échec de l’envoi. Réessaie.','Envoi…','En appuyant, tu envoies ta réponse, la balade, la langue et si tu as sauté des étapes. Sans compte ni GPS. Un code dérivé de ton IP limite les abus.','Partager la balade','Lien copié'],
 it:['Faresti un’altra passeggiata così?', 'Sì','Forse','No','Grazie per la tua opinione.','Invio non riuscito. Riprova.','Invio…','Toccando invii risposta, passeggiata, lingua e se hai saltato delle tappe. Senza account né GPS. Un codice derivato dal tuo IP limita gli abusi.','Condividi passeggiata','Link copiato'],
 pt:['Farias outro passeio assim?', 'Sim','Talvez','Não','Obrigado pela tua opinião.','Não foi possível enviar. Tenta novamente.','A enviar…','Ao tocar envias a resposta, o passeio, o idioma e se saltaste paragens. Sem conta nem GPS. Usamos um código derivado do IP para limitar abusos.','Partilhar passeio','Ligação copiada']
}
const ratingWords=()=>ratingCopy[LANG]||ratingCopy.es
const ratedTour=()=>data.meta.key+':'+w.route.id
const receipts=new Map()
function receipt(tour){
 if(receipts.has(tour))return receipts.get(tour)
 let value
 try{value=sessionStorage.getItem('ot-rating:'+tour)}catch{}
 return value
}
function rememberRating(tour,value){
 receipts.set(tour,value)
 try{sessionStorage.setItem('ot-rating:'+tour,value)}catch{}
}
function ratingBox(){
 if(!state.order.some(id=>state.visited.includes(id)))return ''
 const [question,yes,maybe,no,thanks,error,sending,notice]=ratingWords()
 const status=receipt(ratedTour())
 if(status==='sent')return '<p role="status">'+thanks+'</p>'
 const choices=[['yes',yes],['maybe',maybe],['no',no]]
 return '<p><strong>'+question+'</strong></p><small>'+notice+'</small>'+
   '<div class="actions">'+choices.map(([id,label])=>btn('rate',label,id,'ghost')).join('')+'</div>'
}
async function rateWalk(rating){
 const box=$('rating'),tour=ratedTour(),prior=receipt(tour)
 if(!box||prior==='sent'||sendingRatings.has(tour))return
 const words=ratingWords()
 sendingRatings.add(tour)
 box.textContent=words[6]
 try{
   const nonce=prior||crypto.randomUUID()
   rememberRating(tour,nonce)
   const completion=state.order.every(id=>state.visited.includes(id))?'all':'some'
   const r=await fetch('/api/v1/feedback',{method:'POST',credentials:'omit',
     headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout?.(10000),
     body:JSON.stringify({tour,locale:LANG,completion,rating,nonce})})
   if(!r.ok||!(await r.json()).ok)throw Error()
   rememberRating(tour,'sent')
   if(ratedTour()===tour&&$('rating'))$('rating').textContent=words[4]
 }catch{
   if(ratedTour()===tour&&$('rating'))$('rating').innerHTML='<p>'+words[5]+'</p>'+ratingBox()
 }finally{sendingRatings.delete(tour)}
}
const sendingRatings=new Set()

// Link only the prepared walk, never a personal plan, progress, query or position.
async function shareWalk(){
 const url=location.origin+'/'+langPath()+'#/'+data.meta.key+'/'+w.route.id
 const title=w.route.title
 try{
   if(navigator.share)return await navigator.share({title,url})
   await navigator.clipboard.writeText(url)
   message(ratingWords()[9])
 }catch(e){
   if(e.name!=='AbortError')dialog(ratingWords()[8],'<input class="full" readonly value="'+esc(url)+'">')
 }
}
