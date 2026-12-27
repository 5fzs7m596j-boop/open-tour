-- Munich photos were requested at width=1200, which Commons serves as 1280 px. Ask for 960 px instead.
-- Only file_url changes: captions, authors and licences stay. Safe to run again, and a no-op before the seed.
-- updated_at makes the city ETag change. revision stays, because saved plans are keyed by it.
UPDATE cities SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
  WHERE id = 'munich' AND EXISTS (
    SELECT 1 FROM photos WHERE city_id = 'munich' AND file_url LIKE 'https://commons.wikimedia.org/wiki/Special:FilePath/%?width=1200');
UPDATE photos SET file_url = substr(file_url, 1, length(file_url) - 4) || '960'
  WHERE city_id = 'munich' AND file_url LIKE 'https://commons.wikimedia.org/wiki/Special:FilePath/%?width=1200';
