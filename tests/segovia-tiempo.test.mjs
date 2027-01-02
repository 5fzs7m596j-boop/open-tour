import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const json = file => JSON.parse(read(file))
const {collections} = json('content/pilots/segovia/es-ES/routes.json')
const {places} = json('content/pilots/segovia/es-ES/places.json')
const locales = ['','en/','fr/']
const worker = 'https://tour.jorgemartinllorente.com/'

test('las seis portadas distinguen caminar y visitar, y permiten empezar al bajar del autobús', async () => {
  const {estimate} = await import('../segovia/tiempo.js')
  const {placeIds} = collections.find(c => c.id === 'agua')
  const dwell = placeIds.reduce((sum,id) => sum + places.find(p => p.id === id).dwellMin,0)
  const walk = 700 / 1000 / 3 * 60
  for (const dir of [...locales,'de/','it/','pt/']) {
    const home = read(dir + 'index.html')
    const brief = home.split('<div class="meta">')[1].split('class="start"')[0].toLowerCase()
    for (const duration of [estimate(700,dwell,3),Math.round(walk),dwell]) {
      assert.ok(brief.includes(duration + ' min'),dir + ' ' + duration + ' min')
    }
    assert.ok(brief.includes(placeIds.length+' ') && brief.includes('700 m'))
    const meet = home.split('<details class="meet">')[1].split('</details>')[0]
    assert.match(meet,/busStop=17"[^>]*>Acueducto 3 \(017\)[\s\S]*busStop=117"[^>]*>Centro \(117\)/)
    assert.ok(meet.includes('https://www.turismodesegovia.com/es/contacto'))
    assert.ok(meet.includes('src="' + (dir ? '../' : '') + 'segovia/llegada.svg"'))
    assert.ok(meet.includes('https://www.openstreetmap.org/copyright'))
    assert.ok(meet.includes('href="'+worker+dir+'?via=azoguejo#/segovia/agua/'+placeIds[0]+'"'))
  }
  const svg = read('segovia/llegada.svg')
  assert.doesNotMatch(svg,/<script|<image|<foreignObject|href=|\son\w+=/i)
  for (const label of ['Acueducto 3','Centro','Azoguejo','Av. del Acueducto','OpenStreetMap']) {
    assert.ok(svg.includes(label),label)
  }
  assert.ok(read('README.md').includes(worker+'?via=repo#/segovia/agua/'+placeIds[0]))
})

