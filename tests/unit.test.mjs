import test from 'node:test'
import assert from 'node:assert/strict'
import {hashPassword, verifyPassword, validPassword, normalizeEmail} from '../src/auth.js'
import {checkContribution} from '../src/contributions.js'
import {localeCode} from '../src/catalog.js'
import {siteConfig} from '../src/config.js'
import worker from '../src/index.js'

const HTML = 'text/html; charset=utf-8'
const JS = 'application/javascript; charset=utf-8'
const TXT = 'text/plain; charset=utf-8'
const DB = {prepare: () => ({bind() { return this }, all: async () => ({results: []})}), batch: async () => [{}, {}]}

// An asset as an upload without a MIME part leaves it: no type, or the one given. Bytes set none by themselves.
const getAsset = (path, type, status = 200) => {
  const headers = type ? {'Content-Type': type} : {}
  const ASSETS = {fetch: async () => new Response(new TextEncoder().encode('<!doctype html>'), {status, headers})}
  return worker.fetch(new Request('https://x.example' + path), {ASSETS, DB})
}
const typeOf = async (...args) => (await getAsset(...args)).headers.get('Content-Type')

test('password hash verifies and rejects a wrong password', async () => {
  const stored = await hashPassword('clave-segura-1')
  assert.equal(await verifyPassword('clave-segura-1', stored), true)
  assert.equal(await verifyPassword('otra-clave-22', stored), false)
  assert.equal(validPassword('corta'), false)
  assert.equal(normalizeEmail('  Ana@Example.COM '), 'ana@example.com')
})

test('contribution validation accepts a story and rejects a trap field', () => {
  const ok = checkContribution({
    tipo: 'historia', idioma: 'es', idiomaEscrito: 'español', ciudad: 'segovia', lugar: 'azoguejo',
    titulo: 'Una placa pequeña', texto: 'En el suelo hay una marca que casi nadie mira.', fuente: '', firma: 'Lector', acepta: true, web: ''
  })
  assert.equal(ok.ciudad, 'segovia')
  assert.throws(() => checkContribution({tipo: 'historia', acepta: true, web: 'http://spam.test'}))
})

test('locale and brand defaults', () => {
  assert.equal(localeCode('en-GB'), 'en')
  assert.equal(localeCode('zz'), 'es')
  const cfg = siteConfig({OT_BRAND_NAME: 'Freeselftour', OT_SITE: '', OT_BETA_INVITE_ONLY: 'true'})
  assert.equal(cfg.brand, 'Freeselftour')
  assert.equal(siteConfig({}).brand, 'Freeselftour')
  assert.equal(cfg.indexable, false)
  assert.equal(cfg.inviteOnly, true)
})

test('HTML pages without a usable type are served as HTML', async () => {
  const paths = ['/', '/index.html', '/en/', '/de/', '/fr/', '/it/', '/pt/', '/cuenta', '/cuenta/', '/en/cuenta/',
    '/admin', '/admin/', '/moderar/', '/traducir', '/en/traducir/']
  for (const path of paths) {
    for (const type of ['text/plain;charset=UTF-8', 'application/octet-stream', undefined]) {
      assert.equal(await typeOf(path, type), HTML, `${path} ${type}`)
    }
  }
})

test('scripts, styles, images and fonts get the type of their extension', async () => {
  const types = {
    '/cuenta/app.js': JS, '/traducir/app.js': JS, '/x.mjs': JS, '/favicon.ico': 'image/x-icon',
    '/admin/style.css': 'text/css; charset=utf-8', '/x.json': 'application/json; charset=utf-8',
    '/x.webmanifest': 'application/manifest+json; charset=utf-8', '/img/icono.svg': 'image/svg+xml',
    '/apple-touch-icon.png': 'image/png', '/img/x.jpg': 'image/jpeg', '/img/x.JPEG': 'image/jpeg', '/img/x.webp': 'image/webp',
    '/x.xml': 'application/xml; charset=utf-8', '/fonts/barlow-400.woff2': 'font/woff2'
  }
  for (const [path, expected] of Object.entries(types)) {
    for (const type of ['text/plain', undefined]) assert.equal(await typeOf(path, type), expected, `${path} ${type}`)
  }
})

test('text files stay plain text', async () => {
  for (const type of ['text/plain; charset=utf-8', 'application/octet-stream', undefined]) {
    assert.equal(await typeOf('/humans.txt', type), TXT, String(type))
  }
  for (const path of ['/llms.txt', '/robots.txt']) {
    const res = await worker.fetch(new Request('https://x.example' + path), {DB})
    assert.equal(res.headers.get('Content-Type'), TXT, path)
  }
})

