import {loadCityCatalog, listPublishedCities, localeCode, translatedText, LOCALES} from './catalog.js'
import {siteConfig} from './config.js'
import {photoAt, photoLarge, photoSmall} from '../packages/core/photos.mjs'
import {escapeHtml, html} from './http.js'
import {BETA_CSS, betaBanner, iconLinks, shareImage, socialTags, TEXT} from './meta.js'

// Published addresses. They are fixed here so that editing a translation in D1 cannot move them.
const WALKS = {es: 'paseos', en: 'walks', fr: 'promenades', de: 'spaziergaenge', it: 'passeggiate', pt: 'passeios'}
const ABOUT = {es: 'sobre', en: 'about', fr: 'a-propos', de: 'ueber', it: 'informazioni', pt: 'sobre'}

function slug(s) {
  return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const homePath = lang => lang === 'es' ? '/' : `/${lang}/`
const aboutPath = lang => `${homePath(lang)}${ABOUT[lang]}/`
const cityPath = (lang, cityId) => `${homePath(lang)}${cityId}/`
export const placePath = (lang, cityId, id, name) => `${cityPath(lang, cityId)}${slug(name) || id}/`
const walkPath = (lang, cityId, id, title) => `${cityPath(lang, cityId)}${WALKS[lang]}/${slug(title) || id}/`

const findBySlug = (list, key, field) => list.find(x => slug(x[field]) === key)
const findById = (list, key) => list.find(x => x.id === key)

// Until a translation arrives, the language-specific URL uses the Spanish name.
// Resolve those old links by id, keeping the localized page and its current canonical.
async function spanishAlias(env, cityId, key, walkOnly, catalog) {
  const {results} = await env.DB.prepare(
    `SELECT 'place' AS kind, origin_id, name FROM pois WHERE city_id = ? AND status = 'published'
     UNION ALL SELECT 'tour', origin_id, title FROM tours WHERE city_id = ? AND status = 'published'`
  ).bind(cityId, cityId).all()
  const match = results.find(row => (!walkOnly || row.kind === 'tour') && slug(row.name) === key)
  if (!match) return {}
  return match.kind === 'place'
    ? {place: findById(catalog.places, match.origin_id)}
    : {tour: findById(catalog.collections, match.origin_id)}
}

function webUrl(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null
  } catch {
    return null
  }
}

function sourceList(story, sources, lang) {
  const items = story.sourceIds.map(id => findById(sources, id)).filter(Boolean).map(source => {
    const url = webUrl(source.url)
    const title = escapeHtml(source.title || source.url)
    return url ? `<li><a href="${escapeHtml(url)}" rel="noopener noreferrer">${title}</a></li>` : `<li>${title}</li>`
  })
  return items.length ? `<div class="sources"><h3>${TEXT[lang].sources}</h3><ul>${items.join('')}</ul></div>` : ''
}

function photoFigure(photo) {
  const caption = [photo.caption || '', photo.author || '', photo.license || ''].map(escapeHtml).join(' · ')
  return `<figure><picture><source media="(max-width: 600px)" srcset="${escapeHtml(photoAt(photo.file, photoSmall))}"><img src="${escapeHtml(photoAt(photo.file, photoLarge))}" alt="${escapeHtml(photo.caption || photo.title)}" loading="lazy" decoding="async"></picture><figcaption>${caption}</figcaption></figure>`
}

function alternateLinks(site, alternates) {
  if (!site || !alternates) return ''
  const link = (lang, path) => `<link rel="alternate" hreflang="${lang}" href="${escapeHtml(site + path)}">`
  return Object.entries(alternates).map(([lang, path]) => link(lang, path)).join('')
    + link('x-default', alternates.en || alternates.es)
}

function canonicalLinks(site, path, alternates) {
  if (!site || !path) return ''
  return `<link rel="canonical" href="${escapeHtml(site + path)}">` + alternateLinks(site, alternates)
}

