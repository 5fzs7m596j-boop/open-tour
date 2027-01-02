import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import vm from 'node:vm'
import {reduce, progress, start, validateState} from '../packages/core/walk.mjs'
import {photoAt} from '../packages/core/photos.mjs'
import {readStreets, streetsKey, writeStreets} from '../packages/io/prefs.mjs'
import {readWants, releaseWants, syncWants, toggleWantStored, wantSender} from '../packages/io/favorites.mjs'
import {findPlan, keepPlanStored, planSender, planState, planStops, pushPlans, syncPlans} from '../packages/io/plans.mjs'

const root = new URL('..', import.meta.url).pathname
const read = path => readFileSync(join(root, path), 'utf8')
const port = 8794
const base = `http://127.0.0.1:${port}`

function memory() {
  const map = new Map()
  const db = {getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)}
  return () => db
}

// A favourites server in memory, with the same add and remove rules as the Worker.
function fakeServer(...ids) {
  const list = new Set(ids)
  const send = async ({add, remove}) => {
    remove.forEach(id => list.delete(id))
    add.forEach(id => list.add(id))
    return [...list]
  }
  return {list, send}
}

test('la elección de calles se recuerda, también la de no cargarlas', () => {
  const storage = memory()
  assert.equal(readStreets(storage), '', 'sin elección se pregunta')
  writeStreets(storage, 'no')
  assert.equal(readStreets(storage), 'no')
  writeStreets(storage, 'si')
  assert.equal(readStreets(storage), 'si')
  writeStreets(storage, '')
  assert.equal(storage().getItem(streetsKey), null, 'volver a preguntar borra la elección')
  storage().setItem(streetsKey, 'otra cosa')
  assert.equal(readStreets(storage), '')
  const blocked = () => { throw Error('SecurityError') }
  assert.equal(readStreets(blocked), '')
  writeStreets(blocked, 'si')

  const app = read('public/index.html')
  assert.ok(app.includes("!readStreets(storage)&&streetsAllowed(location)){asked=true;$('base').click()}"), 'empezar un paseo respeta la elección')
  assert.ok(app.includes('id="streetsPref"'), 'el menú permite cambiarla')
})

test('el arranque del paseo limita la espera de la sesión sin cambiar de cuenta después', async () => {
  const live = read('apps/walk/live.mjs')
  const script = live.slice(live.indexOf('async function refreshSession'), live.indexOf('function keepOffline'))
  for (const delay of ['headers', 'body', 'withinBudget']) {
    const calls = [], timers = new Map()
    let reply, signal
    const pending = new Promise(resolve => { reply = resolve })
    const ctx = vm.createContext({
      AbortController, window: {}, document: {documentElement: {lang: 'es'}}, account: null,
      contact: {}, setI18n() {}, brandName: () => 'Freeselftour', $: () => null, pub: false,
      setTimeout(fn, ms) { timers.set(fn, ms); return fn },
      clearTimeout(fn) { timers.delete(fn) },
      fetch: async (url, opts) => {
        if (url !== '/api/v1/auth/session') {
          return Response.json(url.endsWith('/config')?{languages:[]}:url.includes('/i18n')?
            {locale:'es',strings:{}}:{cities:[{id:'segovia',name:'Segovia'}]})
        }
        signal = opts.signal
        // Even a transport that ignores abort must not overwrite a later login.
        if (delay === 'headers') await pending
        return {json: async () => { await pending; return {user: {id: 'ana'}} }}
      },
      syncAccount: async () => { if (ctx.account) calls.push('sync ' + ctx.account) },
      openAddress: () => calls.push('open ' + ctx.account)
    })
    vm.runInContext(script, ctx)
    const boot = ctx.bootLive()
    await new Promise(setImmediate)
    assert.deepEqual(calls, [], 'la consulta de sesión tiene margen para responder')
    if (delay === 'withinBudget') reply()
    else for (const [fn, ms] of timers) if (ms <= 4000) fn()
    await new Promise(setImmediate)
    if (delay === 'withinBudget') {
      assert.deepEqual(calls, ['sync ana', 'open ana'])
    } else {
      assert.deepEqual(calls, ['open null'], delay)
      assert.ok(signal.aborted)
      ctx.fetch = async () => ({json: async () => ({user: {id: 'leo'}})})
      await ctx.refreshSession()
      reply()
      await new Promise(setImmediate)
      assert.equal(ctx.account, 'leo')
      assert.equal(ctx.window.OT_USER.id, 'leo')
      assert.deepEqual(calls, ['open null'])
    }
    await boot
  }
})

