-- 015_compagnons-six : un compagnon par region -- T27, decision du parent du 18 dec. 2026
-- (« Stade 10 + 6 compagnons »). Nenu rallie au bout du Marais Jumeau, Braise au bout du Volcan.
--
-- 005_monde.sql limitait `compagnons.code` aux quatre premiers par un CHECK. Declarer Nenu ou
-- Braise dans contenu/monde/compagnons.json sans cette migration fait echouer l'INSERT de
-- `rallierCompagnon` : mesure le 18 dec. sur un serveur jetable, GET /api/profils/:id/monde
-- repond 500 pour tout profil qui a fini le Marais.
--
-- SQLite ne modifie pas un CHECK en place : la table est reconstruite, ses lignes recopiees a
-- l'identique (un acquis n'est jamais repris, R14). Aucune autre table ne la reference.
-- Pas de point-virgule dans ces commentaires : l'adaptateur Capacitor decoupe sur lui.

CREATE TABLE compagnons_t27 (
  profil_id TEXT NOT NULL REFERENCES profils(id),
  code      TEXT NOT NULL CHECK (code IN ('filou', 'bulle', 'roc', 'plume', 'nenu', 'braise')),
  rallie_le TEXT NOT NULL,
  PRIMARY KEY (profil_id, code)
) STRICT;

INSERT INTO compagnons_t27 (profil_id, code, rallie_le)
  SELECT profil_id, code, rallie_le FROM compagnons;

DROP TABLE compagnons;

ALTER TABLE compagnons_t27 RENAME TO compagnons;
