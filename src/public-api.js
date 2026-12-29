import {listPublishedCities, loadCityCatalog, localeCode} from './catalog.js'
import {siteConfig} from './config.js'
import {fail, json, sha256Hex} from './http.js'
import {publishedStories} from './contributions.js'

function cached(body, etag, request) {
  if (etag && request.headers.get('If-None-Match') === etag) {
    return new Response(null, {status: 304, headers: {'ETag': etag, 'Cache-Control': 'public, max-age=300'}})
  }
  return json(body, 200, {
    'Cache-Control': 'public, max-age=300',
    ...(etag ? {ETag: etag} : {}),
    'Access-Control-Allow-Origin': '*'
  })
}

// A translation can change without a new walk revision. Only invalidate the
// responses whose published content changed, including individual tours.
async function cachedCatalog(body, request) {
  const version = (await sha256Hex(JSON.stringify(body))).slice(0, 16)
  return cached(body, `"catalog-${version}"`, request)
}

export async function handlePublicApi(env, request, path) {
  const url = new URL(request.url)
  const locale = url.searchParams.get('locale') || url.searchParams.get('idioma') || 'es'

  if (path === '/api/v1/config' && request.method === 'GET') {
    const cfg = siteConfig(env)
    const langs = await env.DB.prepare('SELECT locale, name, offer FROM i18n_meta ORDER BY locale').all()
    return json({
      brand: cfg.brand,
      name: cfg.name,
      mail: cfg.mail,
      site: cfg.site,
      inviteOnly: cfg.inviteOnly,
      languages: langs.results || []
    }, 200, {'Cache-Control': 'public, max-age=60'})
  }

  if (path === '/api/v1/i18n' && request.method === 'GET') {
    const lang = localeCode(locale)
    if (lang === 'es') return cached({locale: 'es', strings: {}}, '"i18n-es"', request)
    const rows = await env.DB.prepare('SELECT key, value FROM i18n_ui WHERE locale = ?').bind(lang).all()
    const strings = Object.fromEntries((rows.results || []).map(r => [r.key, r.value]))
    // Hash the text: a corrected sentence does not change how many there are.
    const version = (await sha256Hex(JSON.stringify(strings))).slice(0, 16)
    return cached({locale: lang, strings}, `"i18n-${lang}-${version}"`, request)
  }

  if (path === '/api/v1/cities' && request.method === 'GET') {
    const cities = await listPublishedCities(env, locale, {checkCoverage: true})
    // Translations can change independently of the city revision.
    const version = (await sha256Hex(JSON.stringify(cities))).slice(0, 16)
    const etag = `"cities-${localeCode(locale)}-${version}"`
    return cached({cities}, etag, request)
  }

  const city = path.match(/^\/api\/v1\/cities\/([a-z0-9-]+)$/)
  if (city && request.method === 'GET') {
    const catalog = await loadCityCatalog(env, city[1], locale)
    if (!catalog) return fail('No existe', 404)
    return cachedCatalog(catalog, request)
  }

  const tour = path.match(/^\/api\/v1\/tours\/([a-z0-9:-]+)$/)
  if (tour && request.method === 'GET') {
    const id = decodeURIComponent(tour[1])
    const row = id.includes(':')
      ? await env.DB.prepare(`SELECT * FROM tours WHERE id = ? AND status = 'published'`).bind(id).first()
      : await env.DB.prepare(`SELECT * FROM tours WHERE origin_id = ? AND status = 'published'`).bind(id).first()
    if (!row) return fail('No existe', 404)
    const catalog = await loadCityCatalog(env, row.city_id, locale)
    const found = catalog.collections.find(c => c.id === row.origin_id)
    if (!found) return fail('No existe', 404)
    return cachedCatalog({
      tour: found, city: catalog.meta,
      places: catalog.places.filter(p => found.placeIds.includes(p.id)),
      stories: catalog.contexts.filter(s => s.collectionIds.includes(found.id))
    }, request)
  }

  const exp = path.match(/^\/api\/v1\/export\/([a-z0-9-]+)$/)
  if (exp && request.method === 'GET') {
    const catalog = await loadCityCatalog(env, exp[1], locale)
    if (!catalog) return fail('No existe', 404)
    return cachedCatalog(catalog, request)
  }

  if ((path === '/api/aportes' || path === '/api/v1/aportes') && request.method === 'GET') {
    const city = url.searchParams.get('ciudad') || ''
    return json({historias: await publishedStories(env, city)}, 200, {'Cache-Control': 'public, max-age=300'})
  }

  if (path === '/api/v1/openapi.json' && request.method === 'GET') {
    return cached({
      openapi: '3.0.3',
      info: {title: siteConfig(env).brand, version: '1.0.0'},
      paths: {
        '/api/v1/cities': {get: {summary: 'Ciudades publicadas'}},
        '/api/v1/cities/{city}': {get: {summary: 'Catálogo de una ciudad'}},
        '/api/v1/tours/{tour}': {get: {summary: 'Un tour publicado'}},
        '/api/v1/export/{city}': {get: {summary: 'Exportación de una ciudad'}}
      }
    }, '"openapi-1"', request)
  }

  return null
}