test('los favoritos se fusionan una vez y después viajan solo los cambios', async () => {
  const server = fakeServer('segovia:mayor')
  const phone = memory(), laptop = memory()
  toggleWantStored(phone, 'segovia:azoguejo')
  assert.ok(await syncWants(phone, 'ana', server.send))
  assert.deepEqual(readWants(phone).sort(), ['segovia:azoguejo', 'segovia:mayor'])
  await syncWants(laptop, 'ana', server.send)

  toggleWantStored(laptop, 'segovia:azoguejo')
  await syncWants(laptop, 'ana', server.send)
  await syncWants(phone, 'ana', server.send)
  assert.deepEqual(readWants(phone), ['segovia:mayor'], 'lo quitado en otro dispositivo no vuelve')

  toggleWantStored(phone, 'munich:hofgarten')
  assert.equal(await syncWants(phone, 'ana', async () => { throw Error('sin red') }), false)
  assert.ok(readWants(phone).includes('munich:hofgarten'), 'sin conexión se conserva aquí')
  await syncWants(phone, 'ana', server.send)
  assert.ok(server.list.has('munich:hofgarten'), 'y sube al volver la conexión')

  await syncWants(phone, 'ana', async changes => {
    toggleWantStored(phone, 'munich:residenz')
    return server.send(changes)
  })
  assert.ok(readWants(phone).includes('munich:residenz'), 'un cambio durante la petición no se pierde')
  await syncWants(phone, 'ana', server.send)
  assert.ok(server.list.has('munich:residenz'))
})

test('en un navegador compartido la lista de una cuenta no pasa a la siguiente', async () => {
  const device = memory(), ana = fakeServer('segovia:mayor'), leo = fakeServer('segovia:alcazar')
  await syncWants(device, 'ana', ana.send)
  releaseWants(device, 'ana')
  toggleWantStored(device, 'munich:residenz')
  await syncWants(device, 'leo', leo.send)
  assert.deepEqual([...leo.list].sort(), ['munich:residenz', 'segovia:alcazar'])
  assert.deepEqual(readWants(device).sort(), ['munich:residenz', 'segovia:alcazar'])
})

test('al salir sin conexión, lo que no subió se guarda para su cuenta', async () => {
  const device = memory(), ana = fakeServer('segovia:mayor'), leo = fakeServer('segovia:alcazar')
  await syncWants(device, 'ana', ana.send)
  toggleWantStored(device, 'munich:hofgarten')
  toggleWantStored(device, 'segovia:mayor')
  releaseWants(device, 'ana')
  await syncWants(device, 'leo', leo.send)
  assert.deepEqual([...leo.list], ['segovia:alcazar'])
  releaseWants(device, 'leo')
  await syncWants(device, 'ana', ana.send)
  assert.deepEqual([...ana.list], ['munich:hofgarten'])
  assert.deepEqual(readWants(device), ['munich:hofgarten'])
})

test('un plan es la lista de paradas, y un paseo sin tocar no crea ninguno', () => {
  const state = {order: ['a', 'b', 'c'], selected: 'b', visited: ['a'], skipped: ['c']}
  const stops = planStops('segovia', state)
  assert.deepEqual(stops.map(s => [s.poiId, s.state]), [['segovia:a', 'visited'], ['segovia:b', 'pending'], ['segovia:c', 'skipped']])
  assert.deepEqual(planState(stops), state)
  const storage = memory()
  const plan = {user: 'ana', cityId: 'segovia', baseTourId: 'segovia:agua', locale: 'es-ES', title: 'Agua', stops}
  assert.equal(keepPlanStored(storage, plan, stops, 1), false)
  assert.equal(findPlan(storage, 'ana', 'segovia', 'segovia:agua'), null)
  assert.equal(keepPlanStored(storage, plan, [], 2), true)
  assert.equal(keepPlanStored(storage, plan, [], 3), false, 'sin cambios no hay nada que enviar')
  assert.equal(findPlan(storage, 'leo', 'segovia', 'segovia:agua'), null)
})

