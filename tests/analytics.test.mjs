import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import worker from '../src/index.js'
import {progress,reduce,start} from '../packages/core/walk.mjs'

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

// Synthetic positions only. Keep the route request pending until the test changes stops.
function walkingPhone(waypoint) {
  const calls = [], stops = [], dialogs = [], pins = []
  const boxes = {nav: {contains: () => false}, loc: {setAttribute() {}}, notice: {}}
  const position = name => ({point: [name === 'a' ? 1 : 2, 0], name})
  const context = vm.createContext({
    window: {isSecureContext: true}, document: {addEventListener() {}, body: {classList: {remove() {}, toggle() {}}}},
    navigator: {geolocation: {watchPosition: () => 1, clearWatch: id => stops.push(id)}},
    view: 'walk', data: {meta: {}}, state: {selected: 'a'}, w: {stops: {a: {place: position('a')}, b: {place: position('b')}}},
    place: position, walkingPlace: waypoint || position, map: {showMe: pin => pins.push(pin)}, $: id => boxes[id],
    dialog: title => dialogs.push(title), dlg: {open: false}, message() {}, t: s => s, esc: s => s,
    done: () => false, btn: (_, text) => text, sayMeters: String, metersBetween: ([x], [y]) => Math.abs(x-y)*1000,
    fetch: url => {calls.push(url); return new Promise(() => {})}, AbortSignal,
    setTimeout: fn => fn()
  })
  const run = script => vm.runInContext(script, context)
  run(read('apps/walk/nav.mjs').replace(/^import .*$/gm, '') + '\nlocate()')
  const move = (longitude=0, accuracy=10) => run(`moved({coords:{longitude:${longitude}, latitude:0, accuracy:${accuracy}}})`)
  return {run, move, calls, stops, dialogs, pins, boxes}
}

test('el aviso de llegada y la solicitud de ruta usan el punto a pie, sin mover el monumento', async () => {
  const phone = walkingPhone(() => ({point: [1.1,0]}))
  phone.move(1)
  assert.doesNotMatch(phone.boxes.nav.innerHTML, /Has llegado/)
  phone.run('routeOk=true; askRoute()')
  await sleep(0)
  assert.equal(phone.calls.length, 1)
  assert.match(phone.calls[0], /;1\.10000,0\.00000\?/)
  phone.move(1.1)
  assert.match(phone.boxes.nav.innerHTML, /Has llegado/)
  assert.equal(phone.run("place('a').point[0]"), 1)
})

test('editar un paseo invalida también un destino distinto con el mismo identificador', async () => {
  let x=1.1
  const phone=walkingPhone(()=>({point:[x,0]}))
  phone.move(0)
  phone.run('routeOk=true; askRoute()')
  x=1
  phone.run('walkBar(); walkBar()')
  await sleep(0)
  assert.equal(phone.calls.length,2)
  assert.match(phone.calls[1],/;1\.00000,0\.00000\?/)
})

test('parar borra la autorización de rutas aunque se vuelva a activar el GPS', () => {
  const phone = walkingPhone()
  phone.move()
  phone.run('routeOk=true; stopWalking(); locate()')
  phone.move()
  phone.run('routePrompt()')
  assert.deepEqual(phone.dialogs, ['Ruta a pie'])
  assert.equal(phone.calls.length, 0)
})

test('un cambio de parada durante el cálculo pide solo el nuevo destino y descarta el anterior', async () => {
  const phone = walkingPhone()
  phone.move()
  phone.run("routeOk=true; askRoute(); state.selected='b'; walkBar(); walkBar()")
  await sleep(0)
  assert.equal(phone.calls.length, 2)
  assert.match(phone.calls[1], /;2\.00000,0\.00000\?/)
})

test('sin permiso o señal deja de escuchar y borra la posición anterior', () => {
  for (const code of [1,2,3]) {
    const phone = walkingPhone()
    if (code !== 3) phone.move()
    phone.run(`lost({code:${code}})`)
    assert.deepEqual(phone.stops, [1])
    assert.equal(phone.pins.at(-1), null)
    assert.equal(phone.boxes.nav.hidden, true)
    assert.equal(phone.calls.length, 0)
  }
})

