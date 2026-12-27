import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import {currentUser, hashPassword, verifyPassword} from '../src/auth.js'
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
    constructor(tag) { this.tag = tag; this.children = []; this.text = ''; this.value = '' }
    set textContent(v) { this.text = String(v ?? ''); this.children = [] }
    get textContent() { return this.text + this.children.map(c => c.textContent).join('') }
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
    {id: 'uno', fecha: evil, ciudad: evil, lugar: evil, titulo: evil, texto: evil, tipo: 'historia'},
    {id: 'dos', fecha: '2026-12-27', ciudad: 'segovia', donde: evil, tipo: evil}
  ]
  const calls = []
  const {document} = fakePage()
  vm.runInNewContext(read('public/moderar/app.js'), {
    document,
    sessionStorage: {getItem: () => null, setItem() {}},
    fetch: async (url, opt) => {
      calls.push({url, method: opt.method, body: opt.body && JSON.parse(opt.body)})
      return {ok: true, json: async () => opt.method === 'GET' ? {pendientes} : {ok: true}}
    }
  })
  await document.getElementById('open').onclick()
  assert.equal(document.getElementById('status').textContent, '2 por revisar')
  const [first, second] = document.getElementById('list').children
  const shown = box => box.children.map(c => [c.tag, c.textContent])
  assert.deepEqual(shown(first), [
    ['p', `${evil} · ${evil} · ${evil}`], ['h2', evil], ['p', evil], ['button', 'Publicar'], ['button', 'Descartar']
  ])
  assert.deepEqual(shown(second).slice(0, 3), [['p', `2026-12-27 · segovia · ${evil}`], ['h2', evil], ['p', '']])

  await first.children[3].onclick()
  await second.children[4].onclick()
  assert.deepEqual(calls.slice(1).map(c => c.body), [
    {id: 'uno', accion: 'aceptar', ciudad: evil, lugar: evil},
    {id: 'dos', accion: 'rechazar'}
  ])
  assert.ok(first.removed && second.removed)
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
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9233',
    '--persist-to', state, '--var', 'OT_SESSION_SECRET:test-session-secret-32chars!'], {cwd: root, stdio: 'ignore', detached: true})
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
