const encoder = new TextEncoder()

export const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  })

export const fail = (message, status = 400) => json({error: message}, status, {'Cache-Control': 'no-store'})

export async function readJson(request, max = 250000) {
  const raw = await request.text()
  if (raw.length > max) throw Object.assign(Error('Demasiado largo'), {status: 413})
  try { return JSON.parse(raw) } catch { throw Object.assign(Error('JSON no válido'), {status: 400}) }
}

export function cookie(name, value, {maxAge = 60 * 60 * 24 * 30, secure = true} = {}) {
  const parts = [
    `${name}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function clearCookie(name, secure = true) {
  return cookie(name, '', {maxAge: 0, secure})
}

export function parseCookies(header) {
  const out = {}
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=')
    if (i < 1) continue
    out[part.slice(0, i).trim()] = part.slice(i + 1).trim()
  }
  return out
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(text))
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('')
}

export async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign'])
  const buf = await crypto.subtle.sign('HMAC', key, encoder.encode(text))
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('')
}

export function timingSafeEqual(a, b) {
  const aa = String(a || ''), bb = String(b || '')
  const len = Math.max(aa.length, bb.length)
  let diff = aa.length === bb.length ? 0 : 1
  for (let i = 0; i < len; i++) diff |= (aa.charCodeAt(i) || 0) ^ (bb.charCodeAt(i) || 0)
  return diff === 0
}

export function bearer(request) {
  return (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
}

export function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
}

export function html(body, status = 200, extra = {}) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  })
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]))
}
