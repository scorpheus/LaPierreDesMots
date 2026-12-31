-- Le temps passé sur une pierre de maths (T108, page des parents), en millisecondes.
-- NULL : pierre finie avant cette mesure. La page le dit au parent, elle n'invente pas de durée.
ALTER TABLE pierres_chemins_maths ADD COLUMN duree_ms INTEGER CHECK (duree_ms IS NULL OR duree_ms >= 0);
