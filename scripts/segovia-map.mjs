// Usage: node scripts/segovia-map.mjs extract.json > apps/site/img/segovia-centro.svg
//        node scripts/segovia-map.mjs extract.json --llegada > segovia/llegada.svg
//        node scripts/segovia-map.mjs extract.json --postigo > segovia/postigo.svg
// OpenStreetMap ways, via Overpass out geom. See docs/BUSCADORES.md for the bounds and licence.
// Render only geographic coordinates. Never embed raw tags, links or user metadata.
import {readFileSync} from 'node:fs'

const ways = JSON.parse(readFileSync(process.argv[2], 'utf8')).elements
const arrival = process.argv[3] === '--llegada'
const stairs = process.argv[3] === '--postigo'
const [west,east,south,north,width,height] = stairs
  ? [-4.1214,-4.11712,40.94749,40.95005,720,570]
  : arrival
  ? [-4.1225,-4.1152,40.94315,40.9498,615,740]
  : [-4.1353,-4.1158,40.9457,40.95465,1644,996]
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
const top = mercator(north), span = top - mercator(south)
function point({lat, lon}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85) throw Error('Coordenadas inválidas')
  return [Math.round(width * (lon - west) / (east - west)), Math.round(height * (top - mercator(lat)) / span)]
}
const layers = {parks:[], water:[], river:[], plazas:[], buildings:[], lanes:[], roads:[], foot:[], steps:[], bridge:[], avenue:[]}
function category(t, closed, id) {
  if (closed && id === 503134835) return 'bridge'
  if (closed && (['grass','meadow','forest'].includes(t.landuse) || ['wood','scrub'].includes(t.natural) ||
    ['park','garden'].includes(t.leisure))) return 'parks'
  if (closed && t.natural === 'water') return 'water'
  if (!t.tunnel && ['river','stream'].includes(t.waterway)) return 'river'
  if (closed && t.building && t.building !== 'no') return 'buildings'
  if (t.indoor === 'yes' || ['private','no','customers'].includes(t.access) || t.foot === 'private') return
  if (t.area === 'yes') return closed && t.highway === 'pedestrian' ? 'plazas' : undefined
  if (['primary','primary_link','tertiary'].includes(t.highway)) return 'roads'
  if (['pedestrian','living_street','residential'].includes(t.highway)) return 'lanes'
  if (t.highway === 'steps') return 'steps'
  if (['footway','path','cycleway','service'].includes(t.highway) && t.foot !== 'no') return 'foot'
}

