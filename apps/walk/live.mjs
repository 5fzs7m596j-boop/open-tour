// Arranque contra la API, favoritos «Quiero ir», planes y cuentas reales.
import {start,reconcile} from '../../packages/core/walk.mjs'
import {readWants,toggleWantStored,syncWants,releaseWants,wantSender} from '../../packages/io/favorites.mjs'
import {planStops,planState,findPlan,keepPlanStored,pushPlans,syncPlans,planSender} from '../../packages/io/plans.mjs'
import {photoAt,photoSmall,photoLarge} from '../../packages/core/photos.mjs'
const brandName=()=>window.OT_BRAND||'Freeselftour'
const webFetch=(...args)=>fetch(...args)
const wantsOut=wantSender(webFetch),plansOut=planSender(webFetch)
function stablePoi(id){return data?.meta?.key&&id?data.meta.key+':'+id:id}
function wants(id){return readWants(storage).includes(stablePoi(id))}
function toggleWant(id){
  toggleWantStored(storage,stablePoi(id))
  if(account)syncWants(storage,account,wantsOut)
}
function paintWants(){for(const b of document.querySelectorAll('[data-want]'))b.outerHTML=wantButton(b.dataset.want)}
// The plan of the open walk as the reader state, or null if this account has none.
function planRow(model){
  if(!account||model.owner!==account)return null
  const plan=findPlan(storage,account,data.meta.key,data.meta.key+':'+model.route.id)
  const fitted=plan&&reconcile(model,planState(plan.stops))
  if(!fitted)return null
  const last=memory.get(model.key)?.state.selected
  if(fitted.state.order.includes(last))fitted.state.selected=last
  return {state:fitted.state,saved:false,plan:true}
}
function keepPlan(model,now){
  if(!account||model.owner!==account)return
  const plan={user:account,cityId:data.meta.key,baseTourId:data.meta.key+':'+model.route.id,locale:data.locale,title:model.route.title,stops:planStops(data.meta.key,now)}
  if(keepPlanStored(storage,plan,planStops(data.meta.key,start(model)),Date.now()))pushPlans(storage,account,plansOut)
}
async function syncAccount(){
  if(!account)return
  const user=account
  await Promise.all([syncWants(storage,user,wantsOut).then(paintWants),syncPlans(storage,user,plansOut)])
}
// Sends what is still pending while the session cookie is valid, then closes it.
async function signOut(){
  if(account){await Promise.all([syncWants(storage,account,wantsOut),pushPlans(storage,account,plansOut)]);releaseWants(storage,account)}
  await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'}).catch(()=>{})
}
window.addEventListener('online',()=>syncAccount())
window.addEventListener('pageshow',e=>{if(e.persisted)refreshSession().then(syncAccount)})
function wantButton(id){
  const on=wants(id)
  return `<button type="button" class="want ${on?'on':''}" data-want="${esc(id)}" aria-pressed="${on}">${on?'♥':'♡'} ${t('Quiero ir')}</button>`
}
function photoBox(id){
  const photos=place(id)?.photos||[]
  if(!photos.length)return ''
  return `<div class="photos">${photos.map(ph=>`<figure><picture><source media="(max-width: 600px)" srcset="${esc(photoAt(ph.file,photoSmall))}"><img src="${esc(photoAt(ph.file,photoLarge))}" alt="${esc(ph.caption||ph.title||'')}" loading="lazy" decoding="async"></picture><figcaption>${esc(ph.caption||'')} · ${esc(ph.author||'')} · <a href="${esc(ph.licenseUrl||ph.source)}" target="_blank" rel="noreferrer noopener">${esc(ph.license||'')}</a></figcaption></figure>`).join('')}</div>`
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-want]')
  if(!b)return
  e.preventDefault();e.stopPropagation()
  toggleWant(b.dataset.want)
  b.outerHTML=wantButton(b.dataset.want)
},true)

