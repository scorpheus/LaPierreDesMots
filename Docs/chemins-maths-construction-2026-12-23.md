# Les six chemins de la Vallée : construction (23 déc. 2026)

> Depuis le 30 décembre 2026 : neuf lieux, quinze chemins, 360 calculs. Suite :
> [le programme de CE1](maths-programme-ce1-proposition-2026-12-30.md).

Accord et mots du parent : `maths-refonte-proposition-2026-12-18.md` § 7 bis à 7 quater. Référence visuelle :
la maquette `bac-a-sable/redesign-2026-12-23/artefact/` (`exos.js` les règles et dessins, `textes.js` les
phrases, `jeu.js` l'enchaînement).

## Choix techniques (proposés par Claude, à corriger s'il le faut)

- **Logique pure** dans `partage/src/mathematiques/chemins/` : contenu, gestes, verdict, phrases. Aucun
  dessin, aucun temps, aucun hasard caché.
- **Écrans** dans `client/src/mathematiques/chemins/`, montés sur les composants du français :
  `EnteteActivite`, `RepereEtape`, `RegleDuMoment`, `CadreSceneActivite`, `Gobi`.
- **Journal** : migration 016, une ligne par pierre finie, jamais modifiée. Étoiles et pierres ouvertes se
  recalculent depuis lui. Il suit `generation_maths` : la remise à zéro des maths l'efface comme le reste.
- **L'ancienne Vallée est supprimée** (parent, 23 déc. : « Il faudra nettoyer le vieux code dans ce cas, pas
  besoin de garder des choses inutiles, ça va nous embrouiller »). Sont partis : écrans, ateliers, moteurs,
  projets, niveaux, huit routes, leurs tests et leurs scripts (77 fichiers, relisibles au commit `6ef5826`).
  **Restent** : les tables et migrations, la remise à zéro, la lecture des réussites passées (carnet parent,
  `client/src/parent/anciennes-activites-maths.ts`) et des trouvailles gagnées (coffre, campement). Qui n'en a
  aucune ne voit plus de cases vides. Restent aussi `ponts-des-rives-v1.png`, source du décor de la rivière au
  verrou des images, et `contenu/brouillons/mathematiques/`.
- **Rejouer avec d'autres nombres** (parent, 23 déc. : « il faudrait que ce soit rejouable a certains endroit pour
  refaire des mathematiques »). La première fois, l'enfant joue les 144 calculs validés. Une pierre déjà finie se
  rejoue avec quatre calculs tirés par `Alea`, depuis le chemin ou par « Encore une fois » sur l'écran de réussite.
  Chaque calcul validé sert de modèle : sorte, objet et difficulté restent, seuls les nombres changent. Bornes par
  sorte : `partage/src/mathematiques/chemins/tirage.ts`, proposées, à revoir avec le parent s'il trouve trop facile ou
  trop dur. Les meilleures étoiles restent. Contrôle : 300 tirages par pierre, rejugés par un oracle à part, et les
  pierres rejouées à l'écran aux trois formats.
- **Retour de la Vallée** : vers la carte (maquette validée), et non plus vers le campement. Une lecture
  suspendue reprend depuis la carte.
- **Carnet parent** : un tableau des six chemins (pierres finies, étoiles), puis les réussites d'avant, s'il y
  en a. Le téléchargement JSON porte les deux. Le bouton « Travailler ceci » est retiré.
- **Mots** : `MOTS_DES_CHEMINS_MATHS` (`scripts/generer-phonologie.mjs`), exactement ceux des phrases vues dans
  la maquette. Les deux messages de panne n'y sont pas.
- **Limite connue** : quitter une pierre en cours perd ses calculs du moment. Une pierre finie ne se perd jamais.
- **Publication** : demandée par le parent le 23 déc. (« Je testerais sur le git publish »). Faite en `--direct`
  depuis une copie isolée du commit, `CLAUDE.md` étant modifié par une autre session. Vérification complète :
  718 parcours, 333 cas de qualité et le budget du site verts, deux étapes rouges qui attendent le parent (six
  captures de référence dépassées par ses retours des 18 et 19 déc., consigne c5 de
  `grenouilles-main-pont-tri-01.json`). Une sauvegarde créée par le site d'avant s'ouvre intacte dans le nouveau.

## Suivi

- [x] 1. Logique et phrases des vingt sortes d'exercices, testées
- [x] 2. Journal : migration, service, API (serveur et autonome), tests
- [x] 3. Entrée de la Vallée, chemin, réussite
- [x] 4. Scènes de la rivière
- [x] 5. Scènes du marché, de l'horloge, du jardin, du moulin, du chantier
- [x] 6. Décors et objets rangés, inscrits au verrou des images
- [x] 7. Mots des maths ajoutés à la liste CE1, phrases contrôlées
- [x] 8. Bascule de l'accueil, ancienne Vallée supprimée
- [x] 9. Vérification complète, puis publication sur GitHub Pages (commit `05df878`, version `d209bae68bc51931`)
- [~] 10. Essai du parent sur le site, retours
