#!/usr/bin/env node
import {createHash} from 'node:crypto'
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {BETA_CSS, betaBanner} from '../src/meta.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public')
const read = p => readFileSync(join(root, p), 'utf8')

const IMPORT = /^import \{([^}\n]+)\} from '([^'\n]+)'$/
function module(path, known) {
  const text = read(path)
  const lines = text.split('\n').filter(l => /^\s*import\b/.test(l) && !/import\s*\(/.test(l))
  const imports = [...text.matchAll(/^import \{([^}\n]+)\} from '([^'\n]+)'$/gm)]
  if (lines.length !== imports.length) throw new Error(path + ': import no admitido')
  for (const [, names, target] of imports) {
    const source = join(dirname(path), target).replaceAll('\\', '/')
    if (!known[source]) throw new Error(path + ': ' + source + ' debe ir antes')
    for (const name of names.split(',').map(s => s.trim())) {
      if (!known[source].has(name)) throw new Error(path + ': ' + source + ' no exporta ' + name)
    }
  }
  known[path] = new Set([...text.matchAll(/^export (?:async )?(?:function\*?|const|let|class)\s+([\w$]+)/gm)].map(m => m[1]))
  return text.replace(/^export /gm, '').replace(/^import \{[^}\n]+\} from '[^'\n]+'\n?/gm, '')
}
function joinModules(paths) {
  const known = {}
  return paths.map(p => module(p, known)).join('\n')
}

rmSync(out, {recursive: true, force: true})
mkdirSync(out, {recursive: true})
cpSync(join(root, 'apps/site/img'), join(out, 'img'), {recursive: true})
cpSync(join(root, 'vendor/fonts'), join(out, 'fonts'), {recursive: true})
writeFileSync(join(out, 'img/icono.svg'), read('apps/site/simbolo.svg'))

const parts = [
  'packages/core/i18n.mjs', 'packages/core/atlas.mjs', 'packages/core/walk.mjs', 'packages/core/catalog.mjs',
  'packages/io/store.mjs', 'packages/io/prefs.mjs', 'packages/io/favorites.mjs', 'packages/io/plans.mjs',
  'packages/core/photos.mjs', 'apps/walk/art.mjs', 'apps/walk/cover.mjs', 'packages/core/access.mjs',
  'packages/core/beta.mjs', 'packages/core/route.mjs', 'packages/maps/geo.mjs', 'apps/walk/entry.mjs',
  'apps/walk/finish.mjs', 'apps/walk/people.mjs', 'apps/walk/nav.mjs', 'packages/maps/map.mjs', 'apps/walk/segovia.mjs', 'apps/walk/app.mjs', 'apps/walk/live.mjs'
]
const track = JSON.parse(read('scripts/segovia-track.json'))
const water = JSON.parse(read('scripts/segovia-agua.json'))
const back = JSON.parse(read('scripts/segovia-return.json'))
const indexes = Object.fromEntries(Object.entries(track.stops).map(([id,stop])=>[id,stop.point]))
const paths = {full:track.lonLat, water:water.lonLat, postigo:indexes.postigo, indexes,
  back:back.lonLat, square:back.stops.mayor.point}
let source = joinModules(parts).replace('/*SEGOVIA_PATHS*/null', () => JSON.stringify(paths))
source = source.replace('/*PUBLIC*/false', 'true').replace('/*INBOX*/false', 'true').replace("/*ISSUES*/''", "''").replace('/*QR*/', '""')

const faces = [['Barlow', 400, 'barlow-400'], ['Barlow', 600, 'barlow-600'], ['Barlow Condensed', 600, 'barlow-condensed-600']]
const fonts = faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}.woff2) format("woff2")}`).join('')
  + faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}`).join('')
const css = read('vendor/leaflet.css').replace(/url\(images\/.*?\)/g, 'none')
const leaflet = read('vendor/leaflet.js').split('//# sourceMappingURL')[0]
const license = read('vendor/Leaflet-LICENSE.txt')

const LANGS = ['en', 'fr', 'de', 'it', 'pt']
const words = Object.fromEntries(LANGS.map(lang => [lang, JSON.parse(read(`content/i18n/${lang}.json`)).strings]))
const escape = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]))