// Just enough page to run the account script, starting from the ids and hidden flags of its HTML.
function accountPage({inviteOnly, user, places = [], storage = memory()}) {
  const html = read('public/cuenta/index.html')
  const nodes = {}
  const node = () => ({
    children: [], textContent: '', value: '', hidden: false, disabled: false,
    append(...more) { this.children.push(...more) },
    replaceChildren(...more) { this.children = more }
  })
  for (const [tag, id] of html.matchAll(/<\w+[^>]*?\sid="([^"]+)"[^>]*>/g)) nodes[id] = Object.assign(node(), {hidden: /\shidden[\s>]/.test(tag)})
  const calls = []
  let session = user
  const reply = (body, status = 200) => ({ok: status < 400, status, headers: {get: () => null}, json: async () => body})
  vm.runInNewContext(read('public/cuenta/app.js'), {
    document: {getElementById: id => nodes[id], createElement: node},
    localStorage: storage(),
    fetch: async (url, opt = {}) => {
      calls.push([opt.method || 'GET', url, opt.body && JSON.parse(opt.body)])
      if (url === '/api/v1/config') return reply({inviteOnly})
      if (url === '/api/v1/auth/session') return reply({user: session})
      if (url === '/api/v1/auth/login') { session = {id: 'u1', email: 'ana@example.com'}; return reply({user: session}) }
      if (url === '/api/v1/auth/logout') { session = null; return reply({ok: true}) }
      return reply({favorites: places.map(p => p.id), places})
    }
  })
  return {nodes, calls, html, settle: () => sleep(10)}
}

test('/cuenta/ sin sesión: formulario, sin «Salir» y sin invitación si no hace falta', async () => {
  const page = accountPage({inviteOnly: false, user: null})
  await page.settle()
  const {nodes} = page
  assert.equal(nodes.inviteBox.hidden, true)
  assert.equal(nodes.signed.hidden, true, '«Salir» va dentro de la zona con sesión')
  assert.equal(nodes.access.hidden, false)
  assert.equal(nodes.state.textContent, 'No has iniciado sesión.')
  assert.match(page.html, /<section id="signed" hidden>\s*<button[^>]*id="logout"/)
  assert.match(page.html, /<a href="\/">← Volver a la guía<\/a>/)
  assert.match(page.html, /Mínimo 10 caracteres/)
  assert.match(read('public/cuenta/style.css'), /\[hidden\]\{display:none!important\}/)

  nodes.email.value = 'ana@example.com'
  nodes.pass.value = 'corta'
  await nodes.register.onclick()
  assert.equal(nodes.status.textContent, 'La contraseña necesita al menos 10 caracteres.')
  assert.ok(!page.calls.some(([method]) => method === 'POST'), 'no se envía')

  const invited = accountPage({inviteOnly: true, user: null})
  await invited.settle()
  assert.equal(invited.nodes.inviteBox.hidden, false)
})

test('/cuenta/ con sesión: correo, favoritos con enlace, fusión con los de este navegador y salida', async () => {
  const storage = memory()
  toggleWantStored(storage, 'munich:hofgarten')
  const places = [{id: 'munich:hofgarten', name: 'Hofgarten', city: 'Múnich', path: '/munich/hofgarten/'}]
  const page = accountPage({inviteOnly: false, user: null, places, storage})
  await page.settle()
  const {nodes, calls} = page
  nodes.email.value = 'ana@example.com'
  nodes.pass.value = 'clave-segura-99'
  await nodes.access.onsubmit({preventDefault() {}})
  assert.equal(nodes.signed.hidden, false)
  assert.equal(nodes.access.hidden, true)
  assert.equal(nodes.state.textContent, 'Sesión iniciada como ana@example.com')
  assert.equal(nodes.noFavorites.hidden, true)
  const [link, city] = nodes.favorites.children[0].children
  assert.deepEqual([link.href, link.textContent, city.textContent], ['/munich/hofgarten/', 'Hofgarten', 'Múnich'])
  assert.deepEqual(JSON.parse(JSON.stringify(calls.find(c => c[0] === 'POST' && c[1] === '/api/v1/me/favorites')[2])), {add: ['munich:hofgarten'], remove: []})

  await nodes.logout.onclick()
  assert.equal(nodes.signed.hidden, true)
  assert.equal(nodes.access.hidden, false)
})

