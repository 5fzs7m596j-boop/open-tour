import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'

const root = new URL('..', import.meta.url).pathname
const port = 8792
const base = `http://127.0.0.1:${port}`
const site = 'https://ejemplo.test'
const brand = 'Marca de Prueba'
const cities = ['segovia', 'salzburgo', 'madrid', 'munich']
const langs = ['es', 'en', 'de', 'fr', 'it', 'pt']
const walkWord = {es: 'paseos', en: 'walks', de: 'spaziergaenge', fr: 'promenades', it: 'passeggiate', pt: 'passeios'}
const homeOf = lang => lang === 'es' ? '/' : `/${lang}/`

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', args, {cwd: root, stdio: ['ignore', 'pipe', 'pipe']})
    let out = ''
    child.stdout.on('data', d => out += d)
    child.stderr.on('data', d => out += d)
    child.on('exit', code => code === 0 ? resolve(out) : reject(new Error(out)))
  })
}

const cache = new Map()
function get(path) {
  if (!cache.has(path)) cache.set(path, fetch(base + path, {headers: {Accept: 'text/html'}}).then(async r => ({status: r.status, body: await r.text()})))
  return cache.get(path)
}

async function ok(path, from) {
  const res = await get(path)
  assert.equal(res.status, 200, `${path} (enlazado desde ${from}) responde ${res.status}`)
  return res.body
}

const unescape = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const anchors = body => [...body.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<a\s[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)]
  .map(m => ({href: unescape(m[1]), text: unescape(m[2].replace(/<[^>]+>/g, '')).trim()}))
const internal = body => anchors(body).filter(a => !/^(https?:|mailto:|tel:)/.test(a.href))
const h1 = body => unescape(body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '')
const canonical = body => body.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
const hreflang = body => Object.fromEntries([...body.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]]))

// Follows a link from a page and checks it lands on the page its text names, in the same language.
async function follow({href, text}, from, lang) {
  assert.ok(href.startsWith('/'), `${from}: enlace relativo ${href}`)
  const [path, hash] = href.split('#')
  const body = await ok(path, from)
  assert.match(body, new RegExp(`<html lang="${lang}"`), `${from}: ${href} cambia de idioma`)
  if (hash === undefined && path !== homeOf(lang)) assert.equal(h1(body), text, `${from}: ${href} abre otra página`)
  return body
}

