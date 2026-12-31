# Mots croisés et anglais (T105, T106)

Accord du parent, 31 décembre 2026 : « Oui fait les deux ». Les maquettes sont dans l'artefact « Mots croisés et anglais ».

## La Cabane des mots (français)

- Un dessin devant chaque mot, une lettre par case. L'enfant commence par le mot qu'il veut.
- Trois tailles : petite (4 mots), moyenne (6), grande (8). Vingt grilles chacune, jouées dans l'ordre, puis la moins bien réussie revient.
- Il touche les lettres mélangées, elles vont seules dans la case suivante. Lettres en trop : 0, 1 ou 2 selon la taille. Les accents comptent.
- Le mot se vérifie quand il est plein. Une lettre mal placée s'allume, puis repart ; les bonnes restent.
- Aide de Gobi : elle rend les lettres mal placées, puis montre la prochaine, puis la pose. Gratuite, elle ne change que les étoiles.
- Étoiles : trois au départ, une de moins avec l'aide, une de moins avec une erreur ou plus, jamais moins d'une (`etoilesGrille`). La meilleure note reste.
- Une grille quittée se retrouve là où elle en était.
- 69 mots de la liste du CE1. Écartés : violon, locomotive, tournesol, escargot, citrouille, et les mots dont le dessin se lit de deux façons.

## La Montgolfière (anglais)

- Neuf leçons de cinq mots environ, chacune en trois temps : découvrir les mots, retrouver le bon dessin, les écrire dans une grille.
- Le mot à écrire se voit, puis se cache à la première lettre. « Revoir le mot » le remontre autant qu'on veut.
- **Le son manque.** Aucun clip anglais n'existe. En attendant, le panneau dit « Un grand peut te lire le mot ». Une voix anglaise est
  un téléchargement à demander au parent.

## Quand ces lieux arrivent

Le parent, 31 décembre 2026 : « je voudrais pas qu'ils apparaissent tout de suite […] C'est surtout pour pas que les gens en fait arrivent
sur la première page la première fois avec plein trop de trucs. Et que quand ça apparaît, il y a un petit pop-up d'explication ».

| Lieu | Arrive après |
|---|---|
| La Cabane des mots | 5 exercices réussis, ou un lieu fini |
| Le livre des histoires | 1 lieu fini (sa première histoire s'ouvre à ce moment) |
| La Montgolfière | 2 lieux finis |

Ces seuils sont dans `client/src/monde/carte/lieux-a-decouvrir.ts`, proposés par l'agent et à confirmer. L'arrivée se calcule depuis la
progression. Une fenêtre par lieu, une seule fois par joueur et par appareil (`client/src/etat/lieux-annonces.ts`), jamais pendant une fête d'Éclat.

## Où c'est

- Règle du jeu : `partage/src/mots-croises/`. Écrans : `client/src/mots-croises/`, `client/src/anglais/`.
- Contenu : `contenu/mots-croises/mots.json`, `grilles.json`, `contenu/anglais/lecons.json`. Les grilles se refont par
  `node scripts/generer-mots-croises.mjs` (graine fixe, une demi-minute).
- Sauvegarde : table `grilles_mots` (migration 022), routes `/api/grilles-mots`. Remise à zéro du français comprise.
- Ces deux jeux ne comptent ni pour la Pierre ni pour le journal `tentatives`.
- Page des parents, « Essayer » : les deux s'ouvrent tout de suite, sans rien noter chez l'enfant.
- Cases de moins de 64 px (téléphone) : la grille se regarde, les mots se choisissent avec deux grands boutons.
- Preuves : `tests/unitaires/mots-croises.test.ts`, `tests/api/grilles-mots.test.ts`, `tests/e2e/parcours-mots-croises.spec.ts` (six formats).
