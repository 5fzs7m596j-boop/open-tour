import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {translatedText} from '../src/catalog.js'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const patch = () => read('migrations/0014_segovia_editorial.sql')
const all = (db, sql) => db.prepare(sql).all()
const row = (db, id) => db.prepare('SELECT * FROM stories WHERE id=?').get('segovia:' + id)
const fields = (db, id) => db.prepare("SELECT * FROM i18n_fields WHERE city_id='segovia' AND key GLOB ? ORDER BY key, locale").all('story.' + id + '.*')
const links = (db, id) => db.prepare('SELECT * FROM story_sources WHERE story_id=? ORDER BY source_id,role').all('segovia:' + id)
const group = (db,id) => [row(db,id),fields(db,id),links(db,id)]
const helpers = db => all(db, "SELECT name FROM sqlite_schema WHERE name GLOB '_seg14*'")

function fixture(t, seed = true) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(read('migrations/0001_init.sql'))
  if (seed) db.exec(read('seed/seed.sql'))
  return db
}

// Reproduce the pre-0014 content from the frozen original values, without relying on Git history in CI.
function previous(db, upgraded = true) {
  const sql = patch()
  const at = sql.indexOf('CREATE TRIGGER _seg14_apply')
  assert.ok(at > 0)
  db.exec(sql.slice(0,at))
  db.exec(`
    DELETE FROM story_sources WHERE story_id IN (SELECT id FROM _seg14_story);
    DELETE FROM sources WHERE id IN (SELECT id FROM _seg14_source WHERE op='add');
    UPDATE sources AS s SET title=m.title,url=m.url,consulted_on=m.stamp,revision=1
      FROM _seg14_source m WHERE m.op='edit' AND s.id=m.id;
    INSERT INTO story_sources SELECT id,source_id,role FROM _seg14_ref WHERE was=1;
    UPDATE stories AS s SET title=m.title,short_text=m.brief,long_text=m.body,topic=m.topic,
      period=m.period,year=m.year,kind=m.kind,license=m.license,
      updated_on=m.reported,verified_on=m.verified,revision=${upgraded ? 'm.limit_rev' : '1'}
      FROM _seg14_story m WHERE s.id=m.id;
    UPDATE i18n_fields AS f SET text=m.old_text,origin_hash=m.old_hash FROM _seg14_text m
      WHERE f.city_id='segovia' AND f.key=m.key AND f.locale=m.locale;
  `)
  const ids = all(db,'SELECT id FROM _seg14_story WHERE changed=1').map(r => r.id.slice(8))
  for (const {name} of helpers(db)) db.exec('DROP TABLE ' + name)
  return ids
}

const snapshot = db => [
  ...['stories','sources','cities'].map(t => all(db,'SELECT * FROM '+t+' ORDER BY id')),
  all(db,'SELECT * FROM i18n_fields ORDER BY city_id, key, locale'),
  all(db,'SELECT * FROM story_sources ORDER BY story_id,source_id,role'),
  all(db,'SELECT * FROM edit_drafts ORDER BY entity_type,entity_id')
]

test('0014 actualiza las fuentes y los seis idiomas sin cambiar la revisión de la ciudad', async t => {
  for (const upgraded of [false,true]) {
    const db = fixture(t)
    const expected = snapshot(db)
    const ids = previous(db,upgraded)
    const before = snapshot(db)
    assert.ok(ids.includes('letras') && ids.includes('romana'))
    db.exec(patch())
    const after = snapshot(db)
    for (let i=0;i<2;i++) {
      const strip = rows => rows.map(({revision,updated_at,...r}) => r)
      assert.deepEqual(strip(after[i]),strip(expected[i]))
    }
    assert.deepEqual(after.slice(2),expected.slice(2))
    for (const id of ids) {
      const story = row(db,id)
      assert.equal(story.revision,before[0].find(s=>s.id===story.id).revision+1)
      const texts = fields(db,id)
      assert.equal(texts.length,15)
      for (const f of texts) {
        const col = {title:'title',short:'short_text',long:'long_text'}[f.key.split('.').at(-1)]
        assert.ok(f.origin_hash)
        assert.equal(await translatedText(f,story[col],null),f.text)
      }
    }
    assert.deepEqual(helpers(db),[])
    db.exec(patch())
    assert.deepEqual(snapshot(db),after)
  }
})

