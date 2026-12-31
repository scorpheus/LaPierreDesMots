-- Le livre dont l'enfant est le héros (31 déc. 2026). Une fin trouvée ne s'efface jamais ; le marque-page, lui, avance.
CREATE TABLE fins_livre (
  profil_id   TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  histoire    TEXT NOT NULL CHECK (histoire <> ''),
  fin         TEXT NOT NULL CHECK (fin <> ''),
  rang        INTEGER NOT NULL CHECK (rang >= 0),
  trouvee_le  TEXT NOT NULL,
  PRIMARY KEY (profil_id, histoire, fin)
) STRICT;

-- Les pas de la lecture en cours, séparés par des espaces : la page et le sac s'en déduisent.
CREATE TABLE marque_pages_livre (
  profil_id  TEXT NOT NULL REFERENCES profils(id) ON DELETE CASCADE,
  histoire   TEXT NOT NULL CHECK (histoire <> ''),
  pas        TEXT NOT NULL CHECK (pas <> ''),
  pose_le    TEXT NOT NULL,
  PRIMARY KEY (profil_id, histoire)
) STRICT;
