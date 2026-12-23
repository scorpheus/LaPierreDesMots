# Les six chemins de la Vallée : construction (23 déc. 2026)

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
- **L'ancienne Vallée** (ateliers, projets, souvenirs à gagner, niveaux) n'est plus servie à l'enfant. Son
  code reste, joué par ses parcours dans la seule construction de test (`tests/e2e/ancienne-vallee.ts`,
  `AncienneVallee` dans `client/src/routeur.tsx`), et ne part pas dans le jeu publié. **La supprimer est une
  décision du parent.** Les cadeaux déjà gagnés restent au coffre et au campement, mais ne se gagnent plus.
- **Retour de la Vallée** : vers la carte (maquette validée), et non plus vers le campement. Une lecture
  suspendue reprend depuis la carte.
- **Carnet parent** : un tableau des six chemins (pierres finies, étoiles). Les anciennes observations restent
  dessous, mais leur bouton « Travailler ceci » n'a plus d'effet sur ce que joue l'enfant.
- **Mots** : `MOTS_DES_CHEMINS_MATHS` (`scripts/generer-phonologie.mjs`), exactement ceux des phrases vues dans
  la maquette. Les deux messages de panne n'y sont pas.
- **Limite connue** : quitter une pierre en cours perd ses calculs du moment. Une pierre finie ne se perd jamais.
- Rien n'est publié sur la tablette sans l'accord explicite du parent.

## Suivi

- [x] 1. Logique et phrases des vingt sortes d'exercices, testées
- [x] 2. Journal : migration, service, API (serveur et autonome), tests
- [x] 3. Entrée de la Vallée, chemin, réussite
- [x] 4. Scènes de la rivière
- [x] 5. Scènes du marché, de l'horloge, du jardin, du moulin, du chantier
- [x] 6. Décors et objets rangés, inscrits au verrou des images
- [x] 7. Mots des maths ajoutés à la liste CE1, phrases contrôlées
- [~] 8. Bascule de l'accueil (faite), parcours navigateur, vérification complète
- [ ] 9. Publication sur la tablette, seulement avec l'accord du parent