test('una posición imprecisa no confirma llegada y un punto lejano no se recentra', () => {
  const phone = walkingPhone()
  phone.move(1, 200)
  assert.doesNotMatch(phone.boxes.nav.innerHTML, /Has llegado/)
  assert.match(phone.boxes.nav.innerHTML, /señal poco precisa/)
  phone.move(30)
  phone.run('locate()')
  assert.equal(phone.pins.at(-1), null)
})

test('un enlace directo muestra el mapa entero y el avance normal centra la lectura', () => {
  const calls = []
  const heading = {
    focus: opts => { if (opts.preventScroll) calls.push('focus') },
    scrollIntoView: () => calls.push('read')
  }
  const ids = ['azoguejo','postigo','mayor']
  const w = {ids,stops:Object.fromEntries(ids.map(id=>[id,{dwellMin:5}]))}
  const context = vm.createContext({
    view:'walk', pub:true, state:start(w), w, watching:1, restoring:true, previous:null,
    reduce, progress, stopWalking(){calls.push('stop');context.watching=null}, persist(){}, render(){}, window:{scrollTo: (x,y) => calls.push([x,y])},
    $: id => id === 'walk' ? {querySelector: () => heading} : null
  })
  const code = read('apps/walk/app.mjs').match(/function action\(type,id,order\)\{[\s\S]*?\n\}/)[0]
  vm.runInContext(read('apps/walk/finish.mjs'),context)
  vm.runInContext(code + "\naction('select','postigo'); restoring=false; action('visit','postigo')", context)
  assert.deepEqual(calls, ['focus',[0,0],'focus','read'])
  assert.equal(context.state.selected,'mayor')
  context.action('visit','mayor')
  assert.equal(context.state.selected,'mayor')
  assert.equal(context.watching,1)
  context.action('finishHere','mayor')
  assert.equal(context.watching,null)
  assert.deepEqual(Array.from(context.state.skipped),['azoguejo'])
  context.action('undo')
  assert.deepEqual(context.state.skipped,[])
  assert.deepEqual(context.state.visited,['postigo','mayor'])
  assert.equal(context.watching,null)
  assert.equal(calls.filter(s=>s==='stop').length,1)
})

