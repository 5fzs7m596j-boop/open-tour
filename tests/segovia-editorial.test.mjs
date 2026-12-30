import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const {collections} = JSON.parse(read('content/pilots/segovia/es-ES/routes.json'))
const tourism = 'https://www.turismodesegovia.com/'
const worker = 'https://freeselftour.webs-en-revision.workers.dev/'

test('La primera pregunta ofrece la horquilla de caudal con su fuente en las seis portadas',()=>{
  for(const dir of ['','en/','fr/','de/','it/','pt/']){
    const first=read(dir+'index.html').split('id="azoguejo">')[1].split('</details>')[0]
    assert.match(first,/<p>[^<]*20[^<]*30[^<]*<\/p>/)
    assert.ok(first.includes(tourism+'es/paseo-del-acueducto-soterrado'))
  }
})

test('los miradores de Segovia ofrecen dos vistas distintas y abren la parada correcta en cada idioma', () => {
  for (const dir of ['', 'en/', 'fr/']) {
    const page = read(dir + 'segovia/index.html')
    assert.ok(page.split('</section>')[0].includes('href="#miradores"'), dir + ' acceso desde la cabecera')
    assert.equal(page.match(/id="miradores"/g)?.length, 1)
    const section = page.split('id="miradores"')[1].split(/<h[23]|<\/section>/)[0]
    for (const landmark of ['Azoguejo', 'Postigo del Consuelo', 'Canaleja', 'Cervantes', 'San Millán', 'Mujer Muerta']) {
      assert.ok(section.includes(landmark), dir + landmark)
    }
    assert.ok(section.includes('href="#calle-real"'))
    assert.ok(section.includes(tourism + 'es/paseo-del-acueducto-monumental'))
    assert.ok(section.includes(tourism + 'sites/default/files/Media/Files/2024-12/DEL_ACUEDUCTO_AL_ALCAZAR.pdf#page=4'))
    const links = [...section.matchAll(/href="([^"]+\?via=mirador#[^"]+)"/g)].map(m => m[1])
    assert.deepEqual(links, [['agua', 'postigo'], ['paseo-alcazar', 'picos']].map(([route, stop]) => {
      assert.ok(collections.find(c => c.id === route)?.placeIds.includes(stop))
      return worker + dir + '?via=mirador#/segovia/' + route + '/' + stop
    }))
  }
})

test('cada ficha de itinerario distingue su entrada con una etiqueta pública sin datos del visitante',()=>{
  for(const dir of ['', 'en/', 'fr/']){
    const page=read(dir+'segovia/index.html')
    for(const {id} of collections){
      const via=id==='paseo-alcazar'?'alcazar':id
      const card=page.split('<article id="'+id+'">')[1].split('</article>')[0]
      assert.ok(card.includes('class="start" href="'+worker+dir+'?via=itinerario-'+via+'#/segovia/'+id+'"'),dir+id)
    }
  }
})