// Translates the fixed texts of a static page. A text that is no longer there stops the build.
// An entry is a text between tags or in an attribute, or [surrounding literal, text] for anything else.
function localize(html, lang, entries) {
  for (const entry of entries) {
    const [literal, key] = Array.isArray(entry) ? entry : [null, entry]
    const found = lang === 'es' ? key : words[lang][key]
    if (found === undefined) throw new Error(`content/i18n/${lang}.json: falta «${key}»`)
    const to = escape(found)
    const swaps = literal ? [[literal, literal.replace(key, () => to)]] : [[`>${key}<`, `>${to}<`], [`="${key}"`, `="${to}"`]]
    if (!swaps.some(([from]) => html.includes(from))) throw new Error('La plantilla ha cambiado: ' + key)
    for (const [from, into] of swaps) html = html.replaceAll(from, () => into)
  }
  return html.replace('<html lang="es"', `<html lang="${lang}"`)
}

function withBeta(html, lang) {
  if (!html.includes('<!--beta-->')) throw new Error('La plantilla ha perdido el aviso de beta')
  return html.replace('<!--beta-->', () => betaBanner(lang))
}

const SHELL = [
  'Vistas', 'Paseo', 'Explorar', 'Contexto', 'Modo guía', 'Opciones', 'Selección de destino', 'Plano ilustrado',
  'Mapa. Muévelo con las flechas', 'Ver todo el mapa', 'Acercar', 'Alejar', 'Mostrar mi posición', ['☰　Mi plan', 'Mi plan'],
  'Navegación', 'Plano ficticio · Sin navegación', 'Cuaderno de viaje', 'Buscar lugares', 'Tema', 'Periodo', 'Cerrar',
  'Hay una edición corregida de esta guía.', 'Actualizar', 'Activa JavaScript para abrir la guía interactiva.',
  'Cargando…', 'No se ha podido abrir la guía', 'Comprueba la conexión y vuelve a intentarlo.', 'Reintentar'
]
const TOOLS = {
  cuenta: [
    ['· Cuenta<', 'Cuenta'], '← Volver a la guía', 'Cuenta',
    'El paseo libre no necesita cuenta. Entra para tener tus favoritos y planes en todos tus dispositivos.',
    'Comprobando la sesión…', 'Salir', 'Quiero ir', 'Todavía no has guardado ningún lugar. Pulsa «♡ Quiero ir» en la guía.',
    'Correo', 'Contraseña', 'Mínimo 10 caracteres.', 'Invitación (solo para crear la cuenta)', 'Entrar', 'Crear cuenta'
  ],
  traducir: [
    ['· Traducir<', 'Traducir'], 'Traduce a tu idioma', 'El borrador se queda en este navegador. Al enviarlo entra en el buzón para revisión.',
    ['>Ciudad <', 'Ciudad'], 'Interfaz', ['>Idioma <', 'Idioma'], 'Cargar',
    ['> El texto es mío y permito que se revise.<', 'El texto es mío y permito que se revise.'], 'Enviar'
  ]
}

// Ship only the three sourced riddles in this language. Never embed the landing
// page's tracking links, navigation, media or scripts in the interactive reader.
function waterClues(lang) {
  const page = read((lang === 'es' ? '' : lang + '/') + 'index.html')
  const title = page.match(/<h2 id="water">([^<]+)<\/h2>/)?.[1]
  const stops = [...page.matchAll(/<h3 id="(azoguejo|postigo|mayor)">([^<]+)<\/h3>\s*<details>\s*<summary>([^<]+)<\/summary>\s*<p>([^<]+)<\/p>\s*<small>([^<]*)<a href="(https:\/\/www\.(?:turismodesegovia\.com|jcyl\.es)\/[^"<>]+)" hreflang="es" lang="es">([^<]+)<\/a><\/small>\s*<\/details>/g)]
  if (!title || stops.map(m => m[1]).join('/') !== 'azoguejo/postigo/mayor') throw Error('Pistas de Segovia · ' + lang)
  const rows = stops.map(([, id, name, question, answer, source, href, author], i) =>
    `<li data-stop="${id}"><h3 lang="es">${i+1} · ${name}</h3><details><summary>${question}</summary><p>${answer}</p><small>${source}<a href="${href}" target="_blank" rel="noreferrer noopener" hreflang="es" lang="es">${author}</a></small></details></li>`)
  return `<template id="waterClues"><section class="water-clues"><h2>${title}</h2><ol>${rows.join('')}</ol></section></template>`
}

