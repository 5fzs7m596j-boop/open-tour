// No server-side GPS. No street tiles until the reader accepts, and never from a loose file.
export function streetsAllowed(place){
 return place.protocol==='https:'||place.protocol==='http:'&&['localhost','127.0.0.1'].includes(place.hostname)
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
 function fit(){
   if(!root.offsetWidth||!root.offsetHeight)return
   map.invalidateSize(false)
   if(tracking&&dot){map.panTo(dot.getLatLng(),{animate:false});return}
   map.fitBounds(items.length?items.map(x=>xy(x.place)):bounds,{paddingTopLeft:[53,93],paddingBottomRight:[99,104],maxZoom:17,animate:false})
 }
 function draw(stops,current,s,reset){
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
       map.panInside(xy(p),{paddingTopLeft:[53,93],paddingBottomRight:[99,104],animate:false})
     }
   }
   spacePins()
 }
 // Fan out crowded targets only. The dots retain their geographic position.
 function spacePins(){
   const used=[],gap=layer.getLayers().length>5?46:53
   for(const pin of layer.getLayers()){
     const el=pin.getElement(),p=map.latLngToContainerPoint(pin.getLatLng())
     let x=0,y=0
     for(let i=0;i<48&&used.some(q=>Math.abs(q.x-p.x-x)<gap&&Math.abs(q.y-p.y-y)<gap);i++){
       const a=Math.PI*(i%8)/4,rad=(gap+3)*(1+Math.floor(i/8))
       x=Math.round(Math.cos(a)*rad);y=Math.round(Math.sin(a)*rad)
       if(p.x+x<25||p.x+x>root.offsetWidth-78||p.y+y<77||p.y+y>root.offsetHeight-89)x=y=0
     }
     used.push({x:p.x+x,y:p.y+y,el})
     el.classList.toggle('offset',!!(x||y))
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
 }
 map.on('moveend',spacePins)
 // The walker. Never drawn unless the reader asked for it.
 const ll=p=>[p[1],p[0]+(east<west&&p[0]<west?360:0)]
 map.on('dragstart',()=>{tracking=false;onDrag?.()})
 function showMe(me,track=false){
   tracking=!!(me&&track)
   if(!me){dot?.remove();halo?.remove();dot=halo=null;return}
   const at=ll(me.point)
   map.setMaxBounds(bounds.pad(.5).extend(at))
   if(!dot){
     halo=L.circle(at,{radius:me.accuracy,interactive:false,stroke:false,fillColor:'#1d4e9e',fillOpacity:.14}).addTo(map)
     dot=L.marker(at,{interactive:false,keyboard:false,zIndexOffset:2000,icon:L.divIcon({className:'me',iconSize:[24,24],html:'<i></i><span></span>'})}).addTo(map)
     dot.getElement().setAttribute('aria-label',t('Tu posición'))
     if(track)map.setView(at,Math.max(16.5,map.getZoom()),{animate:false})
   }
   dot.setLatLng(at);halo.setLatLng(at).setRadius(Math.min(me.accuracy,400))
   const cone=dot.getElement().querySelector('i');cone.hidden=me.heading===null;cone.style.rotate=(me.heading||0)+'deg'
   if(track)map.panTo(at,{animate:false})
 }
 function showTrail(line){
   trailLine?.remove();trailLine=null
   if(!line)return
   trailLine=L.layerGroup([L.polyline(line.map(ll),{color:'#fff',weight:9,opacity:.95,interactive:false}),L.polyline(line.map(ll),{color:'#1d4e9e',weight:5,interactive:false})]).addTo(map)
 }
 function stopTiles(fail=false){
   clearTimeout(timeout)
   // Leaflet removes its map listeners during the layer's remove event.
   if(tiles){map.removeLayer(tiles);tiles.off();tiles=null}
   loaded=false;$('base').textContent=t('Ver calles');$('caption').textContent=t('Posiciones aproximadas')
   if(fail)notify(t('Sin fondo de calles. Siguen disponibles los puntos y la lista.'))
 }
 function enableTiles(){
   if(tiles)return stopTiles()
   if(!streetsAllowed(location)||!navigator.onLine){stopTiles(true);resume=streetsAllowed(location);return}
   let good=0,bad=0
   const active=tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{keepBuffer:0,detectRetina:false,maxZoom:18,updateWhenIdle:true,referrerPolicy:'strict-origin-when-cross-origin'})
   $('base').textContent=t('Quitar calles');$('caption').textContent=t('Cargando…')
   // One lost tile is normal on a phone. Give up only when nothing arrives.
   active.on('tileload',()=>{good++})
   active.on('tileerror',()=>{bad++;setTimeout(()=>{if(tiles===active&&!good&&bad>=3)stopTiles(true)},0)})
   active.on('load',()=>{if(tiles!==active)return;if(!good){setTimeout(()=>{if(tiles===active)stopTiles(true)},0);return}clearTimeout(timeout);loaded=true;$('caption').textContent=t('Posiciones aproximadas')})
   timeout=setTimeout(()=>{if(!loaded&&!good&&tiles===active)stopTiles(true)},12000)
   active.addTo(map)
 }
 function disableTiles(){resume=false;stopTiles()}
 const offline=()=>{if(tiles){resume=true;stopTiles(true)}}
 const online=()=>{if(resume&&!tiles){resume=false;enableTiles()}}
 window.addEventListener('offline',offline);window.addEventListener('online',online)
 const observer=new ResizeObserver(fit);observer.observe(root)
 return {fit(){tracking=false;onDrag?.();fit()},draw,showMe,showTrail,online:()=>!!tiles,enableTiles,disableTiles,zoom:n=>map.setZoom(map.getZoom()+n,{animate:false}),dispose(){
   observer.disconnect();window.removeEventListener('offline',offline);window.removeEventListener('online',online);stopTiles();map.remove();root.classList.remove('coordinateGrid');cred.hidden=true
 }}
}
