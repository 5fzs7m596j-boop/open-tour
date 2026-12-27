import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import worker from '../src/index.js'

const root = new URL('..', import.meta.url).pathname
const read = path => readFileSync(join(root, path), 'utf8')
const port = 8796
const base = `http://127.0.0.1:${port}`
const langs = ['es', 'en', 'de', 'fr', 'it', 'pt']
const homeOf = lang => lang === 'es' ? '/' : `/${lang}/`

const TOKEN = 'testbeacontoken0123456789abcdef0'
const ID = 'test_clar-1'
const BEACON = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${TOKEN}"}'></script>`
const CLARITY = '<script defer src="/analytics/clarity.js"></script>'
const EXTERNAL = /cloudflareinsights|clarity\.ms|bing\.com/

const PUBLIC = [
  ...langs.map(homeOf),
  '/munich/', '/munich/marienplatz/', '/segovia/paseos/agua/', '/en/segovia/', '/sobre/',
  '/cuenta/', '/en/cuenta/', '/traducir/', '/de/traducir/'
]
const PRIVATE = ['/admin/', '/moderar/', '/admin/no-existe/', '/api/v1/cities', '/api/v1/no-existe']

const parse = csp => Object.fromEntries(csp.split(';').map(d => d.trim().split(/\s+/)).map(([name, ...sources]) => [name, sources]))
const metaCsp = body => body.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]

const call = (path, env) => worker.fetch(new Request('https://x.example' + path), env)
const toolEnv = vars => ({...vars, ASSETS: {fetch: async () => new Response('<!doctype html><p>cuenta</p>', {headers: {'Content-Type': 'text/html'}})}})

test('/analytics/clarity.js solo existe con un Project ID de formato seguro', async () => {
  for (const id of [undefined, '', '   ', 'abc', 'a'.repeat(33), 'abcd efgh', "abcd');alert(1)//", '"><script>', 'abcd/../x']) {
    const res = await call('/analytics/clarity.js', {OT_CLARITY_ID: id})
    assert.equal(res.status, 404, String(id))
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    const page = await call('/cuenta/', toolEnv({OT_CLARITY_ID: id}))
    assert.equal(await page.text(), '<!doctype html><p>cuenta</p>', String(id))
    assert.doesNotMatch(page.headers.get('Content-Security-Policy'), EXTERNAL, String(id))
  }
  for (const id of ['abcd', 'a'.repeat(32), ID]) {
    const res = await call('/analytics/clarity.js', {OT_CLARITY_ID: id})
    assert.equal(res.status, 200, id)
    assert.equal(res.headers.get('Content-Type'), 'application/javascript; charset=utf-8')
    assert.equal(res.headers.get('Cache-Control'), 'public, max-age=3600')
  }
})

test('un token de Cloudflare con comillas o espacios no llega a la página', async () => {
  for (const token of ["a'><script>alert(1)</script>", 'abcd"}', 'ab cd']) {
    const page = await call('/cuenta/', toolEnv({OT_CF_BEACON_TOKEN: token}))
    assert.equal(await page.text(), '<!doctype html><p>cuenta</p>', token)
    assert.doesNotMatch(page.headers.get('Content-Security-Policy'), EXTERNAL, token)
  }
})

test('cada servicio abre la CSP solo para sus propios dominios', async () => {
  const csp = async vars => parse((await call('/cuenta/', toolEnv(vars))).headers.get('Content-Security-Policy'))
  const beacon = await csp({OT_CF_BEACON_TOKEN: TOKEN})
  assert.deepEqual(beacon['script-src'], ["'self'", 'https://static.cloudflareinsights.com'])
  assert.deepEqual(beacon['connect-src'], ["'self'", 'https://cloudflareinsights.com'])
  assert.deepEqual(beacon['img-src'], ["'self'"])
  const clarity = await csp({OT_CLARITY_ID: ID})
  assert.deepEqual(clarity['script-src'], ["'self'", 'https://www.clarity.ms', 'https://scripts.clarity.ms'])
  assert.deepEqual(clarity['connect-src'], ["'self'", 'https://*.clarity.ms'])
  assert.deepEqual(clarity['img-src'], ["'self'", 'https://*.clarity.ms', 'https://c.bing.com'])
})

