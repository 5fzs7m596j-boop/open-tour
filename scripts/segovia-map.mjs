// Usage: node scripts/segovia-map.mjs extract.json > apps/site/img/segovia-centro.svg
// OpenStreetMap ways, via Overpass out geom. See docs/BUSCADORES.md for the bounds and licence.
// Render only geographic coordinates. Never embed raw tags, links or user metadata.
import {readFileSync} from 'node:fs'

const ways = JSON.parse(readFileSync(process.argv[2], 'utf8')).elements
const west = -4.1353, east = -4.1158, south = 40.9457, north = 40.95465
const width = 1644, height = 996
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
const top = mercator(north), span = top - mercator(south)
function point({lat, lon}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85) throw Error('Coordenadas inválidas')
  return [Math.round(width * (lon - west) / (east - west)), Math.round(height * (top - mercator(lat)) / span)]
}
const layers = {parks:[], water:[], river:[], plazas:[], buildings:[], lanes:[], roads:[], foot:[], steps:[], bridge:[]}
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
  if (key) layers[key].push(path(p) + (closed ? 'Z' : ''))
}

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
  '<title>Segovia · Plano orientativo del centro</title>',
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
console.log(svg.join('\n') + '\n</svg>')