export function homeLinks(site, lang) {
  const paths = Object.fromEntries(LOCALES.map(locale => [locale, homePath(locale)]))
  return canonicalLinks(site, homePath(lang), paths)
}

function page({cfg, lang, title, description, body, path, alternates, base, image, status = 200}) {
  const robots = cfg.indexable && status === 200 ? 'index,follow' : 'noindex,nofollow'
  return html(`<!doctype html><html lang="${escapeHtml(lang)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="${robots}">
${iconLinks(lang)}
${base ? socialTags({brand: cfg.brand, lang, title, description, base, path, image}) : ''}
${canonicalLinks(cfg.site, path, alternates)}
<style>
body{margin:0;background:#fff;color:#17211e;font:18px/1.55 Barlow,system-ui,sans-serif}
header,main,footer{max-width:760px;margin:auto;padding:16px 20px}
h1,h2{font-family:"Barlow Condensed",Barlow,sans-serif}
.plate{display:inline-block;background:#1d4e9e;color:#fff;border-radius:9px;padding:.3em .55em}
img{max-width:100%;height:auto;display:block;border-radius:10px}figure{margin:1em 0}figcaption{font-size:14px;color:#566560}
a{color:#1d4e9e}.legend{color:#9b2c4a}.observation{color:#1e6b52}
.start{display:inline-block;padding:12px 18px;border-radius:10px;background:#1d4e9e;color:white;font-weight:600;text-decoration:none}
.start:hover,.start:focus-visible{text-decoration:underline}
.access{display:block;color:#4a3a06;background:#fff4d1;border-radius:8px;padding:8px 12px;margin:6px 0 16px}
.unchecked{display:block;margin-bottom:6px;color:#566560}
article{margin:2em 0}.sources{border-top:1px solid #d5dbd8;font-size:15px;color:#566560;overflow-wrap:anywhere}.sources h3{margin:.6em 0 .2em;font:600 15px/1.4 Barlow,system-ui,sans-serif}.sources ul{margin:0;padding-left:1.2em}

${BETA_CSS}
</style></head><body>
${betaBanner(lang)}
<header><a href="${homePath(lang)}">${escapeHtml(cfg.brand)}</a></header>
<main>${body}</main>
<footer><p>${escapeHtml(cfg.name || cfg.brand)}${cfg.mail ? ' · ' + escapeHtml(cfg.mail) : ''}</p></footer>
</body></html>`, status, {'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store'})
}

const NOT_FOUND = {
  es: ['Página no encontrada', 'Aquí no hay nada. Puede que el enlace esté mal escrito o que la página ya no exista.', 'Ir a la portada'],
  en: ['Page not found', 'There is nothing here. The link may be mistyped or the page may no longer exist.', 'Go to the home page'],
  de: ['Seite nicht gefunden', 'Hier gibt es nichts. Vielleicht ist der Link falsch geschrieben oder die Seite existiert nicht mehr.', 'Zur Startseite'],
  fr: ['Page introuvable', 'Il n’y a rien ici. Le lien est peut-être mal écrit ou la page n’existe plus.', 'Aller à l’accueil'],
  it: ['Pagina non trovata', 'Qui non c’è niente. Forse il link è scritto male o la pagina non esiste più.', 'Vai alla pagina iniziale'],
  pt: ['Página não encontrada', 'Aqui não há nada. A ligação pode estar mal escrita ou a página já não existe.', 'Ir para a página inicial']
}

export function notFound(env, path) {
  const cfg = siteConfig(env)
  const first = path.split('/')[1]
  const lang = LOCALES.includes(first) ? first : 'es'
  const [title, text, home] = NOT_FOUND[lang]
  return page({
    cfg, lang, status: 404,
    title: `${title} | ${cfg.brand}`,
    description: text,
    body: `<h1>${title}</h1><p>${text}</p><p><a href="${homePath(lang)}">${home}</a></p>`
  })
}

