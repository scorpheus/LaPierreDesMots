-- Les révisions espacées, une ligne par QUESTION D'UN EXERCICE (1er janv. 2027).
-- L'ancienne clé était le nom de la question seul : « c1 » en mélangeait vingt-cinq. La table est une
-- projection : elle se refait ici depuis le journal, avec la règle de `recalculerLeitner`. Une question
-- monte d'une boîte par réussite sans aide depuis sa dernière erreur ; une erreur la ramène en boîte 1.
-- Les délais sont ceux de `contenu/referentiel/parametres-pedagogie.json` le jour de la migration.
DELETE FROM items_leitner;

INSERT INTO items_leitner (profil_id, item, boite, derniere_revue_le, echeance_le, nb_revues)
WITH revues AS (
  -- Une étape a une ligne par compétence : c'est une seule revue.
  SELECT e.profil_id, t.noeud_id || '/' || e.identifiant AS item, e.tentative_id, e.rang, e.journalise_le AS le,
         MIN(CASE WHEN e.reussi = 1 AND e.aide_utilisee = 'aucune' THEN 1 ELSE 0 END) AS bonne
  FROM etapes_tentative e JOIN tentatives t ON t.id = e.tentative_id
  GROUP BY e.profil_id, e.tentative_id, e.rang
), rangees AS (
  SELECT profil_id, item, le, bonne,
         ROW_NUMBER() OVER (PARTITION BY profil_id, item ORDER BY le, tentative_id, rang) AS n
  FROM revues
), bilans AS (
  SELECT profil_id, item, MAX(le) AS le, COUNT(*) AS total,
         MIN(5, 1 + COUNT(*) - MAX(CASE WHEN bonne = 0 THEN n ELSE 0 END)) AS boite
  FROM rangees GROUP BY profil_id, item
)
SELECT profil_id, item, boite, le,
       date(substr(le, 1, 10), '+' || CASE boite WHEN 1 THEN 1 WHEN 2 THEN 3 WHEN 3 THEN 7 WHEN 4 THEN 16 ELSE 35 END || ' days') || substr(le, 11),
       total
FROM bilans;
