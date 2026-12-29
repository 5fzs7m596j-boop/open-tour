import {fail, json, nowIso, readJson, sha256Hex} from './http.js'
import {moderateAllowed} from './auth.js'

const clean = (v, max) => typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max + 1) : ''
const KEY = /^[a-z][a-z0-9-]{0,62}$/
export const PER_DAY = 15

export function checkContribution(d) {
  const bad = s => { throw Object.assign(Error(s), {status: 400}) }
  if (!d || typeof d !== 'object' || Array.isArray(d)) bad('Formato no válido')
  if (d.web) bad('No aceptado')
  if (d.acepta !== true) bad('Falta aceptar las condiciones')
  let idioma = 'und'
  try { idioma = Intl.getCanonicalLocales(clean(d.idioma, 35))[0] || 'und' } catch { bad('Idioma no válido') }
  const one = (k, max, min = 0) => {
    const v = clean(d[k], max)
    if (v.length > max) bad(k + ': demasiado largo')
    if (v.length < min) bad(k + ': falta')
    return v
  }
  const base = {tipo: d.tipo, idioma, idiomaEscrito: one('idiomaEscrito', 60), ciudad: one('ciudad', 63), firma: one('firma', 60)}
  if (base.ciudad && !KEY.test(base.ciudad)) bad('Ciudad no válida')
  if (d.tipo === 'historia') {
    const categoria = d.categoria ?? 'historia'
    if (!['historia', 'consejo', 'correccion'].includes(categoria)) bad('Categoría no válida')
    const r = {...base, categoria, lugar: one('lugar', 63), donde: one('donde', 120), titulo: one('titulo', 90, 1), texto: one('texto', 1500, 10), fuente: one('fuente', 400)}
    if (r.lugar && !KEY.test(r.lugar)) bad('Lugar no válido')
    if (!r.ciudad && !r.donde) bad('Falta el lugar')
    if (r.fuente) {
      let u
      try { u = new URL(r.fuente) } catch { bad('Enlace no válido') }
      if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 400) bad('Enlace no válido')
      r.fuente = u.href
    }
    return r
  }
  if (d.tipo === 'traduccion') {
    if (idioma === 'und') bad('Falta el idioma')
    const rows = Object.entries(d.textos && typeof d.textos === 'object' ? d.textos : {})
    if (!rows.length || rows.length > 600) bad('Faltan textos')
    const textos = {}
    for (const [k, v] of rows) {
      if (k.length > 600 || typeof v !== 'string') bad('Texto no válido')
      const s = clean(v, 2500)
      if (!s) continue
      if (s.length > 2500) bad('Texto demasiado largo')
      textos[k] = s
    }
    if (!Object.keys(textos).length) bad('Faltan textos')
    return {...base, ciudad: base.ciudad || 'interfaz', textos}
  }
  bad('Tipo no válido')
}

