-- Open Tour · esquema D1 (SQLite)
-- IDs estables con ámbito de ciudad: ciudad:clave
--   ciudades  segovia
--   pois      segovia:azoguejo
--   tours     segovia:agua
--   relatos   segovia:arcos
--   fuentes   segovia:folleto
-- Fechas ISO (YYYY-MM-DD o YYYY-MM-DDTHH:MM:SSZ).

PRAGMA foreign_keys = ON;

CREATE TABLE cities (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  local_name         TEXT,
  country_code       TEXT NOT NULL,
  country_name       TEXT,
  region             TEXT,
  timezone           TEXT NOT NULL,
  bbox_json          TEXT,
  description        TEXT,
  art                TEXT,
  default_locale     TEXT NOT NULL DEFAULT 'es-ES',
  period_order_json  TEXT,
  namespace          TEXT,
  origin_id          TEXT,
  status             TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  revision           INTEGER NOT NULL DEFAULT 1,
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_cities_status ON cities(status);

CREATE TABLE destinations (
  city_id     TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  id          TEXT NOT NULL,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('city','region','district','country')),
  parent_id   TEXT,
  PRIMARY KEY (city_id, id)
) WITHOUT ROWID;

CREATE TABLE sources (
  id            TEXT PRIMARY KEY,
  city_id       TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  origin_id     TEXT,
  title         TEXT,
  url           TEXT NOT NULL,
  publisher     TEXT,
  consulted_on  TEXT,
  license       TEXT,
  credit        TEXT,
  notes         TEXT,
  status        TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  revision      INTEGER NOT NULL DEFAULT 1,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (city_id, origin_id)
);
CREATE INDEX idx_sources_city ON sources(city_id, status);

CREATE TABLE pois (
  id                 TEXT PRIMARY KEY,
  city_id            TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  origin_id          TEXT NOT NULL,
  name               TEXT NOT NULL,
  lon                REAL,
  lat                REAL,
  dwell_min          INTEGER,
  duration_text      TEXT,
  primary_story_id   TEXT,
  geo_link           TEXT,
  geo_source_id      TEXT REFERENCES sources(id) ON DELETE SET NULL,
  geo_credit         TEXT,
  geo_license        TEXT,
  geo_reference      TEXT,
  geo_raw            TEXT,
  geo_checked_on     TEXT,
  access_note        TEXT,
  access_source_id   TEXT REFERENCES sources(id) ON DELETE SET NULL,
  access_checked_on  TEXT,
  visit_advice       TEXT,
  visit_tone         TEXT CHECK (visit_tone IN ('go','maybe','free','skip') OR visit_tone IS NULL),
  price_text         TEXT,
  hours_text         TEXT,
  why_text           TEXT,
  extra_text         TEXT,
  schedule_note      TEXT,
  has_free_option    INTEGER CHECK (has_free_option IN (0,1) OR has_free_option IS NULL),
  has_paid_option    INTEGER CHECK (has_paid_option IN (0,1) OR has_paid_option IS NULL),
  practical_valid_until TEXT,
  practical_checked_on  TEXT,
  field_note         TEXT,
  diagram_json       TEXT,
  status             TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  revision           INTEGER NOT NULL DEFAULT 1,
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (city_id, origin_id)
);
CREATE INDEX idx_pois_city_status ON pois(city_id, status);

CREATE TABLE tours (
  id          TEXT PRIMARY KEY,
  city_id     TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  origin_id   TEXT NOT NULL,
  locale      TEXT NOT NULL DEFAULT 'es-ES',
  title       TEXT NOT NULL,
  focus       TEXT,
  tip         TEXT,
  status      TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  revision    INTEGER NOT NULL DEFAULT 1,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (city_id, origin_id)
);
CREATE INDEX idx_tours_city_status ON tours(city_id, status);

CREATE TABLE tour_stops (
  tour_id     TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL CHECK (position >= 1),
  poi_id      TEXT NOT NULL REFERENCES pois(id),
  dwell_min   INTEGER,
  note        TEXT,
  PRIMARY KEY (tour_id, position)
) WITHOUT ROWID;
CREATE INDEX idx_tour_stops_poi ON tour_stops(poi_id);

CREATE TABLE stories (
  id            TEXT PRIMARY KEY,
  city_id       TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  origin_id     TEXT NOT NULL,
  locale        TEXT NOT NULL DEFAULT 'es-ES',
  title         TEXT NOT NULL,
  topic         TEXT,
  period        TEXT,
  year          INTEGER,
  kind          TEXT NOT NULL DEFAULT 'history' CHECK (kind IN ('history','legend','observation','practical','fiction')),
  short_text    TEXT,
  long_text     TEXT,
  license       TEXT,
  updated_on    TEXT,
  verified_on   TEXT,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  revision      INTEGER NOT NULL DEFAULT 1,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE (city_id, origin_id)
);
CREATE INDEX idx_stories_city_status ON stories(city_id, status, locale);

CREATE TABLE story_pois (
  story_id  TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  poi_id    TEXT NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (story_id, poi_id)
) WITHOUT ROWID;
CREATE INDEX idx_story_pois_poi ON story_pois(poi_id);

CREATE TABLE story_tours (
  story_id  TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  tour_id   TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, tour_id)
) WITHOUT ROWID;
CREATE INDEX idx_story_tours_tour ON story_tours(tour_id);

CREATE TABLE story_sources (
  story_id   TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  source_id  TEXT NOT NULL REFERENCES sources(id),
  role       TEXT NOT NULL DEFAULT 'history' CHECK (role IN ('history','practical','geo')),
  PRIMARY KEY (story_id, source_id, role)
) WITHOUT ROWID;

