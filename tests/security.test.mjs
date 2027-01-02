import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import {currentUser, hashPassword, openContact, sealContact, verifyPassword} from '../src/auth.js'
import {applySiteHeaders} from '../src/config.js'
import worker from '../src/index.js'

const root = new URL('..', import.meta.url).pathname
const read = path => readFileSync(join(root, path), 'utf8')
const port = 8793
const base = `http://127.0.0.1:${port}`
const langs = ['es', 'en', 'de', 'fr', 'it', 'pt']
const homeOf = lang => lang === 'es' ? '/' : `/${lang}/`
const NOTICE = /'(Pasear es gratis y sin cuenta[^']+)'/.exec(read('apps/walk/entry.mjs'))?.[1]
const FALSE_CLAIM = 'No hay cuentas, cookies ni analítica'

// A page small enough to run a tool script. Any attempt to parse text as HTML fails the test.
function fakePage() {
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.text = ''; this.value = ''; this.dataset = {} }
    set textContent(v) { this.text = String(v ?? ''); this.children = [] }
    get textContent() { return this.text + this.children.map(c => c.textContent).join('') }
    setAttribute(name, value) { this[name] = String(value) }
    set innerHTML(v) { assert.fail('innerHTML con ' + v) }
    set outerHTML(v) { assert.fail('outerHTML con ' + v) }
    insertAdjacentHTML(_, v) { assert.fail('insertAdjacentHTML con ' + v) }
    append(...nodes) { this.children.push(...nodes) }
    replaceChildren(...nodes) { this.text = ''; this.children = nodes }
    remove() { this.removed = true }
  }
  const byId = {}
  return {
    Node,
    document: {
      getElementById: id => byId[id] ||= new Node('#' + id),
      createElement: tag => new Node(tag)
    }
  }
}

test('/moderar/ pinta las aportaciones como texto y conserva publicar y descartar', async () => {
  const evil = '<img src=x onerror="alert(1)"><script>alert(2)</script>'
  const pendientes = [
    {id: 'uno', fecha: evil, ciudad: 'segovia', lugar: 'azoguejo', titulo: evil, texto: evil, tipo: 'historia', fuente: evil, firma: evil, idiomaEscrito: evil},
    {id: 'dos', fecha: '2026-12-27', ciudad: 'segovia', donde: evil, tipo: evil}
  ]
  const calls = []
  const {document} = fakePage()
  vm.runInNewContext(read('public/moderar/app.js'), {
    document,
    sessionStorage: {getItem: () => null, setItem() {}},
    fetch: async (url, opt) => {
      if (url === '/api/v1/cities') return {ok:true, json:async()=>({cities:[{id:'segovia',name:evil}]})}
      if (url === '/api/v1/cities/segovia') return {ok:true, json:async()=>({places:[{id:'azoguejo',name:evil}]})}
      calls.push({url, method: opt.method, body: opt.body && JSON.parse(opt.body)})
      return {ok: true, json: async () => opt.method === 'GET' ? {pendientes} : {ok: true}}
    }
  })
  await document.getElementById('open').onclick()
  assert.equal(document.getElementById('status').textContent, '2 por revisar')
  const [first, second] = document.getElementById('list').children
  const shown = box => box.children.map(c => [c.tag, c.textContent])
  assert.deepEqual(shown(first).slice(0, 5), [
    ['small', `Historia · ${evil} · ${evil} · segovia · azoguejo`], ['h2', evil], ['p', evil], ['p', 'Fuente · '+evil], ['p', 'Firma · '+evil]
  ])
  assert.equal(first.children.find(c=>c.tag==='div').textContent,'CiudadElige la ciudad'+evil+'ParadaElige la parada'+evil)
  assert.equal(second.children[0].textContent,`Historia · 2026-12-27 · segovia · ${evil}`)
  await press(first,'Publicar')
  await press(second,'Descartar')
  assert.deepEqual(calls.slice(1).map(c => c.body), [
    {id: 'uno', accion: 'aceptar', ciudad: 'segovia', lugar: 'azoguejo'},
    {id: 'dos', accion: 'rechazar'}
  ])
  assert.ok(first.removed && second.removed)
})

