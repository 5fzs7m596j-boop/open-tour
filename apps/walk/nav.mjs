import {t} from '../../packages/core/i18n.mjs'
import {metersBetween,sayMeters,sayMinutes,readRoute,follow} from '../../packages/core/route.mjs'
// Live position. It stays in memory on this device. Only a requested route sends it, after saying so.
const ROUTER='https://routing.openstreetmap.de/routed-foot/route/v1/foot/'
const FAR=20000,ARRIVED=25
let routingTo=null
let watching=null,here=null,trail=null,wantRoute=false,routeOk=false,routing=0,lastAsk=0,strays=0,following=false,arrivedAt='',awake=null,wantGo=false
function goal(){
 const id=view==='walk'?state.selected:selected||state.selected
 if(!data||data.meta.fictional||!w.stops[id]?.place.point)return null
 const {point}=walkingPlace(id)
 // Editing a walk can switch between an outdoor waypoint and the monument with the same id.
 return {id,point,name:place(id).name,target:id+'@'+point.join(',')}
}
const outside=x=>`https://www.google.com/maps/dir/?api=1&amp;travelmode=walking&amp;destination=${x.point[1]},${x.point[0]}`
function stopWalking(){
 if(watching!==null)navigator.geolocation?.clearWatch(watching)
 routeOk=false;arrivedAt=''
 watching=null;here=null;following=false;wantRoute=false;wantGo=false;dropTrail();map?.showMe?.(null);awake?.release?.().catch(()=>{});awake=null
 document.body.classList.remove('walking');$('nav').hidden=true;$('nav').innerHTML='';$('loc')?.setAttribute('aria-pressed','false')
}
function dropTrail(){trail=null;routingTo=null;routing++;strays=0;map?.showTrail?.(null)}
function locate(){
 if(watching!==null){
   if(!here){stopWalking();message('');return}
   const spot=goal()
   following=!!spot&&metersBetween(here.point,spot.point)<FAR
   map?.showMe?.(following?here:null,following)
   return
 }
 if(!navigator.geolocation||!window.isSecureContext){message(t('Ubicación no disponible en este navegador. Usa «Cómo llegar».'));return}
 following=true;message(t('Buscando tu posición. No sale de este dispositivo.'))
 // A session replay must not follow the walker: see /analytics/clarity.js.
 window.OT_LOCATED=true;window.clarity?.('stop')
 watching=navigator.geolocation.watchPosition(moved,lost,{enableHighAccuracy:true,maximumAge:3000,timeout:20000})
 $('loc').setAttribute('aria-pressed','true')
}
function lost(e){
 if(watching===null)return
 if(e.code===1){stopWalking();message(t('No hay permiso de ubicación. Actívalo en los ajustes del navegador o usa «Cómo llegar».'));return}
 stopWalking();message(t('No llega señal de ubicación. Prueba al aire libre.'))
}
function moved(p){
 if(watching===null)return
 const c=p.coords,point=[c.longitude,c.latitude]
 if(!point.every(Number.isFinite))return
 if(!here&&$('notice').textContent===t('Buscando tu posición. No sale de este dispositivo.'))message('')
 here={point,accuracy:Math.max(0,c.accuracy||0),heading:c.speed>.5&&Number.isFinite(c.heading)?c.heading:null}
 const spot=goal(),near=!spot||metersBetween(point,spot.point)<FAR
 if(!near){following=false;wantGo=false;wantRoute=false;dropTrail()}
 map?.showMe?.(near?here:null,following)
 if(trail&&spot){
   const f=follow(trail,point)
   strays=f.off>Math.max(45,here.accuracy*1.2)?strays+1:0
   if(strays>=2&&Date.now()-lastAsk>20000)askRoute()
 }
 walkBar()
 if(wantGo&&near){wantGo=false;if(!dlg.open)routePrompt()}
}
// Called after every render, so the bar and the route always match the stop on screen.
function walkBar(){
 const box=$('nav'),spot=goal()
 if(watching===null||!here||!spot||view==='context'){box.hidden=true;document.body.classList.remove('walking');return}
 if((trail&&trail.target!==spot.target)||(routingTo&&routingTo!==spot.target)){dropTrail();if(wantRoute)askRoute()}
 const direct=metersBetween(here.point,spot.point),far=direct>=FAR,arrived=here.accuracy<=60&&direct<=Math.max(ARRIVED,Math.min(40,here.accuracy))
 if(arrived&&arrivedAt!==spot.target){arrivedAt=spot.target;navigator.vibrate?.(200);message(t('Has llegado a {0}',spot.name))}
 if(!arrived&&direct>80)arrivedAt=''
 const f=trail&&!arrived&&!far&&here.accuracy<=60?follow(trail,here.point):null
 const title=arrived?t('Has llegado'):f?(f.ahead>15?t('En {0}',sayMeters(f.ahead)):t('Ahora'))+': '+f.next.text:spot.name
 const line=far?t('Estás a {0}. La ruta a pie aparece cuando estés en la ciudad.',sayMeters(direct)):arrived?spot.name:f?spot.name+' · '+sayMeters(f.left)+' · '+sayMinutes(f.seconds):t('A {0} en línea recta',sayMeters(direct))+(here.accuracy>60?' · '+t('señal poco precisa'):'')
 const buttons=arrived?(view==='walk'&&!done(spot.id)?btn('visit',t('Marcar visita')+' ✓',spot.id,'primary'):''):far?'':f?btn('steps',t('Indicaciones'),'','ghost'):btn('route',routingTo?t('Calculando…'):t('Ruta a pie'),'','primary')
 const mark=box.contains(document.activeElement)?document.activeElement.dataset.op:null
 box.innerHTML=`<div><strong>${esc(title)}</strong><small>${esc(line)}</small></div><div class="line">${buttons}${btn('stopnav','×','','close','aria-label="'+t('Dejar de mostrar mi posición')+'"')}</div>`
 box.hidden=false;document.body.classList.toggle('walking',!!trail)
 if(mark)box.querySelector(`[data-op="${mark}"]`)?.focus({preventScroll:true})
}
function routePrompt(){
 const spot=goal();if(!spot)return
 if(!here)return locate()
 if(routeOk)return askRoute()
 dialog(t('Ruta a pie'),`<p>${t('Para trazar la ruta, tu posición y el destino se envían a routing.openstreetmap.de, un servicio de la asociación FOSSGIS. Tu petición queda en su registro. También se cargan las calles de OpenStreetMap.')}</p><p>${t('Es una ruta automática. Puede tener escaleras o cortes: manda lo que veas en la calle.')}</p>${btn('routeyes',t('Trazar la ruta'),'','primary full')}<p><a class="way" target="_blank" rel="noreferrer noopener" href="${outside(spot)}">${t('Prefiero Google Maps ↗')}</a></p>`)
}
async function askRoute(){
 const spot=goal();if(!routeOk||!spot||!here||routingTo===spot.target||metersBetween(here.point,spot.point)>=FAR)return
 wantRoute=true;routingTo=spot.target
 const wait=1100-(Date.now()-lastAsk),turn=++routing
 if(wait>0)await new Promise(r=>setTimeout(r,wait))
 if(turn!==routing||!here)return
 if(goal()?.target!==spot.target||metersBetween(here.point,spot.point)>=FAR){routingTo=null;walkBar();return}
 lastAsk=Date.now();walkBar()
 const five=p=>p.map(x=>x.toFixed(5)).join(',')
 try{
   const reply=await fetch(ROUTER+five(here.point)+';'+five(spot.point)+'?overview=full&geometries=geojson&steps=true',{signal:AbortSignal.timeout?.(12000),referrerPolicy:'strict-origin-when-cross-origin'})
   if(!reply.ok)throw Error(reply.status)
   const found=readRoute(await reply.json(),t)
   if(turn!==routing)return
   if(goal()?.target!==spot.target){routingTo=null;walkBar();return}
   trail={...found,target:spot.target};strays=0;following=true;map?.showTrail?.(found.line);map?.showMe?.(here,true)
   if(!awake)navigator.wakeLock?.request('screen').then(x=>{if(trail)awake=x;else x.release()},()=>{})
 }catch{
   if(turn!==routing)return
   if(!trail)wantRoute=false
   message(t('No se ha podido trazar la ruta. Prueba otra vez o usa «Cómo llegar».'))
 }
 routingTo=null;walkBar()
}
function stepList(){
 if(!trail)return
 dialog(t('Indicaciones'),`<p>${t('{0}, unos {1} a pie.',sayMeters(trail.distance),sayMinutes(trail.duration))}</p><ol class="steps">${trail.steps.map((s,i)=>`<li>${esc(s.text)}${i<trail.steps.length-1?`<small>${sayMeters(s.distance)}</small>`:''}</li>`).join('')}</ol><p><small>routing.openstreetmap.de · © OpenStreetMap contributors</small></p>`)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&trail)navigator.wakeLock?.request('screen').then(x=>awake=x,()=>{})})
