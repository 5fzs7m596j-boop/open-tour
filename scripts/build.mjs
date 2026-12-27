#!/usr/bin/env node
import {createHash} from 'node:crypto'
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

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
  'apps/walk/people.mjs', 'apps/walk/nav.mjs', 'packages/maps/map.mjs', 'apps/walk/app.mjs', 'apps/walk/live.mjs'
]
let source = joinModules(parts)
source = source.replace('/*PUBLIC*/false', 'true').replace('/*INBOX*/false', 'true').replace("/*ISSUES*/''", "''").replace('/*QR*/', '""')

const faces = [['Barlow', 400, 'barlow-400'], ['Barlow', 600, 'barlow-600'], ['Barlow Condensed', 600, 'barlow-condensed-600']]
const fonts = faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}.woff2) format("woff2")}`).join('')
  + faces.map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(/fonts/${f}-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}`).join('')
const css = read('vendor/leaflet.css').replace(/url\(images\/.*?\)/g, 'none')
const leaflet = read('vendor/leaflet.js').split('//# sourceMappingURL')[0]
const license = read('vendor/Leaflet-LICENSE.txt')

function page(lang) {
  const dir = ['ar', 'he', 'fa', 'ur'].includes(lang) ? 'rtl' : 'ltr'
  const html = read('apps/walk/shell.html')
    .replace('<html lang="es"', `<html lang="${lang}" dir="${dir}"`)
    .replace('/*CSS*/', fonts + css + read('apps/walk/style.css') + read('apps/walk/landing.css') + read('apps/walk/marca.css'))
    .replace('/*LEAFLET*/', leaflet)
    .replace('/*APP*/', `'use strict';\n(()=>{\nconst license=${JSON.stringify(license)}\n${source}\n})();`)
  return html
}

writeFileSync(join(out, 'index.html'), page('es'))
for (const lang of ['en', 'fr', 'de', 'it', 'pt']) {
  mkdirSync(join(out, lang), {recursive: true})
  writeFileSync(join(out, lang, 'index.html'), page(lang))
}

// Tool pages keep script and style in their own files so their CSP can forbid anything inline.
cpSync(join(root, 'apps/tools'), out, {recursive: true})
// The account page shares the favourites logic with the guide, still as one external file.
writeFileSync(join(out, 'cuenta/app.js'), `'use strict';\n(()=>{\n${joinModules(['packages/io/favorites.mjs', 'apps/tools/cuenta/app.js'])}\n})();\n`)
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n')
console.log('public listo', createHash('sha256').update(readFileSync(join(out, 'index.html'))).digest('hex').slice(0, 12))
