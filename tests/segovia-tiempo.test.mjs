import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const json = file => JSON.parse(read(file))
const {collections} = json('content/pilots/segovia/es-ES/routes.json')
const {places} = json('content/pilots/segovia/es-ES/places.json')
const locales = ['','en/','fr/']
const worker = 'https://freeselftour.webs-en-revision.workers.dev/'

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
