// Pure geometry and wording for walking. Points are [longitude, latitude].
const flat=(o,p)=>[(p[0]-o[0])*Math.cos(o[1]*Math.PI/180)*111320,(p[1]-o[1])*111320]
export const metersBetween=(a,b)=>Math.hypot(...flat(a,b))
export function sayMeters(m,lang=globalThis.document?.documentElement.lang||'es'){return m<995?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toLocaleString(lang,{minimumFractionDigits:m<9950?1:0,maximumFractionDigits:m<9950?1:0})+' km'}
export const sayMinutes=s=>Math.max(1,Math.round(s/60))+' min'
const TURN={left:'Gira a la izquierda',right:'Gira a la derecha','slight left':'Sigue ligeramente a la izquierda','slight right':'Sigue ligeramente a la derecha','sharp left':'Gira del todo a la izquierda','sharp right':'Gira del todo a la derecha',uturn:'Da la vuelta',straight:'Sigue recto'}
export function sayStep({maneuver:{type,modifier},name},t=(s,v)=>s.replace('{0}',v)){
 const by=name?t(' por {0}',name):''
 if(type==='arrive')return t('Llegas al destino')
 if(type==='depart')return name?t('Sal por {0}',name):t('Sal por el camino más cercano')
 if(type.includes('roundabout')||type==='rotary')return t('Cruza la rotonda')+by
 return t(type==='new name'?TURN.straight:TURN[modifier]||TURN.straight)+by
}
// Accepts an OSRM answer only when it has the shape the map needs.
export function readRoute(reply,t){
 const r=reply?.code==='Ok'&&reply.routes?.[0],line=r&&r.geometry?.coordinates,steps=r&&r.legs?.[0]?.steps
 const point=p=>Array.isArray(p)&&p.length>1&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90
 if(!Array.isArray(line)||line.length<2||line.length>20000||!line.every(point)||!Array.isArray(steps)||!steps.length||!(r.distance>=0)||!(r.duration>=0))throw Error('Ruta no válida')
 const along=[0];for(let i=1;i<line.length;i++)along.push(along[i-1]+metersBetween(line[i-1],line[i]))
 let at=0
 const list=steps.map(s=>{if(typeof s?.maneuver?.type!=='string'||!(s.distance>=0))throw Error('Ruta no válida');const row={text:sayStep({maneuver:s.maneuver,name:String(s.name||'').slice(0,90)},t),at,distance:s.distance};at+=s.distance;return row})
 return {line,along,steps:list,distance:r.distance,duration:r.duration}
}
// Where the walker is along the line, how far from it, and what comes next.
export function follow(route,p){
 let best={off:Infinity,along:0}
 for(let i=1;i<route.line.length;i++){
   const a=flat(p,route.line[i-1]),b=flat(p,route.line[i]),dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy
   const t=n?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/n)):0,off=Math.hypot(a[0]+dx*t,a[1]+dy*t)
   if(off<best.off)best={off,along:route.along[i-1]+(route.along[i]-route.along[i-1])*t}
 }
 const total=route.along.at(-1)||1,done=best.along/total*route.distance,next=route.steps.find(s=>s.at>done+8)||route.steps.at(-1)
 return {off:best.off,left:Math.max(0,route.distance-done),seconds:route.duration*(1-best.along/total),next,ahead:Math.max(0,next.at-done)}
}
