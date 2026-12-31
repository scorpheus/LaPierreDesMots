# Le livre des histoires (T107)

Un livre dont l'enfant est le héros. Il est posé sur la carte, contre la Pierre. Finir un lieu ouvre son histoire, pour toujours.

## Ce que l'enfant fait

- Il lit une page courte, touche un choix, et la page tourne. Aucune fin n'est mauvaise. Chaque fin trouvée se colle dans son livre.
- **Niveau 1, « Je choisis »** : La tarte a disparu (Clairière), Qui fait hou dans la nuit ? (Marais), Le loup n'a plus de souffle (Cité).
- **Niveau 2, « Je remplis mon sac »** : La poule du volcan, La lettre sans nom (Forêt). Un objet pris sert plus loin, ou pas.
- **Niveau 3, « Je mène l'enquête »** : Boum, boum (Galeries). Un sac, un carnet d'indices, des énigmes. Une réponse fausse n'arrête rien : Gobi aide.
- La page se garde toute seule. « Page d'avant » revient en arrière sans rien perdre. Après 28 pages, le jeu propose de continuer demain.
- L'image et les personnages bougent, le texte jamais.

## Où c'est

| Quoi | Fichier |
|---|---|
| Règles, sans écran | `partage/src/livre/` |
| Fins et marque-page, par joueur | `serveur/migrations/021_livre.sql`, `partage/src/base/services/livre.ts` |
| Écrans | `client/src/livre/` |
| Ce que le jeu lit | `contenu/livre/*.json` |
| Sources, vérité de chaque histoire, bible | `production/livre/` |
| Images peintes (28 reçues, 51 dessins) | `contenu/assets/livre/*.webp`, faites par `scripts/images/preparer-images-gemini.py` (`LIVRE_DECORS`, `LIVRE_PLANCHES`) |
| Lecture libre du parent | page des parents, onglet « Essayer », rien ne s'écrit dans la partie |

Refaire une image : la poser dans `contenu/brouillons/images-gemini/` sous le même nom, puis relancer le préparateur avec ce nom.
L'écran montre les décors presque carrés. Un tableau dont les bords portent l'histoire se marque `"entier": true` : il se voit en
entier, sur son reflet flou (Gobi assis sur la tarte, le mur aux images). `poses` règle hauteur, levée et largeur d'un personnage.

## Règles d'écriture

- Phrases courtes, présent, mots du CE1 ; tout mot hors liste est déclaré dans la source avec sa raison.
- **On comprend du premier coup** (parent, 31 déc. 2026 : « on comprend rien »). Chaque page dit où l'on est et la suite du choix, qui est là, ce qui se
  passe et pourquoi, puis ce qu'on cherche. La blague vient après le sens. Neuf phrases courtes valent mieux que quatre denses. Avant de montrer une
  histoire, la relire à froid, par parties entières, sans avoir ouvert sa vérité.
- L'enfant n'est jamais accusé, ni fille ni garçon. Aucun ami n'a mal.
- **Aucun parent en larmes, aucun enfant perdu ni laissé seul, aucune inquiétude qui dure d'une page à l'autre** (parent, 31 déc. 2026).
  Le mystère vient d'un drôle de bruit, d'une farce ou d'un jeu.
- **Les gestes donnent le bon exemple** (parent, 31 déc. 2026) : ce que fait l'enfant peut se refaire en vrai sans rien abîmer. Dans une grotte,
  on ne touche ni aux dessins, ni aux murs, ni aux pierres.
- Chaque chemin se tient : `tests/unitaires/livre-histoires.test.ts` atteint chaque page, vérifie chaque image et 300 lectures au hasard.

## Limites

Aucun enfant n'a encore lu ces histoires. Rien n'a été essayé sur la vraie tablette.
