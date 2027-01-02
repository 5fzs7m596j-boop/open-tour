import {handleAccounts} from './accounts.js'
import {handleAdmin} from './admin.js'
import {analyticsTags, clarityScript, withAnalytics} from './analytics.js'
import {applySiteHeaders, isPrivateApi, siteConfig} from './config.js'
import {moderate, receiveContribution} from './contributions.js'
import {receiveRating} from './feedback.js'
import {fail, json, sha256Hex} from './http.js'
import {manifest, socialTags, TEXT} from './meta.js'
import {handlePublicApi} from './public-api.js'
import {handleSeo, homeLinks, llmsText, notFound, sitemap} from './seo.js'

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const PUBLIC_READ = /^\/api\/(v1\/)?(config|i18n|cities|tours|export|aportes|openapi\.json)(\/|$)/

function isAssetPath(path) {
  return /\.(?:js|mjs|css|png|jpe?g|webp|svg|ico|woff2|webmanifest|txt|json|map)$/i.test(path)
}

const ASSET_TYPES = new Map(Object.entries({
  html: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  webmanifest: 'application/manifest+json; charset=utf-8',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  xml: 'application/xml; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  woff2: 'font/woff2'
}))

// Browsers keep the stored Content-Type through a 304, so a copy cached with a wrong one only heals
// if its ETag stops matching. Pages and the files nosniff blocks carry this mark on theirs.
const ETAG_MARK = '-t1'
const MARKED = new Set(['html', 'js', 'mjs', 'css', 'ico'])

// ASSETS only knows its own ETags: it gets back the marked ones, without the mark.
function unmarked(request) {
  const sent = request.headers.get('If-None-Match')
  if (sent === null) return request
  const ours = sent.split(',').filter(tag => tag.includes(`${ETAG_MARK}"`)).map(tag => tag.replace(`${ETAG_MARK}"`, '"'))
  const headers = new Headers(request.headers)
  if (ours.length) headers.set('If-None-Match', ours.join(','))
  else headers.delete('If-None-Match')
  return new Request(request, {headers})
}

