import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import {setI18n, t as translate} from '../packages/core/i18n.mjs'

const root = new URL('..', import.meta.url).pathname
const port = 8795
const base = `http://127.0.0.1:${port}`
const foreign = ['en', 'de', 'fr', 'it', 'pt']
const read = path => readFileSync(join(root, path), 'utf8')
const dict = lang => JSON.parse(read(`content/i18n/${lang}.json`)).strings
const escape = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// The text of one function of the built app, from its header to the next top-level one.
function built(name) {
  const app = read('public/index.html')
  const from = app.indexOf(`function ${name}(`)
  assert.ok(from >= 0, name)
  const next = app.slice(from + 1).search(/\n(async )?(function|const|let|class) /)
  return app.slice(from, from + 1 + next)
}

test('la portada de GitHub Pages lleva a paseos del catálogo y conserva el idioma', () => {
  const html = read('index.html')
  const guide = 'https://tour.jorgemartinllorente.com/'
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1])
  for (const lang of ['', ...foreign.map(lang => lang + '/')]) {
    assert.ok(links.includes(guide + lang + '#/segovia/agua'), lang)
  }
  const cities = new Set()
  for (const url of links.filter(u => u.startsWith(guide) && u.includes('#/'))) {
    const [,city,id] = new URL(url).hash.split('/')
    const {collections} = JSON.parse(read('content/pilots/' + city + '/es-ES/routes.json'))
    assert.ok(collections.some(walk => walk.id === id), url)
    cities.add(city)
  }
  assert.equal(cities.size, 4)
  for (const [,path] of html.matchAll(/src="([^"]+)"/g)) assert.ok(read(path).length, path)
  assert.doesNotMatch(html, /<script|<iframe|<form/i)
})

const guideCities = ['segovia', 'madrid', 'salzburgo', 'munich']

function checkGuideScripts(page, calendarPath) {
  const expected = ['<script type="application/ld+json">']
  if (calendarPath) {
    expected.push('<script type="module" src="' + calendarPath + '">')
    expected.push('<script type="module" src="' + calendarPath.replace('guardar.js','tiempo.js') + '">')
  }
  assert.deepEqual(page.match(/<script\b[^>]*>/gi), expected)
  assert.doesNotMatch(page, /noindex|<iframe|<form|\son\w+=/i)
}

test('las guías de ciudad permiten elegir todos los paseos con sus paradas y tiempos reales del catálogo', () => {
  const home = read('index.html')
  const titles = new Set()
  for (const city of guideCities) {
    const url = 'https://5fzs7m596j-boop.github.io/open-tour/' + city + '/'
    assert.ok(home.includes('href="' + city + '/"'), city)
    const page = read(city + '/index.html')
    assert.ok(read('sitemap.xml').includes('<loc>' + url + '</loc>'))
    assert.ok(page.includes('<link rel="canonical" href="' + url + '">'))
    assert.equal(page.match(/<h1>/g)?.length, 1)
    checkGuideScripts(page, city === 'segovia' ? '../segovia/guardar.js' : null)
    titles.add(page.match(/<title>(.+?)<\/title>/)[1])
    const path = 'content/pilots/' + city + '/es-ES/'
    const {collections} = JSON.parse(read(path + 'routes.json'))
    const {places} = JSON.parse(read(path + 'places.json'))
    const walks = [...page.matchAll(/<article id="([^"]+)">([\s\S]*?)<\/article>/g)]
    assert.equal(walks.length, collections.length)
    for (const {id, title, placeIds} of collections) {
      const [, , card] = walks.find(m => m[1] === id)
      const stops = placeIds.map(key => places.find(p => p.id === key))
      assert.deepEqual([...card.matchAll(/<li>(.*?)<\/li>/g)].map(m => m[1]), stops.map(s => escape(s.name)))
      assert.ok(card.includes(stops.reduce((sum, p) => sum + p.dwellMin, 0) + ' min en paradas'))
      assert.ok(card.includes(escape(title)))
      assert.ok(card.includes('href="https://tour.jorgemartinllorente.com/#/' + city + '/' + id + '"'))
      assert.ok(page.includes('href="#' + id + '"'))
    }
  }
  assert.equal(titles.size, guideCities.length)
})

test('los tres paseos de Segovia se pueden llevar al móvil en el idioma elegido', () => {
  const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
  for (const dir of ['', 'en/', 'fr/']) {
    const page = read(dir + 'segovia/index.html')
    assert.ok(read(dir+'index.html').includes('href="segovia/#guardar-agua"'))
    assert.ok(page.includes('<template id="agenda">'))
    for (const {id, placeIds} of collections) {
      assert.equal(placeIds[0], 'azoguejo')
      const card = page.split('<article id="' + id + '">')[1].split('</article>')[0]
      const path = id === 'agua' ? '../segovia-qr.svg' : 'qr-' + id + '.svg'
      assert.ok(card.includes('<details class="save" id="guardar-' + id + '">'))
      assert.ok(card.includes('src="' + path + '"'))
      assert.match(read(dir + 'segovia/' + path), /<svg /)
    }
  }
  assert.doesNotMatch(read('segovia/guardar.js'), /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|navigator\.|location\.search/)
})

test('el calendario de Segovia conserva el día, idioma e inicio del paseo sin compartir la fecha', async () => {
  const {calendar} = await import('../segovia/guardar.js')
  const now = new Date('2026-12-29T22:01:07.283Z')
  const title = 'Agua, café; Ávila \\ ruta\n' + 'Segovia 🏰 '.repeat(16)
  const base = {title, stops:['Plaza del Azoguejo','Postigo del Consuelo'], id:'agua', lang:'es', day:'2026-12-31'}
  const ics = calendar(base, now)
  assert.ok(ics.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'))
  assert.ok(ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75))
  assert.doesNotMatch(ics, /(?<!\r)\n|\r(?!\n)|ATTENDEE|ORGANIZER|METHOD:|VALARM|GEO:|RRULE|�/)
  const list = ics.replace(/\r\n /g, '').split('\r\n')
  for (const line of ['DTSTAMP:20261229T220107Z','DTSTART;VALUE=DATE:20261231','DTEND;VALUE=DATE:20270101',
      'TRANSP:TRANSPARENT','LOCATION:Plaza del Azoguejo\\, Segovia',
      'URL:https://tour.jorgemartinllorente.com/?via=agenda#/segovia/agua/azoguejo']) assert.ok(list.includes(line),line)
  assert.ok(list.find(l=>l.startsWith('SUMMARY:')).includes('Agua\\, café\\; Ávila \\\\ ruta\\n'))
  assert.ok(list.find(l=>l.startsWith('DESCRIPTION:')).includes('Postigo del Consuelo'))
  const en = calendar({...base, lang:'en', day:'2028-02-29', id:'paseo-alcazar'}, now).replace(/\r\n /g, '')
  assert.ok(en.includes('DTEND;VALUE=DATE:20280301'))
  assert.ok(en.includes('/en/?via=agenda#/segovia/paseo-alcazar/azoguejo'))
  assert.ok(en.includes('/en/segovia/#llegar'))
  for (const day of ['2027-02-29','2027-04-31','','2026-12-25\nATTENDEE:test','2027-01-00','9999-12-31']) {
    assert.throws(() => calendar({...base,day},now), RangeError)
  }
  assert.throws(() => calendar({...base,id:'agua\nURL:otro'},now), RangeError)
})

const stonePages = {es: 'segovia/agujeros-acueducto/', en: 'en/segovia/aqueduct-holes/', fr: 'fr/segovia/trous-aqueduc/'}