const EVIL = '<img src=x onerror="alert(1)"></textarea><script>alert(2)</script>'
const press = (box, label) => box.children.find(c => c.tag === 'button' && c.textContent === label).onclick()

test('/admin/ pinta el contenido editorial como texto y conserva sus acciones', async () => {
  const item = extra => ({id: 'a"b/c?d', ...extra})
  const catalog = {
    meta: {key: 'segovia'},
    places: [item({name: EVIL})],
    collections: [item({title: EVIL})],
    contexts: [item({title: EVIL, short: EVIL})]
  }
  const answers = {
    '/api/v1/admin/cities': {cities: [{id: 'segovia', name: EVIL, status: EVIL, revision: 3}]},
    '/api/v1/admin/cities/segovia': {catalog},
    '/api/v1/admin/changes': {changes: [{id: 1, action: EVIL, entity_type: EVIL, entity_id: EVIL}]},
    '/api/v1/admin/feedback': {ratings: [{tour:EVIL,locale:'es',completion:'all',yes:1,maybe:2,no:0}]},
    '/api/v1/admin/waitlist': {requests: [{createdAt: 'hoy', email: EVIL, status: 'pending'}, {createdAt: 'ayer', email: null, status: 'pending'}]}
  }
  const calls = []
  const {document} = fakePage()
  vm.runInNewContext(read('public/admin/app.js'), {
    document,
    sessionStorage: {getItem: () => null, setItem() {}},
    fetch: async (url, opt) => {
      if (opt.method) calls.push([opt.method, url, JSON.parse(opt.body)])
      return {ok: true, json: async () => answers[url] || {ok: true}}
    }
  })
  const app = document.getElementById('app')
  const status = document.getElementById('status')
  await document.getElementById('open').onclick()
  const [waitlist, ratings, city] = app.children
  assert.equal(city.children[0].textContent, EVIL)

  await press(city, 'Editar')
  const [place, tour, story] = app.children.filter(c => c.tag === 'article')
  for (const box of [place, tour, story]) {
    assert.equal(box.children[0].textContent, EVIL)
    assert.equal(box.children[1].value, EVIL)
  }
  await press(place, 'Guardar')
  await press(tour, 'Guardar')
  await press(story, 'Guardar')
  await press(story, 'Publicar')
  await press(place, 'Archivar')
  assert.equal(status.textContent, 'Archivado')
  const id = encodeURIComponent('segovia:a"b/c?d')
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['PUT', `/api/v1/admin/pois/${id}`, {name: EVIL}],
    ['PUT', `/api/v1/admin/tours/${id}`, {title: EVIL}],
    ['PUT', `/api/v1/admin/stories/${id}`, {short: EVIL}],
    ['POST', `/api/v1/admin/stories/${id}/publish`, {}],
    ['POST', `/api/v1/admin/pois/${id}/archive`, {}]
  ])
  await press(app, 'Ver cambios')
  assert.equal(app.children.at(-1).textContent, `1 · ${EVIL} · ${EVIL} ${EVIL}`)

  await ratings.onclick()
  assert.equal(app.children.at(-1).children[0].textContent, EVIL + ' · es')
  assert.match(app.textContent, /Sí 1 · Quizá 2 · No 0/)
  await waitlist.onclick()
  assert.deepEqual(app.children.slice(2).map(c => c.textContent), [`hoy · ${EVIL} · pending`, 'ayer · no se puede descifrar · pending'])
})

