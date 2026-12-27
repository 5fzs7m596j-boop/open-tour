#!/usr/bin/env node
import {createHash} from 'node:crypto'
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public')
const read = p => readFileSync(join(root, p), 'utf8')

const IMPORT = /^import \{([^}\n]+)\} from '([^'\n]+)'$/
function module(path, known) {
  const text = read(path)
  const lines = text.split('\n').filter(l => /^\s*import\b/.test(l) && !/import\s*\(/.test(l))
  const imports = [...text.matchAll(/^import \{([^}\n]+)\} from '([^'\n]+)'$/gm)]
  if (lines.length !== imports.length) throw new Error(path + ': import no admitido')
  for (const [, names, target] of imports) {
    const source = join(dirname(path), target).replaceAll('\\', '/')
    if (!known[source]) throw new Error(path + ': ' + source + ' debe ir antes')
    for (const name of names.split(',').map(s => s.trim())) {
      if (!known[source].has(name)) throw new Error(path + ': ' + source + ' no exporta ' + name)
    }
  }
  known[path] = new Set([...text.matchAll(/^export (?:async )?(?:function\*?|const|let|class)\s+([\w$]+)/gm)].map(m => m[1]))
  return text.replace(/^export /gm, '').replace(/^import \{[^}\n]+\} from '[^'\n]+'\n?/gm, '')
}
function joinModules(paths) {
  const known = {}
  return paths.map(p => module(p, known)).join('\n')
}

rmSync(out, {recursive: true, force: true})
mkdirSync(out, {recursive: true})
cpSync(join(root, 'apps/site/img'), join(out, 'img'), {recursive: true})
cpSync(join(root, 'vendor/fonts'), join(out, 'fonts'), {recursive: true})
writeFileSync(join(out, 'img/icono.svg'), read('apps/site/simbolo.svg'))

const parts = [
  'packages/core/i18n.mjs', 'packages/core/atlas.mjs', 'packages/core/walk.mjs', 'packages/core/catalog.mjs',
  'packages/io/store.mjs', 'apps/walk/art.mjs', 'apps/walk/cover.mjs', 'packages/core/access.mjs',
  'packages/core/beta.mjs', 'packages/core/route.mjs', 'packages/maps/geo.mjs', 'apps/walk/entry.mjs',
  'apps/walk/people.mjs', 'apps/walk/nav.mjs', 'packages/maps/map.mjs', 'apps/walk/app.mjs', 'apps/walk/live.mjs'
]
let source = joinModules(parts)
source = source.replace('/*PUBLIC*/false', 'true').replace('/*INBOX*/false', 'true').replace("/*ISSUES*/''", "''").replace('/*QR*/', '""')

const faces = [['Barlow', 400, 'barlow-400'], ['Barlow', 600, 'barlow-600'], ['Barlow Condensed', 600, 'barlow-condensed-600']]
const fonts = faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}.woff2) format("woff2")}`).join('')
  + faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}`).join('')
const css = read('vendor/leaflet.css').replace(/url\(images\/.*?\)/g, 'none')
const leaflet = read('vendor/leaflet.js').split('//# sourceMappingURL')[0]
const license = read('vendor/Leaflet-LICENSE.txt')

function page(lang) {
  const dir = ['ar', 'he', 'fa', 'ur'].includes(lang) ? 'rtl' : 'ltr'
  const html = read('apps/walk/shell.html')
    .replace('<html lang="es"', `<html lang="${lang}" dir="${dir}"`)
    .replace('/*CSS*/', fonts + css + read('apps/walk/style.css') + read('apps/walk/landing.css') + read('apps/walk/marca.css'))
    .replace('/*LEAFLET*/', leaflet)
    .replace('/*APP*/', `'use strict';\n(()=>{\nconst license=${JSON.stringify(license)}\n${source}\n})();`)
  return html
}

writeFileSync(join(out, 'index.html'), page('es'))
for (const lang of ['en', 'fr', 'de', 'it', 'pt']) {
  mkdirSync(join(out, lang), {recursive: true})
  writeFileSync(join(out, lang, 'index.html'), page(lang))
}