async function refreshSession(timeoutMs){
  let timer
  try{
    const controller=timeoutMs?new AbortController():null
    // Race the data only. A late response must never change the active account.
    const pending=fetch('/api/v1/auth/session',{credentials:'include',signal:controller?.signal}).then(r=>r.json())
    const j=controller?await Promise.race([pending,new Promise(done=>{
      timer=setTimeout(()=>{controller.abort();done(null)},timeoutMs)
    })]):await pending
    if(!j)return
    window.OT_USER=j.user||null
    account=j.user?j.user.id:null
    window.OT_INVITE_ONLY=!!j.inviteOnly
    if($('profileExit')){
      $('profileExit').hidden=!account
      $('profileExit').textContent=account?signedAs(j.user):' '
    }
  }catch{account=null}
  finally{clearTimeout(timer)}
}

function accountForm(mode){
  const invite=window.OT_INVITE_ONLY
  const title=mode==='register'?t('Crear cuenta'):t('Entrar')
  dialog(title,`
    <p>${t('El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.')}</p>
    <label>${t('Correo')}<input id="accEmail" class="full" type="email" autocomplete="username"></label>
    <label>${t('Contraseña')}<input id="accPass" class="full" type="password" minlength="10" autocomplete="${mode==='register'?'new-password':'current-password'}"></label>
    ${mode==='register'?`<small>${t('Mínimo 10 caracteres.')}</small>`:''}
    ${mode==='register'&&invite?`<label>${t('Invitación')}<input id="accInvite" class="full"></label>`:''}
    <p id="accStatus" role="status"></p>
    ${btn(mode==='register'?'doregister':'dologin',title,'','primary full')}
    ${mode==='register'?(invite?btn('waitlist',t('Lista de espera'),'','ghost full'):''):btn('goregister',invite?t('Tengo invitación'):t('Crear cuenta'),'','ghost full')}
    ${btn('cancel',t('Seguir sin personalizar'),'','link full')}`)
}
async function submitAuth(mode){
  const out=$('accStatus')
  const body={email:$('accEmail').value,password:$('accPass').value,invite:$('accInvite')?.value}
  try{
    const r=await fetch('/api/v1/auth/'+mode,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    const j=await r.json().catch(()=>({}))
    if(!r.ok){out.textContent=t(j.error||'No se pudo entrar');return}
    await refreshSession()
    await syncAccount()
    const intent=pendingIntent
    // Cleared first: closing the window with a pending intent means the reader gave it up.
    pendingIntent=null
    closeModal()
    if(intent&&account){
      bindProfile(account,true)
      const changed=['toggle','add'].includes(intent.op)&&state.order.includes(intent.id)!==intent.had
      if(changed)plan()
      else if(intent.op)perform(intent.op,intent.id)
    }
    message(t('Sesión abierta'))
  }catch{out.textContent=t('No se pudo entrar')}
}

// Bound the whole public response, including JSON, even on a stalled connection.
// Keep the request side-effect free until every response has passed validation.
async function guideData(lang){
  const controller=new AbortController()
  let timer
  async function get(path){
    const res=await fetch('/api/v1/'+path,{signal:controller.signal})
    if(!res.ok)throw Error(res.status)
    return res.json()
  }
  try{
    const locale=encodeURIComponent(lang)
    const requests=Promise.all([get('config'),get('i18n?locale='+locale),get('cities?locale='+locale)])
    const [cfg,dict,cities]=await Promise.race([requests,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('timeout')),12000)
    })])
    if(!Array.isArray(cfg.languages)||dict.locale!==lang||!dict.strings||
       typeof dict.strings!=='object'||Array.isArray(dict.strings)||
       !Array.isArray(cities.cities)||!cities.cities.length||
       !cities.cities.every(c=>c.id&&c.name))throw Error('catalogue')
    return [cfg,dict,cities]
  }catch(error){
    controller.abort()
    throw error
  }finally{clearTimeout(timer)}
}

async function startGuide(){
  const page=$('startPage')
  $('home').disabled=true
  page.innerHTML=$('bootPending').innerHTML
  try{
    await bootLive()
  }catch{
    page.innerHTML=$('bootError').innerHTML
    const retry=$('retryGuide')
    retry.onclick=()=>{
      if(!retry.isConnected||retry.disabled)return
      retry.disabled=true
      return startGuide()
    }
    showWaterClues()
    return
  }
  $('home').disabled=false
  keepOffline()
}

