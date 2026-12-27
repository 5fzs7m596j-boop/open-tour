import {loadCityCatalog, listPublishedCities, localeCode} from './catalog.js'
import {siteConfig} from './config.js'
import {escapeHtml, html} from './http.js'

function slug(s) {
  return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function page({cfg, lang, title, description, body, path}) {
  const robots = cfg.indexable ? 'index,follow' : 'noindex,nofollow'
  const canonical = cfg.site ? `<link rel="canonical" href="${escapeHtml(cfg.site + path)}">` : ''
  return html(`<!doctype html><html lang="${escapeHtml(lang)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="${robots}">
${canonical}
<style>
body{margin:0;background:#fff;color:#17211e;font:18px/1.55 Barlow,system-ui,sans-serif}
header,main,footer{max-width:760px;margin:auto;padding:16px 20px}
h1,h2{font-family:"Barlow Condensed",Barlow,sans-serif}
.plate{display:inline-block;background:#1d4e9e;color:#fff;border-radius:9px;padding:.3em .55em}
a{color:#1d4e9e}.legend{color:#9b2c4a}.observation{color:#1e6b52}
</style></head><body>
<header><a href="/">${escapeHtml(cfg.brand)}</a></header>
<main>${body}</main>
<footer><p>${escapeHtml(cfg.name || cfg.brand)}${cfg.mail ? ' · ' + escapeHtml(cfg.mail) : ''}</p></footer>
</body></html>`, 200, {'Cache-Control': 'public, max-age=300'})
}

export async function handleSeo(env, request, path) {
  const cfg = siteConfig(env)
  const parts = path.replace(/\/$/, '').split('/').filter(Boolean)
  let lang = 'es'
  if (parts[0] && ['en', 'fr', 'de', 'it', 'pt'].includes(parts[0])) lang = parts.shift()
  if (!parts.length) return null

  if (parts[0] === 'sobre' || parts[0] === 'about' || parts[0] === 'a-propos') {
    return page({
      cfg, lang, path,
      title: `${cfg.brand} · Cómo se hace esta guía`,
      description: 'Paseos a pie con historias, leyendas y fuentes.',
      body: `<h1>Cómo se hace esta guía</h1><p>Los textos citan sus fuentes. El recorrido no se ha comprobado todavía en la calle.</p>`
    })
  }

  const cities = await listPublishedCities(env, lang)
  const city = cities.find(c => c.id === parts[0])
  if (!city) return null
  const catalog = await loadCityCatalog(env, city.id, lang)
  if (!catalog) return null
  const prefix = lang === 'es' ? `/${city.id}` : `/${lang}/${city.id}`

  if (parts.length === 1) {
    const items = catalog.collections.map(t => `<li><a href="${prefix}/${slug(t.title) || t.id}/">${escapeHtml(t.title)}</a>: ${escapeHtml(t.tip || '')}</li>`).join('')
    const places = catalog.places.map(p => `<li><a href="${prefix}/${slug(p.name) || p.id}/">${escapeHtml(p.name)}</a></li>`).join('')
    return page({
      cfg, lang, path: prefix + '/',
      title: `Qué ver en ${city.name} a pie | ${cfg.brand}`,
      description: city.description || city.name,
      body: `<h1 class="plate">${escapeHtml(city.name)}</h1><p>${escapeHtml(city.description || '')}</p>
<p>${catalog.collections.length} paseos, ${catalog.places.length} lugares. Gratis y sin registro.</p>
<h2>Paseos</h2><ul>${items}</ul><h2>Lugares</h2><ul>${places}</ul>
<p><a href="/#/${city.id}">Abrir el mapa</a></p>`
    })
  }

  const place = catalog.places.find(p => slug(p.name) === parts[1] || p.id === parts[1])
  if (place && parts.length === 2) {
    const stories = catalog.contexts.filter(s => s.placeIds.includes(place.id))
    const photos = (place.photos || []).map(ph => `<figure><img src="${escapeHtml(ph.file)}" alt="${escapeHtml(ph.caption || ph.title)}"><figcaption>${escapeHtml(ph.caption || '')} · ${escapeHtml(ph.author || '')} · ${escapeHtml(ph.license || '')}</figcaption></figure>`).join('')
    const blocks = stories.map(s => `<article><p class="${s.kind}">${s.kind === 'legend' ? 'Leyenda' : s.kind === 'observation' ? 'Para mirar' : 'Historia'}</p><h2>${escapeHtml(s.title)}</h2><p>${escapeHtml(s.short)}</p><p>${escapeHtml(s.long)}</p></article>`).join('')
    return page({
      cfg, lang, path: `${prefix}/${slug(place.name) || place.id}/`,
      title: `${place.name} · ${city.name} | ${cfg.brand}`,
      description: stories[0]?.short || place.name,
      body: `<h1 class="plate">${escapeHtml(place.name)}</h1>${photos}${blocks}<p><a href="/#/${city.id}">Ver en el mapa</a></p>`
    })
  }

  const tour = catalog.collections.find(t => slug(t.title) === parts[2] || t.id === parts[2] || t.id === parts[1])
  if (tour) {
    const stops = tour.placeIds.map(id => catalog.places.find(p => p.id === id)).filter(Boolean)
    return page({
      cfg, lang, path,
      title: `${tour.title} · ${city.name} | ${cfg.brand}`,
      description: tour.tip || tour.title,
      body: `<h1>${escapeHtml(tour.title)}</h1><p>${escapeHtml(tour.tip || '')}</p><ol>${stops.map(p => `<li><a href="${prefix}/${slug(p.name) || p.id}/">${escapeHtml(p.name)}</a></li>`).join('')}</ol>`
    })
  }
  return null
}

export async function sitemap(env) {
  const cfg = siteConfig(env)
  if (!cfg.site) return new Response('User-agent: *\nAllow: /\n', {headers: {'Content-Type': 'text/plain; charset=utf-8'}})
  const cities = await listPublishedCities(env, 'es')
  const urls = [`${cfg.site}/`, ...cities.map(c => `${cfg.site}/${c.id}/`)]
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${escapeHtml(u)}</loc></url>`).join('')}</urlset>`
  return new Response(xml, {headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300'}})
}

export {localeCode}
