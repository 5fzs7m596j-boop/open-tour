import {createHash} from 'node:crypto'

const LOCALES = ['es', 'en', 'fr', 'de', 'it', 'pt']

export function localeCode(want, fallback = 'es') {
  const raw = String(want || fallback).toLowerCase()
  const short = raw.split('-')[0]
  return LOCALES.includes(short) ? short : fallback
}

function sha8(text) {
  return createHash('sha256').update(text).digest('hex').slice(0, 8)
}

// A translation counts only while the Spanish text it was made from is unchanged.
export async function translatedText(row, spanish, fallback) {
  if (!row?.text?.trim()) return fallback
  if (row.origin_hash && row.origin_hash !== sha8(spanish || '')) return fallback
  return row.text
}

// Check the fields the reader will see, not raw row counts. Extra translations for
// archived places cannot stand in for missing or stale ones on a published walk.
async function partialCities(env, lang) {
  const {results} = await env.DB.prepare(`
    WITH required(city_id, prefix, fields) AS (
      SELECT city_id, 'place.' || origin_id || '.', json_object('name',name,'access',access_note)
        FROM pois WHERE status='published'
      UNION ALL SELECT city_id, 'walk.' || origin_id || '.', json_object('title',title,'focus',focus,'tip',tip)
        FROM tours WHERE status='published'
      UNION ALL SELECT city_id, 'story.' || origin_id || '.', json_object('title',title,'short',short_text,'long',long_text)
        FROM stories WHERE status='published'
    )
    SELECT r.city_id, field.value AS original, f.origin_hash, f.key IS NULL AS missing
    FROM required r JOIN cities c ON c.id=r.city_id AND c.status='published'
    JOIN json_each(r.fields) field
    LEFT JOIN i18n_fields f ON f.city_id=r.city_id AND f.key=r.prefix || field.key AND f.locale=? AND trim(f.text)!=''
    WHERE field.value IS NOT NULL AND field.value!=''
  `).bind(lang).all()
  const partial = new Set(results.filter(r => r.missing).map(r => r.city_id))
  for (const row of results) {
    if (!partial.has(row.city_id) && row.origin_hash && row.origin_hash !== sha8(row.original)) {
      partial.add(row.city_id)
    }
  }
  return partial
}

export async function listPublishedCities(env, locale, {checkCoverage = false} = {}) {
  const lang = localeCode(locale)
  const cities = await env.DB.prepare(
    `SELECT id, name, country_code, country_name, description, art, revision, default_locale, timezone, bbox_json
     FROM cities WHERE status = 'published' ORDER BY name`
  ).all()
  const tours = await env.DB.prepare(
    `SELECT city_id, COUNT(*) AS n FROM tours WHERE status = 'published' GROUP BY city_id`
  ).all()
  const counts = Object.fromEntries((tours.results || []).map(r => [r.city_id, r.n]))
  const fields = lang === 'es' ? {results: []} : await env.DB.prepare(
    `SELECT city_id, key, text, origin_hash FROM i18n_fields WHERE locale = ? AND key IN ('city.name','city.description','city.country')`
  ).bind(lang).all()
  const byCity = new Map()
  for (const row of fields.results || []) {
    if (!byCity.has(row.city_id)) byCity.set(row.city_id, new Map())
    byCity.get(row.city_id).set(row.key, row)
  }
  const partial = checkCoverage && lang !== 'es' ? await partialCities(env, lang) : new Set()
  const out = []
  for (const c of cities.results || []) {
    const map = byCity.get(c.id) || new Map()
    const nameRow = map.get('city.name')
    const descRow = map.get('city.description')
    const countryRow = map.get('city.country')
    const name = await translatedText(nameRow, c.name, null)
    const description = await translatedText(descRow, c.description, null)
    const country = await translatedText(countryRow, c.country_name, null)
    const localized = name && (!c.description || description)
    const complete = localized && (!c.country_name || country) && !partial.has(c.id)
    out.push({
      id: c.id,
      name: name ?? c.name,
      country: country ?? c.country_name,
      countryCode: c.country_code,
      description: description ?? c.description,
      art: c.art,
      revision: c.revision,
      tours: counts[c.id] || 0,
      locale: lang !== 'es' && localized ? lang : 'es-ES',
      ...(checkCoverage ? {partial: lang !== 'es' && !complete} : {})
    })
  }
  return out
}

