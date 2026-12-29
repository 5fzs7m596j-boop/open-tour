// node scripts/segovia-layers.mjs plano/fst22-osm.json plano/fst22route.json
// Match scripts/segovia-map.mjs and the eight-stop PDF. See docs/BUSCADORES.md.
import {readFileSync, writeFileSync} from 'node:fs'

const json = file => JSON.parse(readFileSync(file, 'utf8'))
const canal = json(process.argv[2]).elements.find(w => w.id === 1357728552)?.geometry
const legs = json(process.argv[3])
if (!canal?.length || legs.length !== 7 || legs.some(leg => leg.length < 2)) throw Error('Revisar trazados')

const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180))
const north = mercator(40.95465)
function project({lat,lon}) {
  const x = Math.round(1644 * (lon + 4.1353) / .0195)
  const y = Math.round(996 * (north - mercator(lat)) / (north - mercator(40.9457)))
  if (!(x >= 0 && x <= 1644 && y >= 0 && y <= 996)) throw Error('Punto fuera de plano')
  return [x,y]
}
// The PDF stores metres relative to 40.95 N, 4.13 W.
const walk = legs.map(leg => leg.map(([x,y]) => project({lat:40.95 + y / 111050, lon:-4.13 + x / 84190})))
for (let i=1; i<walk.length; i++) {
  if (String(walk[i-1].at(-1)) !== String(walk[i][0])) throw Error('Tramo discontinuo')
}

function layer(name, points, color, stops=[], dashed=stops.length>0) {
  const d = 'M' + points.map(p => p.join(',')).join(' ')
  const dash = dashed ? ' stroke-dasharray="15 37"' : ''
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1644 996" fill="none" stroke-linecap="round" stroke-linejoin="round">',
    '<desc>© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright</desc>',
    '<defs><path id="line" d="' + d + '"/></defs>',
    '<use href="#line" stroke="white" stroke-width="19"' + dash + '/>',
    '<use href="#line" stroke="' + color + '" stroke-width="13"' + dash + '/>',
    ...stops.map(([x,y]) => '<circle cx="' + x + '" cy="' + y + '" r="14" fill="white" stroke="' + color + '" stroke-width="9"/>'),
    '</svg>'
  ]
  writeFileSync('segovia/' + name + '.svg', svg.join('\n') + '\n')
}
layer('paseo', walk.flat(), '#a33a15', [walk[0][0], ...walk.map(leg => leg.at(-1))])
layer('canal', canal.map(project), '#074a9d')

const {lonLat, stops} = json('scripts/segovia-return.json')
const back = lonLat.map(([lon,lat]) => project({lon,lat}))
layer('vuelta', back, '#156044', Object.values(stops).map(s => back[s.point]), false)

// The first three pins are points shared with the outbound walk.
const up = back.slice(stops.mayor.point).reverse()
const streetTrack = json('scripts/segovia-track.json')
const streetPins = ['azoguejo','picos','san-martin'].map(key=>{
  const [lon,lat] = streetTrack.lonLat[streetTrack.stops[key].point]
  const pin = project({lon,lat})
  if (!up.some(p=>String(p)===String(pin))) throw Error('Revisar el paso por '+key)
  return pin
})
layer('calle-real',up,'#12674c',[...streetPins,up.at(-1)],false)
