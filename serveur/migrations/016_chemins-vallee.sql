-- Les six chemins de la vallée (23 déc. 2026) : une ligne par pierre finie, jamais modifiée.
-- Étoiles et pierres ouvertes se recalculent depuis ce journal.
CREATE TABLE pierres_chemins_maths (
  profil_id          TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  generation_maths   INTEGER NOT NULL CHECK (generation_maths >= 0),
  cle_geste          TEXT NOT NULL,
  chemin             TEXT NOT NULL CHECK (chemin IN ('riviere', 'marche', 'horloge', 'jardin', 'moulin', 'chantier')),
  rang               INTEGER NOT NULL CHECK (rang BETWEEN 0 AND 5),
  erreurs            INTEGER NOT NULL CHECK (erreurs >= 0),
  aide_utilisee      INTEGER NOT NULL CHECK (aide_utilisee IN (0, 1)),
  etoiles            INTEGER NOT NULL CHECK (etoiles BETWEEN 1 AND 3),
  termine_le         TEXT NOT NULL,
  PRIMARY KEY (profil_id, generation_maths, cle_geste)
) STRICT;
CREATE INDEX idx_pierres_chemins_maths ON pierres_chemins_maths (profil_id, generation_maths, chemin, rang);
