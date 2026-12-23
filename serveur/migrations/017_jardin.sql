-- Le jardin du campement (23 déc. 2026) : une ligne par geste accompli, jamais modifiée.
-- Parcelles, graines et récoltes se recalculent depuis ce journal.
-- « rang » donne l'ordre du rejeu : l'heure de la tablette peut reculer, pas lui.
CREATE TABLE gestes_jardin (
  profil_id  TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  cle_geste  TEXT NOT NULL CHECK (cle_geste <> ''),
  rang       INTEGER NOT NULL CHECK (rang >= 0),
  parcelle   INTEGER NOT NULL CHECK (parcelle BETWEEN 0 AND 5),
  geste      TEXT NOT NULL CHECK (geste IN ('becher', 'planter', 'arroser', 'recolter')),
  espece     TEXT CHECK (espece IN ('radis', 'tulipe', 'carotte', 'marguerite', 'salade', 'tournesol', 'tomate', 'citrouille')),
  fait_le    TEXT NOT NULL,
  PRIMARY KEY (profil_id, cle_geste),
  UNIQUE (profil_id, rang),
  CHECK ((geste = 'planter') = (espece IS NOT NULL))
) STRICT;