test('las fotos de Commons se piden a 500 y 960 px', () => {
  const old = "https://commons.wikimedia.org/wiki/Special:FilePath/St%20Peter's.jpg?width=1200"
  assert.equal(photoAt(old, 500), "https://commons.wikimedia.org/wiki/Special:FilePath/St%20Peter's.jpg?width=500")
  assert.equal(photoAt('https://example.com/foto.jpg?width=1200', 500), 'https://example.com/foto.jpg?width=1200')
  const seed = read('seed/seed.sql')
  assert.equal(seed.match(/Special:FilePath\/[^']*(?:''[^']*)*\?width=960'/g).length, 20)
  assert.doesNotMatch(seed, /width=1200/)
})

test('la migración de fotos solo cambia la URL y se puede repetir', () => {
  const db = join(mkdtempSync(join(tmpdir(), 'ot-photos-')), 'old.sqlite')
  const sql = input => execFileSync('sqlite3', ['-bail', '-json', db], {input, encoding: 'utf8'})
  const files = readdirSync(join(root, 'migrations')).sort()
  const migrate = names => sql(names.map(f => read('migrations/' + f)).join('\n'))
  migrate(files)
  sql(read('seed/seed.sql').replaceAll('?width=960', '?width=1200') + "\nUPDATE cities SET updated_at = '2020-01-01T00:00:00Z';")
  const state = () => ({
    photos: JSON.parse(sql('SELECT id, file_url, title, caption, author, license, license_url, source_url FROM photos ORDER BY id')),
    cities: JSON.parse(sql('SELECT id, revision, updated_at FROM cities ORDER BY id'))
  })
  const before = state()
  const photoMigration = files.filter(f => f.includes('photos'))
  migrate(photoMigration)
  const after = state()
  assert.equal(after.photos.length, 20)
  assert.deepEqual(after.photos, before.photos.map(p => ({...p, file_url: p.file_url.replace('width=1200', 'width=960')})))
  for (const [i, city] of after.cities.entries()) {
    assert.equal(city.revision, before.cities[i].revision)
    assert.equal(city.updated_at !== before.cities[i].updated_at, city.id === 'munich', city.id)
  }
  migrate(photoMigration)
  assert.deepEqual(state(), after)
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

test('cuentas, planes, fuentes y fotos en el Worker', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-ux-'))
  await run(['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--command',
    `INSERT INTO sources (id,city_id,origin_id,title,url) VALUES ('munich:mala','munich','mala','Fuente sin enlace','javascript:alert(1)');
     INSERT INTO story_sources (story_id,source_id) SELECT story_id, 'munich:mala' FROM story_pois WHERE poi_id = 'munich:marienplatz'`])
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9234',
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

  const post = (path, body, cookie) => fetch(base + path, {method: 'POST', headers: {'Content-Type': 'application/json', ...(cookie ? {Cookie: cookie} : {})}, body: JSON.stringify(body)})
  const account = async email => {
    const res = await post('/api/v1/auth/register', {email, password: 'clave-segura-99'})
    assert.equal(res.status, 201)
    const cookie = res.headers.get('Set-Cookie').split(';')[0]
    const request = (path, init = {}) => fetch(base + path, {...init, headers: {...init.headers, Cookie: cookie}})
    return {cookie, request, id: (await res.json()).user.id}
  }
  const ana = await account('ana@example.com')

  await t.test('favoritos: GET, POST y PUT con sesión, entre dos dispositivos', async () => {
    assert.equal((await fetch(base + '/api/v1/me/favorites')).status, 401)
    assert.equal((await post('/api/v1/me/favorites', {add: ['segovia:mayor']})).status, 401)
    const send = wantSender(ana.request)
    const phone = memory(), laptop = memory()
    toggleWantStored(phone, 'munich:marienplatz')
    toggleWantStored(phone, 'segovia:ya-no-existe')
    assert.ok(await syncWants(phone, ana.id, send))
    assert.deepEqual(readWants(phone), ['munich:marienplatz'])
    toggleWantStored(laptop, 'segovia:azoguejo')
    await syncWants(laptop, ana.id, send)
    assert.deepEqual(readWants(laptop).sort(), ['munich:marienplatz', 'segovia:azoguejo'])

    const res = await ana.request('/api/v1/me/favorites')
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    const {places} = await res.json()
    assert.deepEqual(places.map(p => p.path).sort(), ['/munich/marienplatz/', '/segovia/plaza-del-azoguejo/'])
    for (const place of places) assert.equal((await fetch(base + place.path)).status, 200, place.path)

    const put = await ana.request('/api/v1/me/favorites', {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({favorites: ['segovia:mayor', 'x:nada']})})
    assert.equal(put.status, 200)
    assert.deepEqual((await put.json()).favorites, ['segovia:mayor'])
  })

  await t.test('planes: se crean, se leen en otro dispositivo, se editan y no se pisan', async () => {
    assert.equal((await fetch(base + '/api/v1/me/tours')).status, 401)
    const send = planSender(ana.request)
    const phone = memory(), laptop = memory()
    const plan = stops => ({user: ana.id, cityId: 'segovia', baseTourId: 'segovia:agua', locale: 'es-ES', title: 'Mi agua', stops})
    const stop = (id, mark = 'pending') => ({poiId: 'segovia:' + id, state: mark})
    const onServer = async () => (await (await ana.request('/api/v1/me/tours')).json()).tours
    const mine = storage => findPlan(storage, ana.id, 'segovia', 'segovia:agua')

    keepPlanStored(phone, plan([stop('mayor'), stop('azoguejo', 'visited')]), [], Date.now())
    assert.ok(await pushPlans(phone, ana.id, send))
    assert.equal(mine(phone).dirty, false)
    assert.deepEqual((await onServer())[0].stops.map(s => [s.poi_id, s.state]), [['segovia:mayor', 'pending'], ['segovia:azoguejo', 'visited']])

    await syncPlans(laptop, ana.id, send)
    assert.deepEqual(mine(laptop).stops, mine(phone).stops)
    keepPlanStored(laptop, plan([stop('azoguejo', 'visited')]), [], Date.now())
    await pushPlans(laptop, ana.id, send)
    await syncPlans(phone, ana.id, send)
    assert.deepEqual(mine(phone).stops, [stop('azoguejo', 'visited')])
    assert.equal((await onServer())[0].version, 2)

    keepPlanStored(phone, plan([stop('mayor')]), [], Date.now())
    await pushPlans(phone, ana.id, async () => { throw Error('sin red') })
    assert.equal(mine(phone).dirty, true, 'sin conexión queda guardado aquí')
    const stale = await post('/api/v1/me/tours', {cityId: 'segovia', baseTourId: 'segovia:agua', version: 1, stops: ['segovia:mayor']}, ana.cookie)
    assert.equal(stale.status, 412)
    const expired = planSender((path, init) => fetch(base + path, init))
    await pushPlans(phone, ana.id, expired)
    assert.equal(mine(phone).dirty, true, 'una sesión caducada tampoco lo pierde')
    await syncPlans(phone, ana.id, send)
    assert.equal(mine(phone).dirty, false)
    assert.deepEqual((await onServer())[0].stops.map(s => s.poi_id), ['segovia:mayor'])

    for (const body of [{cityId: 'segovia', stops: ['munich:marienplatz']}, {cityId: 'segovia', baseTourId: 'segovia:no', stops: ['segovia:mayor']}]) {
      assert.equal((await post('/api/v1/me/tours', body, ana.cookie)).status, 400)
    }
    const leo = await account('leo@example.com')
    assert.deepEqual((await (await leo.request('/api/v1/me/tours')).json()).tours, [])
  })

  await t.test('cada relato de una página de lugar lleva sus fuentes', async () => {
    const unescape = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    for (const [city, id, path, heading] of [
      ['munich', 'marienplatz', '/munich/marienplatz/', 'Fuentes'],
      ['segovia', 'azoguejo', '/segovia/plaza-del-azoguejo/', 'Fuentes'],
      ['segovia', 'azoguejo', '/de/segovia/azoguejo/', 'Quellen']
    ]) {
      const catalog = await (await fetch(`${base}/api/v1/cities/${city}`)).json()
      const stories = catalog.contexts.filter(s => s.placeIds.includes(id))
      const body = await (await fetch(base + path)).text()
      const articles = body.match(/<article>[\s\S]*?<\/article>/g)
      assert.equal(articles.length, stories.length, path)
      for (const [i, story] of stories.entries()) {
        assert.ok(articles[i].includes(`<h3>${heading}</h3>`), path)
        const links = [...articles[i].matchAll(/<a href="([^"]+)" rel="noopener noreferrer">([^<]+)<\/a>/g)].map(m => unescape(m[1]))
        const wanted = story.sourceIds.map(k => catalog.sources.find(s => s.id === k).url).filter(u => /^https?:/.test(u))
        assert.ok(wanted.length > 0, story.id)
        assert.deepEqual(links, wanted.map(u => new URL(u).href), path)
      }
      assert.doesNotMatch(body, /javascript:/i, path)
      if (city === 'munich') assert.match(body, /<li>Fuente sin enlace<\/li>/)
    }
  })

  await t.test('las fotos llevan una versión para móvil, texto alternativo y crédito', async () => {
    const body = await (await fetch(base + '/munich/marienplatz/')).text()
    const figures = body.match(/<figure>[\s\S]*?<\/figure>/g)
    assert.equal(figures.length, 3)
    for (const figure of figures) {
      assert.match(figure, /<source media="\(max-width: 600px\)" srcset="https:\/\/commons\.wikimedia\.org\/[^"]+\?width=500">/)
      assert.match(figure, /<img src="[^"]+\?width=960" alt="[^"]+" loading="lazy" decoding="async">/)
      assert.match(figure, /<figcaption>[^<]+ · [^<]+ · (CC|Public)[^<]*<\/figcaption>/)
    }
  })
})

test('la vista previa no marca visitas ni da la vuelta al paseo sin avisar', () => {
  const script = read('apps/walk/app.mjs')
  const controls = script.slice(script.indexOf('function walkControls('), script.indexOf('function render('))
  const ctx = vm.createContext({LANG:'es', t:key=>key, nameOf:id=>id, btn:(op,label,id)=>({op,label,id})})
  vm.runInContext(controls,ctx)
  const order = ['azoguejo','postigo','mayor']
  const first = ctx.walkControls(order,'azoguejo','postigo',true)
  assert.equal(first.visit.op,'visit')
  assert.match(first.visit.label,/Marcar visita y avanzar/)
  assert.equal(first.preview.op,'select')
  assert.equal(first.preview.id,'postigo')
  assert.match(first.preview.label,/sin marcar/)
  assert.equal(ctx.walkControls(order,'mayor','azoguejo',true).preview.op,'list')
  assert.equal(ctx.walkControls(order,'mayor',undefined,true).preview,'')
  assert.equal(ctx.walkControls(order,'mayor',undefined,false).visit.op,'restore')
  assert.match(ctx.walkControls(order,'mayor','azoguejo',false).preview.label,/pendientes/)
  for(const lang of ['en','de','fr','it','pt']){
    ctx.LANG=lang
    const {visit,preview,empty} = ctx.walkControls(order,'azoguejo','postigo',true)
    assert.notEqual(visit.label,first.visit.label)
    assert.notEqual(preview.label,first.preview.label)
    assert.notEqual(empty,first.empty)
  }
})

test('empezar a mitad de camino permite terminar en destino o volver a las pendientes', () => {
  const order = ['azoguejo','postigo','picos','san-martin','corpus','mayor','catedral','alcazar']
  const w = {ids:order, stops:Object.fromEntries(order.map(id=>[id,{dwellMin:5}]))}
  const ctx = vm.createContext({reduce,progress})
  vm.runInContext(read('apps/walk/finish.mjs'),ctx)
  let state = reduce(w,start(w),{type:'select',id:'picos'})
  const step = (type,id=state.selected)=>ctx.walkStep(w,state,{type,id})
  for(const id of order.slice(2)){
    assert.equal(state.selected,id)
    state = step('visit')
  }
  assert.equal(state.selected,'alcazar')
  assert.deepEqual(state.visited,order.slice(2))
  assert.deepEqual(state.skipped,[])
  const pending = progress(w,state).pending
  assert.deepEqual(pending,['azoguejo','postigo'])
  assert.ok(ctx.hasEarlierStops(state,pending))
  const finished = step('finishHere')
  assert.equal(finished.selected,'alcazar')
  assert.deepEqual(finished.visited,state.visited)
  assert.deepEqual(Array.from(finished.skipped),pending)
  assert.ok(validateState(w,finished))
  assert.deepEqual(progress(w,finished).pending,[])
  assert.deepEqual(state.skipped,[]) // Deshacer usa la instantánea anterior.
  assert.equal(step('finishHere','picos'),state)
  state = step('select','postigo')
  assert.equal(step('finishHere'),state)
  state = step('skip')
  assert.equal(state.selected,'postigo')
  const done = step('finishHere')
  assert.deepEqual(Array.from(done.skipped),['postigo','azoguejo'])
  assert.deepEqual(done.visited,order.slice(2))
})

test('la vista previa, las visitas completas y los planes a medida respetan su orden', () => {
  const ids = ['a','b','c','d'], w = {ids,preset:ids,stops:Object.fromEntries(ids.map(id=>[id,{dwellMin:2}]))}
  const ctx = vm.createContext({reduce,progress})
  vm.runInContext(read('apps/walk/finish.mjs'),ctx)
  let s = start(w)
  const step = (type,id=s.selected)=>ctx.walkStep(w,s,{type,id})
  assert.equal(step('finishHere'),s)
  s = step('select','d')
  assert.equal(step('finishHere'),s)
  assert.deepEqual(s.visited,[])
  s = step('select','a')
  for(const id of ids){
    assert.equal(s.selected,id)
    s = step('visit')
  }
  assert.deepEqual(s.visited,ids)
  assert.deepEqual(s.skipped,[])
  assert.equal(step('finishHere'),s)
  s = {...start(w),order:['c','b','a'],visited:['d'],selected:'b'}
  s = step('visit')
  assert.equal(s.selected,'a')
  assert.equal(step('finishHere'),s)
  s = step('skip')
  assert.ok(ctx.hasEarlierStops(s,progress(w,s).pending))
  s = step('finishHere')
  assert.deepEqual(Array.from(s.skipped),['a','c'])
  assert.deepEqual(s.visited,['d','b'])
  assert.ok(validateState(w,s))
})

test('al terminar, una valoración opcional por paseo sin enviar visitas ni cuenta', async () => {
  const script = read('apps/walk/finish.mjs')
  const store = memory()()
  const box = {innerHTML:'',set textContent(text){this.innerHTML=text}}, calls = []
  const ctx = vm.createContext({
    crypto, sessionStorage:store, AbortSignal, LANG:'es', $:()=>box,
    btn:(op,label,id)=>op+' '+label+' '+id, t:x=>x,
    w:{route:{id:'agua'}}, data:{meta:{key:'segovia'}},
    state:{order:['uno','dos'],visited:['uno'],skipped:['dos']},
    fetch:async (url,opt)=>{
      calls.push({url,opt})
      if (calls.length===1) throw Error('offline')
      return {ok:true,json:async()=>({ok:true})}
    }
  })
  vm.runInContext(script,ctx)
  assert.match(ctx.ratingBox(),/¿Harías otro paseo así\?/)
  assert.equal(calls.length,0)
  await ctx.rateWalk('yes')
  assert.match(box.innerHTML,/No se pudo enviar/)
  await ctx.rateWalk('yes')
  assert.match(box.innerHTML,/Gracias/)
  assert.equal(calls[0].opt.body,calls[1].opt.body)
  const sent = JSON.parse(calls[1].opt.body)
  assert.deepEqual(sent,{nonce:sent.nonce,tour:'segovia:agua',locale:'es',rating:'yes',completion:'some'})
  assert.equal(calls[1].opt.credentials,'omit')
  const reloaded=vm.createContext({...ctx})
  vm.runInContext(script,reloaded)
  assert.doesNotMatch(reloaded.ratingBox(),/¿Harías/)
  ctx.w.route.id='otra'
  ctx.state.visited=[]
  assert.equal(ctx.ratingBox(),'')
  ctx.state.visited=['uno','dos']
  assert.match(ctx.ratingBox(),/¿Harías/)
  for(const lang of ['en','de','fr','it','pt']){
    ctx.LANG=lang
    assert.doesNotMatch(ctx.ratingBox(),/¿Harías|Quizá/)
  }
})

// Exercise the public bootstrap before a dictionary, a city or a service worker is available.
function firstVisit(respond) {
  const script=read('apps/walk/live.mjs')
  const timers=new Map(), opened=[]
  const nodes={home:{lastChild:{},setAttribute(){}},startPage:{},bootPending:{innerHTML:'pending'},
    bootError:{innerHTML:'error'},retryGuide:{isConnected:true},langBox:{}}
  const location={hash:'#/segovia/agua/postigo',search:'?via=postigo'}
  const ctx=vm.createContext({
    AbortController,location,document:{documentElement:{lang:'fr'}},window:{},pub:true,account:null,contact:{},
    $:id=>nodes[id],brandName:()=> 'Freeselftour',setI18n(){},languageMenu(){return ''},bindLanguage(){},
    showWaterClues(){nodes.startPage.innerHTML+=' clues'},syncAccount:async()=>{},
    openAddress:()=>opened.push(location.hash),keepOffline(){},
    setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)},
    fetch:(path,opts)=>respond(path,opts)
  })
  const before=script.slice(script.indexOf('async function refreshSession'),script.indexOf('function keepOffline'))
  vm.runInContext(before,ctx)
  return {ctx,nodes,opened,location,timers}
}
function guideReply(path) {
  const data={
    '/api/v1/config':{languages:[]}, '/api/v1/i18n?locale=fr':{locale:'fr',strings:{}},
    '/api/v1/cities?locale=fr':{cities:[{id:'segovia',name:'Ségovie'}]}, '/api/v1/auth/session':{user:null}
  }
  return Response.json(data[path])
}