// Languages in which a city is translated, with the name of one of its places or walks in each.
async function namesByLang(env, cityId, key, spanish) {
  const rows = await env.DB.prepare(
    `SELECT locale, key, text, origin_hash FROM i18n_fields WHERE city_id = ? AND key IN ('city.name', ?)`
  ).bind(cityId, key || 'city.name').all()
  const city = await env.DB.prepare('SELECT name FROM cities WHERE id = ?').bind(cityId).first()
  const names = {}
  for (const lang of LOCALES) {
    const row = k => (rows.results || []).find(r => r.locale === lang && r.key === k)
    if (lang !== 'es' && await translatedText(row('city.name'), city.name, null) === null) continue
    names[lang] = key && lang !== 'es' ? await translatedText(row(key), spanish, spanish) : spanish
  }
  return names
}

async function alternatesFor(env, cfg, cityId, kind, entity) {
  if (!cfg.site) return null
  if (!entity) {
    const names = await namesByLang(env, cityId)
    return Object.fromEntries(Object.keys(names).map(lang => [lang, cityPath(lang, cityId)]))
  }
  const [table, column, key, build] = kind === 'place'
    ? ['pois', 'name', `place.${entity.id}.name`, placePath]
    : ['tours', 'title', `walk.${entity.id}.title`, walkPath]
  const row = await env.DB.prepare(`SELECT ${column} AS text FROM ${table} WHERE id = ?`).bind(entity.stableId).first()
  const names = await namesByLang(env, cityId, key, row.text)
  return Object.fromEntries(Object.entries(names).map(([lang, name]) => [lang, build(lang, cityId, entity.id, name)]))
}

