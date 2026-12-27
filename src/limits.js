import {hmacHex} from './http.js'

// Fixed-window counters. They share contribution_limits, so no new table is needed: `who` carries an
// 'auth:' prefix and `day` the start of the window. Only keyed hashes of addresses are stored.
export async function countAttempt(env, secret, windowMinutes, rules) {
  const size = windowMinutes * 60000
  const start = Math.floor(Date.now() / size) * size
  const slot = new Date(start).toISOString().slice(0, 16)
  // Stops at the first rule exceeded, so a blocked address cannot keep filling another person's counter.
  for (const [key, max] of rules) {
    const who = 'auth:' + (await hmacHex(secret, 'limit:' + key)).slice(0, 32)
    const row = await env.DB.prepare(
      `INSERT INTO contribution_limits (who, day, n) VALUES (?, ?, 1)
       ON CONFLICT(who, day) DO UPDATE SET n = n + 1 RETURNING n`
    ).bind(who, slot).first()
    if (row.n === 1) await env.DB.prepare('DELETE FROM contribution_limits WHERE day < ?').bind(slot.slice(0, 10)).run()
    if (row.n > max) return Math.ceil((start + size - Date.now()) / 1000)
  }
  return 0
}