test('0014 sobre una base vacía o ya sembrada no deja tablas ni cambios', t => {
  for (const seed of [false,true]) {
    const db=fixture(t,seed)
    const before=snapshot(db)
    db.exec(patch())
    assert.deepEqual(snapshot(db),before)
    assert.deepEqual(helpers(db),[])
  }
})

test('0014 preserva la unidad del relato si se cambió una traducción, un enlace o un borrador', t => {
  const db=fixture(t)
  previous(db)
  for (const edit of [
    "UPDATE stories SET short_text='Texto local' WHERE id='segovia:letras'",
    "UPDATE stories SET revision=9 WHERE id='segovia:letras'",
    "UPDATE stories SET status='archived' WHERE id='segovia:letras'",
    "INSERT INTO edit_drafts(entity_type,entity_id,payload_json) VALUES('story','segovia:letras','{}')",
    "INSERT INTO edit_drafts(entity_type,entity_id,payload_json) VALUES('source','segovia:acueducto-cartela','{}')",
    "UPDATE i18n_fields SET text='Nota' WHERE city_id='segovia' AND key='story.letras.title' AND locale='de'",
    "UPDATE i18n_fields SET origin_hash=NULL WHERE city_id='segovia' AND key='story.letras.long' AND locale='fr'",
    "DELETE FROM i18n_fields WHERE city_id='segovia' AND key='story.letras.short' AND locale='pt'",
    "DELETE FROM story_sources WHERE story_id='segovia:letras' AND source_id='segovia:diablo'",
    "INSERT INTO story_sources(story_id,source_id) VALUES('segovia:letras','segovia:plaza')",
    "INSERT INTO sources(id,city_id,origin_id,url) VALUES('segovia:acueducto-cartela','segovia','acueducto-cartela','https://example.test/')"
  ]) {
    db.exec('SAVEPOINT example')
    db.exec(edit)
    const before=group(db,'letras'), original=row(db,'romana')
    const draft=all(db,'SELECT * FROM edit_drafts')
    const sources=()=>all(db,"SELECT * FROM sources WHERE id LIKE 'segovia:acueducto-cartela%' OR id='segovia:acueducto-moneda'")
    const refs=sources()
    db.exec(patch())
    assert.deepEqual(group(db,'letras'),before,edit)
    assert.deepEqual(sources(),refs,edit)
    assert.deepEqual(all(db,'SELECT * FROM edit_drafts'),draft)
    assert.notEqual(row(db,'romana').long_text,original.long_text,edit)
    db.exec('ROLLBACK TO example; RELEASE example')
  }
})

test('0014 no pisa una ficha bibliográfica editada ni modifica el relato que depende de ella', t => {
  const db=fixture(t)
  previous(db)
  for (const edit of [
    "UPDATE sources SET title='Título local' WHERE id='segovia:corpus-arco'",
    "INSERT INTO edit_drafts(entity_type,entity_id,payload_json) VALUES('source','segovia:corpus-arco','{}')",
    "INSERT INTO edit_drafts(entity_type,entity_id,payload_json) VALUES('story','segovia:corpus-dos-vidas','{}')",
    "INSERT INTO story_sources(story_id,source_id) VALUES('segovia:arcos','segovia:corpus-arco')"
  ]) {
    db.exec('SAVEPOINT example')
    db.exec(edit)
    const data=()=>[group(db,'corpus-dos-vidas'),all(db,"SELECT * FROM sources WHERE id='segovia:corpus-arco'")]
    const before=data()
    db.exec(patch())
    assert.deepEqual(data(),before,edit)
    db.exec('ROLLBACK TO example; RELEASE example')
  }
})

test('0014 revierte el conjunto si SQLite omite una traducción', t => {
  const db=fixture(t)
  previous(db)
  const before=snapshot(db)
  db.exec(`CREATE TRIGGER skip_one BEFORE UPDATE ON i18n_fields
    WHEN OLD.locale='pt' AND OLD.key='story.letras.long' BEGIN SELECT RAISE(IGNORE); END;`)
  assert.throws(()=>db.exec(patch()), /Segovia 0014/)
  assert.deepEqual(snapshot(db),before)
})
