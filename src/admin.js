import {adminAllowed, openContact, sealContact} from './auth.js'
import {loadCityCatalog} from './catalog.js'
import {ratingSummary} from './feedback.js'
import {fail, json, nowIso, readJson} from './http.js'

const TYPES = {
  cities: 'city', pois: 'poi', tours: 'tour', stories: 'story', sources: 'source', photos: 'photo'
}

export async function handleAdmin(env, request, path) {
  if (!path.startsWith('/api/v1/admin')) return null
  if (!await adminAllowed(env, request)) return fail('Clave no válida', 401)
  const url = new URL(request.url)

  if (path === '/api/v1/admin/feedback' && request.method === 'GET') return ratingSummary(env)
  if (path === '/api/v1/admin/cities' && request.method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, name, status, revision, updated_at FROM cities ORDER BY name').all()
    return json({cities: rows.results || []}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/admin/waitlist' && request.method === 'GET') {
    return json({requests: await readWaitlist(env)}, 200, {'Cache-Control': 'no-store'})
  }
  const cityGet = path.match(/^\/api\/v1\/admin\/cities\/([a-z0-9-]+)$/)
  if (cityGet && request.method === 'GET') {
    const catalog = await loadCityCatalog(env, cityGet[1], url.searchParams.get('locale') || 'es', {includeDrafts: true})
    if (!catalog) return fail('No existe', 404)
    const drafts = await env.DB.prepare('SELECT * FROM edit_drafts').all()
    return json({catalog, drafts: drafts.results || []}, 200, {'Cache-Control': 'no-store'})
  }
  if (path === '/api/v1/admin/changes' && request.method === 'GET') {
    const rows = await env.DB.prepare('SELECT * FROM change_log ORDER BY id DESC LIMIT 200').all()
    return json({changes: rows.results || []}, 200, {'Cache-Control': 'no-store'})
  }
  const undo = path.match(/^\/api\/v1\/admin\/changes\/(\d+)\/undo$/)
  if (undo && request.method === 'POST') {
    const row = await env.DB.prepare('SELECT * FROM change_log WHERE id = ?').bind(Number(undo[1])).first()
    if (!row?.before_json) return fail('No se puede deshacer', 400)
    await restoreSnapshot(env, row.entity_type, JSON.parse(row.before_json))
    await log(env, row.entity_type, row.entity_id, 'undo', row.after_json, row.before_json)
    return json({ok: true}, 200, {'Cache-Control': 'no-store'})
  }

  const create = path.match(/^\/api\/v1\/admin\/(pois|tours|stories|sources|photos|cities)$/)
  if (create && request.method === 'POST') {
    const body = await readJson(request)
    const kind = TYPES[create[1]]
    const id = await createEntity(env, kind, body)
    await log(env, kind, id, 'create', null, JSON.stringify(body))
    return json({id, status: 'draft'}, 201, {'Cache-Control': 'no-store'})
  }

  const item = path.match(/^\/api\/v1\/admin\/(pois|tours|stories|sources|photos|cities)\/([^/]+)$/)
  if (item && request.method === 'PUT') {
    const kind = TYPES[item[1]]
    const id = decodeURIComponent(item[2])
    const body = await readJson(request)
    const current = await getEntity(env, kind, id)
    if (!current) return fail('No existe', 404)
    if (current.status === 'published') {
      await env.DB.prepare(
        `INSERT INTO edit_drafts (entity_type, entity_id, payload_json, base_revision, updated_at) VALUES (?,?,?,?,?)
         ON CONFLICT(entity_type, entity_id) DO UPDATE SET payload_json = excluded.payload_json, base_revision = excluded.base_revision, updated_at = excluded.updated_at`
      ).bind(kind, id, JSON.stringify(body), current.revision, nowIso()).run()
      await log(env, kind, id, 'update', JSON.stringify(current), JSON.stringify(body))
      return json({ok: true, draft: true}, 200, {'Cache-Control': 'no-store'})
    }
    await updateEntity(env, kind, id, body)
    await log(env, kind, id, 'update', JSON.stringify(current), JSON.stringify(body))
    return json({ok: true, draft: false}, 200, {'Cache-Control': 'no-store'})
  }

  const stops = path.match(/^\/api\/v1\/admin\/tours\/([^/]+)\/stops$/)
  if (stops && request.method === 'PUT') {
    const id = decodeURIComponent(stops[1])
    const body = await readJson(request)
    const tour = await env.DB.prepare('SELECT * FROM tours WHERE id = ?').bind(id).first()
    if (!tour) return fail('No existe', 404)
    const placeIds = Array.isArray(body.placeIds) ? body.placeIds : []
    if (!placeIds.length) return fail('Faltan paradas')
    if (tour.status === 'published') {
      await env.DB.prepare(
        `INSERT INTO edit_drafts (entity_type, entity_id, payload_json, base_revision, updated_at) VALUES ('tour',?,?,?,?)
         ON CONFLICT(entity_type, entity_id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at`
      ).bind(id, JSON.stringify({...tour, placeIds}), tour.revision, nowIso()).run()
    } else {
      await replaceStops(env, id, placeIds)
    }
    await bumpCity(env, tour.city_id)
    return json({ok: true}, 200, {'Cache-Control': 'no-store'})
  }

  const publish = path.match(/^\/api\/v1\/admin\/(pois|tours|stories|sources|photos|cities)\/([^/]+)\/publish$/)
  if (publish && request.method === 'POST') {
    const kind = TYPES[publish[1]]
    const id = decodeURIComponent(publish[2])
    const current = await getEntity(env, kind, id)
    if (!current) return fail('No existe', 404)
    const draft = await env.DB.prepare('SELECT * FROM edit_drafts WHERE entity_type = ? AND entity_id = ?').bind(kind, id).first()
    if (draft) {
      if (draft.base_revision && draft.base_revision !== current.revision) return fail('Hay un conflicto de revisión', 409)
      await updateEntity(env, kind, id, JSON.parse(draft.payload_json))
      await env.DB.prepare('DELETE FROM edit_drafts WHERE entity_type = ? AND entity_id = ?').bind(kind, id).run()
    }
    await setStatus(env, kind, id, 'published')
    await log(env, kind, id, 'publish', JSON.stringify(current), null)
    return json({ok: true, status: 'published'}, 200, {'Cache-Control': 'no-store'})
  }

  const archive = path.match(/^\/api\/v1\/admin\/(pois|tours|stories|sources|photos|cities)\/([^/]+)\/archive$/)
  if (archive && request.method === 'POST') {
    const kind = TYPES[archive[1]]
    const id = decodeURIComponent(archive[2])
    const current = await getEntity(env, kind, id)
    if (!current) return fail('No existe', 404)
    if (kind === 'poi') {
      const used = await env.DB.prepare(
        `SELECT 1 FROM tour_stops s JOIN tours t ON t.id=s.tour_id
         WHERE s.poi_id=? AND t.status='published' LIMIT 1`
      ).bind(id).first()
      if (used) return fail('Quita primero esta parada de los paseos publicados que la incluyen.', 409)
    }
    await setStatus(env, kind, id, 'archived')
    await log(env, kind, id, 'archive', JSON.stringify(current), null)
    return json({ok: true, status: 'archived'}, 200, {'Cache-Control': 'no-store'})
  }

  if (path === '/api/v1/admin/invites' && request.method === 'POST') {
    const body = await readJson(request, 20000)
    const secret = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('')
    const id = crypto.randomUUID()
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)).then(b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''))
    await env.DB.prepare('INSERT INTO invites (id, secret_digest, campaign, status, expires_at) VALUES (?,?,?,?,?)')
      .bind(id, digest, body.campaign || 'beta', 'issued', body.expiresAt || null).run()
    return json({id, code: secret}, 201, {'Cache-Control': 'no-store'})
  }

  return fail('No encontrado', 404)
}

