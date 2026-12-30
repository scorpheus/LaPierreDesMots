-- La cuisine du campement (30 déc. 2026) : une ligne par recette cuisinée ou donnée, jamais modifiée.
-- Le panier, l'étagère, le livre et les pouvoirs se recalculent depuis ce journal et celui du jardin.
CREATE TABLE gestes_cuisine (
  profil_id  TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  cle_geste  TEXT NOT NULL CHECK (cle_geste <> ''),
  rang       INTEGER NOT NULL CHECK (rang >= 0),
  geste      TEXT NOT NULL CHECK (geste IN ('cuisiner', 'donner')),
  premier    TEXT,
  second     TEXT,
  recette    TEXT,
  convive    TEXT,
  fait_le    TEXT NOT NULL,
  PRIMARY KEY (profil_id, cle_geste),
  UNIQUE (profil_id, rang),
  CHECK ((geste = 'cuisiner') = (premier IS NOT NULL AND second IS NOT NULL)),
  CHECK ((geste = 'donner') = (recette IS NOT NULL AND convive IS NOT NULL))
) STRICT;