test('La visita a los Picos distingue el recuento en la foto de las cifras de toda la fachada', () => {
  const site='https://5fzs7m596j-boop.github.io/open-tour/'
  const dir='segovia/casa-de-los-picos/'
  const page=read(dir+'index.html')
  assert.ok(read('index.html').includes('href="'+dir+'"'))
  assert.ok(read('segovia/index.html').includes('href="casa-de-los-picos/"'))
  assert.ok(read('sitemap.xml').includes('<loc>'+site+dir+'</loc>'))
  assert.ok(page.includes('<link rel="canonical" href="'+site+dir+'">'))
  assert.equal(page.match(/<h1>/g)?.length,1)
  assert.doesNotMatch(page,/noindex|<iframe|<script src|<form/i)
  const crumbs=JSON.parse(page.match(/<script type="application\/ld\+json">(.+)<\/script>/)[1])
  assert.deepEqual(crumbs.itemListElement.map(i=>i.item),[site,site+'segovia/',site+dir])
  assert.ok(page.includes('href="https://tour.jorgemartinllorente.com/?via=picos#/segovia/paseo-alcazar/picos"'))
  assert.ok(page.includes('href="https://tour.jorgemartinllorente.com/?via=picos#/segovia/paseo-alcazar/san-martin"'))
  for (const clue of ['606','617','24','eladelantado.com','turismodesegovia.com','spain.info','Bernard Gagnon','creativecommons.org/licenses/by-sa/3.0/','commons.wikimedia.org/wiki/File:Casa_de_los_Picos'])assert.ok(page.includes(clue),clue)
  for(const id of ['fachada','ampliar','contar']){
    assert.ok(page.includes('type="radio" name="vista" id="'+id+'"'))
    assert.ok(page.includes('<label for="'+id+'">'))
  }
  assert.deepEqual([...page.matchAll(/<text[^>]*>(\d)<\/text>/g)].map(m=>Number(m[1])),[1,2,3,4,5,6,7,8,9])
  const jpg=readFileSync(join(root,dir,'fachada.jpg'))
  assert.equal(jpg.readUInt16BE(0),0xffd8)
  assert.ok(jpg.length<500000)
})

test('La historia de la Casa de los Picos localiza el escudo sin dar por cerrado el número de balcones',()=>{
  const base='content/pilots/segovia/'
  const es=JSON.parse(read(base+'es-ES/editorial.json')).contexts.find(c=>c.id==='picos-fachada')
  assert.ok(es.sourceIds.includes('picos-patios')&&es.sourceIds.includes('spain-picos'))
  const sentences=[es.long,...foreign.map(lang=>JSON.parse(read(base+'i18n/'+lang+'.json')).strings['story.picos-fachada.long'].t)]
  for(const s of sentences){
    assert.doesNotMatch(s,/\b(cinco|seis|five|six|cinq|cinque|sei|fünf|sechs|four|cuatro|quatre|quatro|vier|quattro)\b/i)
    assert.match(s,/de la Hoz/i)
  }
})

test('los agujeros del Acueducto se explican con fuentes, letras de ejemplo y acceso a la parada en tres idiomas', () => {
  const site = 'https://5fzs7m596j-boop.github.io/open-tour/'
  const sources = ['como-se-hizo', 'noticias/la-cartela-del-acueducto', 'noticias/cambia-la-edad-del-acueducto-de-segovia']
  for (const [lang, dir] of Object.entries(stonePages)) {
    const prefix = lang === 'es' ? '' : lang + '/'
    const slug = dir.split('/').at(-2) + '/'
    const page = read(dir + 'index.html')
    assert.ok(read(prefix + 'index.html').includes('href="segovia/' + slug + '"'))
    assert.ok(read(prefix + 'segovia/index.html').includes('href="' + slug + '"'))
    assert.ok(read('sitemap.xml').includes('<loc>' + site + dir + '</loc>'))
    assert.ok(page.includes('<html lang="' + lang + '">'))
    assert.ok(page.includes('<link rel="canonical" href="' + site + dir + '">'))
    for (const [code, path] of Object.entries({...stonePages, 'x-default': stonePages.es})) {
      assert.ok(page.includes('<link rel="alternate" hreflang="' + code + '" href="' + site + path + '">'))
    }
    const crumbs = JSON.parse(page.match(/<script type="application\/ld\+json">(.+)<\/script>/)[1])
    assert.deepEqual(crumbs.itemListElement.map(i => i.item), [site + prefix, site + prefix + 'segovia/', site + dir])
    assert.equal(page.match(/<h1>/g)?.length, 1)
    assert.doesNotMatch(page, /noindex|<iframe|<form|<script src/i)
    assert.ok(page.includes('href="https://tour.jorgemartinllorente.com/' + prefix + '?via=piedras#/segovia/agua/azoguejo"'))
    assert.ok(page.includes('href="../#plano"') && page.includes('href="../#llegar"'))
    for (const source of sources) assert.ok(page.includes('href="https://www.turismodesegovia.com/es/acueducto/' + source + '"'))
    for (const id of ['holes', 'letter-h', 'letter-n']) {
      assert.ok(page.includes('type="radio" name="stone" id="' + id + '"'))
      assert.ok(page.includes('<label for="' + id + '">'))
    }
  }
})

test('desde las marcas de la piedra se sigue al Postigo y a las placas, sin cambiar de paseo', () => {
  const hints = {es:/palanca de hierro/,en:/iron (?:lever|bar)/,fr:/levier en fer/}
  for (const [lang,dir] of Object.entries(stonePages)) {
    const page = read(dir + 'index.html')
    const prefix = lang === 'es' ? '' : lang + '/'
    const next = page.split('id="postigo"')[1]?.split('</section>')[0]
    assert.ok(next, lang + ' · final del relato')
    assert.match(page.split('class="story"')[1].split('</section>')[0],hints[lang])
    assert.match(next,/Santa Columba[\s\S]*Travesía del Mirador[\s\S]*Obispo Gandásegui[\s\S]*Conde Gazzola[\s\S]*Adolfo Suárez[\s\S]*Domingo de Soto[\s\S]*Reina Doña Juana[\s\S]*Cronista Ildefonso Rodríguez/)
    assert.ok(next.includes('href="https://tour.jorgemartinllorente.com/'+prefix+'?via=postigo#/segovia/agua/postigo"'))
    assert.ok(next.includes('src="'+(prefix?'../../../':'../../')+'segovia/postigo.svg"'))
    for (const target of ['../#acueducto-soterrado','../#calle-real','https://www.openstreetmap.org/copyright','ESP_0.pdf#page=2']) assert.ok(next.includes(target),target)
    assert.ok(!next.includes('/paseo-alcazar/'))
    for (const id of ['calle-real','acueducto-soterrado']) assert.ok(read(prefix+'segovia/index.html').includes('id="'+id+'"'))
  }
})

test('el plano de las marcas sigue el paseo del agua desde el Azoguejo hasta Reina Doña Juana', () => {
  const svg = read('segovia/postigo.svg')
  assert.doesNotMatch(svg,/<script|<image|<foreignObject|href=|\son\w+=/i)
  const {lonLat,attribution} = JSON.parse(read('scripts/segovia-agua.json'))
  const end = lonLat.findIndex(([lon,lat]) => lon === -4.1203551 && lat === 40.9495898)
  const postigo = JSON.parse(read('scripts/segovia-track.json')).stops.postigo.point
  assert.ok(postigo>0 && end>postigo)
  const project = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
  const points = lonLat.slice(0,end+1).map(([lon,lat])=>[
    Math.round(720 * (lon + 4.1214) / .00428),
    Math.round(570 * (project(40.95005)-project(lat)) / (project(40.95005)-project(40.94749)))
  ])
  assert.ok(svg.includes(attribution))
  assert.ok(svg.includes('d="M'+points.join(' ')+'"'))
  for (const i of [0,postigo,21,end]) {
    const [x,y] = points[i]
    assert.ok(svg.includes('cx="'+x+'" cy="'+y+'"'))
  }
  for(const name of ['Azoguejo','Postigo','Adolfo Suárez','Reina Doña Juana'])assert.ok(svg.includes(name))
})