test('Clarity se inicia sin cookies y no se inicia si ya se pidió la ubicación', async () => {
  const source = await (await call('/analytics/clarity.js', {OT_CLARITY_ID: ID})).text()
  const load = located => {
    const added = []
    const window = {OT_LOCATED: located}
    vm.runInNewContext(source, {window, document: {createElement: () => ({}), head: {append: node => added.push(node)}}})
    return {window, added}
  }
  const {window, added} = load(undefined)
  assert.deepEqual(added.map(node => [node.src, node.async]), [['https://www.clarity.ms/tag/' + ID, true]])
  assert.deepEqual(JSON.parse(JSON.stringify([...window.clarity.q[0]])), ['consentv2', {ad_Storage: 'denied', analytics_Storage: 'denied'}])
  const after = load(true)
  assert.equal(after.added.length, 0)
  assert.equal(after.window.clarity, undefined)
})

test('pedir la ubicación detiene Clarity antes de dibujar la posición', () => {
  const steps = []
  const window = {isSecureContext: true, clarity: op => steps.push('clarity ' + op)}
  const source = read('apps/walk/nav.mjs').replace(/^import .*$/gm, '').replace(/^export /gm, '')
  vm.runInNewContext(source + '\nlocate()', {
    window,
    navigator: {geolocation: {watchPosition: () => { steps.push('watch'); return 1 }}},
    t: text => text,
    message() {},
    document: {addEventListener() {}},
    $: () => ({setAttribute() {}})
  })
  assert.deepEqual(steps, ['clarity stop', 'watch'])
  assert.equal(window.OT_LOCATED, true)
})

test('0006 cambia el aviso de una base ya sembrada, se puede repetir y no pisa lo editado', () => {
  const file = name => read('migrations/' + name)
  const earlier = ['0001_init.sql', '0002_privacy_notice.sql', '0003_lighter_munich_photos.sql', '0004_ux_texts.sql', '0005_interface_texts.sql']
  const migration = file('0006_analytics_privacy.sql')
  const notice = /'(Pasear es gratis y sin cuenta[^']+)'/.exec(read('apps/walk/entry.mjs'))[1]
  const old = notice.slice(0, notice.indexOf('Para mejorar la guía en beta')) + 'Sin analítica de terceros ni publicidad.'
  const others = langs.slice(1)
  const seeded = others.map(code => `INSERT INTO i18n_meta (locale,name) VALUES ('${code}','${code}');
    INSERT INTO i18n_ui VALUES ('${code}','${old}','old');`).join('')
  const db = join(mkdtempSync(join(tmpdir(), 'ot-d1-')), 'seeded.sqlite')
  const run = input => execFileSync('sqlite3', ['-bail', db], {input})
  const rows = () => JSON.parse(execFileSync('sqlite3', ['-json', db, `SELECT locale, value FROM i18n_ui WHERE key LIKE 'Pasear es gratis%' ORDER BY locale`], {encoding: 'utf8'}))
  run([...earlier.map(file), seeded].join('\n'))
  run(migration)
  const expected = [...others].sort().map(code => ({locale: code, value: JSON.parse(read(`content/i18n/${code}.json`)).strings[notice]}))
  assert.deepEqual(rows(), expected)
  run(`UPDATE i18n_ui SET value = 'Edited in admin' WHERE locale = 'en';`)
  run(migration)
  assert.equal(rows().find(r => r.locale === 'en').value, 'Edited in admin')
  assert.equal(rows().length, others.length)
})

test('el aviso de privacidad nombra la analítica en los 6 idiomas', () => {
  const notice = /'(Pasear es gratis y sin cuenta[^']+)'/.exec(read('apps/walk/entry.mjs'))[1]
  for (const lang of langs) {
    const text = lang === 'es' ? notice : JSON.parse(read(`content/i18n/${lang}.json`)).strings[notice]
    for (const word of ['Cloudflare Web Analytics', 'Microsoft Clarity', 'cookies?', '◎', 'privacy\\.microsoft\\.com']) {
      assert.match(text, new RegExp(word, 'i'), `${lang}: ${word}`)
    }
  }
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

async function withDev(state, vars, check) {
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9236',
    '--persist-to', state, ...Object.entries(vars).flatMap(([name, value]) => ['--var', `${name}:${value}`])],
    {cwd: root, stdio: 'ignore', detached: true})
  const up = () => fetch(base + '/api/v1/config').then(r => r.ok, () => false)
  try {
    let ready = false
    for (let i = 0; i < 60 && !ready; i++) {
      ready = await up()
      if (!ready) await sleep(500)
    }
    assert.ok(ready, 'wrangler dev no arrancó')
    await check()
  } finally {
    try { process.kill(-dev.pid, 'SIGTERM') } catch {}
    for (let i = 0; i < 40 && await up(); i++) await sleep(250)
  }
}