// Short relative segments save space at the same precision as the projected points.
function path([first, ...rest]) {
  let prev = first, d = 'M' + first + 'l'
  for (const [x,y] of rest) {
    const dx = x - prev[0], dy = y - prev[1]
    d += (dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy
    prev = [x,y]
  }
  return d
}

for (const {id,geometry,tags} of ways) {
  if (!tags || !geometry?.length || geometry.some(g => !g)) continue
  const p = geometry.map(point).filter(([x,y],i,a) => !i || x !== a[i-1][0] || y !== a[i-1][1])
  if (p.length < 2 || p.every(([x]) => x < 0) || p.every(([x]) => x > width) ||
    p.every(([,y]) => y < 0) || p.every(([,y]) => y > height)) continue
  const closed = p.length > 3 && p[0].join() === p.at(-1).join()
  const key = category(tags, closed, id)
  if (arrival && key === 'lanes' && tags.name === 'Avenida del Acueducto' && id !== 364224022) {
    layers.avenue.push(path(p))
  }
  if (key) layers[key].push(path(p) + (closed ? 'Z' : ''))
}

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="${arrival ? 'xMidYMid meet' : 'none'}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
  stairs ? '<title>Azoguejo · Postigo del Consuelo · Plaza de la Reina Doña Juana</title>' :
    arrival ? '<title>Segovia · Azoguejo</title>' : '<title>Segovia · Plano orientativo del centro</title>',
  '<desc>© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright</desc>',
  '<rect width="100%" height="100%" fill="#e9e4da"/>'
]
function draw(key, props) {
  if (layers[key].length) svg.push(`<path ${props} d="${layers[key].join('\n')}"/>`)
}
draw('parks', 'fill="#c9ddbf"')
draw('water', 'fill="#91c5d3"')
draw('river', 'stroke="#91c5d3" stroke-width="12"')
draw('buildings', 'fill="#d8cdbb" stroke="#cabbab"')
draw('plazas', 'fill="#fffdf7" stroke="#d4caba"')
draw('lanes', 'stroke="#cec7ba" stroke-width="9"')
draw('roads', 'stroke="#cec7ba" stroke-width="14"')
draw('lanes', 'stroke="#fffefb" stroke-width="6.8"')
draw('roads', 'stroke="#fffefb" stroke-width="11"')
draw('foot', 'stroke="#fffdf6" stroke-width="3.3"')
draw('steps', 'stroke="#a08e76" stroke-dasharray="1 2" stroke-width="3.5" stroke-linecap="butt"')
draw('bridge', 'fill="#be7a4e" stroke="#ae673b" stroke-width="1.6"')
if (stairs) {
  // El itinerario a pie se desvía del canal. Se destacan las plazas, no la
  // posición exacta de las placas, que se conoce solo por el inventario.
  const data = file => JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
  const route = data('./segovia-agua.json').lonLat
  const postigo = data('./segovia-track.json').stops.postigo.point
  const index = (x,y) => route.findIndex(([lon,lat]) => x===lon && y===lat)
  const adolfo = index(-4.1198392,40.9493068)
  const juana = index(-4.1203551,40.9495898)
  if (postigo!==index(-4.1183465,40.9485115) || !(0<postigo && postigo<adolfo && adolfo<juana)) {
    throw Error('Revisar las referencias del Postigo')
  }
  const line = route.slice(0,juana+1).map(([lon,lat])=>point({lon,lat}))
  const d = 'M'+line.join(' ')
  svg.push(`<path d="${d}" stroke="white" stroke-width="18"/>
<path d="${d}" stroke="#11634e" stroke-width="10"/>
<g font-family="Arial, sans-serif" font-weight="bold" font-size="36" text-anchor="middle" fill="#172c2a">
<path d="M56 94V42l-13 25 13-6 13 6-13-25" stroke="#172c2a" stroke-width="5"/>
<rect x="28" y="461" width="160" height="88" rx="14" fill="#fffdf8"/>
<text x="108" y="502" font-size="32">50 m</text>
<path d="M58 517v11h100v-11" stroke="#172c2a" stroke-width="5"/>`)
  for (const [i,name,x,y,w,num] of [
    [0,'Azoguejo',295,465,227,1],[postigo,'Postigo',280,317,195,2],
    [adolfo,'Adolfo Suárez',292,138,292],[juana,'Reina Doña Juana',205,51,370]
  ]) {
    const [cx,cy] = line[i]
    const ink = num ? '#114f40' : '#934220'
    svg.push(`<rect x="${x}" y="${y}" width="${w}" height="56" rx="13" fill="${num?ink:'#fffdf8'}"/>
<text x="${x+w/2}" y="${y+40}" fill="${num?'white':ink}">${name}</text>
<circle cx="${cx}" cy="${cy}" r="${num?27:16}" fill="${ink}" stroke="white" stroke-width="6"/>`)
    if (num) svg.push(`<text x="${cx}" y="${cy+12}" fill="white">${num}</text>`)
  }
  svg.push('</g>')
}
if (arrival) {
  // Resaltar la avenida, sin inventar un itinerario desde el andén.
  draw('avenue','stroke="#19816f" stroke-opacity=".62" stroke-width="9"')
  // La ficha de Avanza y el nodo 3239511096 difieren unos 52 m. Mostrar el área.
  svg.push(`<g font-family="Arial, sans-serif" font-weight="bold" font-size="29" text-anchor="middle" fill="#172c2a">
<path d="M47 64V22l-10 21 10-5 10 5-10-21" stroke="#172c2a" stroke-width="4"/>
<text x="47" y="95">N</text>
<ellipse cx="478" cy="149" rx="54" ry="33" fill="#1d4e9e" fill-opacity=".2" stroke="#184992" stroke-width="5" stroke-dasharray="8 8"/>
<path d="M478 115V87" stroke="#184992" stroke-width="5"/>
<rect x="320" y="31" width="275" height="58" rx="12" fill="#184992"/>
<text x="457" y="70" fill="white">11 · Acueducto 3</text>
<path d="M289 217H368" stroke="#114f40" stroke-width="5"/>
<circle cx="368" cy="217" r="13" fill="#114f40" stroke="white" stroke-width="5"/>
<rect x="92" y="188" width="202" height="58" rx="12" fill="#114f40"/>
<text x="193" y="227" fill="white" font-size="33">Azoguejo</text>
<g transform="translate(314 420) rotate(-63)">
<rect x="-152" y="-25" width="304" height="49" rx="10" fill="#fffefb" fill-opacity=".96"/>
<text y="10">Av. del Acueducto</text>
</g>
<path d="M150 641V678" stroke="#184992" stroke-width="5"/>
<circle cx="150" cy="641" r="13" fill="#184992" stroke="white" stroke-width="5"/>
<rect x="40" y="666" width="220" height="56" rx="12" fill="#184992"/>
<text x="150" y="704" fill="white">12 · Centro</text>
<rect x="433" y="633" width="154" height="89" rx="12" fill="#fffefb"/>
<text x="510" y="674">100 m</text>
<path d="M460 688v10h100v-10" stroke="#172c2a" stroke-width="5"/>
</g>`)
}
console.log(svg.join('\n') + '\n</svg>')