function page(lang) {
  const dir = ['ar', 'he', 'fa', 'ur'].includes(lang) ? 'rtl' : 'ltr'
  const shell = withBeta(localize(read('apps/walk/shell.html'), lang, SHELL), lang)
  const html = shell
    .replace('<!--WATER_CLUES-->', () => waterClues(lang))
    .replace(`<html lang="${lang}"`, `<html lang="${lang}" dir="${dir}"`)
    .replace('href="/manifest.webmanifest"', `href="/manifest.webmanifest${lang === 'es' ? '' : '?lang=' + lang}"`)
    .replace('/*CSS*/', fonts + css + read('apps/walk/style.css') + read('apps/walk/landing.css') + read('apps/walk/marca.css') + BETA_CSS)
    .replace('/*LEAFLET*/', leaflet)
    .replace('/*APP*/', `'use strict';\n(()=>{\nconst license=${JSON.stringify(license)}\n${source}\n})();`)
  return html
}

writeFileSync(join(out, 'index.html'), page('es'))
for (const lang of LANGS) {
  mkdirSync(join(out, lang), {recursive: true})
  writeFileSync(join(out, lang, 'index.html'), page(lang))
}

// Tool pages keep script and style in their own files so their CSP can forbid anything inline.
cpSync(join(root, 'apps/tools'), out, {recursive: true})
// The account page shares the favourites logic with the guide, still as one external file.
const bundle = paths => `'use strict';\n(()=>{\n${joinModules(paths)}\n})();\n`
writeFileSync(join(out, 'cuenta/app.js'), bundle(['packages/core/i18n.mjs', 'packages/io/favorites.mjs', 'apps/tools/cuenta/app.js']))
writeFileSync(join(out, 'traducir/app.js'), bundle(['packages/core/i18n.mjs', 'apps/tools/traducir/app.js']))
for (const [tool, entries] of Object.entries(TOOLS)) {
  const source = read(`apps/tools/${tool}/index.html`)
  writeFileSync(join(out, tool, 'index.html'), withBeta(source, 'es'))
  writeFileSync(join(out, tool, 'style.css'), read(`apps/tools/${tool}/style.css`) + BETA_CSS + '\n')
  for (const lang of LANGS) {
    mkdirSync(join(out, lang, tool), {recursive: true})
    const html = withBeta(localize(source, lang, entries), lang).replace('<a href="/">', `<a href="/${lang}/">`)
    writeFileSync(join(out, lang, tool, 'index.html'), html)
  }
}

// An .ico may wrap a PNG: 6 bytes of header and 16 of directory in front of it.
const png = readFileSync(join(root, 'apps/site/img/icono-192.png'))
const ico = Buffer.alloc(22)
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(1, 4)
ico.set([192, 192], 6)
ico.writeUInt16LE(1, 10)
ico.writeUInt16LE(32, 12)
ico.writeUInt32LE(png.length, 14)
ico.writeUInt32LE(ico.length, 18)
writeFileSync(join(out, 'favicon.ico'), Buffer.concat([ico, png]))
cpSync(join(root, 'apps/site/img/icono-180.png'), join(out, 'apple-touch-icon.png'))

// The cache is named after the pages it keeps, so a new build drops the old copies.
const shells = createHash('sha256')
for (const lang of ['', ...LANGS]) shells.update(readFileSync(join(out, lang, 'index.html')))
writeFileSync(join(out, 'sw.js'), read('apps/walk/site-sw.js').replace('BUILD', shells.digest('hex').slice(0, 12)))
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n')
console.log('public listo', createHash('sha256').update(readFileSync(join(out, 'index.html'))).digest('hex').slice(0, 12))