async function readWaitlist(env) {
  // Rows written before addresses were encrypted still hold them in the clear. A migration cannot
  // encrypt, so they are sealed here.
  const plain = await env.DB.prepare(`SELECT id, contact_hash, contact_encrypted FROM waitlist_requests WHERE contact_encrypted LIKE '%@%'`).all()
  for (const row of plain.results || []) {
    await env.DB.prepare('UPDATE waitlist_requests SET contact_encrypted = ? WHERE id = ?')
      .bind(await sealContact(env, row.contact_encrypted, row.contact_hash), row.id).run()
  }
  const rows = await env.DB.prepare('SELECT * FROM waitlist_requests ORDER BY created_at DESC').all()
  return Promise.all((rows.results || []).map(async r => ({
    id: r.id,
    email: await openContact(env, r.contact_encrypted, r.contact_hash),
    status: r.status,
    consentVersion: r.consent_version,
    createdAt: r.created_at
  })))
}

async function log(env, type, id, action, before, after) {
  await env.DB.prepare('INSERT INTO change_log (entity_type, entity_id, action, actor, before_json, after_json) VALUES (?,?,?,?,?,?)')
    .bind(type, id, action, 'admin', before, after).run()
}

async function bumpCity(env, cityId) {
  if (!cityId) return
  await env.DB.prepare(`UPDATE cities SET revision = revision + 1, updated_at = ? WHERE id = ?`).bind(nowIso(), cityId).run()
}

