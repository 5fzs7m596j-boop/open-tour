import {handleAccounts} from './accounts.js'
import {handleAdmin} from './admin.js'
import {applySiteHeaders, isPrivateApi, siteConfig} from './config.js'
import {moderate, receiveContribution} from './contributions.js'
import {fail} from './http.js'
import {handlePublicApi} from './public-api.js'
import {handleSeo, notFound, sitemap} from './seo.js'

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const PUBLIC_READ = /^\/api\/(v1\/)?(config|i18n|cities|tours|export|aportes|openapi\.json)(\/|$)/

function isAssetPath(path) {
  return /\.(?:js|mjs|css|png|jpe?g|webp|svg|woff2|webmanifest|txt|json|map)$/i.test(path)
}

async function spa(env, request, lang = 'es') {
  const url = new URL(request.url)
  const asset = await env.ASSETS.fetch(new URL(lang === 'es' ? '/index.html' : `/${lang}/index.html`, url.origin))
  if (asset.ok) return asset
  return env.ASSETS.fetch(new URL('/index.html', url.origin))
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url)
      const path = url.pathname.replace(/\/+$/, '') || '/'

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
      if (path === '/sitemap.xml') return applySiteHeaders(await sitemap(env), env, request)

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
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/admin/index.html', url.origin)), env, request)
      }
      if (path === '/moderar' || path === '/moderar/') {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/moderar/index.html', url.origin)), env, request)
      }
      // The translation tool also answers under each language prefix, as in the earlier static site.
      if (/^(\/(en|fr|de|it|pt))?\/traducir$/.test(path)) {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/traducir/index.html', url.origin)), env, request)
      }
      if (path === '/cuenta' || path === '/cuenta/') {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/cuenta/index.html', url.origin)), env, request)
      }

      if (path === '/' || path === '/index.html') return applySiteHeaders(await spa(env, request, 'es'), env, request)
      const langHome = path.match(/^\/(en|fr|de|it|pt)$/)
      if (langHome) return applySiteHeaders(await spa(env, request, langHome[1]), env, request)

      if (!isAssetPath(path)) {
        const seo = await handleSeo(env, request, path)
        if (seo) return applySiteHeaders(seo, env, request)
      }

      const asset = await env.ASSETS.fetch(request)
      if (asset.status === 404 && request.headers.get('Accept')?.includes('text/html')) return applySiteHeaders(notFound(env, path), env, request)
      return applySiteHeaders(asset, env, request)
    } catch (err) {
      const status = err?.status || 500
      return applySiteHeaders(fail(status === 500 ? 'Error interno' : err.message, status), env, request)
    }
  }
}
