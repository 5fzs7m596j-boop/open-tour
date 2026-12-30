// Bundled for file://. Local draft pilots and fictional fixtures.
import {t,tn,LANG,BASE} from '../../packages/core/i18n.mjs'
import {catalog,search,filterPieces,legBetween,walkingMinutes} from '../../packages/core/catalog.mjs'
import {start,progress,reduce} from '../../packages/core/walk.mjs'
import {loadState,writeState,findOlder,sweep,readPlan,planLimit,loadVisit,writeVisit} from '../../packages/io/store.mjs'
import {readStreets,writeStreets} from '../../packages/io/prefs.mjs'
import {scene} from './art.mjs'
import {setupMap} from '../../packages/maps/map.mjs'
import {streetsAllowed} from '../../packages/maps/geo.mjs'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const dlg=document.querySelector('dialog'),storage=()=>localStorage,session=()=>sessionStorage
let atlas=[]
let data,city
const lenses=new Map()
function readingFor(id){
 const cached=lenses.get(globalId(data.meta,'poi',id))
 return data.contexts.find(x=>x.id===cached&&x.placeIds.includes(id))||w.stops[id].story
}
function changeDestination(key,preset){
 if(watching!==null)stopWalking()
 closeModal();map?.dispose?.();map=null
 document.body.classList.remove('landing')
 $('startPage').innerHTML='';$('profileExit').hidden=true
  data=destination(atlas,key,LANG)
 city=data.destinations.find(x=>x.id===key).name
 $('city').textContent=city+' ⌄'
 $('cityName').textContent=city
 document.title=brandName()+' · '+city
 $('query').placeholder=t('Buscar en {0}',city)
 $('query').setAttribute('aria-label',t('Buscar en {0}',city))
 const fake=data.meta.fictional
 $('edition').textContent=fake?'Ficción':''
 $('board').setAttribute('aria-label',fake?'Plano ilustrado':t('Mapa de puntos aproximados'))
 $('base').hidden=$('loc').hidden=fake
 if(fake)stopWalking();else{dropTrail();following=watching!==null}
 $('base').textContent=t('Ver calles')
 $('caption').textContent=fake?'Plano ficticio · Sin navegación':t('Posiciones aproximadas')
 $('board').classList.remove('no-map')
 $('map').innerHTML=''
 $('controls').hidden=false
 try{
   map=fake?setupMap($('map'),selectPin):pilotMap($('map'),selectPin,message,()=>{following=false})
   map.background?.(data.meta.labels)
 }catch{
   $('base').hidden=true;$('board').classList.add('no-map');$('controls').hidden=true
 }
 if(pub)fetchPeople(key)
 filters()
 choose(preset||data.collections[0].id)
 if(streets&&!fake)map?.enableTiles?.()
}
$('profileExit').onclick=()=>{signOut().finally(()=>{leaveProfile();homePage()})}
$('city').onclick=homePage
$('home').onclick=homePage
$('base').onclick=()=>{
 if(map?.online()){streets=false;writeStreets(storage,'no');map.enableTiles();return}
 if(!streetsAllowed(location)){
 dialog(t('Calles no disponibles aquí'),'<p>'+t('Has abierto la guía como un archivo suelto. Las calles solo se cargan desde una dirección web segura. Los puntos y los textos funcionan igual.')+'</p>')
 return
 }
 if(readStreets(storage)==='si'){streets=true;map?.enableTiles();return}
 dialog(t('¿Cargar calles de OpenStreetMap?'),'<p>'+t('El servicio recibe tu IP y la zona visible, no tu ubicación. Tu elección se guarda en este navegador y puedes cambiarla en el menú.')+'</p>'+btn('tiles',t('Activar calles'),'','primary full')+(pub?btn('notiles',t('Seguir sin calles'),'','ghost full'):''))
}
// The setting in the menu. '' goes back to asking.
function chooseStreets(value){
 writeStreets(storage,value);asked=false
 streets=value==='si'||value===''&&!!map?.online?.()
 if(value==='si'&&!map?.online?.())map?.enableTiles?.()
 if(!streets)map?.disableTiles?.()
}
const qr=/*QR*/
const memory=new Map(),expired=sweep(storage,Date.now())
let streets=readStreets(storage)==='si',asked=false
let w,state,saved,previous,view='walk',map,selected,timer,focusBack,guideSession
const place=id=>w.stops[id].place
const walkingReference=()=>pub&&typeof segoviaReference==='function'?segoviaReference(data.meta,w,state.order):null
function walkingPlace(id,ref=walkingReference()){
 const p=place(id),point=ref&&Object.hasOwn(ref.pins,id)?ref.pins[id]:null
 return point?{...p,point}:p
}
const nameOf=id=>esc(place(id).name)
const done=id=>state.visited.includes(id)
const skipped=id=>state.skipped.includes(id)
const label=id=>done(id)?t('Visitada'):skipped(id)?t('Omitida'):t('Pendiente')
const btn=(op,title,id='',cls='ghost',attrs='')=>`<button class="${cls}" data-op="${op}" data-id="${esc(id)}" ${attrs}>${title}</button>`
const small=(op,title,id,aria,disabled=false)=>btn(op,title,id,'',`aria-label="${esc(aria)}" ${disabled?'disabled':''}`)
function message(s){clearTimeout(timer);$('notice').textContent=s;timer=setTimeout(()=>$('notice').textContent='',4000)}
function dialog(title,body){
 if(!dlg.open)focusBack=document.activeElement
 $('modalTitle').textContent=title;$('inside').innerHTML=body
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0;$('close').focus({preventScroll:true})
}
function closeModal(){if(dlg.open)dlg.close()}
$('close').onclick=closeModal
dlg.addEventListener('close',()=>{if(!dlg.open){guideSession=null;const cancelled=pendingIntent;pendingIntent=null
 if(cancelled?.fromTours){tours(data.meta.key);$('startPage').querySelector('[data-op=custom][data-id="'+w.route.id+'"]')?.focus();return}
 if(cancelled?.op==='add'){detail(cancelled.id);return}
 if(cancelled?.op==='save'||cancelled?.op==='resume'||cancelled?.op==='import'){options();return}
 focusBack?.isConnected?focusBack.focus({preventScroll:true}):document.querySelector('nav [aria-pressed=true]').focus({preventScroll:true})}})
