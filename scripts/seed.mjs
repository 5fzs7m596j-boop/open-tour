#!/usr/bin/env node
// Genera seed/seed.sql a partir de content/pilots (v0.8) y de los créditos de fotos de Múnich.
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {photoLarge} from '../packages/core/photos.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pilots = join(root, 'content/pilots')
const PHOTO_MAP = {
  'de.muc.marienplatz': 'marienplatz',
  'de.muc.peter': 'alter-peter',
  'de.muc.markt': 'viktualienmarkt',
  'de.muc.frauenkirche': 'frauenkirche',
  'de.muc.residenz': 'residenz',
  'de.muc.odeonsplatz': 'odeonsplatz',
  'de.muc.hofgarten': 'hofgarten',
  'de.muc.asam': 'asamkirche',
  'de.muc.hofbraeuhaus': null
}

const sql = v => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL'
  if (typeof v === 'boolean') return v ? '1' : '0'
  return "'" + String(v).replaceAll("'", "''") + "'"
}
const mark = s => createHash('sha256').update(s).digest('hex').slice(0, 8)
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const sid = (city, key) => `${city}:${key}`

const lines = ['PRAGMA foreign_keys = ON;']
const index = read(join(pilots, 'index.json'))

for (const meta of index.packages) {
  const city = meta.key
  const places = read(join(pilots, city, 'es-ES/places.json'))
  const editorial = read(join(pilots, city, 'es-ES/editorial.json'))
  const routes = read(join(pilots, city, 'es-ES/routes.json'))
  const region = places.destinations.find(d => d.type === 'region')?.name || null

  lines.push(`INSERT INTO cities (id,name,local_name,country_code,country_name,region,timezone,bbox_json,description,art,default_locale,period_order_json,namespace,origin_id,status,revision) VALUES (${[
    city, places.destinations.find(d => d.id === city)?.name,
    places.destinations.find(d => d.id === city)?.name,
    meta.country, meta.countryName, region, meta.zone, JSON.stringify(meta.bbox),
    meta.description, meta.art, meta.defaultLocale, JSON.stringify(meta.periodOrder || []),
    meta.namespace, meta.key, 'published', places.revision || 1
  ].map(sql).join(',')});`)

  for (const d of places.destinations) {
    lines.push(`INSERT INTO destinations (city_id,id,name,type,parent_id) VALUES (${[city, d.id, d.name, d.type, d.parentId].map(sql).join(',')});`)
  }

  for (const s of editorial.sources) {
    lines.push(`INSERT INTO sources (id,city_id,origin_id,title,url,consulted_on,status,revision) VALUES (${[
      sid(city, s.id), city, s.id, s.title, s.url, s.date, 'published', 1
    ].map(sql).join(',')});`)
  }

  for (const p of places.places) {
    const geo = p.geo || {}
    const access = p.access || {}
    lines.push(`INSERT INTO pois (id,city_id,origin_id,name,lon,lat,dwell_min,primary_story_id,geo_link,geo_credit,geo_license,geo_reference,geo_raw,geo_checked_on,access_note,access_source_id,access_checked_on,diagram_json,status,revision) VALUES (${[
      sid(city, p.id), city, p.id, p.name,
      p.point ? p.point[0] : null, p.point ? p.point[1] : null, p.dwellMin,
      p.primaryContextId ? sid(city, p.primaryContextId) : null,
      geo.link || null, geo.credit || null, geo.license || null, geo.reference || null, geo.raw || null, geo.checked || null,
      access.note || null, access.sourceId ? sid(city, access.sourceId) : null, access.checked || null,
      p.diagram ? JSON.stringify(p.diagram) : null, 'published', 1
    ].map(sql).join(',')});`)
    if (access.sourceId) {
      lines.push(`INSERT INTO poi_sources (poi_id,source_id,role) VALUES (${sql(sid(city, p.id))},${sql(sid(city, access.sourceId))},'access');`)
    }
  }

  for (const t of routes.collections) {
    lines.push(`INSERT INTO tours (id,city_id,origin_id,locale,title,focus,tip,status,revision) VALUES (${[
      sid(city, t.id), city, t.id, 'es-ES', t.title, t.focus || null, t.tip, 'published', 1
    ].map(sql).join(',')});`)
    t.placeIds.forEach((pid, i) => {
      lines.push(`INSERT INTO tour_stops (tour_id,position,poi_id) VALUES (${sql(sid(city, t.id))},${i + 1},${sql(sid(city, pid))});`)
    })
  }

  for (const x of editorial.contexts) {
    lines.push(`INSERT INTO stories (id,city_id,origin_id,locale,title,topic,period,year,kind,short_text,long_text,license,updated_on,verified_on,status,revision) VALUES (${[
      sid(city, x.id), city, x.id, x.locale || 'es-ES', x.title, x.topic, x.period, x.year,
      x.kind, x.short, x.long, x.license, x.updatedOn, x.verifiedOn, 'published', 1
    ].map(sql).join(',')});`)
    x.placeIds.forEach((pid, i) => {
      lines.push(`INSERT INTO story_pois (story_id,poi_id,position) VALUES (${sql(sid(city, x.id))},${sql(sid(city, pid))},${i + 1});`)
    })
    for (const tid of x.collectionIds) {
      lines.push(`INSERT INTO story_tours (story_id,tour_id) VALUES (${sql(sid(city, x.id))},${sql(sid(city, tid))});`)
    }
    for (const src of x.sourceIds) {
      lines.push(`INSERT INTO story_sources (story_id,source_id,role) VALUES (${sql(sid(city, x.id))},${sql(sid(city, src))},'history');`)
    }
  }

  const i18nDir = join(pilots, city, 'i18n')
  try {
    for (const file of readdirSync(i18nDir).filter(f => f.endsWith('.json'))) {
      const locale = file.replace(/\.json$/, '')
      const data = read(join(i18nDir, file))
      for (const [key, row] of Object.entries(data.strings || {})) {
        lines.push(`INSERT INTO i18n_fields (city_id,locale,key,text,origin_hash) VALUES (${[city, locale, key, row.t, row.o].map(sql).join(',')});`)
      }
    }
  } catch {}

  lines.push(`INSERT INTO change_log (entity_type,entity_id,action,actor,after_json) VALUES ('city',${sql(city)},'import','seed',${sql(JSON.stringify({revision: places.revision || 1}))});`)
}