export async function receiveContribution(env, request) {
  const row = checkContribution(await readJson(request))
  const day = new Date().toISOString().slice(0, 10)
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || ''
  const salt = env.OT_MODERAR || env.OT_ADMIN_TOKEN || env.OT_SESSION_SECRET || 'local'
  const who = (await sha256Hex(salt + day + ip)).slice(0, 32)
  const allowed = await env.DB.prepare(
    `INSERT INTO contribution_limits (who, day, n) VALUES (?, ?, 1)
     ON CONFLICT(who, day) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n`
  ).bind(who, day, PER_DAY).first()
  if (!allowed) return fail('Límite diario', 429)
  const id = nowIso().replace(/\D/g, '').slice(0, 14) + '-' + crypto.randomUUID().slice(0, 8)
  await env.DB.prepare(
    `INSERT INTO contributions (id,kind,status,city_id,poi_origin_id,locale,locale_written,title,body,source_url,signature,place_text,payload_json,created_on)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    id, row.tipo, 'pending', row.ciudad || null, row.lugar || null, row.idioma, row.idiomaEscrito,
    row.titulo || null, row.texto || null, row.fuente || null, row.firma || null, row.donde || null,
    JSON.stringify(row), day
  ).run()
  return json({ok: true, id}, 201, {'Cache-Control': 'no-store'})
}

export async function publishedStories(env, city) {
  if (!KEY.test(city || '')) return []
  const rows = await env.DB.prepare(
    `SELECT id, created_on AS fecha, poi_origin_id AS lugar, locale AS idioma, title AS titulo, body AS texto, source_url AS fuente, signature AS firma
     FROM contributions WHERE kind = 'historia' AND status = 'published' AND city_id = ? ORDER BY decided_at DESC LIMIT 500`
  ).bind(city).all()
  return rows.results || []
}

export async function moderate(env, request) {
  if (!await moderateAllowed(env, request)) return fail('Clave no válida', 401)
  if (request.method === 'GET') {
    const city = new URL(request.url).searchParams.get('ciudad')
    if (city) return json({publicadas: await publishedStories(env, city)}, 200, {'Cache-Control': 'no-store'})
    const pending = await env.DB.prepare(`SELECT payload_json, id, created_on FROM contributions WHERE status = 'pending' ORDER BY created_on LIMIT 300`).all()
    const accepted = await env.DB.prepare(`SELECT payload_json FROM contributions WHERE kind = 'traduccion' AND status = 'accepted' LIMIT 300`).all()
    return json({
      pendientes: (pending.results || []).map(r => ({id: r.id, fecha: r.created_on, ...JSON.parse(r.payload_json || '{}')})),
      traducciones: (accepted.results || []).map(r => JSON.parse(r.payload_json || '{}'))
    }, 200, {'Cache-Control': 'no-store'})
  }
  if (request.method !== 'POST') return fail('Método no válido', 405)
  const body = await readJson(request)
  const id = body.id
  if (!/^\d{14}-[0-9a-f]{8}$/.test(id || '')) return fail('No existe', 404)
  const row = await env.DB.prepare('SELECT * FROM contributions WHERE id = ?').bind(id).first()
  if (!row) return fail('No existe', 404)
  // Two reviewers may have the same card open. Only the first decision applies.
  const result = change => change.meta.changes === 1
    ? json({ok: true}, 200, {'Cache-Control': 'no-store'})
    : fail('Esta aportación ha cambiado. Actualiza la lista.', 409)
  const move = async (from, to) => result(await env.DB.prepare(
    'UPDATE contributions SET status = ?, decided_at = ? WHERE id = ? AND status = ?'
  ).bind(to, nowIso(), id, from).run())
  if (body.accion === 'retirar') return move('published', 'withdrawn')
  if (body.accion === 'rechazar') return move('pending', 'rejected')
  if (body.accion === 'traida') {
    if (row.kind !== 'traduccion') return fail('Solo para traducciones', 400)
    return move('accepted', 'published')
  }
  if (body.accion !== 'aceptar') return fail('Acción no válida', 400)
  if (row.kind === 'traduccion') return move('pending', 'accepted')
  const cambios = body.cambios || {}
  const ciudad = body.ciudad ?? row.city_id
  const lugar = body.lugar ?? row.poi_origin_id
  if (typeof ciudad !== 'string' || typeof lugar !== 'string' || !KEY.test(ciudad) || !KEY.test(lugar))
    return fail('Elige ciudad y lugar antes de publicar', 400)
  const approved = checkContribution({
    tipo:'historia', acepta:true, ciudad, lugar, idioma:row.locale,
    titulo:cambios.titulo ?? row.title, texto:cambios.texto ?? row.body,
    fuente:cambios.fuente ?? row.source_url, firma:cambios.firma ?? row.signature
  })
  const place = await env.DB.prepare(
    `SELECT p.id FROM pois p JOIN cities c ON c.id=p.city_id WHERE c.id=? AND p.origin_id=?
     AND c.status='published' AND p.status='published'`
  ).bind(ciudad, lugar).first()
  if (!place) return fail('Elige una parada publicada de esa ciudad', 400)
  return result(await env.DB.prepare(
    `UPDATE contributions SET status = 'published', city_id = ?, poi_origin_id = ?, title = ?, body = ?, source_url = ?, signature = ?, decided_at = ?
     WHERE id = ? AND status = 'pending'`
  ).bind(ciudad, lugar, approved.titulo, approved.texto, approved.fuente, approved.firma, nowIso(), id).run())
}