test('desde Guiomar los tiempos de autobús corresponden al sentido Vuelta de Avanza',()=>{
  for(const dir of [...locales,'de/','it/','pt/']){
    const meet=read(dir+'index.html').split('<details class="meet">')[1].split('</details>')[0]
    assert.match(meet,/<summary>[^<]*Guiomar[^<]*<\/summary>/)
    assert.match(meet,/011\.pdf#page=2[^>]+>15 [Mm]in[\s\S]*012\.pdf#page=2[^>]+>12 [Mm]in/)
  }
  for(const dir of locales){
    const entry=read(dir+'segovia/index.html').split('id="llegar"')[1].split('id="regional"')[0]
    assert.match(entry,/VUELTA[\s\S]*Hacia Acueducto[\s\S]*Hacia Av\. Acueducto/)
    const cards=entry.split('class="bus-options"')[1]
    assert.match(cards,/011\.pdf[^"]*"[\s\S]*?15 min[\s\S]*?012\.pdf[^"]*"[\s\S]*?12 min/)
  }
})

test('la guía enlaza la corrección del acceso con la primera parada en el idioma elegido',()=>{
  const form=read('apps/walk/people.mjs')
  const labels=['Añadir o corregir información','Add or correct information','Ajouter ou corriger une information']
  for(const [i,dir] of locales.entries()){
    const entry=read(dir+'segovia/index.html').split('id="desde-azoguejo"')[1].split('id="volver"')[0]
    assert.ok(entry.includes('href="'+worker+dir+'?via=acceso#/segovia/agua/azoguejo"'))
    assert.ok(form.includes(labels[i])&&entry.includes(labels[i]))
  }
})

test('se retiran los avisos caducados y los de Reyes tienen fuente, fecha y recorrido en los tres idiomas',()=>{
  const guides=locales.map(dir=>read(dir+'segovia/index.html'))
  for(const dir of [...locales,'de/','it/','pt/']){
    assert.doesNotMatch(read(dir+'index.html'),/san-silvestre|data-until="(?:2026-12-31|2027-01-01)"/)
  }
  for(const page of guides){
    assert.doesNotMatch(page,/san-silvestre|data-until="(?:2026-12-31|2027-01-01)"/)
    const regional=page.split('id="regional"')[1].split('<ul')[0]
    assert.doesNotMatch(regional,/1(?:er)? (?:de enero de|January|janvier) 2027/)
  }
  for(const [date,route] of [['2027-01-04',/Azoguejo.*Calle Real.*Plaza Mayor/],['2027-01-05',/Alcázar.*Plaza Mayor.*(?:Acueducto|[aA]queduct|aqueduc)/]]){
    const tag='data-until="'+date+'"'
    if(!guides.some(page=>page.includes(tag)))continue
    for(const page of guides){
      assert.equal(page.split(tag).length,2)
      const notice=page.split(tag)[1].split('</p>')[0]
      assert.match(notice,/data-nosnippet.*segovia\.es.*\.pdf#page=14/)
      assert.ok(notice.includes(date+'T19:00'))
      assert.match(notice,route)
    }
  }
})

test('la guía enlaza las paradas oficiales del regional según el sentido de viaje',()=>{
  const stop='https://segovia.avanzagrupo.com/web/segovia/detalleparada?busStop='
  for(const dir of locales){
    const page=read(dir+'segovia/index.html')
    const arrival=page.split('id="regional"')[1].split('id="desde-azoguejo"')[0]
    const back=page.split('id="volver"')[1].split('id="guiomar"')[0]
    for(const id of [123,19,21])assert.ok(arrival.includes(stop+id+'"'),dir+' ida '+id)
    for(const id of [21,121])assert.ok(back.includes(stop+id+'"'),dir+' vuelta '+id)
  }
})

test('la tarifa del autobús AVE y el pago se pueden comprobar antes de salir de Guiomar',()=>{
  const fare='https://segovia.avanzagrupo.com/tarifas-y-titulos'
  for(const dir of [...locales,'de/','it/','pt/']){
    const meet=read(dir+'index.html').split('<details class="meet">')[1].split('</details>')[0]
    assert.ok(meet.includes(fare))
    assert.match(meet,/2[,.]25/)
  }
  for(const dir of locales){
    const entry=read(dir+'segovia/index.html').split('id="billete-ave"')[1].split('id="regional"')[0]
    assert.ok(entry.includes(fare)&&entry.includes('el-ayuntamiento-comienza-implantar-el-pago-con'))
    assert.match(entry,/11[\s\S]*12[\s\S]*2[,.]25/)
  }
})

test('la guía identifica el paseo antes de abrirlo y recoge pistas en su última parada',()=>{
  const form=read('apps/walk/people.mjs')
  const labels=['Consejo práctico','Practical tip','Conseil pratique']
  const route=collections.find(r=>r.id==='agua')
  for(const [i,dir] of locales.entries()){
    const page=read(dir+'segovia/index.html')
    const intro=page.split('<section class="hero">')[1].split('?via=guia')[0]
    assert.match(intro,/Plaza Mayor/)
    assert.match(intro,/700 m/)
    assert.match(intro,/35 min/)
    const clues=page.split('id="acueducto-soterrado"')[1].split('</section>')[0]
    assert.ok(clues.includes('href="'+worker+dir+'?via=placa#/segovia/agua/'+route.placeIds.at(-1)+'"'))
    assert.ok(form.includes(labels[i])&&clues.includes(labels[i]))
  }
})

test('desde Madrid se distingue la estación del regional de Guiomar en ambos sentidos', () => {
  for (const dir of locales) {
    const page = read(dir + 'segovia/index.html')
    const arrival = page.split('id="llegar"')[1].split('id="volver"')[0]
    const back = page.split('id="volver"')[1].split('id="guiomar"')[0]
    assert.ok(arrival.includes('https://www.adif.es/w/08004-segovia-guiomar'),dir+' Guiomar')
    assert.ok(arrival.includes('https://www.adif.es/w/12100-segovia'),dir+' Regional')
    assert.ok(arrival.includes('https://www.crtm.es/media/hyhdlchd/moncloa.pdf#page=1'))
    assert.match(arrival,/Moncloa[\s\S]*?Isla 1[\s\S]*?8, 9 [^<]+14\b/)
    const regional = arrival.split('id="regional"')[1].split('<h3>')[0]
    assert.match(regional,/Obispo Quesada[\s\S]*?Estación Renfe \(123\)/)
    assert.match(regional,/\/008\.pdf[^>]*>[^<]*8[^<]*Colón[\s\S]*?Loba Capitolina \(019\)/)
    assert.match(regional,/\/009\.pdf[^>]*>[^<]*9[^<]*Zamarramala[\s\S]*?Acueducto \(021\)/)
    assert.ok(!regional.includes('Estación AVE') && !regional.includes('(017)'))
    assert.ok(regional.includes('href="#desde-azoguejo"'))
    assert.match(arrival,/<h3 id="desde-azoguejo">[^<]*Azoguejo[^<]*<\/h3>[\s\S]*class="destinations"/)
    assert.match(back,/Guiomar[\s\S]*?Acueducto 3 \(017\)/)
    assert.match(back,/href="#regional"[\s\S]*?Acueducto \(021\)[\s\S]*?8 [^<]*Hontoria[\s\S]*?9 [^<]*Puente de Hierro[\s\S]*?Obispo Quesada[^<]*\(121\)/)
  }
})

test('desde la llegada se puede abrir la primera parada de cada paseo en el idioma de la guía', () => {
  for (const dir of locales) {
    const page = read(dir + 'segovia/index.html')
    const arrival = page.split('id="llegar"')[1].split('id="volver"')[0]
    const links = [...arrival.matchAll(/<a href="([^"]+\?via=llegada[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    assert.equal(links.length,collections.length)
    for (const {id,placeIds} of collections) {
      assert.equal(placeIds[0], 'azoguejo')
      const target = worker + dir + '?via=llegada#/segovia/' + id + '/' + placeIds[0]
      const entry = links.find(([,href]) => href === target)
      assert.ok(entry, target)
      const place = places.find(p => p.id === placeIds.at(-1))
      assert.ok(entry[2].includes(place.name.replace(' de Segovia','')),place.name)
    }
  }
})

test('los tiempos suman las paradas una vez y reservan por separado el tiempo de regreso', async () => {
  const {estimate, roundTrip, duration} = await import('../segovia/tiempo.js')
  for (const [speed, outward, both] of [[2,110,150],[3,95,125],[4,90,110]]) {
    assert.equal(estimate(1500,65,speed),outward)
    assert.equal(roundTrip(1500,2800,65,speed),both)
  }
  assert.equal(estimate(700,21,3),35)
  assert.equal(roundTrip(700,1300,21,3),50)
  assert.equal(estimate(120,14,2),20)
  for (const speed of [2,3,4]) assert.equal(roundTrip(120,230,14,speed),25)
  assert.equal(roundTrip(700,1300,21,2),65)
  assert.equal(duration(35),'35 min')
  assert.equal(duration(60),'1 h')
  assert.equal(duration(125),'2 h 05 min')
  assert.doesNotMatch(read('segovia/tiempo.js'), /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|navigator\.|location\.|innerHTML/)
})

test('la comparación sin JavaScript parte del trazado peatonal de cada paseo y de los minutos del catálogo', async () => {
  const trip = json('scripts/segovia-track.json')
  const back = json('scripts/segovia-return.json')
  const water = json('scripts/segovia-agua.json')
  const {estimate,roundTrip,duration} = await import('../segovia/tiempo.js')
  const meters = line => line.slice(1).reduce((sum,[x,y],i) =>
    sum + Math.hypot((line[i][0]-x)*84190, (line[i][1]-y)*111050),0)
  const stairs = trip.lonLat.slice(0,trip.stops.postigo.point+1)
  const plaza = trip.lonLat[trip.stops.mayor.point]
  const viaReal = back.lonLat.slice(back.stops.mayor.point)
  assert.deepEqual(water.lonLat.slice(0,stairs.length),stairs)
  assert.deepEqual(water.lonLat.at(-1),plaza)
  assert.notDeepEqual(water.lonLat,trip.lonLat.slice(0,trip.stops.mayor.point+1))
  assert.equal(Math.round(meters(water.lonLat)),701)
  assert.equal(Math.round(meters([plaza,...viaReal])),614)
  assert.equal(water.attribution,trip.attribution)
  const distances = {
    huellas:[meters(stairs),meters(stairs)],
    agua:[meters(water.lonLat),meters([plaza,...viaReal])],
    'paseo-alcazar':[meters(trip.lonLat),meters(back.lonLat)]
  }
  const rounded = n => n<300 ? Math.round(n/10)*10 : Math.round(n/100)*100
  for (const dir of locales) {
    const home = read(dir + 'index.html')
    const guide = read(dir + 'segovia/index.html')
    assert.ok(home.includes('href="segovia/#elegir"'))
    const block = guide.split('id="elegir"')[1].split('</section>')[0]
    assert.ok(block.includes('https://www.openstreetmap.org/copyright'))
    assert.ok(block.includes('https://www.alcazardesegovia.com/') && block.includes('40') && block.includes('45'))
    assert.ok(block.includes('3 km/h') && block.includes('id="pace" hidden'))
    assert.deepEqual([...block.matchAll(/name="pace" value="(\d)"( checked)?/g)].map(m=>[+m[1],!!m[2]]),[[2,false],[3,true],[4,false]])
    for (const {id,placeIds} of collections) {
      const row = block.split('href="#'+id+'"')[1].split('</a>')[0]
      const stops = placeIds.reduce((s,k)=>s+places.find(p=>p.id===k).dwellMin,0)
      assert.ok(row.includes('data-stops="'+stops+'"') && row.includes(stops+' min'),id)
      const [out,back] = distances[id]
      const times = [...row.matchAll(/<time data-meters="(\d+)" datetime="PT(\d+)M">([^<]+)<\/time>/g)]
      assert.equal(times.length,2)
      for (const [i,n] of [out,out+back].entries()) {
        const m = rounded(n), min = i ? roundTrip(rounded(out),m,stops,3) : estimate(m,stops,3)
        const display = m<1000 ? m+' m' : (m/1000).toFixed(1).replace('.',dir==='en/'?'.':',')+' km'
        assert.ok(row.includes(display),display)
        assert.deepEqual(times[i].slice(1),[String(m),String(min),duration(min)])
      }
    }
  }
})

test('hacia Guiomar se distinguen la última salida y la llegada al AVE según el día',()=>{
  // Avanza, página 2, columna «Ida: Hacia Estación Ave», consultada el 02/01/2027.
  const times=[
    ['21:45','21:59','21:30','21:42'],
    ['21:20','21:34','21:20','21:32'],
    ['21:40','21:54','21:40','21:52']
  ]
  for(const dir of locales){
    const page=read(dir+'segovia/index.html')
    const entry=page.split('id="llegar"')[1].split('id="volver"')[0]
    assert.ok(entry.includes('href="#guiomar"'),dir+' acceso desde la llegada')
    const block=page.split('id="guiomar"')[1]?.split('</table>')[0]
    assert.ok(block?.includes('Segovia-Guiomar')&&block.includes('Acueducto 3')&&block.includes('Centro'))
    for(const n of [11,12])assert.ok(block.includes('/1566434/0'+n+'.pdf#page=2'))
    assert.equal((block.match(/scope="col"/g)||[]).length,3)
    const days=block.split('<tbody>')[1].split('<tr>').slice(1)
    assert.equal(days.length,3)
    for(const [i,row] of days.entries()){
      assert.ok(row.includes('scope="row"'))
      const matches=[...row.matchAll(/<time datetime="(\d\d:\d\d)">(\d\d:\d\d)<\/time>/g)]
      assert.deepEqual(matches.map(m=>m[1]),times[i])
      assert.deepEqual(matches.map(m=>m[2]),times[i])
    }
    assert.doesNotMatch(block,/22:25|22:02/)
  }
})

test('la Calle Real evita el Postigo y conecta la guía con Picos, San Martín y Plaza Mayor en cada idioma', () => {
  const blockOf = page => page.split('id="calle-real"')[1]?.split('</section>')[0]
  for(const [index,dir] of locales.entries()){
    const page = read(dir+'segovia/index.html')
    const street = blockOf(page)
    assert.ok(street && page.split('</section>')[0].includes('href="#calle-real"'),dir+' acceso desde la cabecera')
    assert.ok(page.split('class="tips"')[1].includes('href="#calle-real"'))
    for(const text of ['600 m','Cervantes','Canaleja','Juan Bravo','Casa de los Picos','Medina del Campo','Isabel la Católica','Plaza Mayor','Postigo','Bellver','Yuste','<details>','<summary>','https://www.openstreetmap.org/copyright',dir==='en/'?'en/accessible-tourism/accessible-guided-tours':'es/turismo-accesible/visitas-guiadas-accesibles','www.caminosdelromanico.com/']){
      assert.ok(street.includes(text),text)
    }
    assert.ok(street.includes(['sin comprobar a pie','not checked on foot','à vérifier sur place'][index]))
    for(const spot of ['picos','san-martin','mayor']){
      assert.ok(street.includes('href="'+worker+dir+'?via=calle#/segovia/paseo-alcazar/'+spot+'"'),dir+spot)
    }
    assert.ok(!street.includes('/postigo"'))
    const prefix=dir?'../../':'../'
    assert.ok(street.includes('src="'+prefix+'segovia/calle-real.svg"'))
    assert.ok(street.includes('src="'+prefix+'apps/site/img/segovia-centro.svg"'))
  }
})

test('el trazo de Calle Real invierte el regreso a partir de Plaza Mayor sin desviarse al Postigo', () => {
  const back = json('scripts/segovia-return.json')
  const path = read('segovia/calle-real.svg')
  assert.match(path,/OpenStreetMap contributors · ODbL/)
  const xy = svg=>svg.match(/<path id="line" d="M([^"]+)"/)[1].split(' ')
  const expected = xy(read('segovia/vuelta.svg')).slice(back.stops.mayor.point).reverse()
  assert.deepEqual(xy(path),expected)
  const meters = back.lonLat.slice(back.stops.mayor.point).reduce((sum,[x,y],i,line)=>
     i?sum+Math.hypot((line[i-1][0]-x)*84190,(line[i-1][1]-y)*111050):sum,0)
  assert.equal(Math.round(meters/100)*100,600)
  const walk = json('scripts/segovia-track.json')
  const places = ['azoguejo','picos','san-martin'].map(k=>walk.lonLat[walk.stops[k].point])
  const indices = places.map(([x,y])=>back.lonLat.findIndex(p=>p[0]===x && p[1]===y))
  assert.ok(indices[2]>back.stops.mayor.point && indices[2]<indices[1] && indices[1]<indices[0])
  const markers = [...path.matchAll(/<circle cx="(\d+)" cy="(\d+)"/g)].map(m=>m[1]+','+m[2])
  assert.deepEqual(markers,[...indices,back.stops.mayor.point].map(i=>xy(read('segovia/vuelta.svg'))[i]))
  assert.doesNotMatch(path,/<script|<foreignObject|\son\w+=/i)
})
