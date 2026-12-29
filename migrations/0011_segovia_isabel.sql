-- «Este castillo» only makes sense at the Alcázar. Keep the story, its translations,
-- tour and sources. Keep the city revision in sync with the new catalog.
UPDATE cities SET revision=revision+1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = 'segovia' AND EXISTS (
  SELECT 1 FROM story_pois sp JOIN stories s ON s.id = sp.story_id
  JOIN pois p ON p.id = sp.poi_id
  WHERE sp.story_id = 'segovia:alcazar-isabel' AND sp.poi_id = 'segovia:mayor' AND sp.position = 2
    AND s.revision = 1 AND p.primary_story_id = 'segovia:diagonal'
    AND EXISTS (SELECT 1 FROM story_pois WHERE story_id = sp.story_id AND poi_id = 'segovia:alcazar' AND position = 1)
);

DELETE FROM story_pois
WHERE story_id = 'segovia:alcazar-isabel' AND poi_id = 'segovia:mayor' AND position = 2
  AND EXISTS (SELECT 1 FROM stories WHERE id = 'segovia:alcazar-isabel' AND revision = 1)
  AND EXISTS (SELECT 1 FROM pois WHERE id = 'segovia:mayor' AND primary_story_id = 'segovia:diagonal')
  AND EXISTS (SELECT 1 FROM story_pois WHERE story_id = 'segovia:alcazar-isabel' AND poi_id = 'segovia:alcazar' AND position = 1);
