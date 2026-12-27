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

export function applySiteHeaders(response, env) {
  const headers = new Headers(response.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()')
  if (!siteConfig(env).indexable) headers.set('X-Robots-Tag', 'noindex')
  return new Response(response.body, {status: response.status, statusText: response.statusText, headers})
}

export function isSecureRequest(request) {
  const url = new URL(request.url)
  return url.protocol === 'https:'
}
