'use strict'
const cities=/*DATA*/
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const KEY='ot-campo-1:'
let city=cities[0],sheet
const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')}
const blank=c=>({kind:'ot-field',version:1,destination:c.key,revision:c.revision,route:c.route,reviewer:'',date:today(),
 stops:Object.fromEntries(c.stops.map(s=>[s.id,{place:'',seen:'',safe:'',pieces:Object.fromEntries(s.pieces.map(p=>[p.id,''])),note:''}])),
 legs:Object.fromEntries(c.legs.map(l=>[l.id,{minutes:null,steps:null,stepfree:'',crossing:'',fit:'',directions:'',alternative:''}]))})
let stored=true
function open(c){city=c;sheet=blank(c)
 try{const old=JSON.parse(localStorage.getItem(KEY+c.key+':'+c.revision));if(old?.kind==='ot-field'&&old.revision===c.revision){for(const k of ['reviewer','date'])if(typeof old[k]==='string')sheet[k]=old[k]
  for(const g of ['stops','legs'])for(const id in sheet[g])Object.assign(sheet[g][id],old[g]?.[id]||{})}}catch{}
 draw()}
function keep(){try{localStorage.setItem(KEY+city.key+':'+city.revision,JSON.stringify(sheet));stored=true}catch{stored=false;say('Este navegador no guarda. Descarga la hoja antes de cerrar.')}}
const say=t=>{$('#say').textContent=t}
const YN=[['yes','Sí'],['no','No'],['unsure','No sé']],PC=[['ok','Correcta'],['fix','Corregir'],['unseen','No visible']]
const choice=(path,title,opts=YN)=>`<fieldset><legend>${title}</legend><div class="opts">${opts.map(([v,t])=>`<button type="button" data-path="${path}" data-value="${v}" aria-pressed="${get(path)===v}">${t}</button>`).join('')}</div></fieldset>`
const get=path=>path.split('.').reduce((o,k)=>o?.[k],sheet)
const set=(path,v)=>{const k=path.split('.'),last=k.pop();k.reduce((o,x)=>o[x],sheet)[last]=v;keep();counts()}
const stopDone=s=>{const r=sheet.stops[s.id];return [r.place,r.seen,r.safe,...Object.values(r.pieces)].filter(Boolean).length+'/'+(3+s.pieces.length)}
const legDone=l=>{const r=sheet.legs[l.id];return [r.minutes!==null,r.steps!==null,r.stepfree,r.crossing,r.fit,r.directions.trim()].filter(Boolean).length+'/6'}
function counts(){for(const s of city.stops)$('#n-'+s.id).textContent=stopDone(s);for(const l of city.legs)$('#n-'+l.id).textContent=legDone(l)}
function reading(s){const r=sheet.stops[s.id].reading;return r?`Lectura guardada: ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)} (±${Math.round(r.accuracy)} m)`:'Sin lectura.'}
function draw(){
 $('#app').innerHTML=`<h1>Hoja de campo</h1><p>Recorre «${esc(city.title)}» y contesta en cada parada. Funciona sin conexión y se guarda en este móvil. Descárgala al terminar.</p>
 <div class="tabs">${cities.map(c=>`<button data-city="${c.key}" aria-pressed="${c===city}">${esc(c.name)}</button>`).join('')}</div>
 <div class="two"><label>Quién revisa<input data-path="reviewer" maxlength="80" autocomplete="off" value="${esc(sheet.reviewer)}"></label><label>Fecha<input type="date" data-path="date" value="${esc(sheet.date)}"></label></div>`+
 city.stops.map((s,i)=>`<section><div class="head"><h2>${i+1}. ${esc(s.name)}</h2><span class="count" id="n-${s.id}"></span></div>
 ${s.access?`<p class="small"><strong>Aviso actual.</strong> ${esc(s.access)}</p>`:''}
 ${choice(`stops.${s.id}.place`,'¿La ficha corresponde a este sitio?')}
 <h3>Punto de observación</h3><p class="small" id="r-${s.id}">${reading(s)}</p><button type="button" data-gps="${s.id}">Tomar lectura aquí</button>
 ${choice(`stops.${s.id}.seen`,'¿Desde aquí se ve lo que describe la ficha?')}${choice(`stops.${s.id}.safe`,'¿Se puede parar sin estorbar ni correr peligro?')}
 <h3>Textos de esta parada</h3>${s.pieces.map(p=>`<div class="piece">${choice(`stops.${s.id}.pieces.${p.id}`,esc(p.title),PC)}<p class="small">${esc(p.text)}</p></div>`).join('')}
 <label>Notas y correcciones<textarea data-path="stops.${s.id}.note" maxlength="1500">${esc(sheet.stops[s.id].note)}</textarea></label></section>`+
 (city.legs[i]?(l=>`<section class="leg"><div class="head"><h2>${esc(l.title)}</h2><span class="count" id="n-${l.id}"></span></div>
 <div class="two"><label>Minutos a pie<input type="number" inputmode="decimal" min="0" max="180" step="0.5" data-number="1" data-path="legs.${l.id}.minutes" value="${sheet.legs[l.id].minutes??''}"></label><label>Escalones<input type="number" inputmode="numeric" min="0" max="2000" data-number="1" data-path="legs.${l.id}.steps" value="${sheet.legs[l.id].steps??''}"></label></div>
 ${choice(`legs.${l.id}.stepfree`,'¿Has comprobado un camino sin escalones?')}<label>Por dónde va ese camino<textarea data-path="legs.${l.id}.alternative" maxlength="1500">${esc(sheet.legs[l.id].alternative)}</textarea></label>
 ${choice(`legs.${l.id}.crossing`,'¿Hay que cruzar con tráfico?')}
 <label>Indicaciones, calle a calle<textarea data-path="legs.${l.id}.directions" maxlength="1500">${esc(sheet.legs[l.id].directions)}</textarea></label>${choice(`legs.${l.id}.fit`,'¿Lo recomendarías tal cual?')}</section>`)(city.legs[i]):'')).join('')+
 `<p class="small">Las lecturas de ubicación solo se toman al pulsar y no salen del móvil hasta que descargues la hoja.</p>`
 counts()}
