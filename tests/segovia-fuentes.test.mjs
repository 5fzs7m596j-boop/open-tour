import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {translatedText} from '../src/catalog.js'

const read = file => JSON.parse(readFileSync(new URL('../content/pilots/segovia/' + file + '.json', import.meta.url)))
const {contexts,sources} = read('es-ES/editorial')
const story = id => contexts.find(c => c.id === id)

test('el texto diferencia hipótesis, cronología y datos que se ven desde la calle', () => {
  assert.match(story('letras').long,/propuso.*98.*moneda.*112.*116/)
  assert.ok(!story('letras').sourceIds.includes('diablo'))
  assert.match(story('romana').long,/1973.*superpuestos/)
  assert.match(story('picos-patio').short,/cerrada/)
  assert.match(story('corpus-dos-vidas').short,/patio/)
  assert.match(story('corpus-dos-vidas').long,/1421/)
  assert.match(story('espacio').short,/reloj/)
  assert.match(story('alcazar-quimica').short,/edificio de las taquillas/)
  assert.ok(sources.find(s=>s.id==='picos-patios').url.endsWith('#page=3'))
  assert.ok(sources.find(s=>s.id==='corpus-arco').url.includes('sefarad.revistas.csic.es'))
  for (const c of contexts) for (const id of c.sourceIds) assert.equal(sources.filter(s=>s.id===id).length,1,id)
})

test('las nuevas lecturas de Segovia conservan la traducción en los cinco idiomas',async()=>{
  for (const locale of ['en','de','it','pt','fr']) {
    const {strings} = read('i18n/'+locale)
    for (const id of ['letras','romana','picos-patio','corpus-dos-vidas','espacio','alcazar-quimica']) {
      for (const field of ['title','short','long']) {
        const key = 'story.'+id+'.'+field
        const row = strings[key]
        assert.ok(await translatedText({text:row.t,origin_hash:row.o}, story(id)[field],null),locale+' '+key)
      }
    }
  }
})
