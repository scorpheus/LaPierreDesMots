-- Les mots croisés, en français et en anglais (31 déc. 2026). Une ligne par grille : commencée, finie, ou les deux quand elle se rejoue.
CREATE TABLE grilles_mots (
  profil_id     TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  grille        TEXT NOT NULL CHECK (grille <> ''),
  etoiles       INTEGER CHECK (etoiles BETWEEN 1 AND 3),
  finie_le      TEXT,
  -- La partie en cours : les mots déjà écrits, séparés par des espaces. NULL : aucune.
  trouves       TEXT,
  erreurs       INTEGER NOT NULL DEFAULT 0 CHECK (erreurs >= 0),
  aide_utilisee INTEGER NOT NULL DEFAULT 0 CHECK (aide_utilisee IN (0, 1)),
  rang_fin      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profil_id, grille)
) STRICT;
