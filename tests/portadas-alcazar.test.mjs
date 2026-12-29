import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {estimate} from '../segovia/tiempo.js'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
const route = collections.find(x => x.id === 'paseo-alcazar')
const minutes = estimate(1500, 65, 3)

for (const [lang, stops, stairs, oneWay, label] of [
  ['de', 'Stationen', 'Treppe', 'ohne Rückweg', 'starten'],
  ['it', 'tappe', 'scale', 'solo andata', 'Inizia'],
  ['pt', 'paragens', 'escadas', 'só de ida', 'Começar']
]) {
  test('el paseo al Alcázar se abre en ' + lang + ' sin pasar por otro idioma', () => {
    const page = read(lang + '/index.html')
    const panel = page.match(/<section class="cities">([\s\S]*?)<\/section>/)[1]
    const target = 'https://freeselftour.webs-en-revision.workers.dev/' + lang + '/?via=alcazar#/segovia/' + route.id
    const links = [...panel.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    assert.equal(links[0][1], target)
    assert.ok(links[0][2].includes('Alcázar') && links[0][2].includes(label))
    for (const clue of [route.placeIds.length + ' ' + stops, stairs, oneWay, 'Postigo', '1,5 km', '3 km/h']) {
      assert.ok(panel.includes(clue), clue)
    }
    assert.ok(panel.includes('datetime="PT' + minutes + 'M"'))
    assert.match(panel, /href="\.\.\/segovia\/#plano" hreflang="es"/)
    assert.match(panel, /href="\.\.\/en\/segovia\/#plano" hreflang="en"/)
  })
}
