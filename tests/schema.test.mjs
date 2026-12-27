import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readdirSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const migrations = () => readdirSync(new URL('../migrations', import.meta.url)).sort()
  .map(file => readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'))

test('a database seeded with the old privacy notice gets the new one', () => {
  const db = join(mkdtempSync(join(tmpdir(), 'ot-d1-')), 'old.sqlite')
  const [init, ...later] = migrations()
  const old = ['en', 'fr', 'de', 'it', 'pt'].map(code => `INSERT INTO i18n_meta (locale,name) VALUES ('${code}','${code}');
    INSERT INTO i18n_ui VALUES ('${code}','Las paradas que marcas se quedan en esta pestaña y se borran al cerrarla. No hay cuentas, cookies ni analítica.','old');`)
  execFileSync('sqlite3', ['-bail', db], {input: [init, ...old, ...later].join('\n')})
  const rows = JSON.parse(execFileSync('sqlite3', ['-json', db, 'SELECT locale, key, value FROM i18n_ui'], {encoding: 'utf8'}))
  assert.ok(!rows.some(r => r.key.includes('No hay cuentas')))
  for (const code of ['en', 'fr', 'de', 'it', 'pt']) {
    const {strings} = JSON.parse(readFileSync(new URL(`../content/i18n/${code}.json`, import.meta.url), 'utf8'))
    const found = rows.filter(r => r.locale === code)
    assert.equal(found.length, 9, code)
    assert.equal(found.filter(r => r.key.startsWith('Pasear es gratis')).length, 1, code)
    for (const row of found) assert.equal(row.value, strings[row.key], code)
  }
})

test('migrations and seed load into SQLite without foreign key errors', () => {
  execFileSync('node', ['scripts/seed.mjs'], {cwd: new URL('..', import.meta.url).pathname})
  const dir = mkdtempSync(join(tmpdir(), 'ot-d1-'))
  const db = join(dir, 'open-tour.sqlite')
  const schema = migrations().join('\n')
  const seed = readFileSync(new URL('../seed/seed.sql', import.meta.url), 'utf8')
  execFileSync('sqlite3', [db], {input: 'PRAGMA foreign_keys=ON;\n' + schema + '\n' + seed + '\nPRAGMA foreign_key_check;\n'})
  const q = sql => execFileSync('sqlite3', ['-json', db, sql], {encoding: 'utf8'})
  const cities = JSON.parse(q("SELECT id, status FROM cities ORDER BY id"))
  assert.deepEqual(cities.map(c => c.id), ['madrid', 'munich', 'salzburgo', 'segovia'])
  assert.ok(cities.every(c => c.status === 'published'))
  const pois = JSON.parse(q('SELECT COUNT(*) AS n FROM pois'))[0].n
  const stories = JSON.parse(q('SELECT COUNT(*) AS n FROM stories'))[0].n
  const photos = JSON.parse(q("SELECT COUNT(*) AS n FROM photos WHERE city_id='munich'"))[0].n
  const i18n = JSON.parse(q("SELECT COUNT(*) AS n FROM i18n_fields WHERE city_id='segovia' AND locale='en'"))[0].n
  assert.equal(pois, 32)
  assert.ok(stories >= 90)
  assert.ok(photos >= 20)
  assert.ok(i18n > 50)
  const fk = execFileSync('sqlite3', [db, 'PRAGMA foreign_key_check;'], {encoding: 'utf8'}).trim()
  assert.equal(fk, '')
})