export async function handleSeo(env, request, path) {
  const cfg = siteConfig(env)
  const base = cfg.site || new URL(request.url).origin
  const parts = path.replace(/\/$/, '').split('/').filter(Boolean)
  let lang = 'es'
  if (parts[0] && parts[0] !== 'es' && LOCALES.includes(parts[0])) lang = parts.shift()
  if (!parts.length) return null
  const text = TEXT[lang]

  if (parts.length === 1 && Object.values(ABOUT).includes(parts[0])) {
    return page({
      cfg, lang, base, path: aboutPath(lang),
      alternates: Object.fromEntries(LOCALES.map(l => [l, aboutPath(l)])),
      title: `${cfg.brand} · ${text.aboutTitle}`,
      description: text.lead,
      body: `<h1>${text.aboutTitle}</h1><p>${text.aboutBody}</p>`
    })
  }

  const cities = await listPublishedCities(env, lang)
  const city = cities.find(c => c.id === parts[0])
  if (!city || parts.length > 3) return null
  const catalog = await loadCityCatalog(env, city.id, lang)
  if (!catalog) return null
  const toPlace = p => placePath(lang, city.id, p.id, p.name)
  const toWalk = t => walkPath(lang, city.id, t.id, t.title)
  const mapLink = `${homePath(lang)}#/${encodeURIComponent(city.id)}`
  const openWalk = (walk, stop) => {
    const url = walk ? mapLink + '/' + encodeURIComponent(walk.id) + (stop ? '/' + encodeURIComponent(stop.id) : '') : mapLink
    const label = !walk ? text.openMap : stop ? text.onMap : text.startWalk
    return `<p><small class="unchecked">${text.unchecked}</small><a class="start" href="${url}">${label}</a></p>`
  }
  const access = stop => {
    if (!stop.access?.note) return ''
    const source = findById(catalog.sources, stop.access.sourceId)
    const url = webUrl(source?.url)
    const credit = url ? ` <a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(source.title || url)}</a>` : ''
    return `<small class="access">${escapeHtml(stop.access.note)}${credit}</small>`
  }

  if (parts.length === 1) {
    const items = catalog.collections.map(t => `<li><a href="${toWalk(t)}">${escapeHtml(t.title)}</a>: ${escapeHtml(t.tip || '')}</li>`).join('')
    const places = catalog.places.map(p => `<li><a href="${toPlace(p)}">${escapeHtml(p.name)}</a></li>`).join('')
    return page({
      cfg, lang, base, image: shareImage(city.id), path: cityPath(lang, city.id),
      alternates: await alternatesFor(env, cfg, city.id),
      title: `${text.cityTitle(city.name)} | ${cfg.brand}`,
      description: city.description || city.name,
      body: `<h1 class="plate">${escapeHtml(city.name)}</h1><p>${escapeHtml(city.description || '')}</p>
<p>${text.counts(catalog.collections.length, catalog.places.length)}</p>
<h2>${text.walks}</h2><ul>${items}</ul><h2>${text.places}</h2><ul>${places}</ul>
<p><a href="${mapLink}">${text.openMap}</a></p>`
    })
  }

  // /city/name is a place or a walk; /city/paseos/name (or the localized word) is always a walk.
  let place, tour
  if (parts.length === 2) {
    const key = parts[1]
    place = findBySlug(catalog.places, key, 'name')
    tour = place ? null : findBySlug(catalog.collections, key, 'title')
    if (!place && !tour) {
      place = findById(catalog.places, key)
      tour = place ? null : findById(catalog.collections, key)
    }
  } else if (parts[1] === WALKS[lang] || parts[1] === WALKS.es) {
    tour = findBySlug(catalog.collections, parts[2], 'title') || findById(catalog.collections, parts[2])
  } else return null

  if (!place && !tour && lang !== 'es') {
    const alias = await spanishAlias(env, city.id, parts.at(-1), parts.length === 3, catalog)
    place = alias.place
    tour = alias.tour
  }

  if (place) {
    // Prefer the most complete walk through the stop, as in the original guide.
    const walk = catalog.collections.filter(t => t.placeIds.includes(place.id)).sort((a, b) => b.placeIds.length - a.placeIds.length)[0]
    const stories = catalog.contexts.filter(s => s.placeIds.includes(place.id))
    const photos = (place.photos || []).map(photoFigure).join('')
    const blocks = stories.map(s => `<article><p class="${s.kind}">${s.kind === 'legend' ? text.legend : s.kind === 'observation' ? text.observation : text.history}</p><h2>${escapeHtml(s.title)}</h2><p>${escapeHtml(s.short)}</p><p>${escapeHtml(s.long)}</p>${sourceList(s, catalog.sources, lang)}</article>`).join('')
    return page({
      cfg, lang, base, image: shareImage(city.id), path: toPlace(place),
      alternates: await alternatesFor(env, cfg, city.id, 'place', place),
      title: `${place.name} · ${city.name} | ${cfg.brand}`,
      description: stories[0]?.short || place.name,
      body: `<h1 class="plate">${escapeHtml(place.name)}</h1>${access(place)}${openWalk(walk, place)}${photos}${blocks}`
    })
  }

  if (tour) {
    const stops = tour.placeIds.map(id => findById(catalog.places, id)).filter(Boolean)
    const items = stops.map(p => `<li><a href="${toPlace(p)}">${escapeHtml(p.name)}</a>${access(p)}</li>`).join('')
    return page({
      cfg, lang, base, image: shareImage(city.id), path: toWalk(tour),
      alternates: await alternatesFor(env, cfg, city.id, 'walk', tour),
      title: `${tour.title} · ${city.name} | ${cfg.brand}`,
      description: tour.tip || tour.title,
      body: `<h1>${escapeHtml(tour.title)}</h1><p>${escapeHtml(tour.tip || '')}</p>${openWalk(tour)}<ol>${items}</ol>`
    })
  }
  return null
}

