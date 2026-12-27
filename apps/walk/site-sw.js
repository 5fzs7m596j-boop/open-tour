// Offline copy of the public guide. Pages and data come from the network first, so a corrected edition
// always wins while there is signal. Anything not listed here, accounts and editing included, is never touched.
const CACHE='ot-site-BUILD'
const SHELL=/^\/(?:(en|fr|de|it|pt)\/?)?$/
const DATA=/^\/api\/(?:v1\/(?:config|i18n|cities(?:\/[a-z0-9-]+)?|aportes)|aportes)$/
const STATIC=/^\/(?:(?:fonts|img)\/.+|favicon\.ico|apple-touch-icon\.png|manifest\.webmanifest)$/
const PATIENCE=4000

function kind(url){
  if(url.origin!==self.location.origin)return null
  const path=url.pathname==='/index.html'?'/':url.pathname
  const shell=path.match(SHELL)
  if(shell)return {key:url.origin+(shell[1]?'/'+shell[1]+'/':'/'),fresh:true}
  if(DATA.test(path))return {key:url.href,fresh:true}
  if(STATIC.test(path))return {key:url.href,fresh:false}
  return null
}
const keepable=res=>res.status===200&&!res.redirected&&!/no-store/i.test(res.headers.get('Cache-Control')||'')

async function download(request,key){
  const res=await fetch(request)
  if(keepable(res)){
    const copy=res.clone()
    await caches.open(CACHE).then(cache=>cache.put(key,copy)).catch(()=>{})
  }
  return res
}

// Network first. With a saved copy, a dead or very slow network does not leave the reader waiting.
async function fresh(saved,network){
  if(!saved)return network
  let timer
  const slow=new Promise(done=>timer=setTimeout(done,PATIENCE,saved))
  const answer=network.then(res=>res.status>=500?saved:res,()=>saved)
  return Promise.race([answer,slow]).finally(()=>clearTimeout(timer))
}

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('ot-site-')&&name!==CACHE)await caches.delete(name)
  await self.clients.claim()
})()))

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const found=kind(new URL(event.request.url))
  if(!found)return
  const saved=caches.match(found.key,{cacheName:CACHE,ignoreVary:true})
  // Fonts and pictures answer at once from the copy and refresh behind it.
  const network=download(event.request,found.key)
  event.waitUntil(network.catch(()=>{}))
  event.respondWith(saved.then(copy=>found.fresh?fresh(copy,network):copy||network))
})

self.addEventListener('message',event=>{
  if(event.data?.type!=='keep'||!Array.isArray(event.data.urls))return
  event.waitUntil(Promise.allSettled(event.data.urls.slice(0,200).map(async address=>{
    const url=new URL(address,self.location.origin),found=kind(url)
    if(found&&!await caches.match(found.key,{cacheName:CACHE,ignoreVary:true}))await download(url.href,found.key)
  })))
})