async function bootLive(){
  const lang=document.documentElement.lang||'es'
  const [cfg,dict,cities]=await guideData(lang)
  window.OT_BRAND=cfg.brand||'Freeselftour'
  window.OT_INVITE_ONLY=!!cfg.inviteOnly
  contact.name=cfg.name||''
  contact.mail=cfg.mail||''
  setI18n({
    dict:dict.strings||{},
    lang,
    base:'/',
    langs:(cfg.languages||[]).map(x=>({code:x.locale,name:x.name,offer:x.offer,path:x.locale==='es'?'':x.locale+'/'}))
  })
  document.title=brandName()
  const brand=$('home')
  if(brand){brand.setAttribute('aria-label',brandName()); brand.lastChild.textContent=brandName()}
  atlas=(cities.cities||[]).map(c=>({
    meta:{
      key:c.id, namespace:c.id, country:c.countryCode, countryName:c.country, zone:'UTC',
      bbox:[-180,-90,180,90], art:c.art, description:c.description, defaultLocale:'es-ES',
      locales:['es-ES','en','fr','de','it','pt'], fictional:false, periodOrder:[], labels:[c.id,c.country,'',c.art]
    },
    brief:{'es-ES':{name:c.name,tours:c.tours,description:c.description,country:c.country,partial:c.partial},[lang]:{name:c.name,tours:c.tours,description:c.description,country:c.country,partial:c.partial}},
    translations:{},
    people:[]
  }))
  await refreshSession(4000)
  // Before the first walk opens, so a plan made on another device is already there. A slow network does not hold the guide.
  await Promise.race([syncAccount(),new Promise(done=>setTimeout(done,4000))])
  if(pub){$('langBox').innerHTML=languageMenu('lang');bindLanguage('lang')}
  openAddress();opened=true
}

// The service worker takes over after the first visit, so it is told what this page has already loaded.
function keepOffline(){
  const workers=navigator.serviceWorker
  if(!workers)return
  const keep=worker=>worker?.postMessage({type:'keep',urls:[location.pathname,...performance.getEntriesByType('resource').map(x=>x.name)]})
  workers.addEventListener('controllerchange',()=>{keep(workers.controller);refreshWalkCopy()})
  window.addEventListener('online',refreshWalkCopy)
  window.addEventListener('offline',refreshWalkCopy)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshWalkCopy()})
  workers.register('/sw.js').then(()=>workers.ready).then(reg=>keep(reg.active)).catch(()=>{})
}

// A successful download is not proof of a cache write. Ask the controlling worker,
// without requesting the resources again or sending position, account or progress.
function cachedWalk(worker,request){
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel()
    function done(value){clearTimeout(timer);port1.close();resolve(value)}
    const timer=setTimeout(()=>done(false),1500)
    port1.onmessage=e=>done(e.data===true)
    try{worker.postMessage(request,[port2])}catch{done(false)}
  })
}

let copyCheck=0
async function refreshWalkCopy(){
  const turn=++copyCheck,el=$('walkCopy')
  if(!el||!navigator.serviceWorker||typeof MessageChannel==='undefined')return
  const worker=navigator.serviceWorker.controller
  el.textContent=''
  if(!worker||view!=='walk'||document.body.classList.contains('landing'))return
  const city=data.meta.key
  const request={type:'walk-copy',lang:LANG,city,route:w.route.id}
  const current=()=>turn===copyCheck&&el.isConnected&&view==='walk'&&
    worker===navigator.serviceWorker.controller&&!document.body.classList.contains('landing')
  // During a first visit the shell and the catalogue can still be in flight.
  for(const ms of [0,300,900,2400,6000,12000]){
    if(ms)await new Promise(resolve=>setTimeout(resolve,ms))
    if(!current())return
    if(!await cachedWalk(worker,request))continue
    if(!current())return
    const text={
      es:['Textos sin conexión','Textos y plano sin conexión'],
      en:['Text saved offline','Text and map saved offline'],
      de:['Texte offline verfügbar','Texte und Plan offline verfügbar'],
      fr:['Textes hors ligne','Textes et plan hors ligne'],
      it:['Testi disponibili offline','Testi e mappa disponibili offline'],
      pt:['Textos disponíveis offline','Textos e mapa disponíveis offline']
    }[LANG]
    if(text)el.textContent='✓ '+text[city==='segovia'?1:0]
    return
  }
}

startGuide()