test('la primera apertura permite reintentar un error del servidor sin salir de la parada', async()=>{
  for (const broken of ['/api/v1/config','/api/v1/i18n?locale=fr','/api/v1/cities?locale=fr']){
    for(const bad of [Response.json({error:'temporal'},{status:503}),Response.json({}),new Response('<html>')]){
      let brokenFirst=true
      const {ctx,nodes,opened,location}=firstVisit(async path=>path===broken&&brokenFirst?bad:guideReply(path))
      await ctx.startGuide()
      assert.deepEqual(opened,[])
      assert.equal(nodes.startPage.innerHTML,'error clues')
      assert.equal(nodes.home.disabled,true)
      brokenFirst=false
      await nodes.retryGuide.onclick()
      assert.deepEqual(opened,['#/segovia/agua/postigo'])
      assert.equal(nodes.home.disabled,false)
      assert.equal(location.search,'?via=postigo')
    }
  }
})

test('la espera inicial cubre cabeceras y cuerpo y descarta respuestas tardías tras reintentar',async()=>{
  for(const phase of ['headers','body']){
    let release,signal
    const blocked=new Promise(done=>{release=done})
    const {ctx,nodes,opened,timers}=firstVisit(async (path,opts)=>{
      if(signal||path!=='/api/v1/cities?locale=fr')return guideReply(path)
      signal=opts.signal
      if(phase==='headers')await blocked
      return {ok:true,json:async()=>{await blocked;return {cities:[{id:'madrid',name:'Madrid'}]}}}
    })
    const first=ctx.startGuide()
    await sleep(0)
    assert.equal(nodes.startPage.innerHTML,'pending')
    const deadline=[...timers].find(([,ms])=>ms>4000&&ms<=15000)
    assert.ok(deadline)
    deadline[0]()
    await first
    assert.equal(signal.aborted,true)
    assert.deepEqual(opened,[])
    assert.equal(nodes.startPage.innerHTML,'error clues')
    await nodes.retryGuide.onclick()
    release()
    await sleep(0)
    assert.deepEqual(opened,['#/segovia/agua/postigo'])
    assert.equal(ctx.atlas[0].meta.key,'segovia')
  }
})

