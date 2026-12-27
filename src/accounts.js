import {siteConfig} from './config.js'
import {createSession, currentUser, destroySession, hashPassword, normalizeEmail, sealContact, sessionSecret, validEmail, validPassword, verifyPassword} from './auth.js'
import {fail, hmacHex, json, nowIso, readJson, sha256Hex} from './http.js'
import {countAttempt} from './limits.js'
import {placePath} from './seo.js'

const clientIp = request => request.headers.get('CF-Connecting-IP') || ''

function tooMany(retryAfter) {
  return json({error: 'Demasiados intentos. Prueba más tarde.'}, 429, {'Cache-Control': 'no-store', 'Retry-After': String(retryAfter)})
}

function publicUser(u) {
  return u ? {id: u.id, email: u.email, displayName: u.display_name, role: u.role} : null
}

export async function handleAccounts(env, request, path) {
  const cfg = siteConfig(env)
  if (path === '/api/v1/auth/session' && request.method === 'GET') {
    return json({user: publicUser(await currentUser(env, request)), inviteOnly: cfg.inviteOnly}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/auth/logout' && request.method === 'POST') {
    const cookie = await destroySession(env, request)
    return json({ok: true}, 200, {'Cache-Control': 'no-store', 'Set-Cookie': cookie})
  }
  if (path === '/api/v1/auth/register' && request.method === 'POST') {
    const wait = await countAttempt(env, sessionSecret(env), 60, [[`register:${clientIp(request)}`, 10]])
    if (wait) return tooMany(wait)
    const body = await readJson(request)
    const email = normalizeEmail(body.email)
    if (!validEmail(email) || !validPassword(body.password)) return fail('Correo o contraseña no válidos')
    if (cfg.inviteOnly) {
      const code = String(body.invite || '').trim()
      if (!code) return fail('Hace falta una invitación', 403)
      const digest = await sha256Hex(code)
      const invite = await env.DB.prepare(`SELECT * FROM invites WHERE secret_digest = ? AND status = 'issued'`).bind(digest).first()
      if (!invite || (invite.expires_at && invite.expires_at <= nowIso())) return fail('Invitación no válida', 403)
      const user = await insertUser(env, email, body.password, body.displayName, invite.id)
      if (user.error) return fail(user.error, user.status)
      await env.DB.prepare(`UPDATE invites SET status = 'redeemed', redeemed_by_user_id = ?, redeemed_at = ? WHERE id = ?`)
        .bind(user.id, nowIso(), invite.id).run()
      const cookie = await createSession(env, user.id, request)
      return json({user: publicUser(user)}, 201, {'Cache-Control': 'no-store', 'Set-Cookie': cookie})
    }
    const user = await insertUser(env, email, body.password, body.displayName, null)
    if (user.error) return fail(user.error, user.status)
    const cookie = await createSession(env, user.id, request)
    return json({user: publicUser(user)}, 201, {'Cache-Control': 'no-store', 'Set-Cookie': cookie})
  }
  if (path === '/api/v1/auth/login' && request.method === 'POST') {
    const secret = sessionSecret(env)
    const body = await readJson(request)
    const email = normalizeEmail(body.email)
    const ip = clientIp(request)
    const wait = await countAttempt(env, secret, 15, [[`login:${ip}`, 30], [`login:${ip}:${email}`, 10], [`login-email:${email}`, 50]])
    if (wait) return tooMany(wait)
    const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first()
    if (!user || user.status !== 'active' || !await verifyPassword(String(body.password || ''), user.password_hash)) {
      return fail('Correo o contraseña incorrectos', 401)
    }
    const cookie = await createSession(env, user.id, request)
    return json({user: publicUser(user)}, 200, {'Cache-Control': 'no-store', 'Set-Cookie': cookie})
  }
  if (path === '/api/v1/beta/waitlist' && request.method === 'POST') {
    const body = await readJson(request)
    const email = normalizeEmail(body.email)
    if (!validEmail(email) || body.consent !== true) return fail('Falta el correo o el consentimiento')
    const hash = await hmacHex(sessionSecret(env), email)
    // Same answer for a new and a repeated address, so nobody can ask who is on the list.
    await env.DB.prepare(
      `INSERT INTO waitlist_requests (id, contact_hash, contact_encrypted, consent_version, status) VALUES (?,?,?,?, 'pending')
       ON CONFLICT(contact_hash) DO UPDATE SET contact_encrypted = excluded.contact_encrypted`
    ).bind(crypto.randomUUID(), hash, await sealContact(env, email, hash), String(body.consentVersion || '1')).run()
    return json({ok: true}, 200, {'Cache-Control': 'no-store'})
  }

  const user = await currentUser(env, request)
  if (path === '/api/v1/me/favorites' && request.method === 'GET') {
    if (!user) return fail('Hay que entrar', 401)
    return json(await favoritesOf(env, user.id), 200, {'Cache-Control': 'no-store'})
  }
  // PUT replaces the whole list. POST sends only changes, so two devices do not undo each other.
  if (path === '/api/v1/me/favorites' && (request.method === 'PUT' || request.method === 'POST')) {
    if (!user) return fail('Hay que entrar', 401)
    const body = await readJson(request) || {}
    const replace = request.method === 'PUT'
    const add = poiIds(replace ? body.favorites : body.add)
    const stmts = [replace
      ? env.DB.prepare('DELETE FROM user_favorites WHERE user_id = ?').bind(user.id)
      : env.DB.prepare('DELETE FROM user_favorites WHERE user_id = ? AND poi_id IN (SELECT value FROM json_each(?))').bind(user.id, JSON.stringify(poiIds(body.remove)))]
    // Joined with pois: an id the guide does not know is skipped instead of breaking the foreign key.
    stmts.push(env.DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, poi_id) SELECT ?, p.id FROM pois p JOIN json_each(?) j ON j.value = p.id').bind(user.id, JSON.stringify(add)))
    await env.DB.batch(stmts)
    return json({ok: true, ...await favoritesOf(env, user.id)}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/me/tours' && request.method === 'GET') {
    if (!user) return fail('Hay que entrar', 401)
    const [tours, stops] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM user_tours WHERE user_id = ? ORDER BY updated_at DESC').bind(user.id),
      env.DB.prepare('SELECT s.* FROM user_tour_stops s JOIN user_tours t ON t.id = s.user_tour_id WHERE t.user_id = ? ORDER BY s.user_tour_id, s.position').bind(user.id)
    ])
    return json({tours: (tours.results || []).map(tour => ({
      ...tour,
      stops: (stops.results || []).filter(s => s.user_tour_id === tour.id).map(({position, poi_id, state}) => ({position, poi_id, state}))
    }))}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/me/tours' && request.method === 'POST') {
    if (!user) return fail('Hay que entrar', 401)
    const body = await readJson(request) || {}
    const cityId = String(body.cityId || '')
    const base = body.baseTourId ? String(body.baseTourId) : null
    const locale = String(body.locale || 'es-ES')
    const sent = (Array.isArray(body.stops) ? body.stops : []).slice(0, 500).map(stop => typeof stop === 'string'
      ? {poi: stop, state: 'pending'}
      : {poi: String(stop?.poiId || ''), state: STOP_STATES.includes(stop?.state) ? stop.state : 'pending'})
    if (!cityId || !sent.length) return fail('Falta la ciudad o las paradas')
    const known = await env.DB.prepare('SELECT id FROM pois WHERE city_id = ? AND id IN (SELECT value FROM json_each(?))')
      .bind(cityId, JSON.stringify(sent.map(s => s.poi))).all()
    const ids = new Set((known.results || []).map(r => r.id))
    const stops = sent.filter(s => ids.has(s.poi)).map((s, i) => ({...s, position: i + 1}))
    if (!stops.length) return fail('No conozco esas paradas')
    if (base && !await env.DB.prepare('SELECT id FROM tours WHERE id = ? AND city_id = ?').bind(base, cityId).first()) return fail('No conozco ese paseo')
    const existing = await env.DB.prepare(
      `SELECT * FROM user_tours WHERE user_id = ? AND city_id = ? AND ifnull(base_tour_id,'') = ifnull(?, '') AND locale = ?`
    ).bind(user.id, cityId, base, locale).first()
    // Version 0 means "I believe there is no plan yet". No version at all overwrites.
    if (body.version != null && Number(body.version) !== (existing?.version || 0)) return fail('El plan ha cambiado', 412)
    const id = existing?.id || crypto.randomUUID()
    const version = (existing?.version || 0) + 1
    const title = body.title ? String(body.title).slice(0, 200) : null
    const stmts = []
    if (existing) {
      stmts.push(env.DB.prepare('UPDATE user_tours SET title = ?, version = ?, updated_at = ? WHERE id = ?').bind(title || existing.title, version, nowIso(), id))
      stmts.push(env.DB.prepare('DELETE FROM user_tour_stops WHERE user_tour_id = ?').bind(id))
    } else {
      stmts.push(env.DB.prepare(
        'INSERT INTO user_tours (id,user_id,city_id,base_tour_id,locale,title,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
      ).bind(id, user.id, cityId, base, locale, title, 1, nowIso(), nowIso()))
    }
    stmts.push(env.DB.prepare(
      `INSERT INTO user_tour_stops (user_tour_id,position,poi_id,state)
       SELECT ?, json_extract(value,'$.position'), json_extract(value,'$.poi'), json_extract(value,'$.state') FROM json_each(?)`
    ).bind(id, JSON.stringify(stops)))
    await env.DB.batch(stmts)
    return json({id, version}, existing ? 200 : 201, {'Cache-Control': 'no-store'})
  }
  const tourMatch = path.match(/^\/api\/v1\/me\/tours\/([^/]+)$/)
  if (tourMatch && request.method === 'GET') {
    if (!user) return fail('Hay que entrar', 401)
    const tour = await env.DB.prepare('SELECT * FROM user_tours WHERE id = ? AND user_id = ?').bind(tourMatch[1], user.id).first()
    if (!tour) return fail('No existe', 404)
    const stops = await env.DB.prepare('SELECT position, poi_id, state FROM user_tour_stops WHERE user_tour_id = ? ORDER BY position').bind(tour.id).all()
    return json({...tour, stops: stops.results || []}, 200, {'Cache-Control': 'no-store', ETag: `"${tour.version}"`})
  }
  return null
}

const STOP_STATES = ['pending', 'visited', 'skipped', 'removed']
const poiIds = list => (Array.isArray(list) ? list : []).filter(x => typeof x === 'string' && x.includes(':')).slice(0, 500)

async function favoritesOf(env, userId) {
  const rows = await env.DB.prepare(
    `SELECT f.poi_id, p.origin_id, p.name, p.status, p.city_id, c.name AS city_name, c.status AS city_status
     FROM user_favorites f JOIN pois p ON p.id = f.poi_id JOIN cities c ON c.id = p.city_id
     WHERE f.user_id = ? ORDER BY f.created_at, f.poi_id`
  ).bind(userId).all()
  const all = rows.results || []
  return {
    favorites: all.map(r => r.poi_id),
    places: all.filter(r => r.status === 'published' && r.city_status === 'published')
      .map(r => ({id: r.poi_id, name: r.name, city: r.city_name, path: placePath('es', r.city_id, r.origin_id, r.name)}))
  }
}

async function insertUser(env, email, password, displayName, inviteId) {
  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (exists) return {error: 'Ese correo ya tiene cuenta', status: 409}
  const id = crypto.randomUUID()
  await env.DB.prepare(
    `INSERT INTO users (id,email,password_hash,display_name,invited_by_invite_id,created_at) VALUES (?,?,?,?,?,?)`
  ).bind(id, email, await hashPassword(password), String(displayName || '').slice(0, 80) || null, inviteId, nowIso()).run()
  return {id, email, display_name: displayName || null, role: 'traveler'}
}