function translator(storage = new Map(), send = async () => ({ok: true, json: async () => ({ok: true})})) {
  const {document} = fakePage()
  const field = id => document.getElementById(id)
  const city = {segovia: 'Segovia', madrid: 'Madrid'}
  const sent = []
  const load = async (pack = 'segovia', lang = 'en') => {
    field('pack').value = pack
    field('lang').value = lang
    await field('start').onclick()
  }
  const area = () => field('list').children[1]
  const type = value => { area().value = value; area().oninput() }
  vm.runInNewContext(read('public/traducir/app.js'), {
    document,
    localStorage: {getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k)},
    fetch: async (url, opts) => {
      if (url === '/api/aportar') {
        sent.push(JSON.parse(opts.body))
        return send()
      }
      const id = url.split('/').pop()
      const name = await city[id]
      return {ok: true, json: async () => ({destinations: [{id, name}], places: [], contexts: []})}
    }
  })
  return {field, city, load, area, type, sent}
}

test('/traducir/ pinta las frases como texto', async () => {
  const page = translator()
  page.city.segovia = EVIL
  await page.load()
  const [text, area] = page.field('list').children
  assert.deepEqual([text.textContent, area.dataset.key], [EVIL, 'city.name'])
})

test('/traducir/ recupera el borrador solo para la misma ciudad, idioma y frase original', async () => {
  const storage = new Map()
  const first = translator(storage)
  await first.load('segovia', 'en-gb')
  first.type(EVIL)
  assert.equal(first.sent.length, 0)
  const page = translator(storage)
  await page.load('madrid', 'en-GB')
  assert.equal(page.area().value, '')
  await page.load('segovia', 'de')
  assert.equal(page.area().value, '')
  page.city.segovia = 'Otra frase'
  await page.load('segovia', 'en-GB')
  assert.equal(page.area().value, '')
  page.city.segovia = 'Segovia'
  await page.load('segovia', 'en-GB')
  assert.equal(page.area().value, EVIL)
  page.type('')
  assert.equal(storage.size, 0)
})

test('/traducir/ descarta cargas tardías y no permite enviar tras cambiar de idioma o ciudad', async () => {
  const page = translator()
  let finish
  page.city.segovia = new Promise(resolve => { finish = resolve })
  const slow = page.load()
  await Promise.resolve()
  await page.load('madrid')
  finish('Segovia')
  await slow
  assert.equal(page.field('list').children[0].textContent, 'Madrid')
  page.type('Madrid')
  page.field('ok').checked = true
  page.field('lang').value = 'fr'
  page.field('lang').oninput()
  assert.equal(page.field('ok').checked, false)
  assert.equal(page.field('go').disabled, true)
  await page.load('madrid', 'en')
  page.field('pack').value = 'segovia'
  page.field('pack').onchange()
  assert.equal(page.field('list').children.length, 0)
  assert.equal(page.sent.length, 0)
})

test('/traducir/ conserva el texto tras errores y solo borra lo enviado con éxito', async () => {
  const storage = new Map()
  const page = translator(storage, async () => { throw Error('sin red') })
  await page.load('interfaz', 'fr')
  page.type('Autre')
  await page.load('interfaz', 'it')
  page.type('Scegli')
  await page.field('go').onclick()
  assert.equal(page.sent.length, 0)
  page.field('ok').checked = true
  await page.field('go').onclick()
  assert.equal(page.sent[0].textos['city.help'], 'Scegli')
  assert.equal(page.sent[0].idioma, 'it')
  assert.equal(page.area().value, 'Scegli')
  assert.equal(page.field('go').disabled, false)
  const retry = translator(storage)
  await retry.load('interfaz', 'it')
  assert.equal(retry.area().value, 'Scegli')
  retry.field('ok').checked = true
  await retry.field('go').onclick()
  assert.equal(retry.field('ok').checked, false)
  assert.equal(retry.area().value, '')
  await retry.load('interfaz', 'it')
  assert.equal(retry.area().value, '')
  await retry.load('interfaz', 'fr')
  assert.equal(retry.area().value, 'Autre')
})