function choose(id){
 if(w)memory.set(w.key,{state,saved})
 w=scopeWalk(catalog(data,id),'visitor')
 // Signed in with a plan for this walk: open the plan, not the prepared walk.
 if(account){const mine=scopeWalk(catalog(data,id),account);if(planRow(mine))w=mine}
 const row=planRow(w)||memory.get(w.key)||{state:loadVisit(w,session)||start(w),saved:false}
 state=row.state;saved=row.saved;previous=null
 tab('walk')
 if(row.warning)message(t(row.warning))
}
function persist(){
 if(w.owner==='visitor')writeVisit(w,state,session)
 else keepPlan(w,state)
 if(saved&&!writeState(w,state,storage,Date.now(),true)){
   saved=false;message(t('No se pudo actualizar el guardado. Puede quedar una copia anterior. Seguimos en memoria.'))
 }
}
function action(type,id,order){
 if(['edit','order'].includes(type)&&!authorizeChange(w.owner,account,'plan'))return profileGate('plan')
 if(type==='undo'){if(!previous)return;state=previous;previous=null}
 else{
   if(type!=='select')previous=state
   const change={type,id,order}
   state=pub?walkStep(w,state,change):reduce(w,state,change)
   if(watching!==null&&['visit','skip','finishHere'].includes(type)&&!progress(w,state).pending.length)stopWalking()
 }
 persist();render(type==='edit'||type==='reset'||type==='undo')
 if(view==='walk'&&['visit','skip','finishHere','select','undo'].includes(type)){
   const target=(type!=='select'&&($('finished')||$('allSkipped')||$('earlier')))||$('walk').querySelector('h1')
   target.focus({preventScroll:true})
   // A link to a specific stop should reveal the map controls as well as the story.
   if(type==='select'&&restoring)window.scrollTo(0,0)
   else target.scrollIntoView({block:'center'})
 }
}
function tab(mode){
 message('')
 view=mode;navigate(where());selected=null;document.body.dataset.view=view
 $('walk').hidden=view!=='walk';$('explore').hidden=view==='walk'
 $('listMap').textContent='☰　'+(view==='browse'?t('Ver lugares'):t('Paradas'))
 for(const el of document.querySelectorAll('[data-tab]'))el.setAttribute('aria-pressed',el.dataset.tab===view)
 $('query').value='';$('topic').value='';$('period').value=''
 $('panel').scrollTop=0;window.scrollTo(0,0);render(true)
}
function selectPin(id){
 if(view==='walk')action('select',id)
 else{selected=id;render();detail(id)}
}
// Preview never records a stop. At the end, offer the list instead of looping back.
function walkControls(order,id,next,pending,ref,owner){
 const words={
   es:['Marcar visita y avanzar','Ver sin marcar la visita','Revisar paradas pendientes','Has omitido todas las paradas'],
   en:['Mark as visited and continue','Preview without marking a visit','Review remaining stops','You skipped every stop'],
   de:['Als besucht markieren und weiter','Ansehen, ohne den Besuch zu markieren','Offene Stationen ansehen','Du hast alle Stationen übersprungen'],
   fr:['Marquer la visite et continuer','Aperçu sans valider la visite','Revoir les étapes restantes','Tu as passé toutes les étapes'],
   it:['Segna la visita e prosegui','Anteprima senza segnare la visita','Rivedi le tappe rimanenti','Hai saltato tutte le tappe'],
   pt:['Marcar visita e avançar','Ver sem marcar a visita','Rever paragens pendentes','Saltaste todas as paragens']
 }
 const [advance,peek,review,empty]=words[LANG]||words.es
 const ahead=next&&order.indexOf(next)>order.indexOf(id)
 const first=ref&&owner==='visitor'&&pending&&id==='azoguejo'&&next==='postigo'
 const departure=first&&{
   es:['Desde el Azoguejo, sube por las escaleras de Santa Columba hasta el Postigo del Consuelo.','Marcar visita y seguir al Postigo'],
   en:['From the Azoguejo, climb the Santa Columba steps to the Postigo del Consuelo.','Mark as visited and continue to the Postigo'],
   fr:['Depuis l’Azoguejo, montez les marches de Santa Columba jusqu’au Postigo del Consuelo.','Valider la visite et aller au Postigo'],
   de:['Geh von der Plaza del Azoguejo die Treppe Santa Columba hinauf zum Postigo del Consuelo.','Als besucht markieren und weiter zum Postigo'],
   it:['Dalla plaza del Azoguejo, sali la scalinata di Santa Columba fino al Postigo del Consuelo.','Segna la visita e prosegui verso il Postigo'],
   pt:['A partir da Plaza del Azoguejo, suba as escadas de Santa Columba até ao Postigo del Consuelo.','Marcar a visita e seguir para o Postigo']
 }[LANG]
 const label=departure?departure[1]:ahead?advance:t('Marcar visita')
 const visit=pending?btn('visit',label+'　✓',id,'primary'):btn('restore',t('Recuperar parada'),id,'primary')
 let preview=''
 if(ahead)preview=btn('select','<small>'+peek+'</small><strong>'+nameOf(next)+'　→</strong>',next,'next')
 else if(next)preview=btn('list',review,'','next')
 return {visit,preview,empty,review,hint:departure?.[0]}
}
function render(reset=false){
 const focused=focusMark()
 const {pending,next,minutes}=progress(w,state)
 const {selected:id,order}=state,st={...w.stops[id],story:readingFor(id)},n=order.indexOf(id)+1
 const seen=order.filter(done).length,omitted=order.filter(skipped).length
 
 const ref=walkingReference()
 const planned=order.map(k=>w.stops[k])
 let markers=planned
 if(view==='walk'){
 const controls=walkControls(order,id,next,pending.includes(id),ref,w.owner)
 const visitAction=`<div class="actions">${controls.visit}</div>`
 const earlier=pub&&hasEarlierStops(state,pending)
 navigate(where(),true)
 $('live').textContent=st.place.name+'. '+t('{0} de {1} vistas',seen,order.length)
 $('walk').innerHTML=`<div class="eyebrow line"><span>${esc(city)}${pub?'':' · '+(data.meta.fictional?'Ficción':draft())+' · '+(w.owner==='visitor'?'Tour libre':'Simulación · '+profileName(account))}</span>${typeof refreshWalkCopy==='function'?'<span id="walkCopy" role="status"></span>':''}</div>
 ${btn('tours',esc(w.route.title)+'<span>⌄</span>','','change')}
  <div class="line"><span>${t('{0} de {1} vistas',seen,order.length)}${omitted?', '+t('{0} omitidas',omitted):''}</span><span>${t('{0} min de visita',minutes)}</span></div>
 <div class="progress">${order.map(k=>`<i class="${done(k)?'v':skipped(k)?'s':k===id?'here':''}"></i>`).join('')}</div>
 ${earlier?earlierStops(pending,id,controls.review):''}
 ${!pending.length?`<div class="guest" id="${seen?'finished':'allSkipped'}" tabindex="-1"><strong>${seen?t('Paseo terminado'):controls.empty}</strong><p>${t('{0} de {1} vistas',seen,order.length)}</p>${ref&&id===order.at(-1)?returnGuide(ref,LANG):''}${previous&&pub?btn('undo',t('Deshacer'),'','link full'):''}${pub&&seen?`<div id="rating" role="status" data-clarity-mask="true">${ratingBox()}</div>${btn('sharewalk',ratingWords()[8],'','primary full')}${btn('feedback',t('Cuéntanos qué tal'),'','link full')}`:''}${btn('reset',t('Empezar de nuevo'),'','ghost full')}</div>`:''}
 <div class="art">${artwork(id)}</div>
 <div class="eyebrow">${t('Parada {0} de {1}, {2} min',n,order.length,st.dwellMin)}</div>
 <h1 class="plate" tabindex="-1">${nameOf(id)}</h1>
 ${controls.hint?`<p>${controls.hint}</p>${visitAction}`:''}
 ${data.meta.fictional?'':lensOptions(id,st.story)}
 <small><span class="kind ${st.story.kind}">${esc(certainty(st.story))}</span>, ${esc(t(st.story.period))}</small>
 <p dir="auto" lang="${esc(st.story.locale)}">${esc(st.story.short)}</p>
 ${accessNote(id)}
 <div class="line">${btn('detail',t('Leer más y fuentes →'),id,'link')}${account?btn('plan',t('Personalizar'),'','link'):''}</div>
 ${ref?streetGuide(ref,LANG,id):''}
 ${ref&&pending.length&&id===order.at(-1)?returnGuide(ref,LANG):''}
 ${wayTo(id)}
 ${controls.hint?'':visitAction}
 <div class="line">${pending.includes(id)?btn('skip',t('Omitir'),id,'link'):'<span>'+label(id)+'</span>'}${previous&&(!pub||pending.length)?btn('undo',t('Deshacer'),'','link'):''}${btn('timeline',t('Cronología'),'','link')}</div>
 ${earlier?'':legNote(id,next)}
 ${earlier?'':controls.preview}
 ${pub?btn('contribute',contributionWords()[0],id,'ghost full'):''}${btn('presets',t('Cambiar de paseo'),'','link full')}`
 }else{
 const args=[$('query').value,$('topic').value,$('period').value]
 const general=view==='context'
 $('heading').textContent=general?t('Historias de la ciudad'):t('Todos los lugares')
 const found=general?filterPieces(data,...args):search(data,...args)
 if(!general)markers=found.map(p=>w.stops[p.id])
 const count=general?tn(found.length,'{0} pieza','{0} piezas'):tn(found.length,'{0} lugar','{0} lugares')
 $('live').textContent=count
 $('results').innerHTML=`<div class="line">${count}${btn('clear',t('Limpiar'),'','link')}</div>`+
  (found.map(x=>general?btn('piece',`<small><span class="kind ${x.kind}">${esc(certainty(x))}</span>, ${esc(t(x.period))}</small><strong>${esc(x.title)}</strong><p dir="auto" lang="${esc(x.locale)}">${esc(x.short)}</p>`,x.id,'card'):
 `<div class="item ${selected===x.id?'chosen':''}"><div class="thumb">${artwork(x.id)}</div>${btn('poi',nameOf(x.id)+'<small>'+x.dwellMin+' min · '+(order.includes(x.id)?(w.owner==='visitor'?t('En el paseo'):t('En mi plan')):t('Fuera del paseo'))+'</small>',x.id,'description')}${wantButton(x.id)}${togglePlace(x.id)}</div>`).join('')||'<p>'+t('No hay coincidencias. Prueba otro tema o periodo.')+'</p>')
 }
 if(view!=='context'){
    if(ref)markers=markers.map(stop=>({...stop,place:walkingPlace(stop.id,ref)}))
    if(map)map.draw(markers,view==='walk'?id:selected,state,reset,view==='walk'?ref?.line:null)
    else $('map').innerHTML='<div class="fallback"><strong>'+t('Mapa no disponible')+'</strong><p>'+t('Elige un lugar de la lista.')+'</p>'+markers.map(k=>btn(view==='walk'?'select':'poi',nameOf(k.id),k.id,'ghost')).join(' ')+'</div>'
 }
 if(typeof refreshWalkCopy==='function')refreshWalkCopy()
 walkBar()
 restoreFocus(focused)
}
function togglePlace(id){
 if(!account)return ''
 const has=state.order.includes(id)
 return small('toggle',has?'−':'+',id,t(has?'Quitar {0}':'Añadir {0}',place(id).name),has&&state.order.length===1)
}

