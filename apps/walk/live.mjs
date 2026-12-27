// Arranque contra la API, favoritos «Quiero ir» y cuentas reales.
const WANT_KEY='ot-quiero-ir-v1'
const brandName=()=>window.OT_BRAND||'Freeselftour'
function wantList(){try{return JSON.parse(localStorage.getItem(WANT_KEY)||'[]')}catch{return []}}
function saveWant(ids){try{localStorage.setItem(WANT_KEY,JSON.stringify([...new Set(ids)]))}catch{}}
function stablePoi(id){return data?.meta?.key&&id?data.meta.key+':'+id:id}
function wants(id){return wantList().includes(stablePoi(id))}
function toggleWant(id){
  const key=stablePoi(id), ids=wantList()
  saveWant(ids.includes(key)?ids.filter(x=>x!==key):ids.concat(key))
  if(account) syncFavorites()
}
async function syncFavorites(){
  try{
    await fetch('/api/v1/me/favorites',{method:'PUT',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({favorites:wantList()})})
  }catch{}
}
function wantButton(id){
  const on=wants(id)
  return `<button type="button" class="want ${on?'on':''}" data-want="${esc(id)}" aria-pressed="${on}">${on?'♥ Quiero ir':'♡ Quiero ir'}</button>`
}
function photoBox(id){
  const photos=place(id)?.photos||[]
  if(!photos.length)return ''
  return `<div class="photos">${photos.map(ph=>`<figure><img src="${esc(ph.file)}" alt="${esc(ph.caption||ph.title||'')}" loading="lazy"><figcaption>${esc(ph.caption||'')} · ${esc(ph.author||'')} · <a href="${esc(ph.licenseUrl||ph.source)}" target="_blank" rel="noreferrer noopener">${esc(ph.license||'')}</a></figcaption></figure>`).join('')}</div>`
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-want]')
  if(!b)return
  e.preventDefault();e.stopPropagation()
  toggleWant(b.dataset.want)
  b.outerHTML=wantButton(b.dataset.want)
},true)

async function refreshSession(){
  try{
    const r=await fetch('/api/v1/auth/session',{credentials:'include'})
    const j=await r.json()
    window.OT_USER=j.user||null
    account=j.user?j.user.id:null
    window.OT_INVITE_ONLY=!!j.inviteOnly
    if($('profileExit')){
      $('profileExit').hidden=!account
      $('profileExit').textContent=account?('Salir · '+(j.user.displayName||j.user.email)):' '
    }
  }catch{account=null}
}

function accountForm(mode){
  const invite=window.OT_INVITE_ONLY
  dialog(mode==='register'?'Crear cuenta':'Entrar',`
    <p>El paseo preparado sigue siendo libre. La cuenta sirve para personalizar y sincronizar tu plan.</p>
    <label>Correo<input id="accEmail" class="full" type="email" autocomplete="username"></label>
    <label>Contraseña<input id="accPass" class="full" type="password" autocomplete="${mode==='register'?'new-password':'current-password'}"></label>
    ${mode==='register'&&invite?'<label>Invitación<input id="accInvite" class="full"></label>':''}
    <p id="accStatus" role="status"></p>
    ${btn(mode==='register'?'doregister':'dologin',mode==='register'?'Crear cuenta':'Entrar','','primary full')}
    ${mode==='register'?(invite?btn('waitlist','Lista de espera','','ghost full'):''):btn('goregister',invite?'Tengo invitación':'Crear cuenta','','ghost full')}
    ${btn('cancel','Seguir sin personalizar','','link full')}`)
}
async function submitAuth(mode){
  const out=$('accStatus')
  const body={email:$('accEmail').value,password:$('accPass').value,invite:$('accInvite')?.value}
  try{
    const r=await fetch('/api/v1/auth/'+mode,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    const j=await r.json().catch(()=>({}))
    if(!r.ok){out.textContent=j.error||'No se pudo entrar';return}
    await refreshSession()
    const intent=pendingIntent
    closeModal()
    if(intent){
      bindProfile(account.id||'user',true)
      if(intent.op)perform(intent.op,intent.id)
    }
    message('Sesión abierta')
  }catch{out.textContent='No se pudo entrar'}
}

async function bootLive(){
  const lang=document.documentElement.lang||'es'
  const [cfg, dict, cities]=await Promise.all([
    fetch('/api/v1/config').then(r=>r.json()),
    fetch('/api/v1/i18n?locale='+encodeURIComponent(lang)).then(r=>r.json()),
    fetch('/api/v1/cities?locale='+encodeURIComponent(lang)).then(r=>r.json())
  ])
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
  await refreshSession()
  if(pub){$('langBox').innerHTML=languageMenu('lang');bindLanguage('lang')}
  openAddress();opened=true
}

bootLive().catch(()=>{
  $('startPage').innerHTML='<div class="intro"><h1>No se ha podido abrir la guía</h1><p>Comprueba la conexión y recarga.</p></div>'
})
