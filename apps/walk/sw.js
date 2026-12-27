const expected='DIGEST'
const cacheName='ot-v05-'+expected
const url=new URL('index.html',self.registration.scope).href
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const res=await fetch(url,{cache:'no-store'})
 if(!res.ok)throw Error('Descarga incompleta')
 const body=await res.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',body)
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==expected)throw Error('Versión incorrecta')
 await (await caches.open(cacheName)).put(url,new Response(body,{headers:res.headers})) // A redirected response cannot answer a navigation.
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('ot-v')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||![url,self.registration.scope].includes(event.request.url.split('#')[0]))return
 event.respondWith((async()=>{
   const store=await caches.open(cacheName)
   return await store.match(url)||fetch(event.request)
 })())
})

// The page asks for this only after the reader accepts the new edition.
self.addEventListener('message',event=>{if(event.data==='activar')self.skipWaiting()})
