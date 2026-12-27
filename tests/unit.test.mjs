import test from 'node:test'
import assert from 'node:assert/strict'
import {hashPassword, verifyPassword, validPassword, normalizeEmail} from '../src/auth.js'
import {checkContribution} from '../src/contributions.js'
import {localeCode} from '../src/catalog.js'
import {siteConfig} from '../src/config.js'

test('password hash verifies and rejects a wrong password', async () => {
  const stored = await hashPassword('clave-segura-1')
  assert.equal(await verifyPassword('clave-segura-1', stored), true)
  assert.equal(await verifyPassword('otra-clave-22', stored), false)
  assert.equal(validPassword('corta'), false)
  assert.equal(normalizeEmail('  Ana@Example.COM '), 'ana@example.com')
})

test('contribution validation accepts a story and rejects a trap field', () => {
  const ok = checkContribution({
    tipo: 'historia', idioma: 'es', idiomaEscrito: 'español', ciudad: 'segovia', lugar: 'azoguejo',
    titulo: 'Una placa pequeña', texto: 'En el suelo hay una marca que casi nadie mira.', fuente: '', firma: 'Lector', acepta: true, web: ''
  })
  assert.equal(ok.ciudad, 'segovia')
  assert.throws(() => checkContribution({tipo: 'historia', acepta: true, web: 'http://spam.test'}))
})

test('locale and brand defaults', () => {
  assert.equal(localeCode('en-GB'), 'en')
  assert.equal(localeCode('zz'), 'es')
  const cfg = siteConfig({OT_BRAND_NAME: 'Freeselftour', OT_SITE: '', OT_BETA_INVITE_ONLY: 'true'})
  assert.equal(cfg.brand, 'Freeselftour')
  assert.equal(siteConfig({}).brand, 'Freeselftour')
  assert.equal(cfg.indexable, false)
  assert.equal(cfg.inviteOnly, true)
})