function summary(){const t={yes:'sí',no:'no',unsure:'no sé','':'sin contestar',ok:'correcta',fix:'corregir',unseen:'no visible'}
 return [`Freeselftour · ${city.name} · ${sheet.date} · ${sheet.reviewer||'sin nombre'}`,...city.stops.flatMap((s,i)=>{const r=sheet.stops[s.id],l=city.legs[i],k=l&&sheet.legs[l.id]
 return [`\n${i+1}. ${s.name}: sitio ${t[r.place]}, se ve ${t[r.seen]}, seguro ${t[r.safe]}`,...s.pieces.map(p=>`   ${p.title}: ${t[r.pieces[p.id]]}`),r.note&&'   Notas: '+r.note,l&&`→ ${l.title}: ${k.minutes??'?'} min, ${k.steps??'?'} escalones, sin escalones ${t[k.stepfree]}, tráfico ${t[k.crossing]}, recomendable ${t[k.fit]}${k.directions?'\n   '+k.directions:''}`]})].filter(Boolean).join('\n')}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return
 if(b.dataset.city){open(cities.find(c=>c.key===b.dataset.city));say('');return}
 if(b.dataset.path){const v=get(b.dataset.path)===b.dataset.value?'':b.dataset.value;set(b.dataset.path,v);for(const x of b.parentElement.children)x.setAttribute('aria-pressed',x.dataset.value===v);return}
 if(b.dataset.gps){const s=city.stops.find(x=>x.id===b.dataset.gps),mine=sheet;if(!navigator.geolocation){say('Ubicación no disponible. Anótala en notas.');return}
  say('Buscando señal…');navigator.geolocation.getCurrentPosition(p=>{mine.stops[s.id].reading={lon:p.coords.longitude,lat:p.coords.latitude,accuracy:p.coords.accuracy};if(mine!==sheet)return;keep();$('#r-'+s.id).textContent=reading(s);say(p.coords.accuracy>30?'Lectura poco precisa. Repítela en un sitio abierto.':'Lectura guardada.')},()=>say('Ubicación no disponible. Anótala en notas.'),{enableHighAccuracy:true,timeout:15000,maximumAge:0});return}
 if(b.id==='out'){const u=URL.createObjectURL(new Blob([JSON.stringify(sheet,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=`campo-${city.key}-${sheet.date||'sin-fecha'}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);say('Hoja descargada.')}
 if(b.id==='copy'){try{await navigator.clipboard.writeText(summary());say('Resumen copiado.')}catch{say('No se pudo copiar. Usa Descargar hoja.')}}
})
document.addEventListener('input',e=>{const p=e.target.dataset.path;if(!p)return
 if(e.target.dataset.number){const n=e.target.value===''?null:Number(e.target.value);set(p,Number.isFinite(n)&&n>=0&&n<=Number(e.target.max)?(p.endsWith('steps')?Math.round(n):n):null)}else set(p,e.target.value)})
open(city)