test('/traducir/ un fallo del almacenamiento no impide escribir ni confirmar el envío', async () => {
  const blocked = () => { throw Error('sin espacio') }
  const page = translator({get: blocked, set: blocked})
  await page.load()
  page.type('A mano')
  await page.load()
  assert.equal(page.area().value, 'A mano')
  assert.match(page.field('storage').textContent, /memoria/)
  page.field('ok').checked = true
  await page.field('go').onclick()
  assert.match(page.field('status').textContent, /Gracias/)
})

test('/traducir/ una confirmación tardía conserva los cambios de otra pestaña', async () => {
  const storage = new Map()
  let finish
  const first = translator(storage, () => new Promise(resolve => { finish = resolve }))
  await first.load()
  first.type('Primero')
  first.field('ok').checked = true
  const sending = first.field('go').onclick()
  assert.equal(first.field('go').disabled, true)
  await first.field('go').onclick()
  assert.equal(first.sent.length, 1)
  const other = translator(storage)
  await other.load()
  other.type('Corrección')
  finish({ok: true, json: async () => ({ok: true})})
  await sending
  await other.load()
  assert.equal(other.area().value, 'Corrección')
})

test('ninguna herramienta interpreta texto como HTML', () => {
  for (const tool of ['admin', 'moderar', 'cuenta', 'traducir']) {
    assert.doesNotMatch(read(`apps/tools/${tool}/app.js`), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, tool)
  }
})

test('el correo de la lista de espera se cifra y solo se abre con su clave y su fila', async () => {
  const env = {OT_SESSION_SECRET: 'test-session-secret-32chars!'}
  // Tres letras como «ana» pueden aparecer por azar en el texto codificado.
  // El guion del nombre de prueba no pertenece al alfabeto base64 del formato v1.
  const user = 'ana-de-prueba'
  const address = user + '@example.com'
  const first = await sealContact(env, address, 'fila-1')
  assert.match(first, /^v1\.[\w+/=]+\.[\w+/=]+$/)
  assert.ok(!first.includes(user))
  assert.notEqual(await sealContact(env, address, 'fila-1'), first)
  assert.equal(await openContact(env, first, 'fila-1'), address)
  assert.equal(await openContact(env, first, 'fila-2'), null)
  assert.equal(await openContact({OT_SESSION_SECRET: 'otro-secreto-de-32-caracteres!!'}, first, 'fila-1'), null)
  await assert.rejects(sealContact({}, address, 'fila-1'), {status: 503})
})

test('el aviso de privacidad es el mismo hecho en los 6 idiomas', () => {
  assert.ok(NOTICE, 'no encuentro el aviso en entry.mjs')
  for (const word of ['ot_session', 'HttpOnly', '30 días', 'localStorage', 'hash']) assert.ok(NOTICE.includes(word), word)
  for (const lang of langs) {
    if (lang !== 'es') {
      const {strings} = JSON.parse(read(`content/i18n/${lang}.json`))
      for (const word of ['ot_session', 'HttpOnly', '30', 'localStorage', 'hash|empreinte']) {
        assert.match(strings[NOTICE], new RegExp(word, 'i'), `${lang}: ${word}`)
      }
      assert.ok(!Object.keys(strings).some(k => k.includes(FALSE_CLAIM)), lang)
    }
    const page = read(lang === 'es' ? 'public/index.html' : `public/${lang}/index.html`)
    assert.ok(page.includes(NOTICE), lang)
    assert.ok(!page.includes(FALSE_CLAIM), lang)
  }
})

test('las contraseñas nuevas usan 100000 iteraciones y las antiguas siguen valiendo', async () => {
  assert.match(await hashPassword('clave-segura-1'), /^pbkdf2\$100000\$/)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('clave-antigua-1'), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 25000}, key, 256)
  const stored = `pbkdf2$25000$${Buffer.from(salt).toString('base64')}$${Buffer.from(bits).toString('base64')}`
  assert.equal(await verifyPassword('clave-antigua-1', stored), true)
  assert.equal(await verifyPassword('otra-clave-1234', stored), false)
})