test('Ségovie en francés mantiene transporte, mapa, calendario y vuelta en el idioma de la visita', async () => {
  const page = read('fr/segovia/index.html')
  const base = 'https://5fzs7m596j-boop.github.io/open-tour/'
  const url = base + 'fr/segovia/'
  assert.ok(page.includes('<html lang="fr">') && page.includes('<link rel="canonical" href="' + url + '">'))
  assert.ok(read('sitemap.xml').includes('<loc>' + url + '</loc>'))
  assert.doesNotMatch(read('fr/index.html'), /prends le bus|descends à|te dépose|Remonte ensuite|en anglais\)/i)
  for (const tag of ['#llegar','#plano','#guardar-agua','#acueducto-soterrado']) assert.ok(read('fr/index.html').includes('href="segovia/' + tag + '"'))
  for (const dir of ['','en/','fr/']) {
    const guide = read(dir + 'segovia/index.html')
    const links = {es:'', en:'en/', fr:'fr/', 'x-default':''}
    for (const [lang, prefix] of Object.entries(links)) {
      assert.ok(guide.includes('<link rel="alternate" hreflang="' + lang + '" href="' + base + prefix + 'segovia/">'))
    }
  }
  assert.ok(page.includes('href="plan-segovie.pdf" download'))
  assert.ok(page.includes('href="#volver"'))
  assert.ok(page.includes('href="trous-aqueduc/"'))
  for (const [, path] of page.matchAll(/workers\.dev\/([^"]*)"/g)) assert.ok(path.startsWith('fr/'),path)
  const {calendar} = await import('../segovia/guardar.js')
  const ics = calendar({title:'Le voyage de l’eau', stops:['Plaza del Azoguejo'], day:'2028-04-04', id:'agua', lang:'fr'}).replace(/\r\n /g, '')
  assert.ok(ics.includes('/fr/?via=agenda#/segovia/agua/azoguejo') && ics.includes('/fr/segovia/#llegar'))
  assert.ok(ics.includes('Ouvrir la première étape') && ics.includes('escaliers'))
})

test('Segovia desde Madrid enlaza las tres guías y abre las paradas en el idioma de la visita', () => {
  const site = 'https://5fzs7m596j-boop.github.io/open-tour/'
  const dir = 'content/pilots/segovia/'
  const {collections} = JSON.parse(read(dir + 'es-ES/routes.json'))
  const {places} = JSON.parse(read(dir + 'es-ES/places.json'))
  const urls = {es: site + 'segovia/', en: site + 'en/segovia/', fr: site + 'fr/segovia/'}
  for (const [lang, url] of Object.entries(urls)) {
    const prefix = lang === 'es' ? '' : lang + '/'
    const page = read(prefix + 'segovia/index.html')
    assert.ok(page.includes('<html lang="' + lang + '">'))
    assert.ok(page.includes('<link rel="canonical" href="' + url + '">'))
    assert.ok(read('sitemap.xml').includes('<loc>' + url + '</loc>'))
    assert.ok(read(prefix + 'index.html').includes('href="segovia/"'))
    for (const [other, href] of Object.entries(urls)) {
      assert.ok(page.includes('<link rel="alternate" hreflang="' + other + '" href="' + href + '">'))
    }
    assert.ok(page.includes('href="#llegar"') && page.includes('id="llegar"'))
    assert.ok(page.includes('Segovia-Guiomar'))
    const [lon,lat] = places.find(p => p.id === 'azoguejo').point
    assert.ok(page.includes('mlat=' + lat + '&amp;mlon=' + lon))
    checkGuideScripts(page, prefix ? '../../segovia/guardar.js' : '../segovia/guardar.js')
    assert.equal(page.match(/<h1>/g)?.length, 1)
    if (lang === 'es') continue
    const {strings} = JSON.parse(read(dir + 'i18n/' + lang + '.json'))
    for (const {id, placeIds} of collections) {
      const card = page.split('<article id="' + id + '">')[1].split('</article>')[0]
      assert.deepEqual([...card.matchAll(/<li>(.*?)<\/li>/g)].map(m => m[1]), placeIds.map(k => escape(strings['place.' + k + '.name'].t)))
      assert.ok(card.includes(escape(strings['walk.' + id + '.title'].t)))
      assert.ok(card.includes(placeIds.reduce((sum,k) => sum + places.find(p => p.id === k).dwellMin,0) + (lang === 'fr' ? ' min de visite, hors marche' : ' min at the stops')))
      const via = id === 'paseo-alcazar' ? 'alcazar' : id
      assert.ok(card.includes('href="https://tour.jorgemartinllorente.com/' + prefix + '?via=itinerario-' + via + '#/segovia/' + id + '"'))
    }
  }
})

test('las seis portadas sitúan el Azoguejo y distinguen la avenida de los arcos antes de abrir la aplicación', () => {
  const {places} = JSON.parse(read('content/pilots/segovia/es-ES/places.json'))
  const [lon,lat] = places.find(p => p.id === 'azoguejo').point
  const pin = 'https://www.openstreetmap.org/?mlat=' + lat + '&amp;mlon=' + lon + '#map=18/' + lat + '/' + lon
  for (const lang of ['es', ...foreign]) {
    const dir = lang === 'es' ? '' : lang + '/'
    const home = read(dir + 'index.html')
    const meet = home.match(/<section class="hero"[^>]*>[\s\S]*?<details class="meet">([\s\S]*?)<\/details>/)?.[1]
    assert.ok(meet, lang)
    assert.match(meet, /<summary>[^<]+<\/summary>/)
    assert.ok(meet.includes('href="' + pin + '"') && meet.includes('Plaza del Azoguejo'))
    assert.ok(meet.includes('Segovia-Guiomar') && meet.includes('Acueducto 3') && meet.includes('Av. Acueducto'))
    assert.ok(meet.includes('busStop=145') && meet.includes('busStop=17"'))
    assert.match(meet, /11[\s\S]*?Acueducto 3[\s\S]*?12[\s\S]*?Av\. Acueducto/)
    const guide = ['es','en','fr'].includes(lang) ? 'segovia/' : '../en/segovia/'
    assert.ok(meet.includes('href="' + guide + '#llegar"'))
    assert.ok(home.includes('<meta name="referrer" content="no-referrer">'))
  }
})

test('la guía identifica cada parada de Avanza y abre el inicio del paseo en su idioma', () => {
  for (const dir of ['', 'en/', 'fr/']) {
    const page = read(dir + 'segovia/index.html')
    const arrival = page.match(/<section [^>]*id="llegar"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    assert.ok(arrival)
    assert.ok(page.includes('class="start" href="https://tour.jorgemartinllorente.com/' + dir + '?via=guia#/segovia/agua"'))
    assert.ok(page.includes('<meta name="referrer" content="no-referrer">'))
    for (const [id,label] of [[145,'Estación AVE'],[17,'Acueducto 3'],[117,'Centro'],[104,'Alcázar'],[19,'Loba Capitolina']]) {
      const href = 'https://segovia.avanzagrupo.com/web/segovia/detalleparada?busStop=' + id
      assert.ok(arrival.includes('href="' + href + '"'), href)
      assert.ok(arrival.includes(label) && arrival.includes(String(id).padStart(3, '0')), label)
    }
    for (const line of ['010','011','012']) assert.ok(arrival.includes('/1566434/' + line + '.pdf'))
    assert.ok(arrival.includes('https://segovia.avanzagrupo.com/avisos'))
    assert.ok(arrival.includes('San Millán') && arrival.includes('Ezequiel González'))
    assert.ok(arrival.includes('https://tour.jorgemartinllorente.com/' + dir + '?via=llegada#/segovia/agua/azoguejo'))
  }
})

test('el plano de Segovia se puede guardar en cada idioma y conserva la ruta larga', () => {
  const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
  const route = collections.find(x => x.id === 'paseo-alcazar')
  assert.deepEqual(route.placeIds, ['azoguejo','postigo','picos','san-martin','corpus','mayor','catedral','alcazar'],
    'si cambian las paradas, revisar el trazado y las pistas impresas')
  for (const [prefix, file] of [['','plano-segovia.pdf'],['en/','segovia-walking-map.pdf'],['fr/','plan-segovie.pdf']]) {
    const dir = prefix + 'segovia/'
    const page = read(dir + 'index.html')
    const home = read(prefix + 'index.html')
    assert.ok(home.includes('href="segovia/#plano"'))
    assert.ok(page.includes('href="#plano"'))
    const block = page.match(/<section [^>]*id="plano"[^>]*>([\s\S]+?)<\/section>/)?.[1]
    assert.ok(block && block.includes('href="' + file + '" download'))
    assert.ok(block.includes('href="#paseo-alcazar"'))
    assert.ok(block.includes('https://www.openstreetmap.org/copyright'))
    assert.ok(readFileSync(join(root, dir, 'mapa.webp')).length > 1000)
    const pdf = readFileSync(join(root, dir, file))
    assert.ok(pdf.length < 500000)
    const raw = pdf.toString('latin1')
    assert.ok(raw.startsWith('%PDF-') && raw.trimEnd().endsWith('%%EOF'))
    assert.equal(raw.match(/\/Type\s*\/Page\b/g)?.length, 1)
    // Los PDF imprimibles conservan la dirección anterior, que redirige al dominio nuevo.
    assert.ok(raw.includes('https://freeselftour.webs-en-revision.workers.dev/' + prefix + '#/segovia/' + route.id))
    assert.ok(raw.includes('https://www.openstreetmap.org/copyright'))
    assert.doesNotMatch(raw, /\/(?:JavaScript|Launch|EmbeddedFile)\b/)
  }
})

test('la vuelta a pie del Alcázar al Azoguejo sigue la Calle Real y es independiente del aviso de fiestas', async () => {
  const {lonLat, stops} = JSON.parse(read('scripts/segovia-return.json'))
  const outbound = JSON.parse(read('scripts/segovia-track.json')).lonLat
  assert.deepEqual(lonLat[0], outbound.at(-1))
  assert.deepEqual(lonLat.at(-1), outbound[0])
  assert.deepEqual(Object.keys(stops), ['alcazar','mayor','azoguejo'])
  const ids = Object.values(stops).map(s => s.point)
  assert.ok(ids[0] === 0 && ids[1] > 0 && ids[1] < ids[2] && ids[2] === lonLat.length-1)
  const dist = ([lon,lat],[x,y]) => Math.hypot((lon-x)*84190, (lat-y)*111050)
  const length = lonLat.slice(1).reduce((sum,p,i) => sum + dist(p,lonLat[i]), 0)
  assert.ok(length > 1250 && length < 1350)
  const {places} = JSON.parse(read('content/pilots/segovia/es-ES/places.json'))
  const point = id => places.find(x=>x.id===id).point
  assert.ok(dist(point('mayor'),lonLat[ids[1]]) < 45)
  assert.ok(lonLat.every(p => dist(point('postigo'),p) > 40))
  const svg = read('segovia/vuelta.svg')
  assert.match(svg,/OpenStreetMap contributors/)
  assert.equal(svg.match(/<circle /g)?.length, 3)
  const path = svg.match(/<path id="line" d="M([^"]+)"/)[1]
  const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
  const top = mercator(40.95465)
  assert.equal(path, lonLat.map(([lon,lat]) => [Math.round(1644*(lon+4.1353)/.0195),
    Math.round(996*(top-mercator(lat))/(top-mercator(40.9457)))].join(',')).join(' '))
  const {render} = await import('../scripts/segovia-tracks.mjs')
  for (const [lang,dir,stem] of [['es','segovia/','segovia-alcazar-acueducto'],['en','en/segovia/','segovia-alcazar-aqueduct'],['fr','fr/segovia/','segovie-alcazar-aqueduc']]) {
    const page = read(dir + 'index.html')
    const block = page.split('id="volver"')[1].split('id="guiomar"')[0]
    assert.ok(page.includes('href="#volver"') && block.includes('vuelta.svg'))
    assert.ok(block.includes('https://www.turismodesegovia.com/es/paseo-del-acueducto-al-alcazar'))
    assert.match(block,/Daoíz[\s\S]+Marqués del Arco[\s\S]+Plaza Mayor[\s\S]+Isabel la Católica[\s\S]+Corpus[\s\S]+Juan Bravo[\s\S]+Cervantes[\s\S]+Azoguejo/)
    assert.ok(block.includes('Acueducto 3') && block.includes('Estación AVE'))
    for (const ext of ['gpx','kml']) {
      const file = stem + '.' + ext
      assert.ok(block.includes('href="' + file + '" download'))
      const xml = read(dir+file)
      assert.equal(xml,render(lang,ext,true))
      assert.ok(xml.includes('segovia/#volver'))
      assert.ok(xml.includes('OpenStreetMap contributors') && xml.includes('ODbL'))
      const geometry = ext === 'gpx' ? [...xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"\/>/g)].map(m=>[+m[2],+m[1]]) :
        xml.match(/<LineString>[^]*?<coordinates>([^<]+)<\/coordinates>/)[1].trim().split(/\s+/).map(v=>v.split(',').map(Number))
      assert.deepEqual(geometry,lonLat)
      assert.equal((xml.match(ext==='gpx'?/<wpt /g:/<Point>/g)||[]).length,3)
    }
  }
})

test('el GPX y el KML de Segovia conservan las ocho pistas y el recorrido del plano', async () => {
  const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
  const ids = collections.find(x => x.id === 'paseo-alcazar').placeIds
  const line = read('segovia/paseo.svg').match(/<path id="line" d="M([^"]+)"/)[1]
  const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
  const top = mercator(40.95465)
  const project = ([lon,lat]) => [Math.round(1644 * (lon + 4.1353) / .0195),
    Math.round(996 * (top - mercator(lat)) / (top - mercator(40.9457)))].join(',')
  for (const [lang,dir,stem] of [['es','segovia/','segovia-acueducto-alcazar'],['en','en/segovia/','segovia-aqueduct-alcazar'],['fr','fr/segovia/','segovie-aqueduc-alcazar']]) {
    const page = read(dir + 'index.html')
    const block = page.match(/<section [^>]*id="plano"[^>]*>([\s\S]+?)<\/section>/)[1]
    assert.ok(block.includes('organicmaps.app/') && block.includes('alcazardesegovia.com/'))
    for (const ext of ['gpx','kml']) {
      const file = stem + '.' + ext
      assert.ok(block.includes('href="' + file + '" download'))
      const xml = read(dir + file)
      assert.ok(xml.includes('OpenStreetMap contributors') && xml.includes('ODbL'))
      assert.doesNotMatch(xml, /<!DOCTYPE|<!ENTITY|<script|<NetworkLink|<time>|<ele>|<when>|<Icon>/i)
      const stops = ext === 'gpx' ? [...xml.matchAll(/<wpt lat="([^"]+)" lon="([^"]+)">([\s\S]*?)<\/wpt>/g)].map(m=>[[+m[2],+m[1]],m[3]]) :
        [...xml.matchAll(/<Placemark>([^]*?)<Point><coordinates>([^<]+)<\/coordinates><\/Point><\/Placemark>/g)].map(m=>[m[2].split(',').map(Number),m[1]])
      const path = ext === 'gpx' ? [...xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"\/>/g)].map(m=>[+m[2],+m[1]]) :
        xml.match(/<LineString>[^]*?<coordinates>([^<]+)<\/coordinates>/)[1].trim().split(/\s+/).map(v=>v.split(',').map(Number))
      assert.equal(path.length,116)
      // The SVG joins seven legs, including both copies of each shared endpoint.
      const joints = new Set([10,21,28,45,55,69])
      const projected = path.map(project).flatMap((point,i) => joints.has(i) ? [point,point] : [point])
      assert.equal(projected.join(' '),line)
      assert.equal(stops.length,ids.length)
      let previous = -1
      for (const [i,[point,body]] of stops.entries()) {
        const pos = path.findIndex((p,j) => j > previous && p.join() === point.join())
        assert.ok(pos > previous)
        previous = pos
        const url = 'https://tour.jorgemartinllorente.com/' + (lang === 'es' ? '' : lang + '/') + '?via=' + ext + '#/segovia/paseo-alcazar/' + ids[i]
        assert.ok(body.includes(url))
        assert.ok(body.includes('<name>' + String(i+1).padStart(2,'0') + ' · '))
      }
      assert.equal(previous, path.length-1)
      const {render} = await import('../scripts/segovia-tracks.mjs')
      assert.equal(render(lang,ext),xml,'regenerar con node scripts/segovia-tracks.mjs')
    }
  }
})

test('el mapa del canal distingue las placas del paseo turístico y permite volver a la guía', () => {
  for (const prefix of ['', 'en/', 'fr/']) {
    const page = read(prefix + 'segovia/index.html')
    const home = read(prefix + 'index.html')
    assert.ok(home.split('id="postigo"')[1].split('</li>')[0].includes('href="segovia/#acueducto-soterrado"'))
    assert.ok(page.split('<article id="agua">')[1].split('</article>')[0].includes('href="#acueducto-soterrado"'))
    const section = page.match(/<section [^>]*id="acueducto-soterrado"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    assert.ok(section)
    for (const name of ['Adolfo Suárez','Domingo de Soto','Cronista Lecea','Marqués del Arco','Juan Guas','Reina Victoria Eugenia','Juan Bravo']) {
      assert.ok(section.includes(name), name)
    }
    assert.ok(section.includes('href="#plano"'))
    assert.ok(section.includes('https://www.openstreetmap.org/copyright'))
    assert.match(section, /turismodesegovia\.com\/sites\/default\/files\/[^"]+pdf#page=2/)
    assert.match(section, /segovia\.es\/area\/obras-/)
    for (const place of ['postigo','mayor']) {
      assert.ok(section.includes('href="https://tour.jorgemartinllorente.com/' + prefix + '#/segovia/agua/' + place + '"'))
    }
    assert.equal(section.match(/type="radio" name="layer"/g)?.length, 3)
    assert.equal(section.match(/ checked/g)?.length, 1)
    for (const id of ['both','canal','walk']) {
      assert.ok(section.includes('id="' + id + '"') && section.includes('<label for="' + id + '">'))
    }
    const maps = [...section.matchAll(/<img [^>]*src="([^"]+\.svg)"/g)].map(m => join(prefix, 'segovia', m[1]))
    assert.deepEqual(maps, ['apps/site/img/segovia-centro.svg','segovia/paseo.svg','segovia/canal.svg'])
    for (const path of maps) {
      const svg = read(path)
      assert.match(svg, /viewBox="0 0 1644 996"/)
      assert.match(svg, /OpenStreetMap contributors/)
      assert.doesNotMatch(svg, /<script|<foreignObject|href="https?:/)
    }
  }
  assert.equal(read('segovia/paseo.svg').match(/stroke-dasharray=/g)?.length, 2, 'el halo debe dejar ver el canal en los tramos compartidos')
  assert.equal(read('segovia/paseo.svg').match(/<circle /g)?.length, 8)
  assert.notEqual(read('segovia/paseo.svg'), read('segovia/canal.svg'))
})

test('el selector de idioma distingue leer la portada de empezar el paseo en las seis lenguas', () => {
  const site = 'https://5fzs7m596j-boop.github.io/open-tour/'
  const app = 'https://tour.jorgemartinllorente.com/'
  const langs = ['es', ...foreign]
  const prefix = lang => lang === 'es' ? '' : lang + '/'
  for (const from of langs) {
    const page = read(prefix(from) + 'index.html')
    const menu = page.match(/<header>[\s\S]*?<nav\b[^>]*>([\s\S]*?)<\/nav>/)[1]
    const links = [...menu.matchAll(/<a ([^>]+)>([\s\S]*?)<\/a>/g)]
    assert.equal(links.length, langs.length * 2, from)
    for (const lang of langs) {
      const both = links.filter(([,attrs]) => attrs.includes('hreflang="' + lang + '"'))
      assert.equal(both.length, 2, from + ' → ' + lang)
      const [[,home,name],[,start,label]] = both
      for (const attrs of [home,start]) assert.match(attrs, new RegExp('\\blang="' + lang + '"'))
      assert.ok(home.includes('href="' + site + prefix(lang) + '"'))
      assert.equal(home.includes('aria-current="page"'), from === lang)
      assert.ok(start.includes('href="' + app + prefix(lang) + '#/segovia/agua"'))
      assert.ok(!start.includes('aria-current'))
      assert.notEqual(name, label)
      assert.ok(label.includes(name), 'El enlace al paseo identifica el idioma al leerse solo')
    }
  }
})

test('cada portada tiene dirección propia, enlaces recíprocos y cuatro paseos en su idioma', () => {
  const site = 'https://5fzs7m596j-boop.github.io/open-tour/'
  const app = 'https://tour.jorgemartinllorente.com/'
  const langs = ['es', ...foreign]
  const prefix = lang => lang === 'es' ? '' : lang + '/'
  const sitemap = read('sitemap.xml')
  assert.equal(sitemap.match(/<loc>/g).length, langs.length + guideCities.length + 2 + Object.keys(stonePages).length + 2)
  const titles = new Set()
  for (const lang of langs) {
    const dir = prefix(lang), page = read(dir + 'index.html')
    assert.ok(page.includes('<html lang="' + lang + '">'))
    assert.ok(page.includes('<link rel="canonical" href="' + site + dir + '">'))
    assert.ok(sitemap.includes('<loc>' + site + dir + '</loc>'))
    for (const other of langs) {
      assert.ok(page.includes('<link rel="alternate" hreflang="' + other + '" href="' + site + prefix(other) + '">'))
      assert.ok(page.includes('<a lang="' + other + '" href="' + site + prefix(other) + '"'))
    }
    for (const route of ['segovia/agua','madrid/austrias','salzburgo/miradas','munich/mercado']) {
      assert.ok(page.includes('href="' + app + dir + '#/' + route + '"'), lang + ' ' + route)
    }
    const title = page.match(/<title>(.+?)<\/title>/)[1]
    titles.add(title)
    assert.ok(page.includes('class="start" href="' + app + dir + '?via=portada#/segovia/agua"'))
    assert.doesNotMatch(page, /<script|<iframe|<form|noindex/i)
    for (const [,path] of page.matchAll(/src="([^"]+)"/g)) assert.ok(read(dir + path).length, path)
    assert.match(read(dir + 'segovia-qr.svg'), /<svg /)
  }
  assert.equal(titles.size, langs.length)
})

test('las tres pistas del agua abren su parada real en cada idioma y citan las fuentes', () => {
  const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
  const {placeIds} = collections.find(route => route.id === 'agua')
  const questions = new Set()
  for (const lang of ['es', ...foreign]) {
    const prefix = lang === 'es' ? '' : lang + '/'
    const page = read(prefix + 'index.html')
    const start = 'https://tour.jorgemartinllorente.com/' + prefix + '#/segovia/agua/'
    const list = page.match(/<h2 id="water">[^<]+<\/h2>\s*<ol[^>]*>([\s\S]*?)<\/ol>/)
    assert.ok(list, lang + ' · paseo a pie')
    const stops = [...list[1].matchAll(/<li>([\s\S]*?)<\/li>/g)]
    assert.equal(stops.length, placeIds.length)
    for (const [i, [,stop]] of stops.entries()) {
      const match = stop.match(/<details>\s*<summary>([^<]+)<\/summary>\s*<p>([^<]+)<\/p>/)
      assert.ok(match && match[2].length > 100, lang + ' ' + placeIds[i])
      questions.add(match[1])
      assert.match(stop, /href="https:\/\/www\.(turismodesegovia\.com|jcyl\.es)\//)
      assert.ok(stop.includes('href="' + start + placeIds[i] + '"'))
    }
    assert.ok(page.includes('href="segovia/#plano"') || (page.includes('href="../segovia/#plano"') && page.includes('href="../en/segovia/#plano"')))
    assert.match(page, /property="og:site_name" content="Freeselftour"/)
    assert.match(page, /property="og:image:alt" content="[^"]+"/)
  }
  assert.equal(questions.size, placeIds.length * (foreign.length + 1))
  assert.match(read('index.html'), /name="google-site-verification" content="[^"]+"/)
})

test('el diálogo de cuenta sale traducido en los 6 idiomas', () => {
  const form = built('accountForm')
  const render = (lang, mode, invite) => {
    setI18n({lang, dict: lang === 'es' ? {} : dict(lang)})
    let shown = ''
    const btn = (op, title) => `<button data-op="${op}">${title}</button>`
    const dialog = (title, body) => { shown = `<h2>${title}</h2>${body}` }
    new Function('t', 'btn', 'dialog', 'window', `${form}; accountForm('${mode}')`)(translate, btn, dialog, {OT_INVITE_ONLY: invite})
    return shown
  }
  const keys = ['Entrar', 'Crear cuenta', 'Correo', 'Contraseña', 'Seguir sin personalizar', 'Tengo invitación', 'Lista de espera', 'Invitación', 'Mínimo 10 caracteres.']
  for (const lang of foreign) {
    const words = dict(lang)
    const screens = render(lang, 'login', false) + render(lang, 'register', false) + render(lang, 'login', true) + render(lang, 'register', true)
    for (const key of keys) assert.ok(screens.includes(words[key]), `${lang}: ${key}`)
    assert.doesNotMatch(screens, /Seguir sin personalizar|Crear cuenta<|>Contraseña|El paseo preparado/, lang)
  }
  assert.match(render('es', 'login', false), /Seguir sin personalizar/)
})

test('los enlaces a traducir y a la cuenta conservan el idioma', () => {
  const app = read('public/index.html')
  const langPath = app.match(/^const langPath=.*$/m)?.[0]
  assert.ok(langPath)
  for (const lang of ['es', ...foreign]) {
    const got = new Function('LANG', `${langPath}; return langPath()`)(lang)
    assert.equal(got, lang === 'es' ? '' : lang + '/')
  }
  assert.doesNotMatch(app, /here0/)
})

test('la lista de espera tiene un solo case por orden', () => {
  const source = read('apps/walk/app.mjs')
  for (const op of ['waitlist', 'queue']) assert.equal(source.split(`case '${op}':`).length - 1, 1, op)
})

function serviceWorker() {
  const stores = new Map(), listeners = {}, calls = []
  const net = {answer: url => new Response('red ' + url)}
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map())
    const store = stores.get(name)
    return {put: async (key, res) => store.set(key, res)}
  }
  const caches = {
    open,
    match: async (key, {cacheName}) => stores.get(cacheName)?.get(key)?.clone(),
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name)
  }
  const self = {location: new URL('https://guia.test/sw.js'), addEventListener: (type, fn) => listeners[type] = fn, skipWaiting: async () => {}, clients: {claim: async () => {}}}
  const fetch = async request => {
    const url = typeof request === 'string' ? request : request.url
    calls.push(url)
    return net.answer(url)
  }
  vm.runInNewContext(read('public/sw.js'), {self, caches, fetch, URL, Promise, clearTimeout, setTimeout: (fn, ms, value) => setTimeout(fn, 5, value)})
  async function get(path, method = 'GET') {
    let answer, pending
    listeners.fetch({request: {method, url: new URL(path, 'https://guia.test').href}, respondWith: p => answer = p, waitUntil: p => pending = p})
    if (!answer) return null
    const res = await answer
    const body = await res.text()
    await Promise.race([pending, sleep(20)])
    return {status: res.status, body}
  }
  const send = async (type, event = {}) => {
    let pending
    listeners[type]({...event, waitUntil: p => pending = p})
    await pending
  }
  return {get, send, net, stores, calls}
}

test('Reintentar conserva la parada enlazada y descarta intentos de otra pantalla', async () => {
  const entry = read('apps/walk/entry.mjs')
  const hash = '#/segovia/paseo-alcazar/picos'
  const opened = [], ui = {startPage:{}, retryCity:{}}
  let requests = 0
  const context = vm.createContext({
    location:{hash}, atlas:[{meta:{key:'segovia'},translations:{}}], pub:true, BASE:'/', LANG:'es',
    document:{body:{classList:{add(){},contains:()=>true}}}, navigator:{}, AbortSignal,
    $: id => ui[id], btn:()=>'', esc:x=>x, cityFor:()=> 'Segovia', t:x=>x,
    closeModal(){}, resolveLocale:()=> 'es-ES', pendingIntent:null, view:'walk',
    state:{order:['azoguejo','postigo','picos'],selected:'azoguejo'},
    changeDestination:(key,id)=>opened.push([key,id]), action:(op,id)=>opened.push([op,id]),
    homePage:()=>opened.push('home'), tours:()=>opened.push('city'),
    fetch: async () => {
      requests++
      if(requests===1)return Response.json({error:'temporal'},{status:503})
      if(requests===2)return Response.json({locale:'es-ES'})
      if(requests===3)return Response.json({meta:{key:'madrid'},locale:'es-ES',collections:[]})
      if(requests===4)return Response.json({meta:{key:'segovia'},locale:'fr',collections:[]})
      return Response.json({meta:{key:'segovia'},locale:'es-ES',collections:[{id:'paseo-alcazar'}]})
    }
  })
  vm.runInContext([
    entry.slice(entry.indexOf('let wanted='),entry.indexOf('function homePage(')),
    entry.slice(entry.indexOf('let restoring='),entry.indexOf('function focusMark(')),
    'openAddress()'
  ].join('\n'),context)
  await sleep(0)
  assert.match(ui.startPage.innerHTML,/id="retryCity"[^>]*>Reintentar<\/button>/)
  const retry = ui.retryCity.onclick
  for(let i=2;i<=4;i++){
    await ui.retryCity.onclick()
    assert.equal(requests,i)
    assert.deepEqual(opened,[])
    assert.deepEqual(context.atlas[0].translations,{})
  }
  await ui.retryCity.onclick()
  assert.deepEqual(opened,[['segovia','paseo-alcazar'],['select','picos']])
  assert.equal(context.location.hash,hash)
  await retry()
  assert.equal(requests,5)
})

test('el QR guarda el catálogo aunque el primer arranque termine antes de recibir la ciudad', async () => {
  for (const locale of ['es-ES','de']) {
    let finish, opened = false
    const saved = [], entry = {meta: {key:'segovia'}, translations: {}}
    const active = {postMessage: m => saved.push(...m.urls)}
    const serviceWorker = {controller: null, ready: Promise.resolve({active})}
    const context = vm.createContext({
      fetch: () => new Promise(resolve => {finish = resolve}),
      navigator: {serviceWorker}, AbortSignal, entry, pub:true, BASE:'/', LANG:locale, wanted:0,
      resolveLocale: () => locale, closeModal() {}, document: {body:{classList:{add(){}}}},
      $: () => ({}), esc: x => x, cityFor: () => 'Segovia', t: x => x, then: () => {opened = true}
    })
    const request = vm.runInContext('async ' + built('fetchCity') + '\nfetchCity(entry,then)', context)
    serviceWorker.controller = active
    finish({ok: true, json: async () => ({locale,meta:{key:'segovia'},collections:[]})})
    await request
    await sleep(0)
    assert.ok(opened)
    assert.deepEqual(saved, ['/api/v1/cities/segovia?locale=' + locale])
  }
})

test('el aviso sin conexión exige la ciudad, el paseo y el idioma correctos en la caché activa', async () => {
  for (const [lang,city] of [['es','segovia'],['en','segovia'],['de','madrid']]) {
    const sw = serviceWorker()
    const locale = lang === 'es' ? 'es-ES' : lang
    const route = city === 'segovia' ? 'agua' : 'austrias'
    const catalog = '/api/v1/cities/' + city + '?locale=' + locale
    const plan = '/img/segovia-centro.svg'
    const readStatus = async (extra={}) => {
      let result
      const count = sw.calls.length
      await sw.send('message', {data:{type:'walk-copy',city,lang,route,...extra},
        ports:[{postMessage: value => {result = value}}]})
      assert.equal(sw.calls.length,count,'consultar el estado no debe pedir datos')
      return result
    }
    const pack = {meta:{key:city},locale,collections:[{id:route}]}
    const items = new Map([
      [lang === 'es' ? '/' : '/' + lang + '/', new Response('<html>',{headers:{'Content-Type':'text/html'}})],
      ['/api/v1/config',Response.json({languages:[]})],
      ['/api/v1/i18n?locale=' + lang,Response.json({locale:lang,strings:{}})],
      ['/api/v1/cities?locale=' + lang,Response.json({cities:[{id:city}]})],
      [catalog,Response.json(pack)]
    ])
    if (city === 'segovia') items.set(plan,new Response('<svg/>',{headers:{'Content-Type':'image/svg+xml'}}))
    const addr = path => 'https://guia.test' + path
    sw.stores.set('ot-site-anterior',new Map([...items].map(([path,res])=>[addr(path),res])))
    assert.equal(await readStatus(),false)
    sw.net.answer = url => items.get(new URL(url).pathname+new URL(url).search).clone()
    for (const [path] of items) {
      assert.equal(await readStatus(),false)
      await sw.get(path)
    }
    assert.equal(await readStatus(),true)
    const active = [...sw.stores.values()].at(-1)
    for (const [path,orig] of items) {
      active.delete(addr(path))
      assert.equal(await readStatus(),false,path)
      active.set(addr(path),orig)
    }
    assert.equal(await readStatus({city:'../auth/session'}),false)
    assert.equal(await readStatus({route:'otro'}),false)
    assert.equal(await readStatus({lang:'it'}),false)
    for (const bad of [Response.json({...pack,locale:'fr'}), Response.json({...pack,meta:{key:'otra'}}),
      Response.json(pack,{headers:{'Cache-Control':'no-store'}}),new Response('incompleto')]) {
      active.set(addr(catalog),bad)
      assert.equal(await readStatus(),false)
    }
  }
})

test('una respuesta tardía de la caché nunca confirma el paseo siguiente', async () => {
  const calls = [], el = {isConnected:true,textContent:''}
  const workers = {controller:{}}
  const context = vm.createContext({
    copyCheck:0, $:()=>el, LANG:'es', view:'walk', document:{body:{classList:{contains:()=>false}}},
    MessageChannel: class {}, navigator:{serviceWorker:workers}, data:{meta:{key:'segovia'}},
    w:{route:{id:'agua'}}, cachedWalk: (worker,info)=>new Promise(resolve=>calls.push({info,resolve}))
  })
  const run = script => vm.runInContext(script,context)
  const first = run(read('apps/walk/live.mjs').match(/async function refreshWalkCopy\(\)\{[\s\S]*?\n\}/)[0] + '\nrefreshWalkCopy()')
  const second = run("data.meta.key='madrid'; w.route.id='austrias'; refreshWalkCopy()")
  assert.deepEqual(Object.keys(calls[0].info).sort(), ['city','lang','route','type'])
  calls[1].resolve(true)
  await second
  calls[0].resolve(true)
  await first
  assert.equal(el.textContent,'✓ Textos sin conexión')
  const third = run('refreshWalkCopy()')
  workers.controller = {}
  calls[2].resolve(true)
  await third
  assert.equal(el.textContent,'')
})

test('el service worker no toca cuentas, edición ni otros orígenes', async () => {
  const sw = serviceWorker()
  for (const path of ['/api/v1/auth/me', '/api/v1/auth/login', '/api/v1/me/favorites', '/api/v1/me/tours', '/admin/', '/admin/app.js',
    '/moderar/', '/cuenta/', '/en/cuenta/', '/traducir/', '/api/v1/admin/cities', '/api/v1/media/x', '/api/v1/beta/waitlist',
    'https://tile.openstreetmap.org/1/1/1.png', '/segovia/', '/sw.js']) {
    assert.equal(await sw.get(path), null, path)
  }
  assert.equal(await sw.get('/api/v1/config', 'POST'), null)
  assert.equal(sw.calls.length, 0)
})

test('el service worker pide primero a la red y usa la copia cuando falla', async () => {
  const sw = serviceWorker()
  for (const path of ['/', '/en/', '/api/v1/config', '/api/v1/i18n?locale=en', '/api/v1/cities/segovia?locale=en']) {
    sw.net.answer = () => new Response('uno')
    assert.equal((await sw.get(path)).body, 'uno', path)
    sw.net.answer = () => new Response('dos')
    assert.equal((await sw.get(path)).body, 'dos', path + ' no debe quedarse con la versión vieja')
    sw.net.answer = () => { throw new TypeError('sin red') }
    assert.equal((await sw.get(path)).body, 'dos', path)
    sw.net.answer = () => new Response('caído', {status: 503})
    assert.equal((await sw.get(path)).body, 'dos', path)
    sw.net.answer = () => new Promise(() => {})
    assert.equal((await sw.get(path)).body, 'dos', path + ' con red muy lenta')
  }
  sw.net.answer = () => { throw new TypeError('sin red') }
  assert.equal((await sw.get('/en')).body, 'dos')
  sw.net.answer = () => new Response('privado', {headers: {'Cache-Control': 'no-store'}})
  await sw.get('/api/v1/cities/madrid')
  sw.net.answer = () => { throw new TypeError('sin red') }
  await assert.rejects(sw.get('/api/v1/cities/madrid'))
})

test('el service worker guarda lo ya cargado y retira las copias de otras versiones', async () => {
  const sw = serviceWorker()
  sw.stores.set('ot-site-viejo', new Map())
  sw.stores.set('ot-v7', new Map())
  await sw.send('message', {data: {type: 'keep', urls: ['/de/', 'https://guia.test/api/v1/config', 'https://guia.test/api/v1/auth/me', 'https://otro.test/x.png']}})
  assert.equal(sw.calls.length, 2)
  await sw.send('activate')
  const names = [...sw.stores.keys()]
  assert.ok(!names.includes('ot-site-viejo'))
  assert.ok(names.includes('ot-v7'))
  sw.net.answer = () => { throw new TypeError('sin red') }
  assert.match((await sw.get('/de/')).body, /^red /)
})

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', args, {cwd: root, stdio: ['ignore', 'pipe', 'pipe']})
    let out = ''
    child.stdout.on('data', d => out += d)
    child.stderr.on('data', d => out += d)
    child.on('exit', code => code === 0 ? resolve(out) : reject(new Error(out)))
  })
}

test('el Worker sin OT_SITE: idiomas, llms.txt, sitemap, iconos y sin conexión', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-idiomas-'))
  await run(['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9235',
    '--persist-to', state, '--var', 'OT_SITE:'], {cwd: root, stdio: 'ignore', detached: true})
  t.after(() => {
    try { process.kill(-dev.pid, 'SIGTERM') } catch {}
    rmSync(state, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  })
  let ready = false
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await fetch(base + '/api/v1/config').then(r => r.ok, () => false)
    if (!ready) await sleep(500)
  }
  assert.ok(ready, 'wrangler dev no arrancó')

  const get = async (path, headers = {Accept: 'text/html'}) => {
    const res = await fetch(base + path, {headers})
    return {status: res.status, headers: res.headers, body: await res.text()}
  }
  const page = async path => {
    const res = await get(path)
    assert.equal(res.status, 200, path)
    return res.body
  }

  await t.test('pestañas, rótulos y aria-label del shell', async () => {
    const tabs = body => [...body.matchAll(/<button data-tab="[a-z]+">([^<]*)<\/button>/g)].map(m => m[1])
    for (const lang of foreign) {
      const body = (await page(`/${lang}/`)).replace(/<script>[\s\S]*?<\/script>/g, '')
      const words = dict(lang)
      assert.deepEqual(tabs(body), ['Paseo', 'Explorar', 'Contexto'].map(key => escape(words[key])), lang)
      for (const key of ['Opciones', 'Cerrar', 'Acercar', 'Alejar', 'Ver todo el mapa', 'Mostrar mi posición', 'Buscar lugares', 'Selección de destino']) {
        assert.ok(body.includes(`aria-label="${escape(words[key])}"`), `${lang}: ${key}`)
      }
      assert.ok(body.includes(`>${escape(words['Mi plan'])}<`) || body.includes(`　${escape(words['Mi plan'])}<`), lang)
      assert.doesNotMatch(body, /aria-label="(Opciones|Cerrar|Acercar|Buscar lugares)"|>Cuaderno de viaje<|Activa JavaScript/, lang)
    }
    assert.deepEqual(tabs(await page('/en/')), ['Walk', 'Explore', 'Stories'])
    assert.deepEqual(tabs(await page('/')), ['Paseo', 'Explorar', 'Contexto'])
  })

  await t.test('el JavaScript de cada idioma se puede analizar', async () => {
    for (const path of ['/', ...foreign.map(l => `/${l}/`)]) {
      for (const [, code] of (await page(path)).matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code)
    }
    for (const path of ['/cuenta/app.js', '/traducir/app.js', '/sw.js']) new vm.Script(await page(path))
  })

  await t.test('páginas SEO en su idioma', async () => {
    const spanish = /Qué ver en|Gratis y sin registro|>Paseos<|>Lugares<|Abrir el mapa|>Fuentes<|Ver en el mapa|Cómo se hace|Los textos citan/
    const expected = {
      '/en/segovia/': ['<title>What to see in Segovia on foot | Freeselftour</title>', 'Free, no sign-up.', '<h2>Walks</h2>', '<h2>Places</h2>', '>Open the map</a>'],
      '/de/segovia/': ['Segovia zu Fuß', '<h2>Spaziergänge</h2>', '>Karte öffnen</a>'],
      '/en/about/': ['<h1>How this guide is made</h1>', 'The texts cite their sources.'],
      '/de/ueber/': ['<h1>So entsteht dieser Stadtführer</h1>'],
      '/fr/a-propos/': ['<h1>Comment ce guide est fait</h1>'],
      '/it/informazioni/': ['<h1>Come nasce questa guida</h1>'],
      '/pt/sobre/': ['<h1>Como é feito este guia</h1>']
    }
    for (const [path, texts] of Object.entries(expected)) {
      const body = await page(path)
      for (const text of texts) assert.ok(body.includes(text), `${path}: ${text}`)
      assert.doesNotMatch(body, spanish, path)
    }
    const city = await page('/de/segovia/')
    for (const [, href] of city.matchAll(/<li><a href="(\/de\/segovia\/[^"]+)">/g)) {
      const body = await page(href)
      assert.doesNotMatch(body, spanish, href)
      assert.doesNotMatch(body, />(Leyenda|Para mirar|Historia)</, href)
    }
  })

  await t.test('el aviso de beta encabeza las páginas públicas en su idioma', async () => {
    const notice = {
      es: 'Esta guía está en pruebas y puede cambiar.',
      en: 'This guide is being tested and may change.',
      de: 'Noch im Test, Änderungen möglich.',
      fr: 'Guide en test, il peut encore changer.',
      it: 'Guida in prova, può ancora cambiare.',
      pt: 'Guia em testes, ainda pode mudar.'
    }
    const about = {es: '/sobre/', en: '/en/about/', de: '/de/ueber/', fr: '/fr/a-propos/', it: '/it/informazioni/', pt: '/pt/sobre/'}
    const walkAndPlace = async city => {
      const links = [...(await page(city)).matchAll(/<li><a href="([^"]+)">/g)].map(m => m[1])
      const walk = links.find(href => href.split('/').length === city.split('/').length + 2)
      const place = links.find(href => href.split('/').length === city.split('/').length + 1)
      assert.ok(walk && place, city)
      return [walk, place]
    }
    for (const lang of ['es', ...foreign]) {
      const home = lang === 'es' ? '/' : `/${lang}/`
      const banner = `<div class="beta-banner" role="note"><strong>Beta</strong> · ${notice[lang]}</div>`
      const city = `${home}segovia/`
      const paths = [home, city, ...await walkAndPlace(city), about[lang], `${home}cuenta/`, `${home}traducir/`]
      const pages = await Promise.all(paths.map(async path => [path, await page(path)]))
      const missing = await get(`${home}nada/`)
      assert.equal(missing.status, 404)
      for (const [path, body] of [...pages, [`${home}nada/`, missing.body]]) {
        const markup = body.replace(/<(script|style)>[\s\S]*?<\/\1>/g, '')
        assert.equal(markup.split(banner).length, 2, `${path}: un aviso en ${lang}`)
        assert.ok(markup.indexOf(banner) < markup.search(/<(header|main|h1)\b/), `${path}: arriba del todo`)
        const sheet = body.match(/<link rel="stylesheet" href="([^"]+)"/)?.[1]
        assert.match(sheet ? await page(sheet) : body, /\.beta-banner\{[^}]*position:sticky;top:0/, `${path}: estilo`)
      }
    }
  })

  await t.test('llms.txt resume la guía y sus direcciones responden', async () => {
    const res = await get('/llms.txt', {})
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('Content-Type'), 'text/plain; charset=utf-8')
    assert.match(res.body, /^# Freeselftour\n/)
    for (const city of ['segovia', 'salzburgo', 'madrid', 'munich']) assert.ok(res.body.includes(`](${base}/${city}/)`), city)
    const urls = [...res.body.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1])
    assert.ok(urls.filter(u => u.includes('/paseos/')).length >= 12)
    assert.ok(urls.some(u => u.endsWith('/en/segovia/')))
    for (const url of urls) {
      assert.ok(url.startsWith(base + '/'), url)
      assert.equal((await fetch(url, {headers: {Accept: 'text/html'}})).status, 200, url)
    }
  })

  await t.test('sitemap XML con el origen de la petición y noindex', async () => {
    const res = await get('/sitemap.xml', {})
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('Content-Type'), 'application/xml; charset=utf-8')
    assert.match(res.headers.get('X-Robots-Tag'), /noindex/)
    assert.match(res.body, /^<\?xml version="1\.0" encoding="UTF-8"\?><urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">(<url><loc>[^<]+<\/loc><\/url>)+<\/urlset>$/)
    const urls = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
    assert.equal(urls.length, 306)
    assert.equal(new Set(urls).size, 306)
    assert.ok(urls.every(u => u.startsWith(base + '/')))
    const home = await page('/')
    assert.match(home, /<meta name="robots" content="noindex, nofollow">/)
    assert.doesNotMatch(home, /<link rel="canonical"/)
  })

  await t.test('iconos, manifiesto y metadatos para compartir, sin enlaces rotos', async () => {
    const pages = ['/', '/en/', '/segovia/', '/en/segovia/', '/de/ueber/', '/en/about/', '/cuenta/', '/de/traducir/', '/admin/', '/moderar/']
    const linked = new Set(['/favicon.ico', '/apple-touch-icon.png'])
    for (const path of pages) {
      const body = (await page(path)).replace(/<script>[\s\S]*?<\/script>/g, '')
      assert.ok(body.includes('<link rel="icon" href="/favicon.ico"'), path)
      for (const [, href] of body.matchAll(/<(?:link|script)[^>]*?(?:href|src)="(\/[^"]*)"/g)) linked.add(href)
      if (/cuenta|traducir|admin|moderar/.test(path)) continue
      assert.ok(body.includes('<link rel="manifest"'), path)
      for (const tag of ['property="og:title"', 'property="og:description"', 'property="og:type"', 'name="twitter:card"']) assert.ok(body.includes(tag), `${path}: ${tag}`)
      assert.ok(body.includes(`property="og:url" content="${base}${path}"`), path)
      linked.add(body.match(/property="og:image" content="([^"]+)"/)[1].slice(base.length))
    }
    for (const path of linked) assert.equal((await fetch(base + path)).status, 200, path)
    const ico = new Uint8Array(await (await fetch(base + '/favicon.ico')).arrayBuffer())
    assert.deepEqual([...ico.slice(0, 4)], [0, 0, 1, 0])
    for (const [path, lang, start] of [['/manifest.webmanifest', 'es', '/'], ['/manifest.webmanifest?lang=de', 'de', '/de/']]) {
      const res = await get(path, {})
      assert.equal(res.headers.get('Content-Type'), 'application/manifest+json; charset=utf-8')
      const manifest = JSON.parse(res.body)
      assert.equal(manifest.lang, lang)
      assert.equal(manifest.start_url, start)
      for (const icon of manifest.icons) assert.equal((await fetch(base + icon.src)).status, 200, icon.src)
    }
  })

  await t.test('service worker y caché de los ficheros', async () => {
    const sw = await get('/sw.js', {})
    assert.equal(sw.status, 200)
    assert.match(sw.headers.get('Content-Type'), /^application\/javascript/)
    assert.equal(sw.headers.get('Cache-Control'), 'no-cache')
    assert.match(sw.body, /const CACHE='ot-site-[0-9a-f]{12}'/)
    const font = (await page('/')).match(/\/fonts\/[^")']+\.woff2/)[0]
    for (const [path, policy] of [[font, /max-age=2592000/], ['/img/og.jpg', /max-age=86400/], ['/favicon.ico', /max-age=86400/],
      ['/cuenta/app.js', /max-age=300/], ['/admin/style.css', /max-age=300/], ['/', /max-age=0|no-cache/], ['/en/', /max-age=0|no-cache/]]) {
      const res = await get(path, {})
      assert.equal(res.status, 200, path)
      assert.match(res.headers.get('Cache-Control'), policy, path)
    }
    const home = await get('/en/')
    const etag = home.headers.get('ETag')
    assert.ok(etag)
    assert.equal((await get('/en/', {Accept: 'text/html', 'If-None-Match': etag})).status, 304)
  })

  await t.test('la API llama publicado a lo publicado', async () => {
    for (const lang of ['es', 'en']) {
      const {contexts} = JSON.parse(await page(`/api/v1/cities/segovia?locale=${lang}`))
      assert.ok(contexts.length > 0)
      assert.deepEqual([...new Set(contexts.map(s => s.status))], ['published'], lang)
    }
    assert.ok(read('contracts/catalog.schema.json').includes('"published",'))
  })
})
