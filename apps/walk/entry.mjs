// Entry screens are built from the atlas. These functions share the reader's render context.
// The public edition only offers prepared walks. No simulated accounts, invitations or guide room.
const pub=/*PUBLIC*/false
const draft=()=>pub?t('Beta'):'Borrador'
const brief=entry=>entry.brief[resolveLocale(entry.meta,LANG)]
const cityFor=entry=>brief(entry).name
// The public edition ships the index only. A city's texts arrive when somebody opens it, checked against the fingerprint in the index.
let wanted=0
// A failed API call need not end the short walk. Only use the static clues for
// its exact public address. They neither read nor record visits.
function showWaterClues(){
 const clues=$('waterClues')
 if(!pub||!clues)return
 const match=/^#\/segovia\/agua(?:\/(azoguejo|postigo|mayor))?$/.exec(location.hash)
 if(!match)return
 const page=$('startPage')
 page.insertAdjacentHTML('beforeend',clues.innerHTML)
 if(match[1])page.querySelector('[data-stop="'+match[1]+'"]')?.setAttribute('aria-current','step')
}
const packed=entry=>!entry.translations?.[resolveLocale(entry.meta,LANG)]
async function fetchCity(entry,then){
 const turn=++wanted,locale=resolveLocale(entry.meta,LANG)
 closeModal();document.body.classList.add('landing')
 $('startPage').innerHTML=`<div class="intro" role="status"><h1>${t('Abriendo {0}…',esc(cityFor(entry)))}</h1></div>`
 try{
   const url=BASE+'api/v1/cities/'+encodeURIComponent(entry.meta.key)+'?locale='+encodeURIComponent(locale)
   // A direct link can start this request before the worker takes control and
   // finish after keepOffline has already scanned the page's resources.
   const workers=pub&&navigator.serviceWorker
   const first=workers&&!workers.controller
   const reply=await fetch(url,{signal:AbortSignal.timeout?.(20000)})
   if(!reply.ok)throw Error(reply.status)
   const catalog=await reply.json()
   if(catalog.meta?.key!==entry.meta.key||catalog.locale!==locale||!Array.isArray(catalog.collections))throw Error('catalogue')
   entry.translations={...entry.translations,[locale]:catalog,[catalog.locale]:catalog}
   entry.meta={...entry.meta,...catalog.meta}
   if(first)workers.ready.then(reg=>reg.active?.postMessage({type:'keep',urls:[url]})).catch(()=>{})
 }catch{
   if(turn!==wanted)return
   $('startPage').innerHTML=`<div class="intro"><h1>${t('No se ha podido abrir {0}',esc(cityFor(entry)))}</h1><p>${t('Comprueba la conexión y vuelve a intentarlo.')}</p><div class="line"><button id="retryCity" class="primary">${t('Reintentar')}</button>${btn('home',t('← Ciudades'),'','link')}</div></div>`
   // Retry the same walk or city, only while this error is still current.
   $('retryCity').onclick=()=>{if(turn===wanted)return fetchCity(entry,then)}
   if(entry.meta.key==='segovia'&&then===openAddress)showWaterClues()
   return
 }
 if(turn===wanted)then()
}
function homePage(){
 wanted++;closeModal();stopWalking();map?.dispose?.();map=null
 navigate('')
 document.body.classList.add('landing')
 $('profileExit').hidden=!account
 $('profileExit').textContent=account?signedAs(window.OT_USER):''
 document.title=brandName()
 $('startPage').innerHTML=`<div class="intro"><h1>${t('¿Dónde te apetece pasear?')}</h1><p>${t('La letra pequeña de la ciudad: historias, leyendas y sus fuentes, para leer delante del sitio.')} ${pub?t('Gratis y sin registro.'):'Edición privada.'}</p>${otherLanguage()}</div>
 ${atlas.filter(x=>!x.meta.fictional).length>6?`<input type="search" id="findCity" class="full" placeholder="${t('Buscar ciudad o país')}" aria-label="${t('Buscar ciudad o país')}"><p id="noCity" role="status"></p>`:''}
 <div class="destinations">${atlas.filter(x=>!x.meta.fictional).map(e=>{
 const m=e.meta
 return btn('destination',`<div class="print">${postcard(m.art)}</div><div class="info"><h2 class="plate">${esc(cityFor(e))}</h2><p>${esc(brief(e).description)}</p><small>${t('{0} paseos en {1}',brief(e).tours,esc(brief(e).country))}${foreign(e)?'<br>'+t('Textos en español por ahora'):''}</small></div>`,m.key,'dest')
 }).join('')}</div>
 <div class="foot">${pub?`<span>${t('Gratis, sin registro y sin anuncios. Los textos citan sus fuentes, pero el recorrido no se ha comprobado en la calle.')}</span><div class="line">${btn('contribute',contributionWords()[0],'','link')}<a class="way" href="${BASE+langPath()}traducir/">${t('Traduce a tu idioma')}</a>${btn('feedback',t('Cuéntanos qué tal'),'','link')}${btn('privacy',t('Privacidad'),'','link')}</div>`:`<span>Ilustraciones originales · Accesos y recorridos pendientes de comprobar en calle.</span>
 <details><summary>Laboratorio de destinos ficticios</summary>${atlas.filter(x=>x.meta.fictional).map(e=>btn('destination',esc(cityFor(e)),e.meta.key)).join(' ')}</details>`}</div>`
 if($('findCity'))$('findCity').oninput=findCity
 window.scrollTo(0,0);land()
}
const plain=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
function findCity(){
 const q=plain($('findCity').value.trim());let n=0
 for(const e of atlas){
   const card=$('startPage').querySelector('.dest[data-id="'+e.meta.key+'"]')
   if(card&&!(card.hidden=!plain(cityFor(e)+' '+brief(e).country).includes(q)))n++
 }
 $('noCity').textContent=n?'':t('Aún no hay paseos ahí.')
}
// A new screen takes the focus with it. Not on first load, where nobody has moved yet.
let opened=false
function land(){
 const title=opened&&[...document.querySelectorAll('h1')].find(x=>x.offsetParent)
 if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function tours(key){
 const chosen=atlas.find(x=>x.meta.key===key)
 if(packed(chosen))return fetchCity(chosen,()=>tours(key))
 wanted++
 closeModal();stopWalking();map?.dispose?.();map=null
 const d=destination(atlas,key,LANG)
 navigate(key)
 const m=d.meta,cityName=d.destinations.find(x=>x.id===key).name
 const previews=d.collections.map(r=>pub&&m.key==='segovia'&&typeof segoviaPreview==='function'
   ?segoviaPreview(m,catalog(d,r.id),LANG):null)
 document.body.classList.add('landing')
 $('profileExit').hidden=!account
 $('profileExit').textContent=account?signedAs(window.OT_USER):''
 document.title=brandName()+' · '+cityName
 $('startPage').innerHTML=`<div class="toursTop">${btn('home',t('← Ciudades'),'','link')}<span class="tag">${m.fictional?'Ficción':t('Sin comprobar en la calle')}</span></div>
 <div class="tourhead"><div><div class="eyebrow">${esc(brief(chosen).country||m.country)}</div><h1 class="plate">${esc(cityName)}</h1><p>${pub?t('Elige un paseo y empieza cuando quieras.'):'Elige un tour o adapta una copia a tu ritmo.'}</p>${pub&&foreign(chosen)?`<p>${t('Textos en español por ahora')}. <a class="way" href="${BASE+langPath()}traducir/">${t('Traduce a tu idioma')}</a></p>`:''}</div>${m.art?postcard(m.art):''}</div>
 <div class="destinations">${d.collections.map((r,i)=>{
 const stops=r.placeIds.map(k=>d.places.find(p=>p.id===k))
 const info=previews[i]
 const access=stops.filter(x=>x.access).map(x=>`<p class="access"><strong>${esc(x.name)}.</strong> ${esc(x.access.note)}</p>`).join('')
 const list=`<small>${stops.map(x=>esc(x.name)).join(' · ')}</small>`
 const actions=`<div class="actions">${btn('begin',t('Empezar'),r.id,'primary')}${btn('custom',t('Personalizar'),r.id)}</div>`
 return `<article class="tour"><div class="eyebrow">${esc(r.focus||t('Paseo'))}</div><h2>${esc(r.title)}</h2>
 ${info?`<div class="duration">≈ ${info.minutes} min · ${info.meters} m · ${info.stairs}</div>
 <small>${info.pace}<br>${esc(stops[0].name)} → ${esc(stops.at(-1).name)}</small>
 ${actions}<p>${esc(r.tip)}</p>
 <details><summary>${info.more} (${stops.length})</summary>${list}${access}</details>`:`
 <div class="duration">${t('{0} lugares, unos {1} min de visita',stops.length,stops.reduce((n,x)=>n+x.dwellMin,0))}${walkingMinutes(d,r.placeIds)===null?'':' + '+t('{0} min a pie',walkingMinutes(d,r.placeIds))}</div>
 <p>${esc(r.tip)}</p>${access}${list}${actions}`}</article>`
 }).join('')}</div>
 <div class="foot">${previews.some(Boolean)?'':`<small>${t('La duración no cuenta lo que tardes en andar. El orden es orientativo.')}</small>`}
 <div class="line">${btn('overview',t('Historias de la ciudad'),'','link')}${btn('all',t('Ver lugares'),'','link')}</div></div>`
 $('startPage').dataset.key=key;window.scrollTo(0,0);land()
}
let account=null, pendingIntent=null
const beta=betaSession(Date.now())
const profileName=id=>({'demo-a':'Alba','demo-b':'Leo','demo-c':'Nora'})[id]||''
function profileGate(op,id){
 pendingIntent={op,id,had:state.order.includes(id),key:w.key,selected:state.selected,view,scroll:window.scrollY}
 accountForm(window.OT_INVITE_ONLY?'register':'login')
}
function accessChoices(){
 dialog('Tu propia versión',`<div class="eyebrow">Cuenta necesaria para personalizar</div>
 <p>Cambia el orden, añade lugares y guarda tu copia. El tour preparado sigue siendo libre.</p>
 <div class="betaBox"><strong>Beta por invitación</strong>
 <p>Simulación privada. Sin correo, contraseña, alta ni mensajes reales.</p>
 ${btn('invitation','Tengo una invitación','','primary full')}
 ${btn('waitlist',beta.waiting()?'Ver mi espera simulada':'Lista de espera','','ghost full')}</div>
 <p><strong>Ya tengo cuenta ficticia</strong></p>
 <div class="existing">${['demo-a','demo-b','demo-c'].filter(beta.canEnter).map(k=>btn('login','Continuar como '+profileName(k),k,'ghost')).join('')}</div>
 ${btn('cancel','Seguir sin personalizar','','link full')}`)
}
function invitationForm(){
 dialog('Probar una invitación',`<div class="eyebrow">Beta privada · Simulación local</div>
 <p>Elige un código de prueba. Al canjearlo continuarás como Nora en el punto en que estabas.</p>
 <label for="inviteCode">Invitación ficticia</label>
 <select id="inviteCode" class="full">
 <option value="OT-ALBA">OT-ALBA · De un solo uso</option><option value="OT-X">OT-X · No válido</option>
 <option value="OT-FIN">OT-FIN · Agotado</option><option value="OT-AYER">OT-AYER · Caducado</option>
 <option value="OT-BAJA">OT-BAJA · Revocado</option></select>
 <p id="inviteStatus" role="alert"></p>
 ${btn('redeem','Simular alta y continuar','','primary full')}
 ${btn('waitlist','Lista de espera','','link full')}
 ${btn('access','← Otras opciones','','ghost full')}`)
}
function redeemInvite(){
 if(!pendingIntent||pendingIntent.key!==w.key)return
 const result=beta.redeem($('inviteCode').value,Date.now())
 if(result==='accepted')return resumeIntent('demo-c')
 $('inviteStatus').textContent=({invalid:'Código no válido.',used:'Invitación ya utilizada o agotada.',expired:'Invitación caducada.',revoked:'Invitación revocada.'})[result]+' Puedes probar otra o seguir el tour libre.'
}
function waitlist(){
 dialog('Lista de espera',`<div class="eyebrow">Simulación · Solo en esta pestaña</div>
 <p>La lista real aún no está abierta. Esta prueba no pide datos de contacto, no envía mensajes y no reserva una plaza.</p>
 ${beta.waiting()?'<p role="status"><strong>Solicitud simulada en espera.</strong> Puedes retirarla o seguir de visita.</p>'+btn('withdraw','Retirar solicitud ficticia','','ghost full'):
 '<label class="consent"><input type="checkbox" id="consent"> Quiero simular una solicitud para la beta.</label>'+btn('queue','Simular solicitud','','primary full')+'<p role="alert" id="waitStatus"></p>'}
 ${btn('access','← Volver al acceso','','link full')}
 ${btn('free','Seguir con el tour libre','','ghost full')}`)
}
function bindProfile(profile,resuming=false){
 const before=state
 memory.set(w.key,{state,saved})
 account=profile
 const model=scopeWalk(catalog(data,w.route.id),profile)
 const row=planRow(model)||memory.get(model.key)||loadState(model,storage,Date.now())
 if(expired.delete(model.key))row.warning=t('El progreso guardado caducó.')
 w=model;state=row.saved||row.plan||memory.has(w.key)?row.state:before
 if(!resuming&&state.order.includes(before.selected))state={...state,selected:before.selected}
 previous=null;saved=row.saved;render(true)
 if(row.warning)message(t(row.warning))
 else if(!row.saved&&!row.plan&&!memory.has(w.key)&&(older=findOlder(w,storage,Date.now()))){offerOlder();return 'older'}
 return row.warning
}
function leaveProfile(){
 if(w)memory.set(w.key,{state,saved})
 account=null;pendingIntent=null;previous=null;closeModal()
 if(w&&!document.body.classList.contains('landing'))choose(w.route.id)
 $('profileExit').hidden=true;message(t('Sesión cerrada. Estás en el tour libre.'))
}
function resumeIntent(profile){
 const t=pendingIntent;pendingIntent=null
 if(!t||t.key!==w.key||!beta.canEnter(profile))return
 closeModal();const warning=bindProfile(profile,t.op==='resume')
 if(warning==='older')return
 if(t.op==='resume'){if(!warning)message('Copia del perfil abierta.');return}
 if(t.op==='toggle'||t.op==='add'){
   const had=state.order.includes(t.id)
   if(had!==t.had||had&&state.order.length===1){plan();return}
 }
 if(t.op==='save'&&saved){options();return}
 perform(t.op,t.id)
}
function lensOptions(id,active){
 const choices=data.contexts.filter(x=>x.placeIds.includes(id))
 return choices.length<2?'':`<div class="lenses" role="group" aria-label="${t('Cambiar enfoque')}">${choices.map(x=>btn('lens',esc(t(x.topic))+(choices.filter(y=>y.topic===x.topic).length>1?': '+esc(choices.filter(y=>y.topic===x.topic&&y.period===x.period).length>1?x.title:t(x.period)):''),x.id,'lens',`data-kind="${x.kind}" aria-pressed="${x.id===active.id}" data-place="${id}"`)).join('')}</div>`
}
function certainty(x){
 return x.kind==='legend'?t('Leyenda'):x.kind==='history'?t('Historia documentada'):x.kind==='observation'?t('Para mirar'):'Ficción'
}
function sourceBox(x,id){
 const p=id&&place(id),geo=p?.geo
 const links=x.sourceIds.map(k=>data.sources.find(s=>s.id===k)).map(s=>s.url?`<a href="${esc(s.url)}" rel="noreferrer noopener" target="_blank">${esc(s.title)} ↗</a>`:esc(s.title))
 return `<div class="source"><small>${esc(data.date(x.updatedOn))}${x.locale.split('-')[0]===LANG.split('-')[0]?'':' · '+esc(languageName(x.locale))}</small><p>${links.join('<br>')}</p>
 ${geo?`<details><summary>${t('Ubicación y procedencia')}</summary><p>${t('Punto aproximado. No señala una entrada.')} ${p.point[1]}, ${p.point[0]}.</p><a href="${esc(geo.link)}" target="_blank" rel="noreferrer noopener">${esc(geo.credit)} · ${esc(geo.license)} ↗</a></details>`:''}
 <small>${x.status==='approved'?t('Texto revisado.'):pub?t('Texto contrastado con las fuentes enlazadas. Sin comprobar en la calle.'):'Borrador privado · Sin revisión de campo.'}</small></div>`
}
function artwork(id){
 return data.meta.fictional?scene(id):postcard(data.meta.art)
}
// Opens the reader's own map application. Straight to the reference point, never a checked route.
function wayTo(id){
 const p=!data.meta.fictional&&walkingPlace(id).point
 return p?`<div class="line way-line">${btn('goto',t('Llévame ahí'),id)}<a class="way" target="_blank" rel="noreferrer noopener" href="https://www.google.com/maps/dir/?api=1&amp;travelmode=walking&amp;destination=${p[1]},${p[0]}">${t('Cómo llegar con Google Maps ↗')}</a></div>`:''
}
const contact={name:'',mail:''}
function feedback(){
 dialog(t('Cuéntanos qué tal'),`<p>${t('Tres preguntas. Escribe en tu idioma y envíalo como prefieras.')}</p>
 <label for="fb1">${t('¿Pudiste empezar y encontrar la primera parada?')}</label><textarea id="fb1" rows="2"></textarea>
 <label for="fb2">${t('¿Qué dato o indicación estaba mal o no se entendía?')}</label><textarea id="fb2" rows="2"></textarea>
 <label for="fb3">${t('¿Harías otro paseo así? ¿Por qué?')}</label><textarea id="fb3" rows="2"></textarea>
 ${contact.mail?btn('sendmail',t('Enviar por correo'),'','primary full'):''}${btn('sendshare',navigator.share?t('Compartir mi respuesta'):t('Copiar mi respuesta'),'',contact.mail?'ghost full':'primary full')}
 <p id="fbStatus" role="status"></p><small>${t('Esta página no guarda ni envía nada por su cuenta. No incluyas datos personales de otras personas.')}</small>`)
}
const feedbackText=()=>[brandName()+', beta'+(data?' · '+city:''),'1. '+t('Empezar')+': '+$('fb1').value,'2. '+t('Errores')+': '+$('fb2').value,'3. '+t('Repetir')+': '+$('fb3').value].join('\n')
async function sendFeedback(op){
 const text=feedbackText(),out=$('fbStatus')
 if(op==='sendmail'){location.href='mailto:'+contact.mail+'?subject='+encodeURIComponent(brandName()+': '+t('Cuéntanos qué tal'))+'&body='+encodeURIComponent(text);return}
 try{
   if(navigator.share)await navigator.share({title:brandName(),text})
   else{await navigator.clipboard.writeText(text);out.textContent=t('Copiado. Pégalo en un mensaje a quien te pasó el enlace.')}
 }catch(e){if(e.name!=='AbortError')out.textContent=t('No se pudo. Selecciona el texto y cópialo a mano.')}
}
function privacy(){
 const part=(head,body)=>`<p><strong>${t(head)}</strong> ${t(body)}</p>`
 dialog(t('Privacidad y aviso'),`<p><strong>${t('Quién responde.')}</strong> ${esc(contact.name||brandName())}${contact.mail?', '+esc(contact.mail):''}. ${t('Es un proyecto personal, sin publicidad ni ventas.')}</p>
 ${part('Qué guardamos.','Pasear es gratis y sin cuenta, y las paradas que marcas se borran al cerrar la pestaña. Tus favoritos, los planes que guardes y si quieres ver las calles quedan en este navegador (localStorage). Si creas una cuenta opcional para personalizar, guardamos tu correo y el hash de tu contraseña, copiamos en ella tus favoritos y tus planes y usamos una cookie técnica de sesión (ot_session, HttpOnly, 30 días). En aportaciones públicas y en intentos de entrar o registrarse guardamos un hash de tu IP (y del correo al entrar), solo contra spam y abusos. Para mejorar la guía en beta podemos contar las visitas con Cloudflare Web Analytics y ver, con Microsoft Clarity, mapas de calor y cómo se usan las páginas (clics, desplazamiento y repeticiones de la visita con lo que escribes oculto). Ninguna de las dos usa cookies aquí; ambas reciben tu dirección IP y datos técnicos del navegador. Si pulsas ◎, Clarity deja de grabar. Qué hace Microsoft con esos datos: privacy.microsoft.com. Sin publicidad.')}
 ${part('Si aportas algo.','Guardamos el texto, el idioma, la fuente y la firma que escribas, para revisarlo y publicarlo. Tu dirección IP solo se usa, transformada, para limitar el abuso durante un día. Puedes pedir que lo borremos.')}
 ${part('Quién recibe datos técnicos.','El alojamiento recibe tu dirección IP, como cualquier web. Si activas las calles, OpenStreetMap recibe tu IP y la zona del mapa que miras.')}
 ${part('Tu ubicación.','Solo se usa si pulsas ◎. No se guarda y desaparece al cerrar. Si pides una ruta a pie, tu posición y el destino se envían a routing.openstreetmap.de, de la asociación FOSSGIS, que los registra.')}
 ${part('Antes de caminar.','Los puntos son aproximados y el recorrido no se ha comprobado en la calle. Respeta las señales, el tráfico y los accesos. Los horarios pueden cambiar.')}
 <p>${btn('feedback',t('¿Ves un error? Cuéntanoslo'),'','link')}</p>`)
}
function publicOptions(){
 dialog(t('Sobre {0}',brandName()),`<p>${t('Paseos cortos para entender una ciudad por tu cuenta, con relatos breves y sus fuentes.')}</p>
 <p>${t('Tus visitas se conservan hasta que cierres esta pestaña. Los textos siguen si pierdes la cobertura.')}</p>
 <label for="langHere">${t('Idioma')}</label>${languageMenu('langHere')}
 <label for="streetsPref">${t('Calles de OpenStreetMap')}</label>${streetsMenu()}
 <a class="way" href="${BASE+langPath()}cuenta/">${t('Mi cuenta y favoritos')}</a>
 ${btn('contribute',contributionWords()[0],view==='walk'?state.selected:'','primary full')}<a class="way" href="${BASE+langPath()}traducir/">${t('Traduce a tu idioma')}</a>
 ${data&&!document.body.classList.contains('landing')?btn('sharewalk',ratingWords()[8],'','ghost full'):''}
 ${btn('feedback',t('Cuéntanos qué tal'),'','ghost full')}${btn('privacy',t('Privacidad y aviso'),'','ghost full')}
 <h3>${t('Créditos')}</h3><p>Wikidata (CC0), Wikipedia (CC BY-SA 4.0), © OpenStreetMap contributors (ODbL), routing.openstreetmap.de, Leaflet 1.9.4, Barlow (OFL).</p><details><summary>Leaflet</summary><pre style="white-space:pre-wrap">${esc(license)}</pre></details>`)
 bindLanguage('langHere')
 $('streetsPref').onchange=e=>chooseStreets(e.target.value)
}
function streetsMenu(){
 const now=readStreets(storage)
 return `<select id="streetsPref" class="full">${[['',t('Preguntar antes de cargarlas')],['si',t('Cargarlas siempre')],['no',t('No cargarlas')]].map(([v,name])=>`<option value="${v}" ${v===now?'selected':''}>${name}</option>`).join('')}</select>`
}
// Languages. Each one has its own address, so a shared link always opens in the language it was written in.
const same=code=>code.split('-')[0]===LANG.split('-')[0]
const foreign=entry=>!same(resolveLocale(entry.meta,LANG))||brief(entry).partial
// The guide's own pages live under the language prefix of the address.
const langPath=()=>LANG==='es'?'':LANG+'/'
const signedAs=user=>t('Salir · {0}',user?.displayName||user?.email||t('cuenta'))
function languageName(code){try{return new Intl.DisplayNames([LANG],{type:'language'}).of(code)}catch{return code}}
const languageMenu=id=>`<select id="${id}" class="langs" aria-label="${t('Idioma')}">${languages.map(x=>`<option value="${esc(x.path)}" lang="${esc(x.code)}" ${x.code===LANG?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`
function bindLanguage(id){const s=$(id);if(s)s.onchange=()=>{location.href=(BASE||'./')+s.value+location.hash}}
function otherLanguage(){
 const mine=(navigator.languages||[navigator.language]).map(x=>languages.find(l=>l.code.split('-')[0]===x.split('-')[0])).find(Boolean)
 return pub&&mine&&!same(mine.code)?`<p><a class="way" lang="${esc(mine.code)}" href="${esc((BASE||'./')+mine.path)}">${esc(mine.offer)}</a></p>`:''
}
// A plan file is read here, checked in full and shown before anything changes.
let incoming=null,reading=0
function planModel(namespace,preset){
 const entry=atlas.find(x=>x.meta.namespace===namespace)
 if(!entry)return null
 const d=destination(atlas,entry.meta.key,LANG)
 return d.collections.some(r=>r.id===preset)?scopeWalk(catalog(d,preset),account):null
}
function importForm(){
 incoming=null
 dialog('Importar un plan',`<p>Elige un archivo exportado desde esta guía. Se comprueba en este dispositivo y no se envía.</p>
 <label for="planFile">Archivo del plan</label><input type="file" id="planFile" class="full" accept=".json,application/json">
 <p id="planStatus" role="status"></p><div id="planUse" hidden>${btn('bring','Usar este plan','','primary full')}</div>${btn('cancel','Cancelar','','link full')}`)
 $('planFile').onchange=async e=>{
   const turn=++reading,file=e.target.files[0],out=$('planStatus'),use=$('planUse')
   incoming=null;use.hidden=true;out.textContent=''
   if(!file)return
   let result
   try{result=readPlan(file.size>planLimit?null:await file.text(),planModel)}catch{result={error:'No se pudo leer el archivo.'}}
   if(turn!==reading||!out.isConnected||!dlg.open)return
   if(result.error){out.textContent=result.error+' Tu plan no ha cambiado.';return}
   incoming=result
   const s=result.state,key=atlas.find(x=>x.meta.namespace===result.w.key.split(':')[3]).meta.key
   incoming.city=key
   out.textContent=cityFor(atlas.find(x=>x.meta.key===key))+' · '+result.w.route.title+'. '+s.order.length+(s.order.length===1?' parada, ':' paradas, ')+s.visited.length+(s.visited.length===1?' visita.':' visitas.')+(result.dropped?' '+result.dropped+(result.dropped===1?' lugar ya no está disponible.':' lugares ya no están disponibles.'):'')+' Sustituirá tu copia de este tour. Podrás deshacerlo.'
   use.hidden=false
 }
}
function bringPlan(){
 const x=incoming;incoming=null
 if(!x||x.w.owner!==account)return
 closeModal()
 const here=w.key===x.w.key,prior=here?{state,saved}:memory.get(x.w.key)||loadState(x.w,storage,Date.now())
 if(!here){
   memory.set(x.w.key,{state:x.state,saved:prior.saved})
   if(data.meta.key===x.city)choose(x.w.route.id);else changeDestination(x.city,x.w.route.id)
   bindProfile(account,true)
 }
 state=x.state;previous=prior.state;tab('walk')
 message(saved?'Plan importado y guardado.':'Plan importado. Solo en memoria hasta que lo guardes.')
 persist()
}
let older=null
function offerOlder(){
 const {order,visited}=older.state
 dialog(t('Tu copia es de una edición anterior'),`<p>${t('El contenido de {0} se ha actualizado desde que guardaste este plan.',esc(city))}</p>
 <p>${t('Puedes recuperar tu plan: {0} y {1}, en su orden.',tn(order.length,'{0} parada','{0} paradas'),tn(visited.length,'{0} visita','{0} visitas'))}${older.dropped?' '+tn(older.dropped,'{0} lugar ya no está disponible.','{0} lugares ya no están disponibles.'):''}</p>
 ${btn('adopt',t('Recuperar mi plan'),'','primary full')}
 ${btn('cancel',t('Ahora no'),'','ghost full')}
 <small>${t('Si no la recuperas, la copia anterior se conserva hasta que caduque.')}</small>`)
}
function adoptOlder(){
 if(!older)return
 const from=older;older=null
 previous=null;state=from.state;keepPlan(w,state)
 saved=writeState(w,state,storage,Date.now(),true)
 if(saved)try{localStorage.removeItem(from.key)}catch{}
 closeModal();tab('walk')
 message(saved?t('Plan recuperado y guardado.'):t('Plan recuperado solo en memoria. No se pudo guardar.'))
}
function accessNote(id,withSource=false){
 const a=place(id).access
 if(!a)return ''
 const s=data.sources.find(x=>x.id===a.sourceId)
 return `<p class="access"><strong>${t('Acceso.')}</strong> ${esc(a.note)}${withSource&&s?.url?` <a href="${esc(s.url)}" target="_blank" rel="noreferrer noopener">${t('Fuente')}, ${esc(data.date(a.checked))} ↗</a>`:''}</p>`
}
// The address keeps place in the walk (never progress, profile or position) so reload and Back work.
let restoring=false
const where=()=>[data.meta.key,w.route.id,view==='walk'?state.selected:view==='browse'?'_explorar':'_contexto'].join('/')
function navigate(path,replace=false){
 if(restoring)return
 const next=path?'#/'+path:'#/'
 if(location.hash===next||!path&&!location.hash)return
 try{history[replace?'replaceState':'pushState'](null,'',next)}catch{}
}
function openAddress(){
 pendingIntent=null;restoring=true
 try{
   const [key,preset,spot]=location.hash.replace(/^#\/?/,'').split(/[?&]/)[0].split('/')
   const entry=atlas.find(x=>x.meta.key===key)
   if(!entry)return homePage()
   if(packed(entry))return void fetchCity(entry,openAddress)
   const routes=entry.translations[resolveLocale(entry.meta,LANG)].collections
   wanted++
   if(!routes.some(r=>r.id===preset))return tours(key)
   closeModal()
   if(document.body.classList.contains('landing')||data?.meta.key!==key)changeDestination(key,preset)
   else if(w.route.id!==preset)choose(preset)
   const mode=({_explorar:'browse',_contexto:'context'})[spot]||'walk'
   if(view!==mode)tab(mode)
   if(mode==='walk'&&state.order.includes(spot)&&spot!==state.selected)action('select',spot)
 }catch{homePage()}
 finally{restoring=false}
}
// Rendering replaces the panel. Keep keyboard and screen reader users where they were.
function focusMark(){
 const el=document.activeElement
 if(el?.classList.contains('mapbadge'))return {pin:el.title}
 if(!el||!$('panel').contains(el)||!el.dataset?.op)return null
 return {op:el.dataset.op,id:el.dataset.id}
}
function restoreFocus(mark){
 if(!mark||dlg.open||document.activeElement!==document.body)return
 if(mark.pin)return [...document.querySelectorAll('.mapbadge')].find(x=>x.title===mark.pin)?.focus({preventScroll:true})
 const same=[...$('panel').querySelectorAll(`[data-op="${mark.op}"]`)].find(x=>x.dataset.id===mark.id&&!x.disabled&&x.offsetParent)
 const target=same||(view==='walk'?$('walk').querySelector('h1'):$('query'))
 target?.focus({preventScroll:true})
}
// Walking notes exist only for a checked, exactly matching pair of stops.
function legNote(from,to){
 const l=to&&legBetween(w,from,to)
 if(!l)return ''
 const facts=[l.minutes+' min a pie',l.steps?l.steps+(l.steps===1?' escalón':' escalones'):'sin escalones',l.crossing==='yes'?'cruce con tráfico':'']
 return `<details class="leg"><summary>Hasta ${nameOf(to)}. ${facts.filter(Boolean).join(', ')}</summary><p>${esc(l.directions)}</p>${l.steps&&l.stepFree==='yes'&&l.alternative?`<p><strong>Sin escalones.</strong> ${esc(l.alternative)}</p>`:l.steps?'<p><strong>Sin escalones.</strong> No hay un camino comprobado.</p>':''}<small>Comprobado a pie el ${esc(data.date(l.checkedOn))}.</small></details>`
}
// An installed copy must learn about corrections. The reader decides when to switch.
async function watchEdition(){
 try{
   const reg=await navigator.serviceWorker?.getRegistration('./')
   if(!reg?.active?.scriptURL.endsWith('/ot-sw.js'))return
   const offer=()=>{if(reg.waiting&&navigator.serviceWorker.controller)$('update').hidden=false}
   const follow=worker=>worker?.addEventListener('statechange',offer)
   offer();follow(reg.installing);reg.addEventListener('updatefound',()=>follow(reg.installing))
   $('updateNow').onclick=()=>{
     navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
     reg.waiting?.postMessage('activar')
   }
 }catch{}
}