test('HTTP redirige a HTTPS salvo en local', async () => {
  const env = {ASSETS: {fetch: async () => new Response('ok')}}
  const go = (url, init) => worker.fetch(new Request(url, init), env)
  for (const path of ['/', '/en/segovia/?a=1&b=2', '/api/v1/auth/login', '/moderar/', '/img/icono.svg']) {
    const res = await go('http://freeselftour.example' + path, {method: path.includes('login') ? 'POST' : 'GET'})
    assert.equal(res.status, 301, path)
    assert.equal(res.headers.get('Location'), 'https://freeselftour.example' + path)
    assert.equal(res.headers.get('Strict-Transport-Security'), null)
  }
  for (const host of ['localhost:8787', '127.0.0.1:8787', '[::1]:8787']) {
    assert.equal((await go(`http://${host}/`)).status, 200, host)
  }
  const secure = await go('https://freeselftour.example/')
  assert.equal(secure.status, 200)
  assert.equal(secure.headers.get('Strict-Transport-Security'), 'max-age=31536000')
})

test('sin OT_SESSION_SECRET las cuentas fallan cerradas', async () => {
  const DB = {prepare: sql => assert.fail('no debe tocar la base: ' + sql)}
  for (const env of [{DB}, {DB, OT_ADMIN_TOKEN: 'test-admin-token-32chars!!'}]) {
    for (const path of ['register', 'login']) {
      const res = await worker.fetch(new Request(`https://x.example/api/v1/auth/${path}`, {
        method: 'POST', body: JSON.stringify({email: 'a@example.com', password: 'clave-segura-99'})
      }), env)
      assert.equal(res.status, 503, path)
      assert.equal(res.headers.get('Set-Cookie'), null)
    }
    const request = new Request('https://x.example/', {headers: {Cookie: 'ot_session=abc.def'}})
    assert.equal(await currentUser(env, request), null)
  }
})

