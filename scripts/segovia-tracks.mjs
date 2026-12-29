// Run from the repository root with node scripts/segovia-tracks.mjs.
// Geometry belongs to the pedestrian route, not the monument centres. See docs/BUSCADORES.md.
import {readFileSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const json = file => JSON.parse(readFileSync(file, 'utf8'))
const outward = json('scripts/segovia-track.json')
const back = json('scripts/segovia-return.json')
const base = 'content/pilots/segovia/'
const {places} = json(base + 'es-ES/places.json')
const {strings} = json(base + 'i18n/en.json')
const outwardIds = json(base + 'es-ES/routes.json').collections.find(c => c.id === 'paseo-alcazar').placeIds
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stem = {es:'segovia/segovia-acueducto-alcazar', en:'en/segovia/segovia-aqueduct-alcazar'}
const returnStem = {es:'segovia/segovia-alcazar-acueducto', en:'en/segovia/segovia-alcazar-aqueduct'}
const doc = '<?xml version="1.0" encoding="UTF-8"?>'

export function render(lang,format,returning=false) {
  const {lonLat,stops,attribution} = returning ? back : outward
  const ids = returning ? Object.keys(stops) : outwardIds
  const en = lang === 'en'
  const root = en ? 'en/' : ''
  const guide = 'https://5fzs7m596j-boop.github.io/open-tour/' + root + 'segovia/' + (returning ? '#volver' : '#plano')
  const walk = 'https://freeselftour.webs-en-revision.workers.dev/' + root + '?via=' + format + '#/segovia/paseo-alcazar/'
  const title = returning
    ? (en ? 'Segovia · Walk back from the Alcázar to the aqueduct' : 'Segovia · Vuelta a pie del Alcázar al Acueducto')
    : en ? 'Segovia · Aqueduct to Alcázar' : 'Segovia · Del Acueducto al Alcázar'
  const open = returning
    ? (en ? 'Return directions and buses' : 'Regreso y autobuses')
    : en ? 'Open stop in Freeselftour' : 'Abrir parada en Freeselftour'
  const note = returning
    ? (en ? 'Approximate 1.3 km route via Calle Real. Slopes and cobbles. Not yet checked on foot.'
      : 'Vuelta orientativa de 1,3 km por la Calle Real. Hay pendientes y adoquines. Falta comprobarla a pie.')
    : en
    ? 'Approximate 1.5 km walk, not yet checked on foot. Stairs after stop 1. The Alcázar gardens have opening hours.'
    : 'Paseo orientativo de 1,5 km, pendiente de comprobar a pie. Hay escaleras tras la primera parada. Los jardines del Alcázar tienen horario.'
  const desc = escape(note + ' ' + attribution)
  const markers = ids.map((id,i) => {
    const stop = stops[id]
    const [lon,lat] = lonLat[stop.point]
    const name = en ? strings['place.' + id + '.name'].t : places.find(p => p.id === id).name
    const label = escape(String(i+1).padStart(2,'0') + ' · ' + name)
    const prompt = escape(stop[lang])
    const url = escape(returning ? guide : walk + id)
    if (format === 'gpx') {
      return '<wpt lat="' + lat + '" lon="' + lon + '"><name>' + label + '</name><desc>' + prompt +
        '</desc><link href="' + url + '"><text>' + open + '</text></link></wpt>'
    }
    const html = prompt + '<br/><a href="' + url + '">' + open + '</a>'
    return '<Placemark><name>' + label + '</name><description>' + escape(html) +
      '</description><Point><coordinates>' + lon + ',' + lat + '</coordinates></Point></Placemark>'
  })
  if (format === 'gpx') return [
    doc, '<gpx version="1.1" creator="Freeselftour" xmlns="http://www.topografix.com/GPX/1/1">',
    '<metadata><name>' + title + '</name><desc>' + desc + '</desc><link href="' + guide + '"/></metadata>',
    ...markers,
    '<trk><name>' + title + '</name><desc>' + desc + '</desc><trkseg>',
    ...lonLat.map(([lon,lat]) => '<trkpt lat="' + lat + '" lon="' + lon + '"/>'),
    '</trkseg></trk></gpx>', ''
  ].join('\n')
  if (format !== 'kml') throw Error('Formato desconocido')
  return [
    doc, '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>',
    '<name>' + title + '</name><description>' + desc + '</description>',
    '<Style id="walk"><LineStyle><color>ff9e4e1d</color><width>4</width></LineStyle></Style>',
    ...markers,
    '<Placemark><name>' + title + '</name><description>' + desc + '</description><styleUrl>#walk</styleUrl>',
    '<LineString><tessellate>1</tessellate><coordinates>',
    ...lonLat.map(point => point.join(',')),
    '</coordinates></LineString></Placemark></Document></kml>', ''
  ].join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [lang,path] of Object.entries(stem)) {
    for (const ext of ['gpx','kml']) {
      writeFileSync(path + '.' + ext, render(lang,ext))
      writeFileSync(returnStem[lang] + '.' + ext, render(lang,ext,true))
    }
  }
}
