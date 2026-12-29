-- Casa de los Picos. Solo el texto largo publicado en 0012 o en su seed equivalente.
-- Las seis copias cambian en una sola sentencia. El disparador solo existe en la tabla auxiliar.
CREATE TABLE _seg13_picos(locale TEXT PRIMARY KEY, previous TEXT NOT NULL, body TEXT NOT NULL);
INSERT INTO _seg13_picos VALUES
  ('de', 'Such den Stein, der den Bogen ganz oben abschließt. Er trägt das Wappen der Familie de la Hoz. Schau jetzt über die fünf Balkone. Da findest du dasselbe Motiv wieder. Sechsmal hat die Familie ihren Namen in Stein geschrieben. Wie viele Wappen waren dir im Vorbeigehen aufgefallen?', 'Schau zum höchsten Punkt des Bogens. Der Stein, der ihn oben zusammenhält, heißt Schlussstein. Erkennst du das Wappen der Familie de la Hoz? Suche das gleiche Motiv über den Balkonen. Zwischen all den Granitspitzen haben die Besitzer ihre Unterschrift hinterlassen.'),
  ('en', 'Find the stone at the very top of the arch, the one that holds it all together. It bears the De la Hoz family crest. Now look above the five balconies. There it is again. The family wrote its name in stone six times. How many had you spotted as you walked past?', 'Look at the very top of the arch. The stone that locks it together is called the keystone. Can you see the de la Hoz family crest? Look for the same design above the balconies. Among all those granite points, the owners left their signature.'),
  ('fr', 'Cherchez la pierre qui ferme l’arc tout en haut. Elle porte les armoiries de la famille de la Hoz. Regardez maintenant au-dessus des cinq balcons. Vous y retrouverez le même motif. La famille a inscrit son nom six fois dans la pierre. Combien d’écussons aviez-vous repérés en passant ?', 'Regardez tout en haut de l’arc. La pierre qui le ferme s’appelle la clé de voûte. Distinguez-vous les armoiries de la famille de la Hoz ? Cherchez le même motif au-dessus des balcons. Parmi toutes ces pointes de granit, les propriétaires ont laissé leur signature.'),
  ('it', 'Cerca la pietra che chiude l’arco nel punto più alto. Porta lo stemma della famiglia de la Hoz. Ora guarda sopra i cinque balconi e ritroverai lo stesso disegno. La famiglia ha scritto il suo nome nella pietra sei volte. Quanti stemmi avevi notato passando?', 'Guarda la sommità dell’arco. La pietra che lo chiude in alto si chiama chiave di volta. Vedi lo stemma della famiglia de la Hoz? Cerca lo stesso disegno sopra i balconi. Fra tante punte di granito, i proprietari hanno lasciato la loro firma.'),
  ('pt', 'Procure a pedra que fecha o arco, mesmo no topo. Nela está o brasão da família de la Hoz. Agora olhe por cima das cinco varandas e verá o mesmo desenho. A família deixou o nome gravado na pedra seis vezes. Quantos brasões tinha visto ao passar?', 'Olhe para o alto do arco. A pedra que o fecha chama-se pedra de fecho. Consegue ver o brasão da família de la Hoz? Procure o mesmo desenho por cima das varandas. Entre tantas pontas de granito, os proprietários deixaram a sua assinatura.');

CREATE TRIGGER _seg13_apply AFTER INSERT ON _seg13_picos
WHEN NEW.locale='es'
 AND EXISTS (SELECT 1 FROM stories
   WHERE id='segovia:picos-fachada' AND city_id='segovia' AND origin_id='picos-fachada'
     AND locale='es-ES' AND status='published' AND revision IN (1,2)
     AND title='Una pared con filo'
     AND short_text='Mira la fachada de lado. ¿Ves cómo cada punta proyecta su propia sombra? Las piedras de granito están talladas en punta de diamante.'
     AND long_text=NEW.previous)
 AND NOT EXISTS (SELECT 1 FROM edit_drafts
   WHERE entity_type='story' AND entity_id='segovia:picos-fachada')
 AND 5=(SELECT count(*) FROM i18n_fields f JOIN _seg13_picos p ON f.locale=p.locale
   WHERE f.city_id='segovia' AND f.key='story.picos-fachada.long' AND p.locale<>'es'
     AND f.origin_hash='f50fa1ea' AND f.text=p.previous)
BEGIN
  UPDATE stories SET long_text=NEW.body, revision=revision+1,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id='segovia:picos-fachada';
  SELECT RAISE(ABORT,'Picos: falta el original') WHERE changes()<>1;
  UPDATE i18n_fields SET origin_hash='ab9527dd',
    text=(SELECT body FROM _seg13_picos p WHERE p.locale=i18n_fields.locale)
    WHERE city_id='segovia' AND key='story.picos-fachada.long'
      AND locale IN (SELECT locale FROM _seg13_picos WHERE locale<>'es');
  SELECT RAISE(ABORT,'Picos: faltan traducciones') WHERE changes()<>5;
END;

INSERT INTO _seg13_picos VALUES
  ('es', 'Busca la piedra que cierra el arco justo en lo alto. Lleva el escudo de los De la Hoz. Ahora mira encima de los cinco balcones y verás repetirse el mismo dibujo. La familia dejó su nombre escrito en piedra seis veces. ¿Cuántas habías visto al pasar?', 'Mira justo encima del arco. La piedra que lo cierra por arriba se llama clave. ¿Ves el escudo de la familia de la Hoz? Ahora busca el mismo dibujo sobre los balcones. Entre tanta punta de granito, la casa lleva la firma de sus dueños.');
DROP TABLE _seg13_picos;
