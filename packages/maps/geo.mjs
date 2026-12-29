// No server-side GPS. No street tiles until the reader accepts, and never from a loose file.
export function streetsAllowed(place){
 return place.protocol==='https:'||place.protocol==='http:'&&['localhost','127.0.0.1'].includes(place.hostname)
}
// The same-origin drawing is a reference, never a walking route or a request for live tiles.
function segoviaPlan(map,paint){
 const [caption,offline]=({
   es:['Plano orientativo','Sin fondo de calles en línea. El plano local sigue disponible.'],
   en:['Sketch map','Online streets are unavailable. The local map is still here.'],
   de:['Übersichtsplan','Die Online-Karte ist nicht verfügbar. Der Stadtplan bleibt sichtbar.'],
   fr:['Plan indicatif','Le fond de carte en ligne est indisponible. Le plan local reste visible.'],
   it:['Mappa indicativa','La mappa online non è disponibile. Puoi usare la pianta locale.'],
   pt:['Mapa indicativo','O mapa online não está disponível. O mapa local continua visível.']
 })[LANG]||[]
 const url='/img/segovia-centro.svg'
 const workers=navigator.serviceWorker,first=workers&&!workers.controller
 const image=L.imageOverlay(url,[[40.9457,-4.1353],[40.95465,-4.1158]],
   {pane:'tilePane',className:'town-plan',interactive:false,alt:'',zIndex:0})
 // Centre each street name on the street itself, or leave it out if a pin needs the space.
 const roads=[
   ['Juan Bravo',40.94818,-4.12106,14.4],
   ['Daoíz',40.95182,-4.12823,14.4],
   ['Marqués del Arco',40.95073,-4.12564,15.2],
   ['Cervantes',40.94789,-4.11954,15.4],
   ['Obispo Gandásegui',40.94855,-4.11943,16],
   ['Trinidad',40.95118,-4.12275,15.4],
   ['Paseo del Salón',40.94845,-4.12269,15.6],
   ['Judería Vieja',40.94952,-4.12429,16],
   ['Isabel la Católica',40.9498,-4.12389,16.6],
   ['Escaleras de Santa Columba',40.94838,-4.11824,17.4]
 ].map(([name,lat,lon,minZoom])=>({name,lat,lon,minZoom}))
 let ready=false,visible=false,disposed=false
 function show(online){
   visible=ready&&!online
   if(image.getElement())image.getElement().hidden=!visible
   for(const road of roads)if(road.label)road.label.hidden=true
   return visible?caption:null
 }
 function labels(boxes,width,height){
   if(!visible||!width||!height)return
   for(const road of roads){
     const {name,lat,lon,minZoom}=road
     if(road.label)road.label.hidden=true
     if(map.getZoom()<minZoom)continue
     const {x,y}=map.latLngToContainerPoint([lat,lon])
     if(x<0||y<0||x>width||y>height)continue
     if(!road.label){
       const label=road.label=L.DomUtil.create('span','street-name leaflet-zoom-hide',map.getPane('overlayPane'))
       label.textContent=name;label.setAttribute('aria-hidden','true')
     }
     const label=road.label
     label.hidden=false
     const dx=label.offsetWidth/2+4,dy=label.offsetHeight/2+3
     if(x-dx<5||x+dx>width-62||y-dy<63||y+dy>height-72||
        boxes.some(([l,t,r,b])=>x-dx<r&&x+dx>l&&y-dy<b&&y+dy>t)){
       label.hidden=true;continue
     }
     L.DomUtil.setPosition(label,map.latLngToLayerPoint([lat,lon]))
     boxes.push([x-dx,y-dy,x+dx,y+dy])
   }
 }
 function update(value){
   if(disposed)return
   // The map can be in flight during both the initial resource scan and worker activation.
   if(first&&value)workers.ready.then(reg=>reg.active?.postMessage({type:'keep',urls:[url]})).catch(()=>{})
   ready=value;paint()
 }
 return {start(){image.on('load',()=>update(true)).on('error',()=>update(false)).addTo(map)},
   show,labels,offline:()=>visible?offline:null,dispose(){disposed=true}}
}
export function pilotMap(root,select,notify,onDrag){
 const map=L.map(root,{zoomControl:false,scrollWheelZoom:false,attributionControl:false,zoomSnap:.1,minZoom:10,maxZoom:18})
 const [west,south,east,north]=data.meta.bbox
 const bounds=L.latLngBounds([south,west],[north,east<west?east+360:east])
 map.setMaxBounds(bounds.pad(.5));map.setView(bounds.getCenter(),14)
 L.control.scale({imperial:false,position:'bottomleft',maxWidth:78}).addTo(map)
 const xy=p=>[p.point[1],p.point[0]+(east<west&&p.point[0]<west?360:0)]
 const layer=L.layerGroup().addTo(map)
 let items=[],tiles,timeout,loaded=false,resume=false,dot,halo,trailLine,tracking=false
 root.classList.add('coordinateGrid')
 const cred=$('credit')
 cred.hidden=false
 cred.innerHTML='<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/Wikidata:Licensing">Wikidata</a>'
 // A static itinerary belongs to the local drawing only. Never mix it with GPS.
 let sketch,guidePoints,planVisible=false
 function paintSketch(){
   const visible=planVisible&&guidePoints&&!dot&&!trailLine
   if(!visible){sketch?.remove();sketch=null;return}
   if(sketch)return
   const line=guidePoints.map(ll)
   const opts={interactive:false,smoothFactor:0}
   sketch=L.layerGroup([
     L.polyline(line,{...opts,color:'#fff',weight:7,opacity:.9}),
     L.polyline(line,{...opts,color:'#17614b',weight:4,dashArray:'6 7',className:'walk-guide'})
   ]).addTo(map)
 }
 const plan=data.meta.key==='segovia'&&pub&&streetsAllowed(location)?segoviaPlan(map,paintBase):null
 function paintBase(){
   const label=plan?.show(loaded)
   $('caption').textContent=tiles&&!loaded?t('Cargando…'):label||t('Posiciones aproximadas')
   planVisible=!!label;paintSketch()
   if(plan)spacePins()
 }
 paintBase()
 plan?.start()
 function padding(){
   return plan&&root.offsetWidth<510&&root.offsetHeight>=295
     ? {paddingTopLeft:[42,82],paddingBottomRight:[84,91]}
     : {paddingTopLeft:[53,93],paddingBottomRight:[99,104]}
 }
 function fit(){
   if(!root.offsetWidth||!root.offsetHeight)return
   map.invalidateSize(false)
   if(tracking&&dot){map.panTo(dot.getLatLng(),{animate:false});return}
   map.fitBounds(items.length?items.map(x=>xy(x.place)):bounds,{...padding(),maxZoom:17,animate:false})
 }
 function draw(stops,current,s,reset,points){
   if(points!==guidePoints){
     sketch?.remove();sketch=null;guidePoints=points
     paintSketch()
   }
   items=stops;layer.clearLayers()
   if(reset)fit()
   for(const {id,place:p} of stops){
     const n=s.order.indexOf(id)+1
     const status=!n?'':s.visited.includes(id)?'done':s.skipped.includes(id)?'skip':''
     const marker=L.marker(xy(p),{icon:L.divIcon({className:'mapbadge '+status+(id===current?' active':''),iconSize:[44,44],html:'<span>'+(status==='done'?'✓':status==='skip'?'–':n||'+')+'</span>'}),title:p.name,keyboard:true,zIndexOffset:id===current?900:0}).addTo(layer)
     marker.on('click',()=>select(id))
     const el=marker.getElement();el.setAttribute('aria-label',p.name+(n?', '+t('parada {0}',n):'')+(status==='done'?', '+t('Visitada').toLowerCase():status==='skip'?', '+t('Omitida').toLowerCase():''));el.setAttribute('role','button');el.setAttribute('aria-pressed',id===current)
     el.addEventListener('keydown',e=>{
       if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(id)}
     })
     const label=document.createElement('b');label.textContent=p.name;el.append(label)
     if(id===current)el.setAttribute('aria-current','location')
     if(id===current&&!tracking){
       map.panInside(xy(p),{...padding(),animate:false})
     }
   }
   spacePins()
 }
 // Fan out crowded targets only. The dots retain their geographic position.
 function spacePins(){
   const used=[],gap=plan||layer.getLayers().length>5?46:53
   const pins=layer.getLayers()
   // Reserve the selected stop's true position before moving neighbouring badges.
   if(plan)pins.sort((a,b)=>b.options.zIndexOffset-a.options.zIndexOffset)
   for(const pin of pins){
     const el=pin.getElement(),p=map.latLngToContainerPoint(pin.getLatLng())
     let x=0,y=0
     for(let i=0;i<(plan?144:48)&&used.some(q=>Math.abs(q.x-p.x-x)<gap&&Math.abs(q.y-p.y-y)<gap);i++){
       const a=Math.PI*(i%8)/4,rad=(plan?8:gap+3)*(1+Math.floor(i/8))
       x=Math.round(Math.cos(a)*rad);y=Math.round(Math.sin(a)*rad)
       if(p.x+x<25||p.x+x>root.offsetWidth-78||p.y+y<77||p.y+y>root.offsetHeight-(plan?81:89))x=y=0
     }
     used.push({x:p.x+x,y:p.y+y,el})
     el.classList.toggle('offset',Math.hypot(x,y)>18)
     el.style.translate=x+'px '+y+'px'
     el.style.setProperty('--dx',-x+'px');el.style.setProperty('--dy',-y+'px')
     el.style.setProperty('--length',Math.hypot(x,y)+'px')
     el.style.setProperty('--angle',Math.atan2(-y,-x)+'rad')
   }
   const boxes=used.map(({x,y})=>[x-27,y-27,x+27,y+27])
   for(const {x,y,el} of used){
     const label=el.querySelector('b')
     if(!label)continue
     label.hidden=true
     if(root.offsetWidth<550&&!el.classList.contains('active'))continue
     if(root.offsetWidth>550&&map.getZoom()<12)continue
     label.hidden=false
     const w=label.offsetWidth,h=label.offsetHeight
     let placed=false
     for(const [left,top] of [[x+31,y-h/2],[x-w-31,y-h/2],[x-w/2,y+31],[x-w/2,y-h-31]]){
       if(left<7||top<64||left+w>root.offsetWidth-63||top+h>root.offsetHeight-68)continue
       if(boxes.some(([l,t,r,b])=>left<r&&left+w>l&&top<b&&top+h>t))continue
       label.style.left=left-x+22+'px';label.style.top=top-y+22+'px'
       boxes.push([left-4,top-4,left+w+4,top+h+4]);placed=true;break
     }
     label.hidden=!placed
   }
   plan?.labels(boxes,root.offsetWidth,root.offsetHeight)
 }
 map.on('moveend',spacePins)
 // The walker. Never drawn unless the reader asked for it.
 const ll=p=>[p[1],p[0]+(east<west&&p[0]<west?360:0)]
 map.on('dragstart',()=>{tracking=false;onDrag?.()})
 function showMe(me,track=false){
   tracking=!!(me&&track)
   if(!me){dot?.remove();halo?.remove();dot=halo=null;paintSketch();return}
   const at=ll(me.point)
   map.setMaxBounds(bounds.pad(.5).extend(at))
   if(!dot){
     halo=L.circle(at,{radius:me.accuracy,interactive:false,stroke:false,fillColor:'#1d4e9e',fillOpacity:.14}).addTo(map)
     dot=L.marker(at,{interactive:false,keyboard:false,zIndexOffset:2000,icon:L.divIcon({className:'me',iconSize:[24,24],html:'<i></i><span></span>'})}).addTo(map)
     dot.getElement().setAttribute('aria-label',t('Tu posición'))
     if(track)map.setView(at,Math.max(16.5,map.getZoom()),{animate:false})
   }
   paintSketch()
   dot.setLatLng(at);halo.setLatLng(at).setRadius(Math.min(me.accuracy,400))
   const cone=dot.getElement().querySelector('i');cone.hidden=me.heading===null;cone.style.rotate=(me.heading||0)+'deg'
   if(track)map.panTo(at,{animate:false})
 }
 function showTrail(line){
   trailLine?.remove();trailLine=null
   if(!line){paintSketch();return}
   trailLine=L.layerGroup([L.polyline(line.map(ll),{color:'#fff',weight:9,opacity:.95,interactive:false}),L.polyline(line.map(ll),{color:'#1d4e9e',weight:5,interactive:false})]).addTo(map)
   paintSketch()
 }
 function stopTiles(fail=false){
   clearTimeout(timeout)
   // Leaflet removes its map listeners during the layer's remove event.
   if(tiles){map.removeLayer(tiles);tiles.off();tiles=null}
   loaded=false;$('base').textContent=t('Ver calles');paintBase()
   if(fail)notify(plan?.offline()||t('Sin fondo de calles. Siguen disponibles los puntos y la lista.'))
 }
 function enableTiles(){
   if(tiles)return stopTiles()
   if(!streetsAllowed(location)||!navigator.onLine){stopTiles(true);resume=streetsAllowed(location);return}
   let good=0,batch=0
   const active=tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{keepBuffer:0,detectRetina:false,maxZoom:18,updateWhenIdle:true,referrerPolicy:'strict-origin-when-cross-origin'})
   $('base').textContent=t('Quitar calles');$('caption').textContent=t('Cargando…')
   // Zooming or panning starts a fresh batch. A previous success must not hide a new outage.
   active.on('loading',()=>{
     batch++;good=0;clearTimeout(timeout)
     timeout=setTimeout(()=>{if(!good&&tiles===active)stopTiles(true)},12000)
   })
   active.on('tileload',()=>{good++})
   active.on('load',()=>{
     if(tiles!==active)return
     clearTimeout(timeout)
     if(!good){
       const failed=batch
       // Let Leaflet finish dispatching before removing this layer.
       setTimeout(()=>{if(tiles===active&&failed===batch&&!good)stopTiles(true)},0)
       return
     }
     loaded=true;paintBase()
   })
   active.addTo(map)
 }
 function disableTiles(){resume=false;stopTiles()}
 const offline=()=>{if(tiles){resume=true;stopTiles(true)}}
 const online=()=>{if(resume&&!tiles){resume=false;enableTiles()}}
 window.addEventListener('offline',offline);window.addEventListener('online',online)
 const observer=new ResizeObserver(fit);observer.observe(root)
 return {fit(){tracking=false;onDrag?.();fit()},draw,showMe,showTrail,online:()=>!!tiles,enableTiles,disableTiles,zoom:n=>map.setZoom(map.getZoom()+n,{animate:false}),dispose(){
   observer.disconnect();window.removeEventListener('offline',offline);window.removeEventListener('online',online);stopTiles();plan?.dispose();map.remove();root.classList.remove('coordinateGrid');cred.hidden=true
 }}
}
