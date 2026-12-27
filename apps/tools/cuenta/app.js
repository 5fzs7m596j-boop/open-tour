import {t,tn,LANG,setI18n} from '../../../packages/core/i18n.mjs'
import {syncWants,releaseWants,wantSender} from '../../../packages/io/favorites.mjs'
const $=id=>document.getElementById(id)
const storage=()=>localStorage
const wantsOut=wantSender((...args)=>fetch(...args))
const OFFLINE='No hay conexión con el servidor. Inténtalo de nuevo.'
let user=null

const say=text=>{$('status').textContent=text}
const busy=on=>{for(const id of ['login','register','logout'])$(id).disabled=on}

function show(next){
  user=next
  $('state').textContent=user?t('Sesión iniciada como {0}',user.email):t('No has iniciado sesión.')
  $('signed').hidden=!user
  $('access').hidden=!!user
}

async function loadFavorites(){
  await syncWants(storage,user.id,wantsOut)
  const list=$('favorites')
  list.replaceChildren()
  $('noFavorites').hidden=true
  try{
    const reply=await fetch('/api/v1/me/favorites',{credentials:'include'})
    if(!reply.ok)throw Error(reply.status)
    const {places}=await reply.json()
    for(const place of places){
      const item=document.createElement('li'),link=document.createElement('a'),city=document.createElement('small')
      // The id answers under every language prefix; the listed path is the Spanish one.
      link.href=LANG==='es'?place.path:'/'+LANG+'/'+place.id.replace(':','/')+'/';link.textContent=place.name;city.textContent=place.city
      item.append(link,city);list.append(item)
    }
    $('noFavorites').hidden=places.length>0
  }catch{say(t('No se han podido cargar tus favoritos. Recarga para probar otra vez.'))}
}

function invalid(register){
  const email=$('email').value.trim(),password=$('pass').value
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return 'Escribe un correo válido.'
  if(password.length<10)return 'La contraseña necesita al menos 10 caracteres.'
  if(password.length>200)return 'La contraseña no puede pasar de 200 caracteres.'
  if(register&&!$('inviteBox').hidden&&!$('invite').value.trim())return 'Para crear la cuenta hace falta una invitación.'
  return ''
}

async function enter(path){
  const problem=invalid(path==='register')
  if(problem)return say(t(problem))
  say('');busy(true)
  try{
    const reply=await fetch('/api/v1/auth/'+path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('pass').value,invite:$('invite').value.trim()})})
    const body=await reply.json().catch(()=>({}))
    if(reply.status===429){
      const minutes=Math.ceil(Number(reply.headers.get('Retry-After')||60)/60)
      say(tn(minutes,'Demasiados intentos. Prueba de nuevo en {0} minuto.','Demasiados intentos. Prueba de nuevo en {0} minutos.'))
    }else if(!reply.ok)say(body.error?t(body.error):t('No se ha podido completar (error {0}).',String(reply.status)))
    else{
      $('pass').value='';$('invite').value=''
      show(body.user)
      await loadFavorites()
    }
  }catch{say(t(OFFLINE))}
  busy(false)
}

$('access').onsubmit=e=>{e.preventDefault();return enter('login')}
$('register').onclick=()=>enter('register')
$('logout').onclick=async()=>{
  say('');busy(true)
  try{
    await syncWants(storage,user.id,wantsOut)
    const reply=await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'})
    if(!reply.ok)throw Error(reply.status)
    releaseWants(storage,user.id)
    show(null)
  }catch{say(t(OFFLINE))}
  busy(false)
}

// The Spanish page needs no dictionary. Without one, the others fall back to Spanish.
async function loadWords(){
  if(LANG==='es')return
  try{setI18n({dict:(await (await fetch('/api/v1/i18n?locale='+LANG)).json()).strings})}catch{}
}

async function open(){
  await loadWords()
  try{
    const [config,session]=await Promise.all([
      fetch('/api/v1/config').then(r=>r.json()),
      fetch('/api/v1/auth/session',{credentials:'include'}).then(r=>r.json())
    ])
    $('inviteBox').hidden=!config.inviteOnly
    show(session.user||null)
    if(user)await loadFavorites()
  }catch{$('state').textContent=t(OFFLINE)}
}
open()