test('el plano local de Segovia respeta el consentimiento y vuelve sin red', async () => {
  const events = {}, images = [], copies = [], requested = [], messages = []
  const ui = {caption:{},base:{},credit:{}}
  const map = {setMaxBounds(){}, setView(){}, on(){}, removeLayer(){}, remove(){}, getZoom(){return 15}}
  const layer = () => ({addTo(){return this}, getLayers(){return []}})
  const fake = () => ({
    ...layer(), on(event, fn){this[event]=fn;return this}, off(){},
    getElement(){return this.img}, img:{}, remove(){}
  })
  const sandbox = vm.createContext({
    window:{addEventListener(key,fn){events[key]=fn},removeEventListener(key){delete events[key]}},
    location:{protocol:'https:'}, navigator:{onLine:true,serviceWorker:{
      controller:null, ready:Promise.resolve({active:{postMessage:m=>copies.push(...m.urls)}})
    }}, document:{},
    L:{map:()=>map,latLngBounds:()=>({pad(){},getCenter(){}}),layerGroup:layer,control:{scale:layer},
      imageOverlay(url,bounds,opts){const img={...fake(),url,bounds,opts};images.push(img);return img},
      tileLayer(url){const tiles={...fake(),url};requested.push(tiles);return tiles}},
    $:id=>ui[id], t:s=>s, LANG:'es', pub:true, setTimeout(fn,ms){if(ms===0)fn()}, clearTimeout,
    ResizeObserver:class {observe(){} disconnect(){}},
    data:{meta:{key:'segovia',bbox:[-4.14,40.94,-4.11,40.96]}},
    root:{classList:{add(){},remove(){}},offsetWidth:0}, notify:msg=>messages.push(msg)
  })
  const run = script => vm.runInContext(script,sandbox)
  run(read('packages/maps/geo.mjs').replace(/^export /gm,'')+'\nlet api=pilotMap(root,null,notify)')
  assert.equal(images.length,1)
  const image = images[0]
  assert.equal(image.url,'/img/segovia-centro.svg')
  assert.equal(image.opts.interactive,false)
  const [[south,west],[north,east]] = image.bounds
  const {places} = JSON.parse(read('content/pilots/segovia/es-ES/places.json'))
  for (const {id,point:[lon,lat]} of places) {
    assert.ok(lon>west && lon<east && lat>south && lat<north,id)
  }
  sandbox.navigator.serviceWorker.controller = {}
  image.load() // la descarga empezó antes de que el worker tomara el control
  await sleep(0)
  assert.deepEqual(copies, ['/img/segovia-centro.svg'])
  assert.match(ui.caption.textContent,/Plano/)
  assert.match(ui.credit.innerHTML,/openstreetmap\.org\/copyright/)
  assert.equal(requested.length,0)
  run('api.enableTiles()')
  requested[0].tileload()
  requested[0].load()
  assert.equal(image.img.hidden,true)
  requested[0].loading?.() // zoom sin pérdida de red, fallan todas las teselas nuevas
  requested[0].load()
  assert.equal(image.img.hidden,false)
  assert.equal(run('api.online()'),false)
  run('api.enableTiles()')
  requested[1].loading?.()
  requested[1].tileload()
  requested[1].load()
  assert.equal(image.img.hidden,true)
  events.offline()
  assert.equal(image.img.hidden,false)
  assert.match(messages.at(-1),/plano/i)
  run('api.disableTiles()')
  events.online()
  assert.equal(requested.length,2)
  run("api.dispose(); data.meta.key='madrid'; api=pilotMap(root,null,notify)")
  assert.equal(images.length,1)
  assert.equal(ui.caption.textContent,'Posiciones aproximadas')
  run("api.dispose(); data.meta.key='segovia'; api=pilotMap(root,null,notify)")
  images[1].error()
  assert.equal(ui.caption.textContent,'Posiciones aproximadas')
  assert.equal(requested.length,2)
})

test('la cartografía de Segovia se sirve en origen sin código ni recursos externos', () => {
  const xml = read('public/img/segovia-centro.svg')
  assert.equal(xml,read('apps/site/img/segovia-centro.svg'))
  assert.match(xml,/OpenStreetMap contributors/)
  assert.match(xml,/ODbL/)
  assert.doesNotMatch(xml,/<(?:script|image|foreignObject|style)\b|href=|url\(|\son\w+=/i)
  assert.ok(xml.length < 95000)
  for(const lang of langs) assert.ok(read('public'+homeOf(lang)+'index.html').includes('/img/segovia-centro.svg'))
})

test('desactivar las calles sin cobertura cancela su carga al recuperar conexión', () => {
  const events = {}, calls = []
  const leaflet = {setMaxBounds() {}, setView() {}, on() {}}
  const context = vm.createContext({
    window: {addEventListener: (key, fn) => {events[key] = fn}},
    document: {}, location: {protocol:'https:'}, navigator: {onLine: false},
    L: {map: () => leaflet, latLngBounds: () => ({pad() {}, getCenter() {}}),
      control: {scale: () => ({addTo() {}})}, layerGroup: () => ({addTo() {}}),
      tileLayer: url => {calls.push(url); return {on() {}, addTo() {}}}},
    data: {meta: {bbox: [0,0,1,1]}}, ResizeObserver: class {observe() {}},
    $: () => ({}), t: s => s, clearTimeout, setTimeout() {}, writeStreets() {}, storage: {}
  })
  const choose = read('apps/walk/app.mjs').match(/function chooseStreets\(value\)\{[\s\S]*?\n\}/)[0]
  vm.runInContext(read('packages/maps/geo.mjs').replace(/^export /gm, '') + '\n' + choose +
    "\nlet asked,streets; const map=pilotMap({classList:{add(){}}},null,()=>{}); chooseStreets('si'); chooseStreets('no')", context)
  context.navigator.onLine = true
  events.online()
  assert.equal(calls.length, 0)
  vm.runInContext("chooseStreets('si')", context)
  assert.equal(calls.length, 1)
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
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9236',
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