// A handful of bulk queries: loading every catalog would exceed the D1 per-request query limit.
async function sitemapPaths(env) {
  const cities = await listPublishedCities(env, 'es')
  const [pois, tours, fields] = await env.DB.batch([
    env.DB.prepare(`SELECT city_id, origin_id, name AS text FROM pois WHERE status = 'published' ORDER BY city_id, name`),
    env.DB.prepare(`SELECT city_id, origin_id, title AS text FROM tours WHERE status = 'published' ORDER BY city_id, origin_id`),
    env.DB.prepare(`SELECT city_id, locale, key, text, origin_hash FROM i18n_fields WHERE key = 'city.name' OR key LIKE 'place.%.name' OR key LIKE 'walk.%.title'`)
  ])
  const byKey = new Map((fields.results || []).map(r => [`${r.city_id} ${r.locale} ${r.key}`, r]))
  const paths = LOCALES.flatMap(lang => [homePath(lang), aboutPath(lang)])
  for (const city of cities) {
    for (const lang of LOCALES) {
      const row = key => byKey.get(`${city.id} ${lang} ${key}`)
      if (lang !== 'es' && await translatedText(row('city.name'), city.name, null) === null) continue
      const named = (spanish, key) => lang === 'es' ? spanish : translatedText(row(key), spanish, spanish)
      paths.push(cityPath(lang, city.id))
      for (const p of (pois.results || []).filter(x => x.city_id === city.id)) {
        paths.push(placePath(lang, city.id, p.origin_id, await named(p.text, `place.${p.origin_id}.name`)))
      }
      for (const t of (tours.results || []).filter(x => x.city_id === city.id)) {
        paths.push(walkPath(lang, city.id, t.origin_id, await named(t.text, `walk.${t.origin_id}.title`)))
      }
    }
  }
  return paths
}

// OT_SITE decides the canonical domain; without it the addresses of the request are listed (and noindex stays).
export async function sitemap(env, origin) {
  const base = siteConfig(env).site || origin
  const urls = (await sitemapPaths(env)).map(path => base + path)
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${escapeHtml(u)}</loc></url>`).join('')}</urlset>`
  return new Response(xml, {headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300'}})
}

// Editorial texts are data: flattened to one line and unable to open a Markdown link of their own.
const line = s => String(s ?? '').replace(/\s+/g, ' ').replace(/[[\]<>]/g, '').trim()

export async function llmsText(env, origin) {
  const cfg = siteConfig(env)
  const base = cfg.site || origin
  const link = (name, path) => `[${line(name)}](${base}${path})`
  const cities = await listPublishedCities(env, 'es')
  const [tours, names] = await env.DB.batch([
    env.DB.prepare(`SELECT city_id, origin_id, title, tip FROM tours WHERE status = 'published' ORDER BY city_id, origin_id`),
    env.DB.prepare(`SELECT city_id, locale, text, origin_hash FROM i18n_fields WHERE key = 'city.name'`)
  ])
  const out = [`# ${line(cfg.brand)}`, '', `> ${TEXT.es.lead} Gratis y sin registro. El recorrido no se ha comprobado todavía en la calle.`, '', '## Ciudades y paseos']
  for (const city of cities) {
    out.push('', `### ${link(city.name, cityPath('es', city.id))}`, '', line(city.description), '')
    for (const t of (tours.results || []).filter(x => x.city_id === city.id)) {
      out.push(`- ${link(t.title, walkPath('es', city.id, t.origin_id, t.title))}: ${line(t.tip)}`)
    }
  }
  out.push('', '## Otros idiomas', '')
  for (const lang of LOCALES.filter(l => l !== 'es')) {
    const translated = []
    for (const city of cities) {
      const row = (names.results || []).find(x => x.city_id === city.id && x.locale === lang)
      const name = await translatedText(row, city.name, null)
      if (name !== null) translated.push(link(name, cityPath(lang, city.id)))
    }
    out.push(`- ${link(lang, homePath(lang))}: ${translated.join(', ')}`)
  }
  out.push('', '## Más', '', `- ${link(TEXT.es.aboutTitle, aboutPath('es'))}`, `- ${link('Sitemap', '/sitemap.xml')}`, `- ${link('API pública', '/api/v1/openapi.json')}`, '')
  return new Response(out.join('\n'), {headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300'}})
}

export {localeCode}