async function getEntity(env, kind, id) {
  const table = {city: 'cities', poi: 'pois', tour: 'tours', story: 'stories', source: 'sources', photo: 'photos'}[kind]
  return env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first()
}

async function setStatus(env, kind, id, status) {
  const table = {city: 'cities', poi: 'pois', tour: 'tours', story: 'stories', source: 'sources', photo: 'photos'}[kind]
  const row = await getEntity(env, kind, id)
  await env.DB.prepare(`UPDATE ${table} SET status = ?, revision = revision + 1, updated_at = ? WHERE id = ?`).bind(status, nowIso(), id).run()
  await bumpCity(env, row.city_id || (kind === 'city' ? id : null))
}

async function createEntity(env, kind, body) {
  const cityId = body.cityId || body.city_id
  if (kind === 'city') {
    const id = body.id
    await env.DB.prepare(
      `INSERT INTO cities (id,name,country_code,country_name,timezone,description,status) VALUES (?,?,?,?,?,?, 'draft')`
    ).bind(id, body.name, body.countryCode || 'ES', body.countryName || null, body.timezone || 'Europe/Madrid', body.description || null).run()
    return id
  }
  const origin = body.originId || body.origin_id || body.id
  const id = body.id?.includes(':') ? body.id : `${cityId}:${origin}`
  if (kind === 'poi') {
    await env.DB.prepare(
      `INSERT INTO pois (id,city_id,origin_id,name,lon,lat,dwell_min,status) VALUES (?,?,?,?,?,?,?, 'draft')`
    ).bind(id, cityId, origin, body.name, body.lon ?? null, body.lat ?? null, body.dwellMin ?? 8).run()
  } else if (kind === 'tour') {
    await env.DB.prepare(
      `INSERT INTO tours (id,city_id,origin_id,title,focus,tip,status) VALUES (?,?,?,?,?,?, 'draft')`
    ).bind(id, cityId, origin, body.title, body.focus || null, body.tip || null).run()
    if (Array.isArray(body.placeIds)) await replaceStops(env, id, body.placeIds.map(p => p.includes(':') ? p : `${cityId}:${p}`))
  } else if (kind === 'story') {
    await env.DB.prepare(
      `INSERT INTO stories (id,city_id,origin_id,title,topic,period,kind,short_text,long_text,status) VALUES (?,?,?,?,?,?,?,?,?, 'draft')`
    ).bind(id, cityId, origin, body.title, body.topic || null, body.period || null, body.kind || 'history', body.short || body.short_text, body.long || body.long_text).run()
  } else if (kind === 'source') {
    await env.DB.prepare(
      `INSERT INTO sources (id,city_id,origin_id,title,url,status) VALUES (?,?,?,?,?, 'draft')`
    ).bind(id, cityId, origin, body.title, body.url).run()
  } else if (kind === 'photo') {
    await env.DB.prepare(
      `INSERT INTO photos (id,city_id,poi_id,title,author,license,source_url,file_url,caption,status) VALUES (?,?,?,?,?,?,?,?,?, 'draft')`
    ).bind(id, cityId, body.poiId, body.title, body.author, body.license, body.source, body.file, body.caption).run()
  }
  return id
}

