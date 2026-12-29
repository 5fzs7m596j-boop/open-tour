import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const dir = 'segovia/con-ninos/'
const url = 'https://5fzs7m596j-boop.github.io/open-tour/' + dir
const {placeIds} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json')).collections.find(r => r.id === 'paseo-alcazar')

test('la búsqueda familiar llega a un juego único desde el mapa del sitio y las guías', () => {
  assert.equal(read('sitemap.xml').split('<loc>'+url+'</loc>').length, 2)
  for(const [from, to] of [['',dir],['segovia/','con-ninos/'],['segovia/casa-de-los-picos/','../con-ninos/']])
    assert.ok(read(from+'index.html').includes('href="'+to+'"'), from)
  const html = read(dir+'index.html')
  assert.ok(html.includes('rel="canonical" href="'+url+'"'))
  assert.match(html, /<title>Segovia con niños/i)
  assert.equal(JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]).itemListElement.at(-1).item, url)
  assert.doesNotMatch(html, /noindex|<iframe|<form|<script src="https:/i)
})

test('las ocho pistas funcionan en HTML, se imprimen sin soluciones y abren su parada real', () => {
  const page = read(dir+'index.html')
  const stops = [...page.matchAll(/<article id="([^"]+)">([\s\S]*?)<\/article>/g)]
  assert.deepEqual(stops.map(m => m[1]), placeIds)
  for (const [,id,html] of stops) {
    assert.match(html, /<details>\s*<summary>[^<]+<\/summary>/)
    assert.match(html, /<label><input type="radio"/)
    assert.ok(html.includes('href="https://freeselftour.webs-en-revision.workers.dev/?via=reto-'+id+'#/segovia/paseo-alcazar/'+id+'"'))
    assert.match(html, /href="https:\/\/(?!freeselftour)[^"]+"/)
  }
  for(const s of ['../#calle-real','../#volver','Juan Guas','Añadir o corregir información','sin comprobar a pie']) assert.ok(page.includes(s),s)
  assert.match(read(dir+'pistas.css'), /@media print[\s\S]*details[^{]*\{\s*display:none/)
  assert.doesNotMatch(read(dir+'pistas.js'), /fetch\(|localStorage|sendBeacon|geolocation|cookie/)
})
