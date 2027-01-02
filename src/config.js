export function siteConfig(env) {
  const brand = String(env.OT_BRAND_NAME || 'Freeselftour').trim() || 'Freeselftour'
  const site = String(env.OT_SITE || '').trim().replace(/\/$/, '')
  const invite = String(env.OT_BETA_INVITE_ONLY || 'false').toLowerCase()
  return {
    brand,
    name: String(env.OT_NAME || '').trim(),
    mail: String(env.OT_MAIL || '').trim(),
    site,
    inviteOnly: invite === 'true' || invite === '1' || invite === 'si',
    indexable: Boolean(site)
  }
}

// The app and the city pages carry inline script or style. Hosts: OSM tiles and routing, Commons photos.
const SITE_CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: https://tile.openstreetmap.org https://commons.wikimedia.org https://upload.wikimedia.org https://thumb.wikimedia.org",
  "connect-src 'self' https://routing.openstreetmap.de",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'"
].join('; ')

// Pages where someone types a key or a password run only their own files.
const TOOL_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const TOOL_PATH = /^\/(admin|moderar|((en|fr|de|it|pt)\/)?(cuenta|traducir))(\/|$)/
const PRIVATE_API = /^\/api\/(v1\/)?(me|auth|admin|moderar)(\/|$)/

export const isPrivateApi = path => PRIVATE_API.test(path)

export function applySiteHeaders(response, env, request) {
  const url = new URL(request.url)
  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', TOOL_PATH.test(url.pathname) ? TOOL_CSP : SITE_CSP)
  if (url.protocol === 'https:') headers.set('Strict-Transport-Security', 'max-age=31536000')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()')
  if (!siteConfig(env).indexable || TOOL_PATH.test(url.pathname) || url.pathname.startsWith('/api/')) {
    headers.set('X-Robots-Tag', 'noindex')
  }
  return new Response(response.body, {status: response.status, statusText: response.statusText, headers})
}

export function isSecureRequest(request) {
  const url = new URL(request.url)
  return url.protocol === 'https:'
}
