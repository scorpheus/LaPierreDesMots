# La pause « Trop vite ! » (T50, 19 décembre 2026)

Accord du parent, le 19 déc. 2026 : « Oui, mets en place le trop vite. »

## La règle

Deux réponses **fausses et données trop vite**, parmi les quatre dernières, couvrent les réponses d'un
panneau : « Trop vite ! Lis, puis touche. » Le bouton « Je lis » devient « Je joue » après 4 secondes,
puis 6, puis 8 au plus si l'enfant recommence (une seule erreur vite donnée suffit alors). Quatre
réponses posées effacent la surveillance.

- « Trop vite » : moins de 2 s depuis la réponse précédente, 3 s s'il faut prendre puis poser.
- Une réponse juste ne déclenche jamais la pause.
- La même mauvaise réponse tapotée plusieurs fois de suite compte une seule fois.
- Rien n'est repris : même question, mêmes réponses, mêmes places, mêmes étoiles. La pause ne compte
  pas dans la durée journalisée.
- Dans une histoire, seules les réponses sont couvertes : le récit et la question restent lisibles.
- « Aide-moi ! » pendant la pause fait seulement sautiller le personnage.
- `trace` et `libre` n'ont pas de pause. Les maths ont leur propre code et ne sont pas couvertes.

## Où c'est

| Quoi | Fichier |
|---|---|
| Règle et réglages (`REGLAGES_RYTHME`) | `partage/src/moteurs/commun/rythme.ts` |
| Déclenchement, gel des réponses, reprise | `client/src/etat/magasin.ts` (`emettre`, `finirPause`) |
| Panneau | `client/src/composants/activite/PauseTropVite.tsx` |
| Tests | `tests/unitaires/rythme-trop-vite.test.ts`, `tests/composants/PauseTropVite.test.tsx`, `tests/e2e/parcours-trop-vite.spec.ts` |

**Horloge figée.** Elle ne mesure aucune durée : le magasin ne juge alors personne. Les parcours qui
figent l'horloge (dont `cassecou` et `singe`) ne voient donc pas la pause ; c'est
`parcours-trop-vite` qui la vérifie, horloge vivante, sur un exercice de chacun des douze moteurs.

## Ce qui reste à observer

Les taux de l'étude (panneau dans 92 % des exercices joués au hasard, 0,6 % pour un lecteur lent, 9 %
pour un lecteur rapide) sont des calculs sur des durées supposées. À regarder avec l'enfant : le panneau
sort-il pendant une vraie lecture ? Si oui, passer `viteMs` à 1 500 ou `erreursVitesAvantPause` à 3.
Surveiller aussi « Aide-moi ! », qui montre la réponse et reste un chemin possible. Étude complète :
`bac-a-sable/anti-hasard/PROPOSITION.md` (hors git).