test('las tres pistas del agua y sus fuentes se pueden leer aunque falle la primera consulta',()=>{
  const entry=read('apps/walk/entry.mjs')
  for(const dir of ['','en/','fr/','de/','it/','pt/']){
    const page=read(dir+'index.html'), app=read('public/'+dir+'index.html')
    const template=app.match(/<template id="waterClues">([\s\S]*?)<\/template>/)?.[1]
    assert.ok(template,dir||'es')
    assert.doesNotMatch(template,/<(?:img|iframe|script|form|button)\b|\s(?:on\w+|src)=|workers\.dev/)
    assert.equal((template.match(/<details>/g)||[]).length,3)
    for(const [,part] of page.matchAll(/<h3 id="(?:azoguejo|postigo|mayor)">[^<]+<\/h3>\s*<details>([\s\S]*?)<\/details>/g)){
      for(const [,text] of part.matchAll(/<(?:summary|p)>([^<]+)<\//g))assert.ok(template.includes(text))
      assert.ok(template.includes(part.match(/href="[^"]+"/)[0]))
    }
    const ctx=vm.createContext({pub:true,location:{},$:id=>id==='waterClues'?{innerHTML:template}:ctx.startPage})
    vm.runInContext(entry.slice(entry.indexOf('let wanted='),entry.indexOf('function homePage(')),ctx)
    for(const hash of ['#/segovia/agua','#/segovia/agua/postigo','#/segovia/agua/mayor','#/segovia/huellas','#/madrid/agua','#/segovia/agua-falso','','#/segovia/agua/<img>']){
      ctx.startPage={innerHTML:'',insertAdjacentHTML(pos,html){this.innerHTML+=html},
        querySelector(selector){return {setAttribute:(key,value)=>{ctx.current=[selector,key,value]}}}}
      ctx.current=null
      ctx.location.hash=hash
      ctx.showWaterClues()
      const show=['#/segovia/agua','#/segovia/agua/postigo','#/segovia/agua/mayor'].includes(hash)
      assert.equal(!!ctx.startPage.innerHTML,show,hash)
      if(show&&hash!=='#/segovia/agua')assert.deepEqual(ctx.current,['[data-stop="'+hash.split('/').pop()+'"]','aria-current','step'])
      else assert.equal(ctx.current,null)
    }
  }
})