test('a valid type, an unknown extension and anything but success are left alone', async () => {
  assert.equal(await typeOf('/cuenta/app.js', 'text/javascript'), 'text/javascript')
  assert.equal(await typeOf('/en/cuenta/', 'text/html'), 'text/html')
  assert.equal(await typeOf('/img/icono.svg', 'image/png'), 'image/png')
  assert.equal(await typeOf('/x.bin'), null)
  for (const status of [301, 307, 304, 404, 500]) {
    const res = await worker.fetch(new Request('https://x.example/cuenta/'),
      {ASSETS: {fetch: async () => new Response(null, {status})}})
    assert.equal(res.status, status)
    assert.equal(res.headers.get('Content-Type'), null, String(status))
  }
})

// Stands in for ASSETS, which tags every file and answers 304 to its own tag.
const tagged = seen => ({ASSETS: {fetch: async input => {
  const sent = input.headers?.get('If-None-Match') ?? null
  seen.push(sent)
  const headers = {ETag: '"abc"', 'Content-Type': 'text/plain'}
  return new Response(sent?.replace(/^W\//, '') === '"abc"' ? null : 'x', {status: sent?.replace(/^W\//, '') === '"abc"' ? 304 : 200, headers})
}}})
const revisit = async (path, tag, seen = []) => {
  const headers = tag ? {'If-None-Match': tag} : {}
  return worker.fetch(new Request('https://x.example' + path, {headers}), {...tagged(seen), DB})
}

test('a copy cached before the fix is downloaded again, and only once', async () => {
  for (const path of ['/cuenta/app.js', '/traducir/app.js', '/favicon.ico', '/admin/style.css']) {
    const seen = []
    const stale = await revisit(path, '"abc"', seen)
    assert.equal(stale.status, 200, path)
    assert.equal(stale.headers.get('ETag'), '"abc-t1"', path)
    for (const tag of ['"abc-t1"', 'W/"abc-t1"', '"old", "abc-t1"']) {
      const again = await revisit(path, tag, seen)
      assert.equal(again.status, 304, `${path} ${tag}`)
      assert.equal(again.headers.get('ETag'), '"abc-t1"', path)
    }
    assert.deepEqual(seen, [null, '"abc"', 'W/"abc"', '"abc"'], path)
  }
})

test('the home page and the tool pages get a new ETag too', async () => {
  for (const path of ['/', '/en/']) {
    const tag = (await revisit(path)).headers.get('ETag')
    assert.match(tag, /^"abc-t1-[0-9a-f]{8}"$/, path)
    assert.equal((await revisit(path, tag.replace('-t1', ''))).status, 200, path)
    assert.equal((await revisit(path, tag)).status, 304, path)
  }
  const tool = await revisit('/cuenta/', '"abc"')
  assert.equal(tool.status, 200)
  assert.equal(tool.headers.get('ETag'), '"abc-t1"')
})

test('images keep the ETag and revalidation of ASSETS', async () => {
  const res = await revisit('/img/icono.svg', '"abc"')
  assert.equal(res.status, 304)
  assert.equal(res.headers.get('ETag'), '"abc"')
})

test('a mistyped page is corrected before analytics decides whether to add its tags', async () => {
  const env = {OT_CF_BEACON_TOKEN: 'testtoken', DB, ASSETS: {fetch: async () => new Response(new TextEncoder().encode('<body></body>'),
    {headers: {'Content-Type': 'text/plain', ETag: '"abc"'}})}}
  for (const path of ['/', '/en/', '/cuenta/', '/de/traducir/']) {
    const res = await worker.fetch(new Request('https://x.example' + path), env)
    assert.equal(res.headers.get('Content-Type'), HTML, path)
    assert.match(res.headers.get('ETag'), /^"abc-t1/, path)
    assert.match(await res.text(), /beacon\.min\.js.*<\/body>$/, path)
  }
})

test('los enlaces compartidos usan imágenes de ciudad sin la marca anterior', async () => {
  const {shareImage} = await import('../src/meta.js')
  for(const [city,file] of Object.entries({segovia:'arches',salzburgo:'alps',madrid:'madrid',munich:'munich',otra:'neutral'})){
    assert.equal(shareImage(city), '/img/'+file+'.jpg')
  }
})