export async function loadCityCatalog(env, cityId, locale, {includeDrafts = false} = {}) {
  const lang = localeCode(locale)
  const statusSql = includeDrafts ? `status != 'archived'` : `status = 'published'`
  const city = await env.DB.prepare(`SELECT * FROM cities WHERE id = ? AND ${includeDrafts ? '1=1' : "status = 'published'"}`).bind(cityId).first()
  if (!city) return null

  const batch = await env.DB.batch([
    env.DB.prepare('SELECT * FROM destinations WHERE city_id = ?').bind(cityId),
    env.DB.prepare(`SELECT * FROM pois WHERE city_id = ? AND ${statusSql} ORDER BY name`).bind(cityId),
    env.DB.prepare(`SELECT * FROM sources WHERE city_id = ? AND ${statusSql}`).bind(cityId),
    env.DB.prepare(`SELECT * FROM tours WHERE city_id = ? AND ${statusSql}`).bind(cityId),
    env.DB.prepare(`SELECT s.* FROM tour_stops s JOIN tours t ON t.id = s.tour_id WHERE t.city_id = ? AND t.${statusSql} ORDER BY s.tour_id, s.position`).bind(cityId),
    env.DB.prepare(`SELECT * FROM stories WHERE city_id = ? AND ${statusSql}`).bind(cityId),
    env.DB.prepare(`SELECT sp.* FROM story_pois sp JOIN stories s ON s.id = sp.story_id WHERE s.city_id = ? ORDER BY sp.story_id, sp.position`).bind(cityId),
    env.DB.prepare(`SELECT st.* FROM story_tours st JOIN stories s ON s.id = st.story_id WHERE s.city_id = ?`).bind(cityId),
    env.DB.prepare(`SELECT ss.* FROM story_sources ss JOIN stories s ON s.id = ss.story_id WHERE s.city_id = ?`).bind(cityId),
    env.DB.prepare(`SELECT * FROM photos WHERE city_id = ? AND status = 'published' ORDER BY poi_id, position`).bind(cityId),
    env.DB.prepare(`SELECT key, text, origin_hash FROM i18n_fields WHERE city_id = ? AND locale = ?`).bind(cityId, lang)
  ])

  const destinations = batch[0].results || []
  const pois = batch[1].results || []
  const sources = batch[2].results || []
  const tours = batch[3].results || []
  const stops = batch[4].results || []
  const stories = batch[5].results || []
  const storyPois = batch[6].results || []
  const storyTours = batch[7].results || []
  const storySources = batch[8].results || []
  const photos = batch[9].results || []
  const fieldRows = lang === 'es' ? [] : (batch[10].results || [])

  const fields = new Map(fieldRows.map(r => [r.key, r]))
  const originOf = id => String(id).includes(':') ? String(id).slice(String(id).indexOf(':') + 1) : id
  const translated = (key, spanish) => lang === 'es' ? spanish : translatedText(fields.get(key), spanish, spanish)

  const cityName = await translated('city.name', city.name)
  const places = []
  for (const p of pois) {
    const origin = p.origin_id
    const name = await translated(`place.${origin}.name`, p.name)
    const accessNote = p.access_note ? await translated(`place.${origin}.access`, p.access_note) : null
    places.push({
      id: origin,
      stableId: p.id,
      name,
      dwellMin: p.dwell_min,
      primaryContextId: p.primary_story_id ? originOf(p.primary_story_id) : null,
      diagram: p.diagram_json ? JSON.parse(p.diagram_json) : undefined,
      point: p.lon == null || p.lat == null ? null : [p.lon, p.lat],
      geo: p.geo_link ? {
        link: p.geo_link, credit: p.geo_credit, license: p.geo_license,
        reference: p.geo_reference, raw: p.geo_raw, checked: p.geo_checked_on
      } : undefined,
      destinationIds: [cityId],
      access: accessNote ? {
        note: accessNote,
        sourceId: p.access_source_id ? originOf(p.access_source_id) : undefined,
        checked: p.access_checked_on
      } : undefined,
      photos: photos.filter(ph => ph.poi_id === p.id).map(ph => ({
        id: ph.id, title: ph.title, author: ph.author, license: ph.license,
        licenseUrl: ph.license_url, source: ph.source_url, file: ph.file_url,
        label: ph.label, caption: ph.caption
      }))
    })
  }

  const collections = []
  for (const t of tours) {
    const origin = t.origin_id
    collections.push({
      id: origin,
      stableId: t.id,
      title: await translated(`walk.${origin}.title`, t.title),
      focus: t.focus ? await translated(`walk.${origin}.focus`, t.focus) : t.focus,
      tip: await translated(`walk.${origin}.tip`, t.tip),
      placeIds: stops.filter(s => s.tour_id === t.id).map(s => originOf(s.poi_id)),
      destinationIds: [cityId]
    })
  }

  const contexts = []
  for (const x of stories) {
    const origin = x.origin_id
    const title = await translated(`story.${origin}.title`, x.title)
    const short = await translated(`story.${origin}.short`, x.short_text)
    const long = await translated(`story.${origin}.long`, x.long_text)
    const fully = lang === 'es' || (title !== x.title || short !== x.short_text || long !== x.long_text)
    contexts.push({
      id: origin,
      stableId: x.id,
      title: fully || lang === 'es' ? title : x.title,
      topic: x.topic,
      period: x.period,
      year: x.year,
      kind: x.kind,
      short: fully || lang === 'es' ? short : x.short_text,
      long: fully || lang === 'es' ? long : x.long_text,
      sourceIds: storySources.filter(s => s.story_id === x.id).map(s => originOf(s.source_id)),
      placeIds: storyPois.filter(s => s.story_id === x.id).map(s => originOf(s.poi_id)),
      collectionIds: storyTours.filter(s => s.story_id === x.id).map(s => originOf(s.tour_id)),
      destinationIds: [cityId],
      locale: fully && lang !== 'es' ? lang : 'es-ES',
      status: x.status,
      updatedOn: x.updated_on,
      verifiedOn: x.verified_on,
      license: x.license
    })
  }

  const dest = destinations.map(d => ({
    id: d.id,
    name: d.id === cityId ? cityName : d.name,
    type: d.type,
    parentId: d.parent_id
  }))

  return {
    schemaVersion: '2.0',
    revision: city.revision,
    locale: lang === 'es' ? 'es-ES' : lang,
    destinations: dest,
    places,
    sources: sources.map(s => ({id: s.origin_id, title: s.title, url: s.url, date: s.consulted_on})),
    collections,
    contexts,
    meta: {
      key: city.id,
      namespace: city.namespace,
      country: city.country_code,
      countryName: await translated('city.country', city.country_name),
      zone: city.timezone,
      bbox: city.bbox_json ? JSON.parse(city.bbox_json) : null,
      art: city.art,
      description: await translated('city.description', city.description),
      defaultLocale: city.default_locale,
      locales: ['es-ES', 'en', 'fr', 'de', 'it', 'pt'],
      periodOrder: city.period_order_json ? JSON.parse(city.period_order_json) : [],
      fictional: false,
      labels: [city.id, city.country_name, city.timezone, city.art]
    }
  }
}

export async function cityEtag(env, cityId, locale) {
  const city = await env.DB.prepare('SELECT revision, updated_at FROM cities WHERE id = ?').bind(cityId).first()
  if (!city) return null
  // The last figure is the shape of the answer: raise it when the same data is served differently.
  return `"${cityId}-${localeCode(locale)}-${city.revision}-${city.updated_at}-2"`
}

export {LOCALES}
