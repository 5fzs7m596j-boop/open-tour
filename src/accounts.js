import {siteConfig} from './config.js'
import {createSession, currentUser, destroySession, hashPassword, normalizeEmail, sessionSecret, validEmail, validPassword, verifyPassword} from './auth.js'
import {fail, hmacHex, json, nowIso, readJson, sha256Hex} from './http.js'
import {countAttempt} from './limits.js'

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
    const existing = await env.DB.prepare('SELECT id, status FROM waitlist_requests WHERE contact_hash = ?').bind(hash).first()
    if (existing) return json({ok: true, status: existing.status}, 200, {'Cache-Control': 'no-store'})
    const id = crypto.randomUUID()
    await env.DB.prepare(
      `INSERT INTO waitlist_requests (id, contact_hash, contact_encrypted, consent_version, status) VALUES (?,?,?,?, 'pending')`
    ).bind(id, hash, email, String(body.consentVersion || '1')).run()
    return json({ok: true, status: 'pending'}, 201, {'Cache-Control': 'no-store'})
  }

  const user = await currentUser(env, request)
  if (path === '/api/v1/me/favorites' && request.method === 'GET') {
    if (!user) return fail('Hay que entrar', 401)
    const rows = await env.DB.prepare('SELECT poi_id FROM user_favorites WHERE user_id = ? ORDER BY created_at').bind(user.id).all()
    return json({favorites: (rows.results || []).map(r => r.poi_id)}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/me/favorites' && request.method === 'PUT') {
    if (!user) return fail('Hay que entrar', 401)
    const body = await readJson(request)
    const ids = Array.isArray(body.favorites) ? body.favorites.filter(x => typeof x === 'string' && x.includes(':')).slice(0, 500) : []
    const stmts = [env.DB.prepare('DELETE FROM user_favorites WHERE user_id = ?').bind(user.id)]
    for (const poi of ids) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, poi_id) VALUES (?,?)').bind(user.id, poi))
    await env.DB.batch(stmts)
    return json({ok: true, favorites: ids}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/me/tours' && request.method === 'GET') {
    if (!user) return fail('Hay que entrar', 401)
    const rows = await env.DB.prepare('SELECT * FROM user_tours WHERE user_id = ? ORDER BY updated_at DESC').bind(user.id).all()
    return json({tours: rows.results || []}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/me/tours' && request.method === 'POST') {
    if (!user) return fail('Hay que entrar', 401)
    const body = await readJson(request)
    const cityId = String(body.cityId || '')
    const base = body.baseTourId ? String(body.baseTourId) : null
    const locale = String(body.locale || 'es-ES')
    const stops = Array.isArray(body.stops) ? body.stops : []
    if (!cityId || !stops.length) return fail('Falta la ciudad o las paradas')
    const existing = await env.DB.prepare(
      `SELECT * FROM user_tours WHERE user_id = ? AND city_id = ? AND ifnull(base_tour_id,'') = ifnull(?, '') AND locale = ?`
    ).bind(user.id, cityId, base, locale).first()
    const id = existing?.id || crypto.randomUUID()
    const version = (existing?.version || 0) + 1
    const stmts = []
    if (existing) {
      if (body.version && Number(body.version) !== existing.version) return fail('El plan ha cambiado', 412)
      stmts.push(env.DB.prepare('UPDATE user_tours SET title = ?, version = ?, updated_at = ? WHERE id = ?').bind(body.title || existing.title, version, nowIso(), id))
      stmts.push(env.DB.prepare('DELETE FROM user_tour_stops WHERE user_tour_id = ?').bind(id))
    } else {
      stmts.push(env.DB.prepare(
        'INSERT INTO user_tours (id,user_id,city_id,base_tour_id,locale,title,version,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)'
      ).bind(id, user.id, cityId, base, locale, body.title || null, 1, nowIso(), nowIso()))
    }
    stops.forEach((stop, i) => {
      const poi = typeof stop === 'string' ? stop : stop.poiId
      const state = typeof stop === 'object' && stop.state ? stop.state : 'pending'
      stmts.push(env.DB.prepare('INSERT INTO user_tour_stops (user_tour_id,position,poi_id,state) VALUES (?,?,?,?)').bind(id, i + 1, poi, state))
    })
    await env.DB.batch(stmts)
    return json({id, version: existing ? version : 1}, existing ? 200 : 201, {'Cache-Control': 'no-store'})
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

async function insertUser(env, email, password, displayName, inviteId) {
  const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (exists) return {error: 'Ese correo ya tiene cuenta', status: 409}
  const id = crypto.randomUUID()
  await env.DB.prepare(
    `INSERT INTO users (id,email,password_hash,display_name,invited_by_invite_id,created_at) VALUES (?,?,?,?,?,?)`
  ).bind(id, email, await hashPassword(password), String(displayName || '').slice(0, 80) || null, inviteId, nowIso()).run()
  return {id, email, display_name: displayName || null, role: 'traveler'}
}