// Assets uploaded through the API without a MIME part arrive untyped or as text/plain, and nosniff
// stops the browser from guessing. The type comes from the path asked for; extensionless ones are pages.
async function fetchAsset(env, request, input) {
  const name = new URL(request.url).pathname.split('/').pop()
  const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : 'html'
  const marked = MARKED.has(extension)
  const asset = await env.ASSETS.fetch(marked && input === request ? unmarked(request) : input)
  if (!asset.ok && asset.status !== 304) return asset
  const headers = new Headers(asset.headers)
  const etag = headers.get('ETag')
  if (marked && etag) headers.set('ETag', etag.replace(/"$/, `${ETAG_MARK}"`))
  const type = ASSET_TYPES.get(extension)
  const current = headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  const usable = current && current !== 'application/octet-stream' && (current !== 'text/plain' || extension === 'txt')
  if (asset.ok && type && !usable) headers.set('Content-Type', type)
  return new Response(asset.body, {status: asset.status, statusText: asset.statusText, headers})
}

async function spa(env, request, lang = 'es') {
  const url = new URL(request.url)
  const asset = await fetchAsset(env, request, new URL(lang === 'es' ? '/index.html' : `/${lang}/index.html`, url.origin))
  if (asset.ok) return withHomeMeta(env, request, asset, lang)
  return withHomeMeta(env, request, await fetchAsset(env, request, new URL('/index.html', url.origin)), 'es')
}

// The built page does not know its domain or brand: the sharing tags are written as it is served.
async function withHomeMeta(env, request, asset, lang) {
  if (!asset.ok) return asset
  const url = new URL(request.url)
  const cfg = siteConfig(env)
  const description = TEXT[lang].lead
  const tags = homeLinks(cfg.site, lang) + `<meta name="description" content="${description}">` + socialTags({
    brand: cfg.brand, lang, title: cfg.brand, description, base: cfg.site || url.origin, path: lang === 'es' ? '/' : `/${lang}/`
  })
  const headers = new Headers(asset.headers)
  headers.delete('Content-Length')
  const version = headers.get('ETag')?.replace(/^W\/|"/g, '')
  if (version) {
    const etag = `"${version}-${(await sha256Hex(tags + cfg.indexable + analyticsTags(env))).slice(0, 8)}"`
    headers.set('ETag', etag)
    if (request.headers.get('If-None-Match')?.replace(/^W\//, '') === etag) return new Response(null, {status: 304, headers})
  }
  let body = (await asset.text()).replace('<!--social-->', () => tags)
  // With a definitive domain the home is listed in the sitemap, so it must not ask to be left out.
  if (cfg.indexable) body = body.replace('<meta name="robots" content="noindex, nofollow">', '<meta name="robots" content="index, follow">')
  return new Response(body, {status: asset.status, headers})
}

// Files keep their names between builds, so nothing is immutable. HTML always revalidates.
const ASSET_CACHE = [
  [/^\/fonts\//, 'public, max-age=2592000, stale-while-revalidate=86400'],
  [/^\/(img\/|favicon\.ico$|apple-touch-icon\.png$)/, 'public, max-age=86400, stale-while-revalidate=604800'],
  [/^\/(admin|moderar|cuenta|traducir)\/[^/]+\.(js|css)$/, 'public, max-age=300, must-revalidate'],
  [/^\/sw\.js$/, 'no-cache']
]

function cacheAsset(path, asset) {
  const policy = (asset.ok || asset.status === 304) && ASSET_CACHE.find(([pattern]) => pattern.test(path))?.[1]
  if (!policy) return asset
  const headers = new Headers(asset.headers)
  headers.set('Cache-Control', policy)
  if (path === '/sw.js') headers.set('Content-Type', 'application/javascript; charset=utf-8')
  return new Response(asset.body, {status: asset.status, statusText: asset.statusText, headers})
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url)
      const path = url.pathname.replace(/\/+$/, '') || '/'
      const publicPage = response => withAnalytics(env, path, applySiteHeaders(response, env, request))

      if (url.protocol === 'http:' && !LOCAL_HOSTS.includes(url.hostname)) {
        url.protocol = 'https:'
        return applySiteHeaders(new Response(null, {status: 301, headers: {Location: url.href}}), env, request)
      }

      if (request.method === 'OPTIONS' && path.startsWith('/api/')) {
        // Only reads that need no credentials are offered to other origins.
        const headers = PUBLIC_READ.test(path) && !isPrivateApi(path) ? {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
          'Access-Control-Allow-Methods': 'GET,OPTIONS'
        } : {}
        return applySiteHeaders(new Response(null, {status: 204, headers}), env, request)
      }

      if (path === '/robots.txt') {
        const cfg = siteConfig(env)
        const body = cfg.indexable
          ? `User-agent: *\nAllow: /\n\nSitemap: ${cfg.site}/sitemap.xml\n`
          : 'User-agent: *\nAllow: /\n'
        return applySiteHeaders(new Response(body, {headers: {'Content-Type': 'text/plain; charset=utf-8'}}), env, request)
      }
      if (path === '/analytics/clarity.js') return applySiteHeaders(clarityScript(env) || fail('No encontrado', 404), env, request)
      if (path === '/sitemap.xml') return applySiteHeaders(await sitemap(env, url.origin), env, request)
      if (path === '/llms.txt') return applySiteHeaders(await llmsText(env, url.origin), env, request)
      if (path === '/manifest.webmanifest') {
        const lang = url.searchParams.get('lang')
        const body = manifest(siteConfig(env), Object.hasOwn(TEXT, lang) ? lang : 'es')
        return applySiteHeaders(json(body, 200, {'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600'}), env, request)
      }

      if (path === '/api/v1/feedback') return applySiteHeaders(await receiveRating(env, request), env, request)
      if (path === '/api/aportar' || path === '/api/v1/aportar') {
        if (request.method !== 'POST') return applySiteHeaders(fail('Método no válido', 405), env, request)
        return applySiteHeaders(await receiveContribution(env, request), env, request)
      }
      if (path === '/api/moderar' || path === '/api/v1/moderar') {
        return applySiteHeaders(await moderate(env, request), env, request)
      }

      if (path.startsWith('/api/')) {
        const pub = await handlePublicApi(env, request, path)
        if (pub) return applySiteHeaders(pub, env, request)
        const acc = await handleAccounts(env, request, path)
        if (acc) return applySiteHeaders(acc, env, request)
        const adm = await handleAdmin(env, request, path)
        if (adm) return applySiteHeaders(adm, env, request)
        return applySiteHeaders(fail('No encontrado', 404), env, request)
      }

      if (path === '/admin' || path === '/admin/') {
        return applySiteHeaders(await fetchAsset(env, request, new URL('/admin/index.html', url.origin)), env, request)
      }
      if (path === '/moderar' || path === '/moderar/') {
        return applySiteHeaders(await fetchAsset(env, request, new URL('/moderar/index.html', url.origin)), env, request)
      }
      // The account and translation pages also answer under each language prefix.
      if (/^(\/(en|fr|de|it|pt))?\/(cuenta|traducir)$/.test(path)) {
        return publicPage(await fetchAsset(env, request, new URL(path + '/index.html', url.origin)))
      }

      if (path === '/' || path === '/index.html') return publicPage(await spa(env, request, 'es'))
      const langHome = path.match(/^\/(en|fr|de|it|pt)$/)
      if (langHome) return publicPage(await spa(env, request, langHome[1]))

      if (!isAssetPath(path)) {
        const seo = await handleSeo(env, request, path)
        if (seo) return publicPage(seo)
      }

      const asset = cacheAsset(path, await fetchAsset(env, request, request))
      if (asset.status === 404 && request.headers.get('Accept')?.includes('text/html')) return publicPage(notFound(env, path))
      return applySiteHeaders(asset, env, request)
    } catch (err) {
      const status = err?.status || 500
      return applySiteHeaders(fail(status === 500 ? 'Error interno' : err.message, status), env, request)
    }
  }
}
