# Refonte de la carte, de l'histoire, du campement et du coffre (T70)

23 décembre 2026. Le parent, sur la page des maquettes : « La carte : Oui. L'histoire : Oui. Le campement : Oui.
Le coffre : Oui. À changer : rien. » Sa demande de départ : « l'appli a besoin d'un coup de propre surtout côté
carte w histoire et tout ce qu'il y a au campement et dans les sous menu ». Il fera les images Gemini « un autre
jour » : tout se code avec les dessins actuels du jeu.

La maquette fait foi pour ce que l'enfant voit et touche, tablette debout et couchée :
`bac-a-sable/propositions-2026-12-23/artefact/` (`page.js` : ce qui change et pourquoi, `jeu.js` et `jeu.css` : le
comportement exact). Trois conséquences qu'il a acceptées : l'histoire finit sur la carte, devant la Clairière, le mur des
lettres du campement disparaît, la page d'un lieu disparaît.

## Qui fait quoi

| Lot | Écrans | Fichiers |
|---|---|---|
| E | Carte, puis histoire | `client/src/ecrans/EcranCarte.tsx`, `EcranOuverture.tsx`, `client/src/monde/carte/`, leurs styles, `client/src/routeur.tsx`, `contenu/monde/ouverture.json`, leurs tests, `tests/e2e/qa-outils.ts` |
| F | Coffre, puis campement | `client/src/ecrans/EcranCoffre.tsx`, `EcranCampement.tsx`, leurs styles et composants propres, leurs tests |

Un besoin dans un fichier de l'autre lot se demande dans le rapport, au mot près. Hors des deux lots : les moteurs
de français (lots A à D, `Docs/francais-t80-t85-2026-12-23.md`), `client/src/activite/`, `client/src/jardin/`,
`client/src/mathematiques/`, les documents.

## Ce qui ne bouge pas

- Les acquis, les étoiles, les lettres, les trésors, les trouvailles de maths, le jardin et ses graines. Aucune donnée
  neuve : ce qui se montre se calcule depuis ce que le jeu enregistre déjà.
- Une sortie reste faite des mêmes exercices, dans le même ordre, avec la même reprise. Choisir un exercice déjà réussi
  sur la fiche du lieu reste possible comme aujourd'hui.
- Le choix du compagnon : un portrait à côté de « Jouer », le dernier choisi reste choisi.
- Les accès : parents, changer de joueur, réglages de lecture, chaudron, jardin, vallée des maths, reprise de la lecture.
- Aucune voix. Aucun texte hors de la liste CE1 (`estAuLexique` dans `scripts/generer-phonologie.mjs`), sauf les mots
  des maquettes validées. Boutons de 64 px au moins. Rien ne défile sur tablette, ni debout ni couché. Le jeu reste
  jouable à 390 px de large.
- Une image Gemini reçue plus tard doit se poser en changeant un seul chemin, nommé comme dans
  `Docs/prompts-images-gemini.md`.

## Tests

- Un test existant de ces écrans qui décrit l'ancien écran s'adapte à la maquette, en gardant ce qu'il protège
  (acquis, reprise, accès, taille des boutons). La liste des assertions changées, avec leur raison, va dans le rapport.
- Les références visuelles et de rejeu ne se touchent pas.
- `npx vitest run <fichiers>`, `npx tsc -p client --noEmit`, `npx eslint <fichiers>`. Jamais `tsc -b`, de construction, de
  Playwright, de `npm run verifier` ni de git : l'orchestrateur construit, joue dans le navigateur et publie.
- Code mort laissé par la refonte : à supprimer dans son lot, si rien d'autre ne l'utilise.
- Rapport court : ce que l'enfant voit de changé, fichiers, phrases neuves, assertions changées, doutes.
