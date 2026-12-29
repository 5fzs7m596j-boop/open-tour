import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {translatedText} from '../src/catalog.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const patch = () => read('migrations/0013_segovia_picos.sql')
const id = 'segovia:picos-fachada'
const key = 'story.picos-fachada.long'
const story = db => db.prepare('SELECT * FROM stories WHERE id=?').get(id)
const texts = db => db.prepare("SELECT * FROM i18n_fields WHERE city_id='segovia' AND key=? ORDER BY locale").all(key)

function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(read('migrations/0001_init.sql'))
  db.exec(read('seed/seed.sql'))
  return db
}

// Restore the exact previous copy from the immutable 0012 migration, independently of the current seed.
function previous(db, revision = 2) {
  const sql = read('migrations/0012_segovia_relato.sql')
  db.exec(sql.slice(0,sql.indexOf('DELETE FROM _seg12_story')))
  db.prepare('UPDATE stories SET long_text=m.body,revision=? FROM _seg12_story m WHERE stories.id=m.id AND m.id=?').run(revision,id)
  db.prepare(`UPDATE i18n_fields AS f SET text=m.text,origin_hash=m.hash FROM _seg12_text m
    WHERE f.city_id='segovia' AND f.locale=m.locale AND f.key=m.key AND m.key=?`).run(key)
  db.exec('DROP TABLE _seg12_story; DROP TABLE _seg12_text; DROP TABLE _seg12_ref')
}

test('Picos actualiza solo el relato y sus cinco traducciones, sin invalidar visitas', async t => {
  const db = fixture(t)
  const expected = story(db), translations = texts(db)
  const version = () => db.prepare("SELECT revision FROM cities WHERE id='segovia'").get().revision
  const city = version()
  assert.equal(translations.length,5)
  for (const revision of [1,2]) {
    previous(db,revision)
    const old = story(db), prior = texts(db)
    db.exec(patch())
    const updated = story(db)
    assert.equal(updated.long_text,expected.long_text)
    assert.notEqual(updated.long_text,old.long_text)
    assert.deepEqual({...updated, long_text:old.long_text, updated_at:old.updated_at}, {...old, revision:revision+1})
    assert.equal(version(),city)
    assert.deepEqual(texts(db),translations)
    for (const [i,row] of translations.entries()) {
      assert.notEqual(row.text,prior[i].text)
      assert.equal(await translatedText(row,updated.long_text,null),row.text)
    }
    db.exec(patch())
    assert.deepEqual(story(db),updated)
    assert.deepEqual(texts(db),translations)
  }
  assert.deepEqual(db.prepare("SELECT name FROM sqlite_schema WHERE name LIKE '_seg13%'").all(),[])
})

test('Picos conserva el conjunto completo si se ha editado o falta un idioma', t => {
  const db = fixture(t)
  previous(db)
  for (const edit of [
    "UPDATE stories SET long_text='Otra versión'", "UPDATE stories SET revision=3",
    "UPDATE stories SET short_text='Otro resumen'", "UPDATE stories SET status='draft'",
    "UPDATE stories SET status='archived'", "UPDATE stories SET title='Otro título'",
    "INSERT INTO edit_drafts(entity_type,entity_id,payload_json) VALUES ('story','segovia:picos-fachada','{}')",
    "UPDATE i18n_fields SET text='Edición propia' WHERE locale='fr' AND key='story.picos-fachada.long'",
    "UPDATE i18n_fields SET origin_hash=NULL WHERE locale='pt' AND key='story.picos-fachada.long'",
    "DELETE FROM i18n_fields WHERE locale='it' AND key='story.picos-fachada.long'"
  ]) {
    db.exec('SAVEPOINT example')
    db.exec(edit.startsWith('UPDATE stories') ? edit+" WHERE id='segovia:picos-fachada'" : edit)
    const snapshot = () => [story(db),texts(db),db.prepare('SELECT * FROM edit_drafts').all()]
    const before = snapshot()
    db.exec(patch())
    assert.deepEqual(snapshot(),before,edit)
    db.exec('ROLLBACK TO example; RELEASE example')
  }
})

test('Picos no deja una corrección a medias si falla una traducción', t => {
  const db = fixture(t)
  previous(db)
  const before = [story(db),texts(db)]
  db.exec(`CREATE TRIGGER reject_one BEFORE UPDATE ON i18n_fields
    WHEN OLD.locale='pt' BEGIN SELECT RAISE(IGNORE); END;`)
  assert.throws(() => db.exec(patch()), /Picos/)
  assert.deepEqual([story(db),texts(db)],before)
})