test('las rutas privadas nunca llevan CORS abierto', () => {
  const request = new Request('https://x.example/api/v1/me/favorites')
  assert.equal(applySiteHeaders(new Response('{}'), {}, request).headers.get('Access-Control-Allow-Origin'), null)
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

test('el Worker en marcha', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-security-'))
  await run(['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  const sql = command => run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--json', '--command', command])
  await sql(`INSERT INTO waitlist_requests (id, contact_hash, contact_encrypted, consent_version) VALUES ('antigua', 'hash-antiguo', 'antiguo@example.com', '1')`)
  const admin = 'test-admin-token-32chars!!'
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9233',
    '--persist-to', state, '--var', 'OT_SESSION_SECRET:test-session-secret-32chars!', '--var', 'OT_ADMIN_TOKEN:' + admin],
    {cwd: root, stdio: 'ignore', detached: true})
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

  const browse = path => fetch(base + path, {headers: {Accept: 'text/html,application/xhtml+xml,*/*;q=0.8'}})
  const post = (path, body, headers = {}) => fetch(base + path, {
    method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(body)
  })

  await t.test('cabeceras de seguridad', async () => {
    for (const path of ['/', '/en/', '/munich/marienplatz/', '/api/v1/cities', '/no-existe/', '/moderar/']) {
      const {headers} = await browse(path)
      assert.equal(headers.get('X-Content-Type-Options'), 'nosniff', path)
      assert.equal(headers.get('X-Frame-Options'), 'DENY', path)
      assert.equal(headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin', path)
      assert.match(headers.get('Content-Security-Policy'), /default-src 'none'.*frame-ancestors 'none'/, path)
    }
  })

  await t.test('la CSP de la app admite todo lo que la app declara', async () => {
    const res = await browse('/')
    const parse = csp => Object.fromEntries(csp.split(';').map(d => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]))
    const header = parse(res.headers.get('Content-Security-Policy'))
    const meta = parse((await res.text()).match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1])
    for (const [directive, sources] of Object.entries(meta)) {
      for (const source of sources) assert.ok(source === "'none'" || header[directive]?.includes(source), `${directive} ${source}`)
    }
  })

  await t.test('las herramientas no admiten nada en línea', async () => {
    for (const path of ['/admin/', '/moderar/', '/cuenta/', '/traducir/', '/en/traducir/']) {
      const res = await browse(path)
      assert.equal(res.status, 200, path)
      const csp = res.headers.get('Content-Security-Policy')
      assert.match(csp, /script-src 'self'; style-src 'self';/, path)
      assert.doesNotMatch(csp, /unsafe/, path)
      const body = await res.text()
      assert.doesNotMatch(body, /<style|<script(?![^>]*\ssrc=)|\sstyle=|\son[a-z]+=/i, path)
      const files = [...body.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map(m => m[1])
      assert.equal(files.length, 2, path)
      for (const file of files) assert.equal((await fetch(base + file)).status, 200, file)
    }
  })

  await t.test('CORS solo para lecturas públicas', async () => {
    const preflight = path => fetch(base + path, {method: 'OPTIONS', headers: {Origin: 'https://otro.example', 'Access-Control-Request-Method': 'GET'}})
    for (const path of ['/api/v1/me/favorites', '/api/v1/auth/login', '/api/v1/admin/cities', '/api/moderar', '/api/v1/moderar']) {
      assert.equal((await preflight(path)).headers.get('Access-Control-Allow-Origin'), null, path)
    }
    for (const path of ['/api/v1/auth/session', '/api/v1/admin/cities', '/api/moderar']) {
      assert.equal((await fetch(base + path)).headers.get('Access-Control-Allow-Origin'), null, path)
    }
    assert.equal((await preflight('/api/v1/cities/segovia')).headers.get('Access-Control-Allow-Origin'), '*')
    assert.equal((await fetch(base + '/api/v1/cities')).headers.get('Access-Control-Allow-Origin'), '*')
  })

  await t.test('el aviso llega traducido desde D1', async () => {
    for (const lang of langs.slice(1)) {
      const {strings} = await (await fetch(`${base}/api/v1/i18n?locale=${lang}`)).json()
      assert.equal(strings[NOTICE], JSON.parse(read(`content/i18n/${lang}.json`)).strings[NOTICE], lang)
    }
  })

  await t.test('las fotos caben en un móvil', async () => {
    const body = await (await browse('/munich/marienplatz/')).text()
    assert.match(body, /img\{max-width:100%;height:auto;display:block/)
    const images = body.match(/<img\s[^>]*>/g)
    assert.ok(images.length > 0)
    for (const img of images) assert.match(img, /loading="lazy"/)
  })

  await t.test('lo que no existe responde 404 en el idioma de la ruta', async () => {
    const cases = {
      '/no-existe/': ['es', 'Página no encontrada'],
      '/privacidad/': ['es', 'Página no encontrada'],
      '/segovia/paseos/': ['es', 'Página no encontrada'],
      '/no-existe.json': ['es', 'Página no encontrada'],
      '/en/does-not-exist/': ['en', 'Page not found'],
      '/de/gibt-es-nicht/': ['de', 'Seite nicht gefunden'],
      '/fr/rien/': ['fr', 'Page introuvable'],
      '/it/niente/': ['it', 'Pagina non trovata'],
      '/pt/nada/': ['pt', 'Página não encontrada']
    }
    for (const [path, [lang, title]] of Object.entries(cases)) {
      const res = await browse(path)
      assert.equal(res.status, 404, path)
      const body = await res.text()
      assert.ok(body.includes(`<html lang="${lang}"`) && body.includes(`<h1>${title}</h1>`), path)
      assert.ok(body.includes(`<p><a href="${homeOf(lang)}">`), path)
      assert.match(body, /noindex/)
    }
    assert.equal((await fetch(base + '/api/v1/no-existe')).status, 404)
  })

  await t.test('las rutas válidas siguen dando 200 en un navegador', async () => {
    const paths = [...langs.flatMap(lang => [homeOf(lang), `${homeOf(lang)}munich/`]),
      '/munich/marienplatz/', '/segovia/paseos/agua/', '/sobre/', '/en/about/', '/admin/', '/moderar/', '/cuenta/', '/traducir/',
      '/api/v1/cities', '/robots.txt', '/sitemap.xml', '/img/icono.svg', '/fonts/barlow-400.woff2', '/moderar/app.js']
    for (const path of paths) assert.equal((await browse(path)).status, 200, path)
  })

  await t.test('la lista de espera no guarda ni revela correos', async () => {
    const answer = async () => {
      const res = await post('/api/v1/beta/waitlist', {email: ' Espera@Example.com ', consent: true})
      return [res.status, await res.json()]
    }
    assert.deepEqual(await answer(), [200, {ok: true}])
    assert.deepEqual(await answer(), [200, {ok: true}], 'repetir no dice si ya estaba')

    const list = headers => fetch(base + '/api/v1/admin/waitlist', {headers})
    assert.equal((await list({})).status, 401)
    const res = await list({Authorization: 'Bearer ' + admin})
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), null)
    const {requests} = await res.json()
    assert.deepEqual(requests.map(r => r.email).sort(), ['antiguo@example.com', 'espera@example.com'])

    const [{results}] = JSON.parse(await sql('SELECT * FROM waitlist_requests'))
    assert.equal(results.length, 2)
    for (const row of results) {
      assert.match(row.contact_encrypted, /^v1\./)
      assert.doesNotMatch(JSON.stringify(row), /@/)
    }
  })

  await t.test('el acceso se limita por dirección y correo', async () => {
    const account = {email: 'limite@example.com', password: 'clave-segura-99'}
    const ip = address => ({'CF-Connecting-IP': address})
    assert.equal((await post('/api/v1/auth/register', account, ip('203.0.113.1'))).status, 201)
    const attempt = (email, password, address) => post('/api/v1/auth/login', {email, password}, ip(address))
    assert.equal((await attempt(account.email, account.password, '203.0.113.1')).status, 200)
    for (let i = 0; i < 9; i++) assert.equal((await attempt(account.email, 'mala-clave-000', '203.0.113.1')).status, 401)
    const blocked = await attempt(account.email, account.password, '203.0.113.1')
    assert.equal(blocked.status, 429)
    assert.ok(Number(blocked.headers.get('Retry-After')) > 0)
    assert.equal(blocked.headers.get('Set-Cookie'), null)
    assert.equal((await attempt(account.email, account.password, '203.0.113.2')).status, 200, 'otra dirección sí entra')
    for (let i = 0; i < 30; i++) await attempt(`nadie${i}@example.com`, 'mala-clave-000', '203.0.113.3')
    assert.equal((await attempt('otro@example.com', 'mala-clave-000', '203.0.113.3')).status, 429, 'tope por dirección')
  })

  await t.test('un correo atacado desde muchas direcciones también se frena', async () => {
    const statuses = []
    for (let i = 0; i < 51; i++) {
      statuses.push((await post('/api/v1/auth/login', {email: 'victima@example.com', password: 'mala-clave-000'}, {'CF-Connecting-IP': `198.51.100.${i}`})).status)
    }
    assert.deepEqual(statuses, [...Array(50).fill(401), 429])
  })

  await t.test('el registro se limita por dirección', async () => {
    const register = i => post('/api/v1/auth/register', {email: `alta${i}@example.com`, password: 'clave-segura-99'}, {'CF-Connecting-IP': '192.0.2.7'})
    for (let i = 0; i < 10; i++) assert.equal((await register(i)).status, 201, String(i))
    assert.equal((await register(10)).status, 429)
  })
})
