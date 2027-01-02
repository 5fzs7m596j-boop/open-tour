import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'

const root = new URL('..', import.meta.url).pathname
const port = 8791
const base = `http://127.0.0.1:${port}`
const admin = 'test-admin-token-32chars!!'
const session = 'test-session-secret-32chars!'

function run(cmd, args, extra = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, ...extra}})
    let out = '', err = ''
    child.stdout.on('data', d => out += d)
    child.stderr.on('data', d => err += d)
    child.on('exit', code => code === 0 ? resolve(out) : reject(new Error(err || out || cmd)))
  })
}

async function waitFor() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base + '/api/v1/cities')
      if (r.ok) return
    } catch {}
    await sleep(500)
  }
  throw new Error('wrangler dev no arrancó')
}

test('public API, auth, personal tours, admin and moderation', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-api-'))
  await run('npx', ['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run('npx', ['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1',
    '--inspector-port', '9231', '--persist-to', state, '--var', 'OT_ADMIN_TOKEN:' + admin,
    '--var', 'OT_SESSION_SECRET:' + session, '--var', 'OT_MODERAR:moderation-key-32chars!!!!'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true
  })
  t.after(() => {
    try { process.kill(-dev.pid, 'SIGTERM') } catch { try { dev.kill('SIGTERM') } catch {} }
    rmSync(state, {recursive:true, force:true, maxRetries:5, retryDelay:200})
  })
  await waitFor()

  const cities = await fetch(base + '/api/v1/cities')
  assert.equal(cities.status, 200)
  assert.equal(cities.headers.get('X-Robots-Tag'), 'noindex')
  const cityBody = await cities.json()
  assert.equal(cityBody.cities.length, 4)
  const etag = cities.headers.get('ETag')
  const again = await fetch(base + '/api/v1/cities', {headers: {'If-None-Match': etag}})
  assert.equal(again.status, 304)

  const segovia = await fetch(base + '/api/v1/cities/segovia?locale=en')
  assert.equal(segovia.status, 200)
  const catalog = await segovia.json()
  assert.equal(catalog.places.length, 8)
  assert.ok(catalog.collections.length >= 3)
  assert.ok(catalog.places[0].stableId.startsWith('segovia:'))
  assert.ok(catalog.contexts.some(s => s.kind === 'legend'))

  const munich = await (await fetch(base + '/api/v1/cities/munich')).json()
  assert.ok(munich.places.some(p => (p.photos || []).length))

  const tour = await fetch(base + '/api/v1/tours/segovia:agua')
  assert.equal(tour.status, 200)

  await t.test('valoración voluntaria sin cuenta, reintentos y resumen privado', async () => {
    const path = base + '/api/v1/feedback'
    const response = {tour: 'segovia:agua', locale: 'es', rating: 'yes', completion: 'all', nonce: crypto.randomUUID()}
    const send = (payload, headers = {}) => fetch(path, {
      method: 'POST', headers: {'Content-Type':'application/json', ...headers}, body: JSON.stringify(payload)
    })
    const summary = headers => fetch(base + '/api/v1/admin/feedback', {headers})
    assert.equal((await send(response)).status, 201)
    assert.equal((await send(response)).status, 200)
    assert.equal((await send({...response, rating:'other'})).status, 400)
    assert.equal((await send({...response, completion:'other'})).status, 400)
    assert.equal((await send({...response, locale:'xx'})).status, 400)
    assert.equal((await send({...response, email:'none'})).status, 400)
    assert.equal((await send({...response, nonce:'abc'})).status, 400)
    assert.equal((await send({...response, tour:'segovia:inventado'})).status, 404)
    assert.equal((await send(response, {'Content-Type':'text/plain'})).status, 415)
    assert.equal((await send(response, {Origin:'https://example.org'})).status, 403)
    assert.equal((await fetch(path)).status, 405)
    assert.equal((await summary({})).status, 401)
    const result = await summary({Authorization:'Bearer ' + admin})
    assert.equal(result.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual((await result.json()).ratings, [{tour:'segovia:agua',locale:'es',completion:'all',yes:1,maybe:0,no:0}])
    // The limit counts requests per fixed ten-minute window. A batch that
    // straddles the boundary may legitimately fit into two separate windows.
    const windowId = () => Math.floor(Date.now() / 600_000)
    const start = windowId()
    const hitLimit = async () => {
      for (let i = 0; i <= 20; i++) {
        const reply = await send(response)
        if (reply.status === 429) return reply
        assert.equal(reply.status, 200, 'a repeated rating must not create another row')
      }
    }
    let limited = await hitLimit()
    if (!limited && windowId() !== start) limited = await hitLimit()
    assert.equal(limited?.status, 429)
    const retry = Number(limited.headers.get('Retry-After'))
    assert.ok(retry > 0 && retry <= 600)
  })

  await t.test('no se puede archivar una parada de un paseo publicado', async () => {
    const r = await fetch(base + '/api/v1/admin/pois/segovia:azoguejo/archive', {
      method:'POST', headers:{Authorization:'Bearer ' + admin}
    })
    assert.equal(r.status,409)
    const city = await (await fetch(base + '/api/v1/cities/segovia')).json()
    assert.ok(city.places.some(p => p.id === 'azoguejo'))
  })

  const email = `viajero-${Date.now()}@example.com`
  const register = await fetch(base + '/api/v1/auth/register', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email, password: 'clave-segura-99'})
  })
  assert.equal(register.status, 201)
  const cookie = register.headers.get('Set-Cookie')
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Lax/)

  const sessionRes = await fetch(base + '/api/v1/auth/session', {headers: {Cookie: cookie.split(';')[0]}})
  const sessionBody = await sessionRes.json()
  assert.equal(sessionBody.user.email, email)

  const saveTour = await fetch(base + '/api/v1/me/tours', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Cookie: cookie.split(';')[0]},
    body: JSON.stringify({cityId: 'segovia', baseTourId: 'segovia:agua', title: 'Mi agua', stops: ['segovia:azoguejo', 'segovia:mayor']})
  })
  assert.equal(saveTour.status, 201)
  const saved = await saveTour.json()
  const readTour = await fetch(base + '/api/v1/me/tours/' + saved.id, {headers: {Cookie: cookie.split(';')[0]}})
  assert.equal(readTour.status, 200)
  assert.equal((await readTour.json()).stops.length, 2)

  const fav = await fetch(base + '/api/v1/me/favorites', {
    method: 'PUT',
    headers: {'Content-Type': 'application/json', Cookie: cookie.split(';')[0]},
    body: JSON.stringify({favorites: ['segovia:azoguejo']})
  })
  assert.equal(fav.status, 200)

  const denied = await fetch(base + '/api/v1/admin/cities')
  assert.equal(denied.status, 401)
  const adminCities = await fetch(base + '/api/v1/admin/cities', {headers: {Authorization: 'Bearer ' + admin}})
  assert.equal(adminCities.status, 200)

  const created = await fetch(base + '/api/v1/admin/stories', {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + admin, 'Content-Type': 'application/json'},
    body: JSON.stringify({cityId: 'segovia', originId: 'nota-admin', title: 'Nota de prueba', short: 'Texto corto de prueba.', long: 'Texto largo de prueba para el panel.', kind: 'observation'})
  })
  assert.equal(created.status, 201)
  const story = await created.json()
  const published = await fetch(base + `/api/v1/admin/stories/${story.id}/publish`, {method: 'POST', headers: {Authorization: 'Bearer ' + admin}})
  assert.equal(published.status, 200)
  const archived = await fetch(base + `/api/v1/admin/stories/${story.id}/archive`, {method: 'POST', headers: {Authorization: 'Bearer ' + admin}})
  assert.equal(archived.status, 200)
  const changes = await fetch(base + '/api/v1/admin/changes', {headers: {Authorization: 'Bearer ' + admin}})
  assert.ok((await changes.json()).changes.length > 0)

  const aporte = await fetch(base + '/api/aportar', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      tipo: 'historia', idioma: 'es', idiomaEscrito: 'español', ciudad: 'segovia', lugar: 'azoguejo',
      titulo: 'Una marca en el suelo', texto: 'Hay una marca pequeña junto a los arcos que conviene mirar.',
      fuente: '', firma: 'Visitante', acepta: true, web: ''
    })
  })
  assert.equal(aporte.status, 201)
  const aporteId = (await aporte.json()).id
  const pending = await fetch(base + '/api/moderar', {headers: {Authorization: 'Bearer ' + admin}})
  assert.equal(pending.status, 200)
  assert.ok((await pending.json()).pendientes.some(x => x.id === aporteId))
  const accept = await fetch(base + '/api/moderar', {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + admin, 'Content-Type': 'application/json'},
    body: JSON.stringify({id: aporteId, accion: 'aceptar', ciudad: 'segovia', lugar: 'azoguejo'})
  })
  assert.equal(accept.status, 200)
  const publicas = await (await fetch(base + '/api/aportes?ciudad=segovia')).json()
  assert.ok(publicas.historias.some(x => x.id === aporteId))

  const moderateNote = (id,extra) => fetch(base+'/api/moderar',{
    method:'POST',headers:{Authorization:'Bearer '+admin,'Content-Type':'application/json'},
    body:JSON.stringify({id,accion:'aceptar',...extra})
  })
  const note = {tipo:'historia',categoria:'consejo',donde:'Segovia, Postigo',idioma:'es',acepta:true,
    titulo:'Las escaleras',texto:'Una observación de prueba desde la portada.',fuente:'https://example.org/'}
  const postNote = data => fetch(base+'/api/aportar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const inbox = async () => (await (await fetch(base+'/api/moderar',{headers:{Authorization:'Bearer '+admin}})).json()).pendientes
  const publishedNotes = async () => (await (await fetch(base+'/api/aportes?ciudad=segovia')).json()).historias
  const entry = await postNote(note)
  assert.equal(entry.status,201)
  const {id:noteId} = await entry.json()
  assert.equal((await inbox()).find(x=>x.id===noteId).categoria,'consejo')
  const location = {ciudad:'segovia',lugar:'postigo'}
  for(const invalid of [{},{...location,lugar:'no-existe'},{...location,cambios:{fuente:'https://:clave@example.org'}},
    {...location,cambios:{texto:'x'}},{accion:'traida'}]){
    assert.equal((await moderateNote(noteId,invalid)).status,400)
    assert.ok(!(await publishedNotes()).some(x=>x.id===noteId))
  }
  const acceptNote = await moderateNote(noteId,{...location,cambios:{titulo:'Escaleras del Postigo',firma:''}})
  assert.equal(acceptNote.status,200)
  const visible = (await publishedNotes()).find(x=>x.id===noteId)
  assert.equal(visible.lugar,'postigo')
  assert.equal(visible.titulo,'Escaleras del Postigo')
  assert.ok(!('donde' in visible))
  assert.equal((await moderateNote(noteId,location)).status,409)
  assert.equal((await moderateNote(noteId,{accion:'retirar'})).status,200)
  assert.ok(!(await publishedNotes()).some(x=>x.id===noteId))
  assert.equal((await moderateNote(noteId,location)).status,409)

  const home = await fetch(base + '/')
  assert.equal(home.status, 200)
  assert.match(await home.text(), /Freeselftour/)
})