async function updateEntity(env, kind, id, body) {
  if (kind === 'city') {
    await env.DB.prepare(`UPDATE cities SET name = COALESCE(?, name), description = COALESCE(?, description), status = COALESCE(?, status), revision = revision + 1, updated_at = ? WHERE id = ?`)
      .bind(body.name ?? null, body.description ?? null, body.status ?? null, nowIso(), id).run()
    return
  }
  if (kind === 'poi') {
    await env.DB.prepare(`UPDATE pois SET name = COALESCE(?, name), lon = COALESCE(?, lon), lat = COALESCE(?, lat), dwell_min = COALESCE(?, dwell_min), access_note = COALESCE(?, access_note), revision = revision + 1, updated_at = ? WHERE id = ?`)
      .bind(body.name ?? null, body.lon ?? null, body.lat ?? null, body.dwellMin ?? body.dwell_min ?? null, body.accessNote ?? body.access_note ?? null, nowIso(), id).run()
  } else if (kind === 'tour') {
    await env.DB.prepare(`UPDATE tours SET title = COALESCE(?, title), focus = COALESCE(?, focus), tip = COALESCE(?, tip), revision = revision + 1, updated_at = ? WHERE id = ?`)
      .bind(body.title ?? null, body.focus ?? null, body.tip ?? null, nowIso(), id).run()
    if (Array.isArray(body.placeIds)) await replaceStops(env, id, body.placeIds)
  } else if (kind === 'story') {
    await env.DB.prepare(`UPDATE stories SET title = COALESCE(?, title), short_text = COALESCE(?, short_text), long_text = COALESCE(?, long_text), kind = COALESCE(?, kind), revision = revision + 1, updated_at = ? WHERE id = ?`)
      .bind(body.title ?? null, body.short ?? body.short_text ?? null, body.long ?? body.long_text ?? null, body.kind ?? null, nowIso(), id).run()
  } else if (kind === 'source') {
    await env.DB.prepare(`UPDATE sources SET title = COALESCE(?, title), url = COALESCE(?, url), revision = revision + 1, updated_at = ? WHERE id = ?`)
      .bind(body.title ?? null, body.url ?? null, nowIso(), id).run()
  } else if (kind === 'photo') {
    await env.DB.prepare(`UPDATE photos SET caption = COALESCE(?, caption), author = COALESCE(?, author), license = COALESCE(?, license) WHERE id = ?`)
      .bind(body.caption ?? null, body.author ?? null, body.license ?? null, id).run()
  }
  const row = await getEntity(env, kind, id)
  await bumpCity(env, row?.city_id)
}

async function replaceStops(env, tourId, placeIds) {
  const tour = await env.DB.prepare('SELECT city_id FROM tours WHERE id = ?').bind(tourId).first()
  const stmts = [env.DB.prepare('DELETE FROM tour_stops WHERE tour_id = ?').bind(tourId)]
  placeIds.forEach((pid, i) => {
    const poi = String(pid).includes(':') ? pid : `${tour.city_id}:${pid}`
    stmts.push(env.DB.prepare('INSERT INTO tour_stops (tour_id, position, poi_id) VALUES (?,?,?)').bind(tourId, i + 1, poi))
  })
  await env.DB.batch(stmts)
}

async function restoreSnapshot(env, kind, snap) {
  if (!snap?.id) return
  if (kind === 'city') {
    await env.DB.prepare('UPDATE cities SET name = ?, description = ?, status = ?, revision = ? WHERE id = ?')
      .bind(snap.name, snap.description, snap.status, snap.revision, snap.id).run()
  }
}
