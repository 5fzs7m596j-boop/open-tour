import {handleAccounts} from './accounts.js'
import {handleAdmin} from './admin.js'
import {applySiteHeaders, siteConfig} from './config.js'
import {moderate, receiveContribution} from './contributions.js'
import {fail} from './http.js'
import {handlePublicApi} from './public-api.js'
import {handleSeo, sitemap} from './seo.js'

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

      if (request.method === 'OPTIONS' && path.startsWith('/api/')) {
        return applySiteHeaders(new Response(null, {status: 204, headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-None-Match, If-Match',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS'
        }}), env)
      }

      if (path === '/robots.txt') {
        const cfg = siteConfig(env)
        const body = cfg.indexable
          ? `User-agent: *\nAllow: /\n\nSitemap: ${cfg.site}/sitemap.xml\n`
          : 'User-agent: *\nAllow: /\n'
        return applySiteHeaders(new Response(body, {headers: {'Content-Type': 'text/plain; charset=utf-8'}}), env)
      }
      if (path === '/sitemap.xml') return applySiteHeaders(await sitemap(env), env)

      if (path === '/api/aportar' || path === '/api/v1/aportar') {
        if (request.method !== 'POST') return applySiteHeaders(fail('Método no válido', 405), env)
        return applySiteHeaders(await receiveContribution(env, request), env)
      }
      if (path === '/api/moderar' || path === '/api/v1/moderar') {
        return applySiteHeaders(await moderate(env, request), env)
      }

      if (path.startsWith('/api/')) {
        const pub = await handlePublicApi(env, request, path)
        if (pub) return applySiteHeaders(pub, env)
        const acc = await handleAccounts(env, request, path)
        if (acc) return applySiteHeaders(acc, env)
        const adm = await handleAdmin(env, request, path)
        if (adm) return applySiteHeaders(adm, env)
        return applySiteHeaders(fail('No encontrado', 404), env)
      }

      if (path === '/admin' || path === '/admin/') {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/admin/index.html', url.origin)), env)
      }
      if (path === '/moderar' || path === '/moderar/') {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/moderar/index.html', url.origin)), env)
      }
      // The translation tool also answers under each language prefix, as in the earlier static site.
      if (/^(\/(en|fr|de|it|pt))?\/traducir$/.test(path)) {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/traducir/index.html', url.origin)), env)
      }
      if (path === '/cuenta' || path === '/cuenta/') {
        return applySiteHeaders(await env.ASSETS.fetch(new URL('/cuenta/index.html', url.origin)), env)
      }

      if (path === '/' || path === '/index.html') return applySiteHeaders(await spa(env, request, 'es'), env)
      const langHome = path.match(/^\/(en|fr|de|it|pt)$/)
      if (langHome) return applySiteHeaders(await spa(env, request, langHome[1]), env)

      if (!isAssetPath(path)) {
        const seo = await handleSeo(env, request, path)
        if (seo) return applySiteHeaders(seo, env)
      }

      const asset = await env.ASSETS.fetch(request)
      if (asset.status !== 404) return applySiteHeaders(asset, env)
      if (request.headers.get('Accept')?.includes('text/html')) return applySiteHeaders(await spa(env, request, 'es'), env)
      return applySiteHeaders(asset, env)
    } catch (err) {
      const status = err?.status || 500
      return applySiteHeaders(fail(status === 500 ? 'Error interno' : err.message, status), env)
    }
  }
}
