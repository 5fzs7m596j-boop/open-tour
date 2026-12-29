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

// Read only this worker's public copies. A visible map may have finished before the city.
async function walkCopy({lang,city,route}){
  if(!['es','en','de','fr','it','pt'].includes(lang)||typeof city!=='string'||
    !/^[a-z0-9-]+$/.test(city)||typeof route!=='string'||!route)return false
  const locale=lang==='es'?'es-ES':lang
  const paths=[
    lang==='es'?'/':'/'+lang+'/', '/api/v1/config', '/api/v1/i18n?locale='+lang,
    '/api/v1/cities?locale='+lang, '/api/v1/cities/'+city+'?locale='+locale
  ]
  if(city==='segovia')paths.push('/img/segovia-centro.svg')
  const copies=await Promise.all(paths.map(path=>caches.match(self.location.origin+path,{cacheName:CACHE,ignoreVary:true})))
  if(!copies.every(res=>res&&keepable(res)))return false
  if(!copies[0].headers.get('Content-Type')?.startsWith('text/html'))return false
  if(city==='segovia'&&!copies[5].headers.get('Content-Type')?.startsWith('image/svg+xml'))return false
  const [config,dict,index,pack]=await Promise.all(copies.slice(1,5).map(res=>res.json()))
  return Array.isArray(config.languages)&&dict.locale===lang&&index.cities.some(c=>c.id===city)&&
    pack.meta.key===city&&pack.locale===locale&&pack.collections.some(w=>w.id===route)
}

self.addEventListener('message',event=>{
  if(event.data?.type==='walk-copy'){
    const port=event.ports?.[0]
    if(port)event.waitUntil(walkCopy(event.data).catch(()=>false).then(ok=>port.postMessage(ok)))
    return
  }
  if(event.data?.type!=='keep'||!Array.isArray(event.data.urls))return
  event.waitUntil(Promise.allSettled(event.data.urls.slice(0,200).map(async address=>{
    const url=new URL(address,self.location.origin),found=kind(url)
    if(found&&!await caches.match(found.key,{cacheName:CACHE,ignoreVary:true}))await download(url.href,found.key)
  })))
})
