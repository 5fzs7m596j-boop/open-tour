import {clearCookie, cookie, hmacHex, nowIso, parseCookies, sha256Hex, timingSafeEqual} from './http.js'

// Workers WebCrypto rejects more than 100000. Stored hashes carry their own count.
const ITERATIONS = 100000
const encoder = new TextEncoder()

function b64(bytes) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}
function fromB64(text) {
  const raw = atob(text)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS}, key, 256)
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(new Uint8Array(bits))}`
}

export async function verifyPassword(password, stored) {
  const [kind, iter, saltB64, hashB64] = String(stored || '').split('$')
  if (kind !== 'pbkdf2' || !iter || !saltB64 || !hashB64) return false
  const salt = fromB64(saltB64)
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: Number(iter)}, key, 256)
  return timingSafeEqual(b64(new Uint8Array(bits)), hashB64)
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 10 && password.length <= 200
}

// No fallback: a session signed with a known or shared value could be forged.
export function sessionSecret(env) {
  if (!env.OT_SESSION_SECRET) throw Object.assign(Error('Las cuentas no están disponibles'), {status: 503})
  return env.OT_SESSION_SECRET
}

// Waitlist addresses are encrypted with their own key, derived from the session secret. The row's hash
// is authenticated too, so a ciphertext cannot be moved to another row.
async function contactCipher(env, hash) {
  const base = await crypto.subtle.importKey('raw', encoder.encode(sessionSecret(env)), 'HKDF', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    {name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encoder.encode('open-tour/waitlist-contact/v1')},
    base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt'])
  return {key, params: iv => ({name: 'AES-GCM', iv, additionalData: encoder.encode(hash)})}
}

export async function sealContact(env, email, hash) {
  const {key, params} = await contactCipher(env, hash)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt(params(iv), key, encoder.encode(email))
  return `v1.${b64(iv)}.${b64(new Uint8Array(sealed))}`
}

export async function openContact(env, stored, hash) {
  const [version, iv, sealed] = String(stored || '').split('.')
  if (version !== 'v1' || !iv || !sealed) return null
  const {key, params} = await contactCipher(env, hash)
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt(params(fromB64(iv)), key, fromB64(sealed)))
  } catch {
    return null
  }
}

async function signSession(secret, token) {
  return `${token}.${await hmacHex(secret, token)}`
}

async function readSigned(secret, value) {
  const i = String(value || '').lastIndexOf('.')
  if (i < 1) return null
  const token = value.slice(0, i), sig = value.slice(i + 1)
  const expect = await hmacHex(secret, token)
  return timingSafeEqual(sig, expect) ? token : null
}

export async function createSession(env, userId, request) {
  const secret = sessionSecret(env)
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('')
  const id = crypto.randomUUID()
  const expires = new Date(Date.now() + 30 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z')
  await env.DB.prepare('INSERT INTO sessions (id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)')
    .bind(id, userId, await sha256Hex(token), expires, nowIso()).run()
  const secure = new URL(request.url).protocol === 'https:'
  return cookie('ot_session', await signSession(secret, token), {secure})
}

export async function destroySession(env, request) {
  const secret = env.OT_SESSION_SECRET
  const token = secret && await readSigned(secret, parseCookies(request.headers.get('Cookie')).ot_session)
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run()
  return clearCookie('ot_session', new URL(request.url).protocol === 'https:')
}

export async function currentUser(env, request) {
  const secret = env.OT_SESSION_SECRET
  const token = secret && await readSigned(secret, parseCookies(request.headers.get('Cookie')).ot_session)
  if (!token) return null
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, u.role, u.status, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  ).bind(await sha256Hex(token)).first()
  if (!row || row.status !== 'active' || row.expires_at <= nowIso()) return null
  return row
}

export async function adminAllowed(env, request) {
  const secret = env.OT_ADMIN_TOKEN || ''
  if (secret.length < 16) return false
  const got = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  const [a, b] = await Promise.all([sha256Hex(got), sha256Hex(secret)])
  return timingSafeEqual(a, b)
}

export async function moderateAllowed(env, request) {
  if (await adminAllowed(env, request)) return true
  const secret = env.OT_MODERAR || ''
  if (secret.length < 16) return false
  const got = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  const [a, b] = await Promise.all([sha256Hex(got), sha256Hex(secret)])
  return timingSafeEqual(a, b)
}
