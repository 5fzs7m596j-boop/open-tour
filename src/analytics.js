// Optional analytics for public pages only. Without its variable a service adds no tag and no CSP source.
const BEACON_TOKEN = /^[a-zA-Z0-9_-]{4,64}$/
const CLARITY_ID = /^[a-zA-Z0-9_-]{4,32}$/
const PRIVATE_PAGE = /^\/(admin|moderar|api)(\/|$)/
const META_CSP = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/

const BEACON_SOURCES = {
  'script-src': ['https://static.cloudflareinsights.com'],
  'connect-src': ['https://cloudflareinsights.com']
}
// 'self' is for /analytics/clarity.js: the policy written inside the home page only allows inline script.
const CLARITY_SOURCES = {
  'script-src': ["'self'", 'https://www.clarity.ms', 'https://scripts.clarity.ms'],
  'connect-src': ['https://*.clarity.ms'],
  'img-src': ['https://*.clarity.ms', 'https://c.bing.com']
}

function analyticsConfig(env) {
  const valid = (value, pattern) => {
    const text = String(value || '').trim()
    return pattern.test(text) ? text : ''
  }
  return {beacon: valid(env.OT_CF_BEACON_TOKEN, BEACON_TOKEN), clarity: valid(env.OT_CLARITY_ID, CLARITY_ID)}
}

export function analyticsTags(env) {
  const {beacon, clarity} = analyticsConfig(env)
  return (beacon ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${beacon}"}'></script>` : '')
    + (clarity ? '<script defer src="/analytics/clarity.js"></script>' : '')
}

function widen(csp, env) {
  const {beacon, clarity} = analyticsConfig(env)
  const directives = csp.split(';').map(d => d.trim().split(/\s+/))
  for (const sources of [beacon && BEACON_SOURCES, clarity && CLARITY_SOURCES].filter(Boolean)) {
    for (const directive of directives) {
      directive.push(...(sources[directive[0]] || []).filter(source => !directive.includes(source)))
    }
  }
  return directives.map(d => d.join(' ')).join('; ')
}

// Call it only for public pages, after applySiteHeaders. The path check is a second lock for the key pages.
export async function withAnalytics(env, path, response) {
  const tags = analyticsTags(env)
  if (!tags || PRIVATE_PAGE.test(path) || !response.headers.get('Content-Type')?.startsWith('text/html')) return response
  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', widen(headers.get('Content-Security-Policy'), env))
  const init = {status: response.status, statusText: response.statusText, headers}
  if (!response.body) return new Response(null, init)
  const page = (await response.text()).replace(META_CSP, (_, open, csp, close) => open + widen(csp, env) + close)
  const end = page.lastIndexOf('</body>')
  headers.delete('Content-Length')
  return new Response(end < 0 ? page + tags : page.slice(0, end) + tags + page.slice(end), init)
}

// Clarity is told to keep no cookies, and never starts once the walker has asked for their position:
// a replay of the map would show where they are.
export function clarityScript(env) {
  const {clarity} = analyticsConfig(env)
  if (!clarity) return null
  return new Response(`;(()=>{
if(window.OT_LOCATED)return
window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments)}
window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'})
const tag=document.createElement('script')
tag.async=true
tag.src='https://www.clarity.ms/tag/'+${JSON.stringify(clarity)}
document.head.append(tag)
})()
`, {headers: {'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600'}})
}
