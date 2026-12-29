import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readdirSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {handlePublicApi} from '../src/public-api.js'

const migrations = () => readdirSync(new URL('../migrations', import.meta.url)).sort()
  .map(file => readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'))

function seededApi(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(migrations().join('\n'))
  db.exec(readFileSync(new URL('../seed/seed.sql', import.meta.url), 'utf8'))
  const env = {DB: {batch: queries => queries.map(q => q.all()), prepare(sql) {
    const stmt = db.prepare(sql)
    let args = []
    return {bind(...values) { args = values; return this }, first: () => stmt.get(...args), all: () => ({results: stmt.all(...args)})}
  }}}
  const get = (path, lang, etag) => handlePublicApi(env, new Request('https://example.test' + path + '?locale=' + lang,
    {headers: etag ? {'If-None-Match': etag} : {}}), path)
  return {db, get}
}

test('catalog, export and tour ETags follow corrected texts without changing the walk revision', async t => {
  const {db, get} = seededApi(t)
  const paths = ['/api/v1/cities/segovia', '/api/v1/export/segovia', '/api/v1/tours/segovia:agua']
  const before = await Promise.all(paths.map(path => get(path, 'en')))
  const revision = (await before[0].json()).revision
  const spanish = await get(paths[0], 'es')
  const other = await get('/api/v1/tours/segovia:huellas', 'en')
  db.exec("UPDATE i18n_fields SET text='Updated walk title' WHERE city_id='segovia' AND locale='en' AND key='walk.agua.title'")
  for (const [i, path] of paths.entries()) {
    const changed = await get(path, 'en', before[i].headers.get('etag'))
    assert.equal(changed.status, 200, path)
    const body = await changed.json()
    if (body.collections) assert.equal(body.revision, revision)
    assert.equal((body.tour || body.collections.find(t => t.id === 'agua')).title, 'Updated walk title')
    assert.equal((await get(path, 'en', changed.headers.get('etag'))).status, 304, path)
  }
  assert.equal((await get(paths[0], 'es', spanish.headers.get('etag'))).status, 304)
  assert.equal((await get('/api/v1/tours/segovia:huellas', 'en', other.headers.get('etag'))).status, 304)
})

test('city language notices and cache follow published translations, even without a city revision', async t => {
  const {db, get} = seededApi(t)
  const list = (lang, etag) => get('/api/v1/cities', lang, etag)
  const partial = async (response, id) => (await response.json()).cities.find(c => c.id === id).partial
  const before = await list('en')
  assert.equal(await partial(before, 'segovia'), false)
  db.exec("DELETE FROM i18n_fields WHERE city_id='segovia' AND locale='en' AND key='place.postigo.access'")
  const after = await list('en', before.headers.get('etag'))
  assert.equal(after.status, 200)
  assert.equal(await partial(after, 'segovia'), true)
  assert.equal(await partial(await list('es'), 'segovia'), false)
  assert.equal(await partial(await list('fr'), 'segovia'), false)

  // A newly translated city must not be whitelisted by name.
  db.exec(`INSERT INTO cities (id,name,country_code,country_name,description,timezone,status)
    SELECT 'otra',name,country_code,country_name,description,timezone,'published' FROM cities WHERE id='segovia';
    INSERT INTO stories (id,city_id,origin_id,title,short_text,long_text,status)
    SELECT 'otra:' || origin_id,'otra',origin_id,title,short_text,long_text,status FROM stories WHERE city_id='segovia';
    INSERT INTO i18n_fields SELECT 'otra',locale,key,text,origin_hash FROM i18n_fields WHERE city_id='segovia';
    INSERT INTO stories (id,city_id,origin_id,title) VALUES ('otra:draft','otra','draft','Borrador');`)
  assert.equal(await partial(await list('en'), 'otra'), false)
  db.exec("UPDATE stories SET short_text='Texto corregido' WHERE city_id='otra' AND status='published'")
  assert.equal(await partial(await list('en'), 'otra'), true)
})

test('Segovia enlaza la obra de Avrial, distingue la leyenda y conserva los seis idiomas', async t => {
  const {db, get} = seededApi(t)
  const city = "SELECT * FROM stories WHERE city_id='segovia' AND status='published'"
  const stories = db.prepare(city).all()
  assert.equal(stories.length, 24)
  const story = id => stories.find(s => s.origin_id === id)
  for (const id of ['martin-galeria', 'corpus-dibujos', 'alcazar-fuego']) {
    assert.match(story(id).long_text, /Avrial/, id)
  }
  for (const id of ['aguadora', 'picos-mote']) assert.equal(story(id).kind, 'legend')
  const sources = db.prepare(`SELECT url FROM story_sources ss JOIN sources s ON ss.source_id=s.id
    WHERE ss.story_id=? AND s.status='published'`)
  for (const s of stories) {
    assert.ok(sources.all(s.id).some(r => r.url.startsWith('https://')), s.id)
  }
  assert.ok(sources.all(story('corpus-dos-vidas').id).some(r => r.url.includes('csic.es/')))
  for (const lang of ['en', 'fr', 'it', 'pt', 'de']) {
    const list = await (await get('/api/v1/cities', lang)).json()
    assert.equal(list.cities.find(c => c.id === 'segovia').partial, false, lang)
  }
})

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
    assert.equal(found.length, 117, code)
    assert.equal(found.filter(r => r.key.startsWith('Pasear es gratis')).length, 1, code)
    for (const row of found) assert.equal(row.value, strings[row.key], code)
  }
})

test('0005 fills a database seeded before it, runs twice and keeps what was edited in D1', () => {
  const db = join(mkdtempSync(join(tmpdir(), 'ot-d1-')), 'seeded.sqlite')
  const all = migrations()
  const added = all[4]
  const locales = ['en', 'fr', 'de', 'it', 'pt']
  const before = locales.map(code => `INSERT INTO i18n_meta (locale,name) VALUES ('${code}','${code}');`).join('')
    + `INSERT INTO i18n_ui VALUES ('en','Quiero ir','Edited in admin');`
  execFileSync('sqlite3', ['-bail', db], {input: [...all.slice(0, 4), before].join('\n')})
  const rows = () => JSON.parse(execFileSync('sqlite3', ['-json', db, 'SELECT locale, key, value FROM i18n_ui ORDER BY locale, key'], {encoding: 'utf8'}))
  const old = new Set(rows().map(r => r.locale + r.key))
  execFileSync('sqlite3', ['-bail', db], {input: added})
  const once = rows()
  execFileSync('sqlite3', ['-bail', db], {input: added})
  assert.deepEqual(rows(), once)
  assert.equal(once.find(r => r.locale === 'en' && r.key === 'Quiero ir').value, 'Edited in admin')
  for (const code of locales) {
    const {strings} = JSON.parse(readFileSync(new URL(`../content/i18n/${code}.json`, import.meta.url), 'utf8'))
    const fresh = once.filter(r => r.locale === code && !old.has(r.locale + r.key) && !(code === 'en' && r.key === 'Quiero ir'))
    assert.ok(fresh.length >= 107, code)
    for (const row of fresh) assert.equal(row.value, strings[row.key], `${code}: ${row.key}`)
  }
  const empty = join(mkdtempSync(join(tmpdir(), 'ot-d1-')), 'empty.sqlite')
  execFileSync('sqlite3', ['-bail', empty], {input: all.join('\n')})
  assert.equal(execFileSync('sqlite3', [empty, "SELECT COUNT(*) FROM i18n_ui WHERE key = 'Seguir sin personalizar'"], {encoding: 'utf8'}).trim(), '0')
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