CREATE TABLE poi_sources (
  poi_id     TEXT NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  source_id  TEXT NOT NULL REFERENCES sources(id),
  role       TEXT NOT NULL DEFAULT 'practical' CHECK (role IN ('history','practical','geo','access')),
  PRIMARY KEY (poi_id, source_id, role)
) WITHOUT ROWID;

CREATE TABLE photos (
  id          TEXT PRIMARY KEY,
  city_id     TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  poi_id      TEXT REFERENCES pois(id) ON DELETE SET NULL,
  origin_id   TEXT,
  title       TEXT,
  author      TEXT,
  license     TEXT,
  license_url TEXT,
  source_url  TEXT,
  file_url    TEXT,
  label       TEXT,
  caption     TEXT,
  position    INTEGER NOT NULL DEFAULT 1,
  consulted_on TEXT,
  status      TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived'))
);
CREATE INDEX idx_photos_poi ON photos(poi_id, status, position);

CREATE TABLE i18n_ui (
  locale  TEXT NOT NULL,
  key     TEXT NOT NULL,
  value   TEXT NOT NULL,
  PRIMARY KEY (locale, key)
) WITHOUT ROWID;

CREATE TABLE i18n_meta (
  locale  TEXT PRIMARY KEY,
  name    TEXT NOT NULL,
  offer   TEXT,
  by_note TEXT
);

CREATE TABLE i18n_fields (
  city_id      TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  locale       TEXT NOT NULL,
  key          TEXT NOT NULL,
  text         TEXT NOT NULL,
  origin_hash  TEXT,
  PRIMARY KEY (city_id, locale, key)
) WITHOUT ROWID;
CREATE INDEX idx_i18n_fields_city ON i18n_fields(city_id, locale);

CREATE TABLE edit_drafts (
  entity_type   TEXT NOT NULL CHECK (entity_type IN ('city','poi','tour','story','source','photo')),
  entity_id     TEXT NOT NULL,
  payload_json  TEXT NOT NULL,
  base_revision INTEGER,
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (entity_type, entity_id)
) WITHOUT ROWID;

CREATE TABLE change_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type  TEXT NOT NULL,
  entity_id    TEXT NOT NULL,
  action       TEXT NOT NULL CHECK (action IN ('create','update','publish','archive','restore','import','undo')),
  actor        TEXT,
  before_json  TEXT,
  after_json   TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_change_log_entity ON change_log(entity_type, entity_id, id);

CREATE TABLE contributions (
  id              TEXT PRIMARY KEY,
  kind            TEXT NOT NULL CHECK (kind IN ('historia','traduccion')),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','accepted','rejected','withdrawn')),
  city_id         TEXT,
  poi_origin_id   TEXT,
  locale          TEXT,
  locale_written  TEXT,
  title           TEXT,
  body            TEXT,
  source_url      TEXT,
  signature       TEXT,
  place_text      TEXT,
  payload_json    TEXT,
  created_on      TEXT NOT NULL,
  decided_at      TEXT
);
CREATE INDEX idx_contributions_status ON contributions(status, created_on);
CREATE INDEX idx_contributions_city ON contributions(city_id, status);

CREATE TABLE contribution_limits (
  who   TEXT NOT NULL,
  day   TEXT NOT NULL,
  n     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (who, day)
) WITHOUT ROWID;

CREATE TABLE users (
  id              TEXT PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  display_name    TEXT,
  role            TEXT NOT NULL DEFAULT 'traveler' CHECK (role IN ('traveler','editor','admin')),
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  invited_by_invite_id TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  deleted_at      TEXT
);

CREATE TABLE sessions (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,
  expires_at   TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE user_tours (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city_id       TEXT NOT NULL REFERENCES cities(id),
  base_tour_id  TEXT REFERENCES tours(id) ON DELETE SET NULL,
  locale        TEXT NOT NULL DEFAULT 'es-ES',
  title         TEXT,
  version       INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_user_tours_user ON user_tours(user_id);
CREATE UNIQUE INDEX idx_user_tours_scope ON user_tours(user_id, city_id, ifnull(base_tour_id, ''), locale);

CREATE TABLE user_tour_stops (
  user_tour_id  TEXT NOT NULL REFERENCES user_tours(id) ON DELETE CASCADE,
  position      INTEGER NOT NULL CHECK (position >= 1),
  poi_id        TEXT NOT NULL REFERENCES pois(id),
  state         TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','visited','skipped','removed')),
  PRIMARY KEY (user_tour_id, position)
) WITHOUT ROWID;

CREATE TABLE user_favorites (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  poi_id      TEXT NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (user_id, poi_id)
) WITHOUT ROWID;

CREATE TABLE waitlist_requests (
  id                  TEXT PRIMARY KEY,
  contact_hash        TEXT NOT NULL UNIQUE,
  contact_encrypted   TEXT,
  purpose             TEXT NOT NULL DEFAULT 'beta',
  consent_version     TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','invited','withdrawn','expired','converted')),
  withdraw_token_hash TEXT,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_waitlist_status ON waitlist_requests(status, created_at);

CREATE TABLE invites (
  id                  TEXT PRIMARY KEY,
  secret_digest       TEXT NOT NULL UNIQUE,
  campaign            TEXT,
  issuer_user_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  waitlist_request_id TEXT REFERENCES waitlist_requests(id) ON DELETE SET NULL,
  status              TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','redeemed','revoked','expired')),
  expires_at          TEXT,
  redeemed_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  redeemed_at         TEXT,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_invites_issuer ON invites(issuer_user_id, status);