const photos = read(join(root, 'seed/munich-fotos-creditos.json'))
for (const [origin, shots] of Object.entries(photos.photos || {})) {
  const local = PHOTO_MAP[origin]
  if (!local) continue
  shots.forEach((shot, i) => {
    const file = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(shot.title) + '?width=' + photoLarge
    lines.push(`INSERT INTO photos (id,city_id,poi_id,origin_id,title,author,license,license_url,source_url,file_url,label,caption,position,consulted_on,status) VALUES (${[
      `munich:foto:${local}:${i + 1}`, 'munich', sid('munich', local), origin, shot.title, shot.author, shot.license,
      shot.url, shot.source, file, shot.label, shot.caption, i + 1, photos.consulted, 'published'
    ].map(sql).join(',')});`)
  })
}

const uiDir = join(root, 'content/i18n')
lines.push(`INSERT INTO i18n_meta (locale,name,offer,by_note) VALUES ('es','Español','Ver en español',NULL);`)
for (const file of readdirSync(uiDir).filter(f => f.endsWith('.json'))) {
  const data = read(join(uiDir, file))
  lines.push(`INSERT INTO i18n_meta (locale,name,offer,by_note) VALUES (${[data.code, data.name, data.offer, data.by || null].map(sql).join(',')});`)
  for (const [key, value] of Object.entries(data.strings || {})) {
    lines.push(`INSERT INTO i18n_ui (locale,key,value) VALUES (${[data.code, key, value].map(sql).join(',')});`)
  }
}

mkdirSync(join(root, 'seed'), {recursive: true})
writeFileSync(join(root, 'seed/seed.sql'), lines.join('\n') + '\n')
console.log('seed/seed.sql', lines.length, 'sentencias')