const admin = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Freeselftour · Admin</title>
<style>body{font:16px/1.45 Barlow,system-ui,sans-serif;max-width:920px;margin:auto;padding:20px;color:#17211e}input,textarea,select,button{font:inherit}button{background:#1d4e9e;color:#fff;border:0;border-radius:8px;padding:8px 12px}article{border:1px solid #d5dbd8;border-radius:10px;padding:12px;margin:10px 0}textarea{width:100%;min-height:70px}</style>
<h1>Administración</h1>
<p>Edita ciudades, lugares, tours y relatos. Publicar no necesita un pull request.</p>
<label>Clave de administración <input id="token" type="password" autocomplete="off"></label>
<button id="open">Abrir</button>
<p id="status"></p>
<div id="app"></div>
<script>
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
</script>`

const moderar = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Freeselftour · Moderar</title>
<style>body{font:16px/1.45 Barlow,system-ui,sans-serif;max-width:820px;margin:auto;padding:20px;color:#17211e}article{border:1px solid #d5dbd8;border-radius:10px;padding:12px;margin:12px 0}textarea,input,select,button{font:inherit}button{background:#1d4e9e;color:#fff;border:0;border-radius:8px;padding:8px 12px;margin-right:6px}</style>
<h1>Revisar aportaciones</h1>
<label>Clave <input id="key" type="password"></label> <button id="open">Abrir</button>
<p id="status"></p><div id="list"></div>
<script>
const $=id=>document.getElementById(id)
const api=async(method,data)=>{const r=await fetch('/api/moderar',{method,headers:{Authorization:'Bearer '+$('key').value,'Content-Type':'application/json'},body:data&&JSON.stringify(data)});const j=await r.json().catch(()=>({error:'Sin respuesta'}));if(!r.ok)throw Error(j.error||r.status);return j}
$('open').onclick=async()=>{
  try{
    sessionStorage.setItem('ot-mod',$('key').value)
    const d=await api('GET')
    $('list').innerHTML=''
    for(const x of d.pendientes){
      const box=document.createElement('article')
      box.innerHTML='<p>'+x.fecha+' · '+(x.ciudad||'')+' · '+(x.lugar||x.donde||'')+'</p><h2>'+(x.titulo||x.tipo)+'</h2><p>'+(x.texto||'')+'</p>'
      const yes=document.createElement('button'); yes.textContent='Publicar'
      const no=document.createElement('button'); no.textContent='Descartar'
      yes.onclick=async()=>{await api('POST',{id:x.id,accion:'aceptar',ciudad:x.ciudad,lugar:x.lugar});box.remove()}
      no.onclick=async()=>{await api('POST',{id:x.id,accion:'rechazar'});box.remove()}
      box.append(yes,no); $('list').append(box)
    }
    $('status').textContent=d.pendientes.length+' por revisar'
  }catch(e){$('status').textContent=e.message}
}
$('key').value=sessionStorage.getItem('ot-mod')||''
</script>`

const cuenta = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Freeselftour · Cuenta</title>
<style>body{font:16px/1.45 Barlow,system-ui,sans-serif;max-width:520px;margin:auto;padding:20px;color:#17211e}input,button{font:inherit;display:block;width:100%;margin:8px 0;padding:10px}button{background:#1d4e9e;color:#fff;border:0;border-radius:8px}</style>
<h1>Cuenta</h1>
<p>El paseo libre no necesita cuenta. Aquí puedes entrar para sincronizar planes y favoritos.</p>
<label>Correo<input id="email" type="email"></label>
<label>Contraseña<input id="pass" type="password"></label>
<label>Invitación, si hace falta<input id="invite"></label>
<button id="login">Entrar</button>
<button id="register">Crear cuenta</button>
<button id="logout">Salir</button>
<p id="status"></p>
<script>
const $=id=>document.getElementById(id)
async function go(path){
  const r=await fetch(path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('pass').value,invite:$('invite').value})})
  const j=await r.json().catch(()=>({})); $('status').textContent=r.ok?(j.user.email+' · sesión abierta'):(j.error||r.status)
}
$('login').onclick=()=>go('/api/v1/auth/login')
$('register').onclick=()=>go('/api/v1/auth/register')
$('logout').onclick=async()=>{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});$('status').textContent='Sesión cerrada'}
fetch('/api/v1/auth/session',{credentials:'include'}).then(r=>r.json()).then(j=>{$('status').textContent=j.user?j.user.email:'Sin sesión'})
</script>`

const traducir = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Freeselftour · Traducir</title>
<style>body{font:16px/1.45 Barlow,system-ui,sans-serif;max-width:720px;margin:auto;padding:20px;color:#17211e}textarea,input,button,select{font:inherit}textarea{width:100%}</style>
<h1>Traduce a tu idioma</h1>
<p>El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.</p>
<label>Ciudad <select id="pack"><option>segovia</option><option>salzburgo</option><option>madrid</option><option>munich</option><option>interfaz</option></select></label>
<label>Idioma <input id="lang"></label>
<button id="start">Cargar</button>
<div id="list"></div>
<label><input type="checkbox" id="ok"> El texto es mío y permito que se revise.</label>
<button id="go">Enviar</button>
<p id="status"></p>
<script>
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
</script>`

mkdirSync(join(out, 'admin'), {recursive: true})
mkdirSync(join(out, 'moderar'), {recursive: true})
mkdirSync(join(out, 'cuenta'), {recursive: true})
mkdirSync(join(out, 'traducir'), {recursive: true})
writeFileSync(join(out, 'admin/index.html'), admin)
writeFileSync(join(out, 'moderar/index.html'), moderar)
writeFileSync(join(out, 'cuenta/index.html'), cuenta)
writeFileSync(join(out, 'traducir/index.html'), traducir)
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n')
console.log('public listo', createHash('sha256').update(readFileSync(join(out, 'index.html'))).digest('hex').slice(0, 12))
