import {sessionSecret} from './auth.js'
import {LOCALES} from './catalog.js'
import {fail, json, readJson, sha256Hex} from './http.js'
import {countAttempt} from './limits.js'

const noStore = {'Cache-Control':'no-store'}

export async function receiveRating(env, request) {
  if (request.method !== 'POST') return fail('Método no válido', 405)
  const origin = request.headers.get('Origin')
  if (origin && origin !== new URL(request.url).origin) return fail('Origen no válido', 403)
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) return fail('Se requiere JSON', 415)
  const body = await readJson(request, 512)
  const {tour, locale, completion, rating, nonce} = body || {}
  if (!body || Object.keys(body).length !== 5 || !LOCALES.includes(locale)
      || typeof tour !== 'string' || !/^[a-z0-9-]+:[a-z0-9-]+$/.test(tour)
      || !['all','some'].includes(completion) || !['yes','maybe','no'].includes(rating)
      || typeof nonce !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(nonce)) {
    return fail('Valoración no válida')
  }
  const ip = request.headers.get('CF-Connecting-IP') || ''
  const wait = await countAttempt(env, sessionSecret(env), 10, [['rating:' + ip, 20]])
  if (wait) return json({error:'Prueba más tarde'}, 429, {...noStore, 'Retry-After': String(wait)})
  const active = await env.DB.prepare(
    `SELECT 1 FROM tours t JOIN cities c ON c.id=t.city_id
     WHERE t.id=? AND t.status='published' AND c.status='published'`
  ).bind(tour).first()
  if (!active) return fail('Paseo no disponible', 404)
  const result = await env.DB.prepare(
    `INSERT INTO walk_feedback(receipt,tour_id,locale,completion,rating)
     VALUES (?,?,?,?,?) ON CONFLICT(receipt) DO NOTHING`
  ).bind(await sha256Hex(nonce), tour, locale, completion, rating).run()
  return json({ok:true}, result.meta.changes ? 201 : 200, noStore)
}

export async function ratingSummary(env) {
  const {results} = await env.DB.prepare(
    `SELECT tour_id AS tour, locale, completion,
       SUM(rating='yes') AS yes, SUM(rating='maybe') AS maybe, SUM(rating='no') AS no
     FROM walk_feedback WHERE day >= date('now','-29 days')
     GROUP BY tour_id, locale, completion ORDER BY tour_id, locale, completion`
  ).all()
  return json({ratings: results}, 200, noStore)
}