test('rutas públicas de las 4 ciudades en los 6 idiomas', async t => {
  const state = mkdtempSync(join(tmpdir(), 'ot-routes-'))
  await run(['wrangler', 'd1', 'migrations', 'apply', 'open-tour', '--local', '--persist-to', state])
  await run(['wrangler', 'd1', 'execute', 'open-tour', '--local', '--persist-to', state, '--file', 'seed/seed.sql'])
  const dev = spawn('npx', ['wrangler', 'dev', '--local', '--infer-origin-from-routes=false', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', '9232',
    '--persist-to', state, '--var', `OT_SITE:${site}`, '--var', `OT_BRAND_NAME:${brand}`], {cwd: root, stdio: 'ignore', detached: true})
  t.after(() => {
    try { process.kill(-dev.pid, 'SIGTERM') } catch {}
    rmSync(state, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  })
  let ready = false
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await fetch(base + '/api/v1/config').then(r => r.ok, () => false)
    if (!ready) await sleep(500)
  }
  assert.ok(ready, 'wrangler dev no arrancó')

  await t.test('enlaces de portada y de cada ciudad, paseo y lugar', async () => {
    let followed = 0
    for (const lang of langs) {
      const home = homeOf(lang)
      for (const link of internal(await ok(home, 'la portada'))) await ok(link.href.split('#')[0], home)
      for (const city of cities) {
        const from = `${home}${city}/`
        const links = internal(await ok(from, home))
        assert.ok(links.filter(l => l.href.startsWith(`${from}${walkWord[lang]}/`)).length >= 3, `${from} sin paseos`)
        assert.equal(links.filter(l => l.href.startsWith(from) && l.href.split('/').length === from.split('/').length + 1).length, 8, `${from} sin lugares`)
        for (const link of links) {
          const body = await follow(link, from, lang)
          followed++
          if (link.href.startsWith(from)) for (const next of internal(body)) await follow(next, link.href, lang)
        }
      }
    }
    assert.ok(followed > 300)
  })

  await t.test('destinos de los enlaces que la app genera en la portada', async () => {
    const app = readFileSync(join(root, 'public/index.html'), 'utf8')
    const templates = new Set([...app.matchAll(/href="(\$\{(?:esc\()?\(?BASE[^"]*)"/g)].map(m => m[1]))
    assert.deepEqual([...templates].sort(), ["${BASE+langPath()}cuenta/", "${BASE+langPath()}traducir/", "${esc((BASE||'./')+mine.path)}"],
      'La app tiene un enlace interno nuevo: añade aquí cómo comprobarlo')
    const {languages} = JSON.parse(await ok('/api/v1/config', 'la app'))
    assert.equal(languages.length, 6)
    const word = (lang, key) => lang === 'es' ? key : JSON.parse(readFileSync(join(root, `content/i18n/${lang}.json`), 'utf8')).strings[key]
    for (const {locale} of languages) {
      const home = homeOf(locale)
      assert.match(await ok(home, 'el selector de idioma'), new RegExp(`<html lang="${locale}"`))
      assert.equal(h1(await ok(`${home}cuenta/`, home)), word(locale, 'Cuenta'))
      assert.equal(h1(await ok(`${home}traducir/`, home)), word(locale, 'Traduce a tu idioma'))
    }
  })

  await t.test('cada ficha abre su paseo o su parada en el mapa en el mismo idioma', async () => {
    for (const lang of langs) {
      const words = lang === 'es' ? {} : JSON.parse(readFileSync(join(root, `content/i18n/${lang}.json`), 'utf8')).strings
      const word = key => lang === 'es' ? key : words[key]
      for (const city of cities) {
        const from = `${homeOf(lang)}${city}/`
        const catalog = JSON.parse(await ok(`/api/v1/cities/${city}?locale=${lang}`, 'la API'))
        const links = internal(await ok(from, 'la portada'))
        const map = async (title, stops) => {
          const path = links.find(l => l.text === title).href
          const body = await ok(path, from)
          const actions = internal(body).filter(l => l.href.includes('#'))
          assert.equal(actions.length, 1, path)
          assert.ok(body.includes(word('Sin comprobar en la calle')), path)
          for (const stop of stops) {
            if (stop.access?.note) assert.ok(unescape(body).includes(stop.access.note), path)
          }
          return actions[0]
        }
        for (const tour of catalog.collections) {
          const stops = catalog.places.filter(p => tour.placeIds.includes(p.id))
          assert.deepEqual(await map(tour.title, stops), {href: `${homeOf(lang)}#/${city}/${tour.id}`, text: word('Empezar el paseo')}, tour.title)
        }
        for (const place of catalog.places) {
          const {href} = await map(place.name, [place])
          assert.ok(catalog.collections.some(t => t.placeIds.includes(place.id) && href === `${homeOf(lang)}#/${city}/${t.id}/${place.id}`), href)
        }
      }
    }
  })

  await t.test('las direcciones anteriores a la traducción siguen abriendo la ficha localizada', async () => {
    for (const city of cities) {
      const base = `/${city}/`
      const original = internal(await ok(base, 'la portada'))
      const catalog = JSON.parse(await ok(`/api/v1/cities/${city}`, 'la API'))
      const slugOf = name => original.find(link => link.text === name).href.split('/').at(-2)
      for (const lang of langs.filter(l => l !== 'es')) {
        const from = `${homeOf(lang)}${city}/`
        const links = internal(await ok(from, 'la portada'))
        const localized = JSON.parse(await ok(`/api/v1/cities/${city}?locale=${lang}`, 'la API'))
        const check = async (path, title) => {
          const body = await ok(path, 'la URL previa a la traducción')
          assert.equal(h1(body), title, path)
          assert.equal(canonical(body), site + links.find(l => l.text === title).href, path)
        }
        for (const place of catalog.places) {
          await check(`${from}${slugOf(place.name)}/`, localized.places.find(p => p.id === place.id).name)
        }
        for (const tour of catalog.collections) {
          const title = localized.collections.find(t => t.id === tour.id).title
          for (const prefix of ['', 'paseos/', walkWord[lang] + '/']) await check(`${from}${prefix}${slugOf(tour.title)}/`, title)
        }
      }
    }
  })

  await t.test('título, id y ruta con palabra de paseos llevan al mismo canonical', async () => {
    for (const lang of langs) {
      for (const city of cities) {
        const from = `${homeOf(lang)}${city}/`
        const catalog = JSON.parse(await ok(`/api/v1/cities/${city}?locale=${lang}`, 'la API'))
        const links = internal(await ok(from, 'la portada'))
        for (const tour of catalog.collections) {
          const wanted = links.find(l => l.text === tour.title).href
          const titleSlug = wanted.split('/').at(-2)
          const forms = [wanted, ...[titleSlug, tour.id].flatMap(key => [`${from}${key}/`, `${from}paseos/${key}/`, `${from}${walkWord[lang]}/${key}`])]
          for (const form of forms) {
            const body = await ok(form, 'una forma alternativa')
            assert.equal(canonical(body), site + wanted, form)
            assert.equal(h1(body), tour.title, form)
          }
        }
        for (const place of catalog.places) {
          const wanted = links.find(l => l.text === place.name).href
          assert.equal(canonical(await ok(`${from}${place.id}/`, 'el id del lugar')), site + wanted)
        }
      }
    }
  })

  await t.test('sitemap y hreflang', async () => {
    const xml = await ok('/sitemap.xml', 'robots.txt')
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => unescape(m[1]))
    assert.equal(new Set(urls).size, urls.length, 'URL repetida en el sitemap')
    const listed = new Set(urls)
    const catalogs = await Promise.all(cities.map(async city => JSON.parse(await ok(`/api/v1/cities/${city}`, 'la API'))))
    const perLang = 2 + catalogs.reduce((n, c) => n + 1 + c.places.length + c.collections.length, 0)
    assert.equal(urls.length, langs.length * perLang)
    for (const url of urls) {
      assert.ok(url.startsWith(site + '/'), url)
      const path = url.slice(site.length)
      const body = await ok(path, 'el sitemap')
      assert.equal(canonical(body), url)
      const alternates = hreflang(body)
      assert.deepEqual(Object.keys(alternates).sort(), [...langs, 'x-default'].sort(), path)
      assert.ok(Object.values(alternates).includes(url), `${path} no se señala a sí misma`)
      for (const [lang, other] of Object.entries(alternates)) {
        assert.ok(listed.has(other), `${path}: hreflang ${lang} ${other} no está en el sitemap`)
        assert.deepEqual(hreflang(await ok(other.slice(site.length), path)), alternates, `${path}: hreflang sin vuelta`)
      }
    }
  })

  await t.test('los enlaces de entrada conservan una sola canónica por idioma', async () => {
    for (const lang of langs) {
      const path = homeOf(lang)
      const body = await ok(path + '?via=guia', 'la guía')
      assert.equal(canonical(body), site + path)
      assert.equal(body.match(/rel="canonical"/g)?.length, 1)
      assert.ok(!body.includes('?via=guia'))
    }
  })

  await t.test('activar el dominio público conserva noindex en herramientas y API', async () => {
    for (const path of ['/admin/', '/moderar/', '/cuenta/', '/fr/traducir/', '/en/cuenta/', '/api/v1/config', '/api/moderar', '/api/aportes?ciudad=segovia']) {
      const res = await fetch(base + path)
      assert.equal(res.headers.get('X-Robots-Tag'), 'noindex', path)
      await res.body?.cancel()
    }
    for (const path of ['/', '/en/?via=guia', '/segovia/', '/segovia/paseos/el-viaje-del-agua/', '/sitemap.xml']) {
      const res = await fetch(base + path)
      assert.equal(res.status, 200, path)
      assert.equal(res.headers.has('X-Robots-Tag'), false, path)
      await res.body?.cancel()
    }
  })

  await t.test('con dominio definitivo la portada se puede indexar y se comparte con él', async () => {
    for (const lang of langs) {
      const body = await ok(homeOf(lang), 'el sitemap')
      assert.match(body, /<meta name="robots" content="index, follow">/)
      assert.ok(body.includes(`<meta property="og:url" content="${site}${homeOf(lang)}">`), lang)
      assert.ok(body.includes(`<meta property="og:site_name" content="${brand}">`), lang)
    }
  })

  await t.test('las direcciones ya publicadas siguen respondiendo', async () => {
    for (const url of JSON.parse(readFileSync(join(root, 'content/urls.json'), 'utf8'))) await ok('/' + url, 'content/urls.json')
  })

  await t.test('lo que no existe responde 404', async () => {
    for (const path of ['/segovia/no-existe/', '/segovia/otra/agua/', '/segovia/paseos/', '/segovia/paseos/azoguejo/',
      '/en/segovia/passeios/agua/', '/segovia/paseos/agua/mas/', '/sobre/algo/', '/es/segovia/']) {
      assert.equal((await get(path)).status, 404, path)
    }
  })

  await t.test('la marca sale de OT_BRAND_NAME', async () => {
    for (const path of ['/segovia/', '/de/segovia/kathedrale-von-segovia/', '/fr/a-propos/']) {
      const body = await ok(path, 'la prueba de marca')
      assert.ok(body.includes(`| ${brand}</title>`) || body.includes(`<title>${brand} ·`), path)
      assert.ok(body.includes(`>${brand}</a></header>`), path)
    }
    for (const [path, res] of cache) assert.doesNotMatch((await res).body, /open[ -]?tour/i, path)
  })
})
