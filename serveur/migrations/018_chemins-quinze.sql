-- Trois lieux de plus et la suite des six premiers (30 déc. 2026). SQLite ne modifie pas un CHECK :
-- le journal est recopié tel quel, aucune pierre finie n'est perdue.
CREATE TABLE pierres_chemins_maths_018 (
  profil_id          TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  generation_maths   INTEGER NOT NULL CHECK (generation_maths >= 0),
  cle_geste          TEXT NOT NULL,
  chemin             TEXT NOT NULL CHECK (chemin IN (
    'riviere', 'marche', 'horloge', 'jardin', 'moulin', 'chantier', 'formes', 'village', 'histoires',
    'riviere-suite', 'marche-suite', 'horloge-suite', 'jardin-suite', 'moulin-suite', 'chantier-suite')),
  rang               INTEGER NOT NULL CHECK (rang BETWEEN 0 AND 5),
  erreurs            INTEGER NOT NULL CHECK (erreurs >= 0),
  aide_utilisee      INTEGER NOT NULL CHECK (aide_utilisee IN (0, 1)),
  etoiles            INTEGER NOT NULL CHECK (etoiles BETWEEN 1 AND 3),
  termine_le         TEXT NOT NULL,
  PRIMARY KEY (profil_id, generation_maths, cle_geste)
) STRICT;
INSERT INTO pierres_chemins_maths_018
  (profil_id, generation_maths, cle_geste, chemin, rang, erreurs, aide_utilisee, etoiles, termine_le)
  SELECT profil_id, generation_maths, cle_geste, chemin, rang, erreurs, aide_utilisee, etoiles, termine_le
  FROM pierres_chemins_maths;
DROP TABLE pierres_chemins_maths;
ALTER TABLE pierres_chemins_maths_018 RENAME TO pierres_chemins_maths;
CREATE INDEX idx_pierres_chemins_maths ON pierres_chemins_maths (profil_id, generation_maths, chemin, rang);