const browse = (path, headers = {}) => fetch(base + path, {headers: {Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', ...headers}})

test('el Worker en marcha, sin y con analítica', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-analytics-'))
  t.after(() => rmSync(state, {recursive: true, force: true, maxRetries: 5, retryDelay: 200}))
  await run(['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  let etagWithout

  await t.test('sin variables no hay scripts ni dominios de analítica', () => withDev(state, {OT_CF_BEACON_TOKEN: '', OT_CLARITY_ID: ''}, async () => {
    for (const path of [...PUBLIC, ...PRIVATE, '/no-existe/']) {
      const res = await browse(path)
      assert.doesNotMatch(res.headers.get('Content-Security-Policy'), EXTERNAL, path)
      assert.doesNotMatch(await res.text(), /<script defer|\/analytics\/clarity\.js"|cloudflareinsights/, path)
    }
    assert.equal((await fetch(base + '/analytics/clarity.js')).status, 404)
    etagWithout = (await browse('/')).headers.get('ETag')
  }))

  await t.test('con las dos variables', () => withDev(state, {OT_CF_BEACON_TOKEN: TOKEN, OT_CLARITY_ID: ID}, async () => {
    for (const path of [...PUBLIC, '/no-existe/']) {
      const res = await browse(path)
      assert.equal(res.status, path === '/no-existe/' ? 404 : 200, path)
      const body = await res.text()
      const end = body.lastIndexOf('</body>')
      const tail = end < 0 ? body.slice(-(BEACON + CLARITY).length) : body.slice(end - (BEACON + CLARITY).length, end)
      assert.equal(tail, BEACON + CLARITY, path)
      assert.equal(body.split(BEACON).length, 2, path)
      assert.ok(body.includes('<div class="beta-banner" role="note">'), `${path}: aviso de beta`)
      const policies = [res.headers.get('Content-Security-Policy'), metaCsp(body)].filter(Boolean).map(parse)
      for (const csp of policies) {
        for (const source of ["'self'", 'https://static.cloudflareinsights.com', 'https://www.clarity.ms', 'https://scripts.clarity.ms']) {
          assert.ok(csp['script-src'].includes(source), `${path} script-src ${source}`)
        }
        for (const source of ['https://cloudflareinsights.com', 'https://*.clarity.ms']) assert.ok(csp['connect-src'].includes(source), `${path} ${source}`)
        for (const source of ['https://*.clarity.ms', 'https://c.bing.com']) assert.ok(csp['img-src'].includes(source), `${path} ${source}`)
      }
    }

    for (const path of ['/cuenta/', '/traducir/', '/fr/cuenta/']) {
      assert.doesNotMatch((await browse(path)).headers.get('Content-Security-Policy'), /unsafe/, path)
    }
    // The home page already needed inline script for the guide itself; analytics adds no new unsafe keyword.
    const home = (await browse('/')).headers.get('Content-Security-Policy')
    assert.equal(home.match(/'unsafe-[a-z-]+'/g).join(' '), "'unsafe-inline' 'unsafe-inline'")

    for (const path of PRIVATE) {
      const res = await browse(path)
      assert.doesNotMatch(res.headers.get('Content-Security-Policy'), EXTERNAL, path)
      assert.doesNotMatch(await res.text(), /<script defer|\/analytics\/clarity\.js"|cloudflareinsights/, path)
    }

    const script = await fetch(base + '/analytics/clarity.js')
    assert.equal(script.status, 200)
    assert.equal(script.headers.get('Content-Type'), 'application/javascript; charset=utf-8')
    assert.equal(script.headers.get('Cache-Control'), 'public, max-age=3600')
    const source = await script.text()
    assert.ok(source.includes(JSON.stringify(ID)))
    new vm.Script(source)

    const fresh = await browse('/')
    const etag = fresh.headers.get('ETag')
    assert.notEqual(etag, etagWithout, 'una copia sin analítica no puede revalidarse como buena')
    const cached = await browse('/', {'If-None-Match': etag})
    assert.equal(cached.status, 304)
    assert.match(cached.headers.get('Content-Security-Policy'), /clarity\.ms/)
  }))
})