function plan(){
 const o=state.order
 dialog(t('Mi plan'),`<p>${esc(w.route.title)} · ${tn(o.length,'{0} parada','{0} paradas')}</p><small>${t('Orden de visita sugerido. Sin tramos verificados. Al quitar un lugar conservas su progreso.')}</small>`+o.map((k,i)=>
 `<div class="item">${btn('select',(i+1)+'. '+nameOf(k)+'<small>'+label(k)+'</small>',k,'description')}${small('up','↑',k,t('Subir {0}',place(k).name),!i)}${small('down','↓',k,t('Bajar {0}',place(k).name),i===o.length-1)}${togglePlace(k)}</div>`).join('')+
 `<div class="actions">${btn('browse',t('Añadir lugares'),'','primary')}${btn('original',t('Orden original'))}</div><p>${t('El orden original recupera la selección del preset sin borrar visitas.')}</p>${btn('reset',t('Reiniciar progreso'),'','link')}`)
}
function piece(x){
 dialog(x.title,`<div class="guest">${artwork(x.id.replace('c-',''))}</div><div class="eyebrow"><span class="kind ${x.kind}">${esc(certainty(x))}</span>, ${esc(t(x.period))}</div><p dir="auto" lang="${esc(x.locale)}">${esc(x.short)}</p><p dir="auto" lang="${esc(x.locale)}">${esc(x.long)}</p>${sourceBox(x)}${x.placeIds.length?'<h2>'+t('Lugares')+'</h2>':''}${x.placeIds.map(k=>btn('poi',nameOf(k),k,'link full')).join('')}`)
}
function detail(id){
 const x=readingFor(id)
 dialog(place(id).name,`${photoBox(id)}${wantButton(id)}<div class="guest">${artwork(id)}</div>${lensOptions(id,x)}<div class="eyebrow"><span class="kind ${x.kind}">${esc(certainty(x))}</span>, ${esc(t(x.period))}</div>
 <p dir="auto" lang="${esc(x.locale)}">${esc(x.short)}</p><p dir="auto" lang="${esc(x.locale)}">${esc(x.long)}</p>${accessNote(id,true)}${sourceBox(x,id)}${peopleBox(id)}
 <div class="actions">${state.order.includes(id)?btn('select',t('Ver en mi paseo'),id,'primary'):account?btn('add',t('Añadir al plan'),id,'primary'):wayTo(id)}</div>`)
}
function options(){
 if(pub)return publicOptions()
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 // Offline copy: built and tested, switched off while the product requires a connection.
 const offline=document.documentElement.dataset.offline==='on'
 dialog('Opciones',`<div class="guest">${account?'<strong>Perfil simulado · '+profileName(account)+'</strong>'+btn('logout','Cerrar sesión','','link full'):'Estás de visita. Sin cuenta real.'}
 ${w.owner==='visitor'?btn('resume','Abrir mi copia','','ghost full'):btn('download','Exportar plan local','','ghost full')}${btn('import','Importar un plan','','ghost full')}</div>
 <h3>${w.owner==='visitor'?'Copia personal':'Progreso de este plan'}</h3><p>${saved?'Guardado en este navegador durante siete días desde el último cambio.':w.owner==='visitor'?'Tus visitas se conservan hasta que cierres esta pestaña. Guardar tu propia copia requiere perfil y no incluye ubicación.':'Solo en memoria. El guardado requiere perfil y no incluye ubicación.'}</p>
  ${btn('save',saved?'Dejar de guardar y borrar copia':'Guardar en este dispositivo','','primary full')}
 ${w.owner==='visitor'?'':btn('erase','Borrar este plan y su progreso','','link full')}
 ${offline?`<h3>Sin conexión</h3><p>${local?'Guarda el lector, las fichas y los puntos locales en este navegador.':'Este HTML contiene el plano y los relatos. Guarda el archivo y ábrelo sin conexión. El guardado de visitas puede variar en archivos locales.'}</p>
 ${local?btn('offline','Preparar sin conexión')+btn('uninstall','Retirar copia offline','','link'):''}<p id="offlineStatus" role="status"></p>`:'<h3>Conexión</h3><p>Las calles necesitan conexión. Los textos y los puntos se cargan al abrir y siguen disponibles si pierdes la cobertura.</p>'}
 <h3>Créditos</h3><p>Textos e ilustraciones originales. Puntos aproximados de Wikidata (CC0) y © OpenStreetMap contributors (ODbL). Rutas a pie de routing.openstreetmap.de. Sin rastreadores ni conexiones externas por defecto. Leaflet 1.9.4.</p><details><summary>Licencia de Leaflet</summary><pre style="white-space:pre-wrap">${esc(license)}</pre></details>`)
}
async function cacheAction(remove){
 const out=$('offlineStatus')
 try{
   if(!navigator.serviceWorker||!window.caches)throw Error()
   if(remove){
     const reg=await navigator.serviceWorker.getRegistration('./')
     if(reg&&reg.active?.scriptURL===new URL('ot-sw.js',location.href).href)await reg.unregister()
     for(const key of await caches.keys())if(key.startsWith('ot-v'))await caches.delete(key)
     out.textContent='Copia retirada. Cierra las pestañas de esta demo.'
   }else{
     out.textContent='Preparando…'
     const reg=await navigator.serviceWorker.register('./ot-sw.js',{scope:'./'})
     const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,9000))])
     if(!ready.active||!reg||!await caches.match(new URL('index.html',location.href).href))throw Error()
     out.textContent='Disponible sin conexión. Recarga para comprobarlo.'
   }
 }catch{out.textContent='No se pudo completar. Conserva la copia HTML local.'}
}
function guide(){
 const g=guideSession
 if(!g)return
 const id=g.ids[g.index]
 dialog('Modo guía',`<div class="eyebrow">Simulación local · Sin red</div>
 ${!g.joined?`<p>Ensaya la entrada del grupo. Este QR contiene solo un código de prueba y no conecta otros móviles.</p><img class="qr" src="${qr}" alt="Código de demostración OT-DEMO-3142"><p>OT-DEMO-3142</p>${btn('join','Simular entrada del invitado','','primary full')}`:
 `<p>Control · ${nameOf(id)}</p><div class="actions">${btn('show','Revelar','','primary')}${btn('hide','Ocultar')}${btn('repeat','Repetir','','ghost',g.visible?'':'disabled')}</div>
 <div class="guest" id="guest"><strong>Vista del invitado</strong>${g.visible?artwork(id)+'<p>'+nameOf(id)+' · Pase '+g.seq+'</p>':'<p>Esperando al guía…</p>'}</div>${btn('advance','Cambiar de parada','','full ghost')}`}
 ${btn('end','Cerrar sesión','','link full')}`)
}
$('loc').onclick=locate
if(pub)$('guide').remove()
else{$('guide').onclick=()=>{guideSession={ids:[...state.order],index:0,seq:0,visible:false,joined:false};guide()}}
$('menu').onclick=options
$('listMap').onclick=()=>view==='walk'?perform('list'):$('query').focus()
$('fit').onclick=()=>map?.fit()
$('in').onclick=()=>map?.zoom(.45)
$('out').onclick=()=>map?.zoom(-.45)
function filters(){for(const key of ['topic','period']){
 $(key).innerHTML=`<option value="">${key==='topic'?t('Todos los temas'):t('Todos los periodos')}</option>`+[...new Set(data.contexts.map(x=>x[key]))].map(x=>`<option value="${esc(x)}">${esc(t(x))}</option>`).join('')
 $(key).onchange=()=>render(true)
}
}
$('query').oninput=()=>render(true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 const {op,id,tab:mode}=b.dataset
 if(mode)return tab(mode)
 if(!op)return
 perform(op,id,b)
})
// The real waiting list of the public edition. The private lab simulates its own.
function waitlistForm(){
 dialog(t('Lista de espera'),`<p>${t('Déjanos tu correo. Te avisaremos si se abre el alta por invitación.')}</p><label>${t('Correo')}<input id="waitMail" class="full" type="email"></label><label class="consent"><input type="checkbox" id="waitOk"> ${t('Quiero apuntarme.')}</label>${btn('queue',t('Enviar'),'','primary full')}`)
}
function joinWaitlist(){
 fetch('/api/v1/beta/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('waitMail').value,consent:$('waitOk').checked})}).then(r=>r.json()).then(j=>message(j.ok?t('Estás en la lista.'):t('No se pudo apuntar'))).catch(()=>message(t('No se pudo apuntar')))
}
function perform(op,id,b){
 if(needsProfile(op)&&!authorizeChange(w.owner,account,op)){
   if(!account)return profileGate(op,id)
   const had=state.order.includes(id)
   if(bindProfile(account)==='older')return
   if(['toggle','add'].includes(op)&&(had!==state.order.includes(id)||(had&&state.order.length===1)))return plan()
   if(op==='save'&&saved)return options()
 }
 switch(op){
 case 'home':homePage();break
 case 'destination':tours(id);break
 case 'tours':tours(data.meta.key);break
 case 'begin':case 'custom':case 'overview':case 'all':
   changeDestination($('startPage').dataset.key,id||null)
   land()
   if(op==='custom'){perform('plan');if(pendingIntent)pendingIntent.fromTours=true}
   if(op==='overview')tab('context')
   if(op==='all')tab('browse')
   if(pub&&op==='begin'&&!walkingReference()&&!streets&&!asked&&!readStreets(storage)&&streetsAllowed(location)){asked=true;$('base').click()}
   break
 case 'rate':rateWalk(id);break
 case 'sharewalk':shareWalk();break
 case 'feedback':feedback();break
 case 'sendmail':case 'sendshare':sendFeedback(op);break
 case 'privacy':privacy();break
 case 'contribute':contribute(id);break
 case 'sendstory':sendStory();break
 case 'storyshare':case 'storymail':shareStory(op);break
 case 'access':if(pendingIntent)accessChoices();break
 case 'invitation':if(pendingIntent)invitationForm();break
 case 'redeem':redeemInvite();break
 case 'waitlist':if(pub)waitlistForm();else if(pendingIntent)waitlist();break
 case 'withdraw':beta.wait(false);waitlist();break
 case 'queue':
   if(pub)joinWaitlist()
   else if(beta.wait($('consent').checked))waitlist()
   else $('waitStatus').textContent='Confirma la simulación antes de continuar.'
   break
 case 'free':pendingIntent=null;closeModal();tab('walk');break
 case 'login':if(beta.canEnter(id))resumeIntent(id);break
 case 'cancel':closeModal();break
 case 'dologin':submitAuth('login');break
 case 'doregister':submitAuth('register');break
 case 'goregister':accountForm('register');break
  case 'logout':signOut().finally(()=>leaveProfile());break
 case 'resume':closeModal();message('Copia abierta');break
 case 'download':{
   const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,namespace:data.meta.namespace,revision:data.revision,locale:data.locale,preset:w.route.id,state},null,2)],{type:'application/json'}))
   const link=document.createElement('a');link.href=url;link.download='mi-plan.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);break
 }
 case 'import':importForm();break
 case 'bring':bringPlan();break
 case 'tiles':closeModal();streets=true;writeStreets(storage,'si');map?.enableTiles();break
 case 'notiles':closeModal();chooseStreets('no');break
 case 'lens':{
   const poi=b.dataset.place
   if(!data.contexts.some(x=>x.id===id&&x.placeIds.includes(poi)))return
   lenses.set(globalId(data.meta,'poi',poi),id);render()
   if(dlg.open)detail(poi)
   else $('walk').querySelector('.lens[aria-pressed=true]')?.focus({preventScroll:true})
   break
 }
 case 'list':dialog(t('Paradas'),state.order.map((k,i)=>btn('select',(i+1)+'. '+nameOf(k)+' · '+label(k),k,'card')).join('')+(account?btn('plan',t('Personalizar'),'','link full'):''));break
 case 'clear':tab(view);break
 case 'presets':dialog(t('Paseos'),data.collections.map(r=>btn('choose',`<strong>${esc(r.title)}</strong><small>${t('{0} lugares, unos {1} min de visita',r.placeIds.length,r.placeIds.reduce((n,x)=>n+place(x).dwellMin,0))}</small><p>${esc(r.tip)}</p>`,r.id,'card')).join(''));break
 case 'choose':closeModal();choose(id);break
 case 'timeline':
 if(!data.meta.fictional){
 const list=data.contexts.filter(x=>x.collectionIds.includes(w.route.id)&&x.kind==='history')
 const periods=[...new Set(list.map(x=>x.period))]
 if(data.meta.periodOrder)periods.sort((a,b)=>data.meta.periodOrder.indexOf(a)-data.meta.periodOrder.indexOf(b))
 dialog(t('Cronología'),periods.map(period=>'<h3>'+esc(t(period))+'</h3>'+list.filter(x=>x.period===period).sort((x,y)=>x.year-y.year).map(x=>btn('piece',esc(x.title),x.id,'card')).join('')).join('')||t('Sin hitos'));break
 }
 dialog('Cronología',data.contexts.filter(x=>Number.isInteger(x.year)&&x.collectionIds.includes(w.route.id)).sort((a,b)=>a.year-b.year).map(x=>btn('select',esc(x.period)+' · '+esc(x.title),x.placeIds.find(k=>state.order.includes(k))||'','card')).join('')||'Sin hitos');break
 case 'select':if(!id){dialog(t('Fuera de tu plan'),btn('browse',t('Explorar todos los lugares')));break}closeModal();action('select',id);if(view!=='walk')tab('walk');break
 case 'finishHere':if(pub)action(op,id);break
 case 'visit':case 'skip':case 'restore':case 'undo':action(op,id||undefined);break
 case 'plan':plan();break
 case 'detail':detail(id);break
 case 'poi':selected=id;render();detail(id);break
 case 'piece':piece(data.contexts.find(x=>x.id===id));break
 case 'browse':closeModal();tab('browse');break
 case 'add':case 'toggle':{
   const had=state.order.includes(id)
   action('edit',undefined,had?state.order.filter(x=>x!==id):[...state.order,id])
   if(op==='add'){closeModal();action('select',id);tab('walk')}
   else if(dlg.open)plan();else message(had?t('Quitado del plan'):t('Añadido al plan'))
   break}
 case 'up':case 'down':{
   const o=[...state.order],i=o.indexOf(id),j=i+(op==='up'?-1:1)
   ;[o[i],o[j]]=[o[j],o[i]];action('order',undefined,o);plan()
   const same=[op,op==='up'?'down':'up'].map(k=>dlg.querySelector(`[data-op=${k}][data-id="${id}"]`)).find(x=>x&&!x.disabled)
   same?.focus();break}
 case 'original':action('edit',undefined,w.preset);plan();break
 case 'reset':closeModal();previous=state;state={...state,visited:[],skipped:[],selected:state.order[0]};persist();render(true);break
 case 'save':if(writeState(w,state,storage,Date.now(),!saved)){saved=!saved;options()}else dialog('Sin acceso','No se pudo cambiar la copia guardada. Continúa en memoria.');break
 case 'erase':dialog('¿Borrar este plan?',btn('confirm','Borrar y recuperar el preset','','primary full'));break
 case 'confirm':{
   const ok=writeState(w,state,storage,Date.now(),false)
   saved=false;previous=null;state=start(w);memory.delete(w.key);closeModal();tab('walk');message(ok?'Plan restablecido':'No se pudo retirar la copia del navegador.');break}
 case 'adopt':adoptOlder();break
 case 'offline':case 'uninstall':cacheAction(op==='uninstall');break
 case 'goto':
   closeModal()
   if(view==='context')tab('browse')
   if(view==='browse'&&selected!==id){selected=id;render()}
   if(here)routePrompt()
   else{wantGo=true;if(watching===null)locate()}
   break
 case 'route':routePrompt();break
 case 'routeyes':routeOk=true;closeModal();if(!streets&&streetsAllowed(location)){streets=true;map?.enableTiles()}askRoute();break
 case 'steps':stepList();break
 case 'stopnav':stopWalking();$('loc').focus();break
 case 'end':guideSession=null;dialog('Sesión cerrada','El invitado ya no ve el recurso.');break
 default:{
   const g=guideSession;if(!g)return
   if(op==='join')g.joined=true
   if(op==='advance'){g.index=(g.index+1)%g.ids.length;g.visible=false}
   if(op==='show'||op==='repeat'){g.visible=true;g.seq++}
   if(op==='hide')g.visible=false
   guide()
 }}}
watchEdition()
window.addEventListener('popstate',()=>{
 if(pub&&!opened)return // bootLive reads the latest address when the catalogue is ready.
 if(!dlg.open)return openAddress()
 closeModal();navigate(where())
}) // Back closes the window first
