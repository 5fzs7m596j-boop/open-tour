import {diagram} from '../../apps/walk/art.mjs'
export function setupMap(root,select){
 if(!window.L)throw Error('Sin mapa')
 const map=L.map(root,{crs:L.CRS.Simple,attributionControl:false,zoomControl:false,minZoom:-2,maxZoom:2,zoomSnap:0.05,scrollWheelZoom:false,maxBounds:[[-940,-40],[40,1040]]})
 map.setView([-450,500],-1)
 const layer=L.layerGroup().addTo(map)
 const xy=p=>[-p.diagram[1],p.diagram[0]]
 const bounds=[[-900,0],[0,1000]]
 let bg
 function background(labels){
   if(bg)bg.remove()
   bg=L.imageOverlay('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(diagram(labels)),bounds).addTo(map)
 }
 let items=[]
 function fit(){
   map.invalidateSize(false)
   if(!items.length)return map.fitBounds(bounds)
   map.fitBounds(items.map(x=>xy(x.place)),{paddingTopLeft:[68,62],paddingBottomRight:[83,72],maxZoom:0.7,animate:false})
 }
 function draw(stops,selected,state,reset=false){
   items=stops
   layer.clearLayers()
   for(const {place,id} of stops){
     const num=state.order.indexOf(id)+1
     const status=!num?'':state.visited.includes(id)?'done':state.skipped.includes(id)?'skip':''
     const badge=status==='done'?'✓':status==='skip'?'–':num||'+'
     const marker=L.marker(xy(place),{icon:L.divIcon({className:'mapbadge '+status+(id===selected?' active':''),iconSize:[44,44],html:'<span>'+badge+'</span>'}),title:place.name,keyboard:true,zIndexOffset:id===selected?1000:0}).addTo(layer)
     marker.on('click',()=>select(id))
     const el=marker.getElement()
     el.setAttribute('role','button')
     el.setAttribute('aria-label',place.name+(num?', parada '+num:'')+(status==='done'?', visitada':status==='skip'?', omitida':''))
     el.setAttribute('aria-pressed',id===selected)
     if(id===selected){
       const label=document.createElement('b');label.textContent=place.name;el.append(label)
     }
   }
   if(reset)fit()
   const chosen=items.find(x=>x.id===selected)
   if(chosen)map.panInside(xy(chosen.place),{paddingTopLeft:[69,35],paddingBottomRight:[86,78],animate:false})
 }
 const observer=new ResizeObserver(()=>fit());observer.observe(root)
 return {dispose(){observer.disconnect();map.remove()},background,draw,fit,zoom:n=>map.setZoom(map.getZoom()+n,{animate:false})}
}
