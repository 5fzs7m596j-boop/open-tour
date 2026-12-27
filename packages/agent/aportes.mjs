// Buzón de aportaciones. Recibe de cualquiera, en cualquier idioma. Nada se ve hasta que una persona lo aprueba.
const clean=(v,max)=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max+1):''
const KEY=/^[a-z][a-z0-9-]{0,62}$/
export const PER_DAY=15
export function check(d){
 const bad=s=>{throw Object.assign(Error(s),{status:400})}
 if(!d||typeof d!=='object'||Array.isArray(d))bad('Formato no válido')
 if(d.web)bad('No aceptado')
 if(d.acepta!==true)bad('Falta aceptar las condiciones')
 let idioma='und';try{idioma=Intl.getCanonicalLocales(clean(d.idioma,35))[0]||'und'}catch{bad('Idioma no válido')}
 const one=(k,max,min=0)=>{const v=clean(d[k],max);if(v.length>max)bad(k+': demasiado largo');if(v.length<min)bad(k+': falta');return v}
 const base={tipo:d.tipo,idioma,idiomaEscrito:one('idiomaEscrito',60),ciudad:one('ciudad',63),firma:one('firma',60)}
 if(base.ciudad&&!KEY.test(base.ciudad))bad('Ciudad no válida')
 if(d.tipo==='historia'){
   const r={...base,lugar:one('lugar',63),donde:one('donde',120),titulo:one('titulo',90,1),texto:one('texto',1500,10),fuente:one('fuente',400)}
   if(r.lugar&&!KEY.test(r.lugar))bad('Lugar no válido')
   if(!r.ciudad&&!r.donde)bad('Falta el lugar')
   if(r.fuente){let u;try{u=new URL(r.fuente)}catch{bad('Enlace no válido')}if(u.protocol!=='https:'||u.username)bad('Enlace no válido');r.fuente=u.href}
   return r
 }
 if(d.tipo==='traduccion'){
   if(idioma==='und')bad('Falta el idioma')
   const rows=Object.entries(d.textos&&typeof d.textos==='object'?d.textos:{});if(!rows.length||rows.length>600)bad('Faltan textos')
   const textos={};for(const [k,v] of rows){if(k.length>600||typeof v!=='string')bad('Texto no válido');const s=clean(v,2500);if(!s)continue;if(s.length>2500)bad('Texto demasiado largo');textos[k]=s}
   if(!Object.keys(textos).length)bad('Faltan textos')
   return {...base,ciudad:base.ciudad||'interfaz',textos}
 }
 bad('Tipo no válido')
}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
export async function receive(kv,d,{ip='',salt='',now=new Date()}={}){
 const row=check(d),day=now.toISOString().slice(0,10),who='lim:'+(await digest(salt+day+ip)).slice(0,32),n=Number(await kv.get(who))||0
 if(n>=PER_DAY)throw Object.assign(Error('Límite diario'),{status:429})
 await kv.put(who,String(n+1),{expirationTtl:86400})
 const id=now.toISOString().replace(/\D/g,'').slice(0,14)+'-'+crypto.randomUUID().slice(0,8)
 await kv.put('pend:'+id,JSON.stringify({id,fecha:day,...row}),{expirationTtl:180*86400})
 return id
}
export async function published(kv,ciudad){return KEY.test(ciudad)?JSON.parse(await kv.get('pub:'+ciudad)||'[]'):[]}
export async function pending(kv,prefix='pend:'){
 const names=[];let cursor
 do{const p=await kv.list({prefix,cursor});names.push(...p.keys.map(k=>k.name));cursor=p.list_complete?null:p.cursor}while(cursor&&names.length<300)
 return (await Promise.all(names.slice(0,300).map(async k=>JSON.parse(await kv.get(k)||'null')))).filter(Boolean)
}
// aceptar: una historia se ve al momento; una traducción espera a entrar en el repositorio.
export async function decide(kv,{id,accion,ciudad,lugar,cambios={}}){
 if(!/^\d{14}-[0-9a-f]{8}$/.test(id||''))throw Object.assign(Error('No existe'),{status:404})
 if(accion==='retirar'){const rows=await published(kv,ciudad||'');await kv.put('pub:'+ciudad,JSON.stringify(rows.filter(x=>x.id!==id)));return {ok:true}}
 if(accion==='traida'){await kv.delete('trad:'+id);return {ok:true}}
 const row=JSON.parse(await kv.get('pend:'+id)||'null');if(!row)throw Object.assign(Error('No existe'),{status:404})
 if(accion==='rechazar'){await kv.delete('pend:'+id);return {ok:true}}
 if(accion!=='aceptar')throw Object.assign(Error('Acción no válida'),{status:400})
 if(row.tipo==='traduccion')await kv.put('trad:'+id,JSON.stringify(row))
 else{
   const x={...row,...Object.fromEntries(['titulo','texto','fuente','firma'].filter(k=>typeof cambios[k]==='string').map(k=>[k,cambios[k]])),ciudad:ciudad||row.ciudad,lugar:lugar||row.lugar}
   const ok=check({...x,acepta:true});if(!KEY.test(ok.ciudad||'')||!KEY.test(ok.lugar||''))throw Object.assign(Error('Elige ciudad y lugar antes de publicar'),{status:400})
   const {id:key,fecha}=row,rows=await published(kv,ok.ciudad);rows.unshift({id:key,fecha,lugar:ok.lugar,idioma:ok.idioma,titulo:ok.titulo,texto:ok.texto,fuente:ok.fuente,firma:ok.firma})
   await kv.put('pub:'+ok.ciudad,JSON.stringify(rows.slice(0,500)))
 }
 await kv.delete('pend:'+id);return {ok:true}
}
export async function allowed(request,secret){
 if(!secret||secret.length<16)return false
 const got=(request.headers.get('Authorization')||'').replace(/^Bearer /,''),[a,b]=await Promise.all([digest(got),digest(secret)])
 let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return !d
}
export const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}})
export async function body(request,max=250000){
 const raw=await request.text();if(raw.length>max)throw Object.assign(Error('Demasiado largo'),{status:413})
 try{return JSON.parse(raw)}catch{throw Object.assign(Error('JSON no válido'),{status:400})}
}
export const failed=e=>json({error:e.status?e.message:'Error interno'},e.status||500)
