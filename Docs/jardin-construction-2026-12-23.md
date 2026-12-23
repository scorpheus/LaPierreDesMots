# Le jardin du campement — contrat (T48, 23 déc. 2026)

Le parent, 19 déc. : « rajouter au campement un endroit un peu comme le chaudron, là ça va sur une autre page […]
j'aimerais bien avoir un jardin comme [Adibou], c'est-à-dire qu'on va dessus, faut bêcher, faut planter ses graines,
on a un lot de graines, on doit arroser, et en fait quand on va ailleurs, il y a un temps, et du coup le temps fait
que ça se développe, ou qu'il faut arroser aussi […] et que ce soit joli, que ça s'anime ». Feu vert le 23 déc.

## Règles (proposées, à ajuster avec lui)

- Six parcelles. Herbe → **bêcher** → terre → **planter** (une graine, une espèce) → **arroser** → le temps passe →
  la plante grandit d'un stade et a de nouveau soif. Trois arrosages : graine, pousse, jeune plante, mûre. **Récolter**
  rend la parcelle bêchée, prête à replanter.
- Une plante qui a soif attend, sans rien perdre. Rien ne meurt, rien ne se reprend, aucun reproche.
- Durée d'un stade après l'arrosage : radis, tulipe 5 min ; carotte, marguerite 10 min ; salade, tournesol 20 min ;
  tomate, citrouille 40 min. Un seul stade par arrosage, même après une longue absence.
- Graines : 3 offertes, puis 1 par exercice de français réussi et 1 par pierre de maths finie, reprises comprises.
  Elles se recomptent depuis les journaux existants (`tentatives`, `pierres_chemins_maths`), rien n'est crédité à part.
- Quatre espèces au départ (l'ordre de `CODES_ESPECES`), puis une de plus toutes les deux récoltes.
- État recalculé depuis un journal append-only. Temps par `Horloge`, aléatoire par `Alea`.

## Pièces et propriétaires

| Pièce | Fichiers |
|---|---|
| Types (gelés) | `partage/src/jardin/types.ts` |
| Règles, journal, API | `partage/src/jardin/{regles,index}.ts`, `partage/src/base/**`, `serveur/migrations/017_jardin.sql`, `serveur/src/routes/**`, `client/src/api/{contrat,client,port-http,port-local}.ts`, sauvegarde et réinitialisation |
| Page et dessins | `client/src/jardin/**`, `client/src/routeur.tsx`, `client/src/ecrans/EcranCampement.tsx` |

`index.ts` exporte aussi les fonctions pures : `etatDuJardin(gestes, grainesGagnees, maintenantIso)`,
`gestePossible(etat, geste, parcelle, espece)`, `DUREE_STADE_MIN` (minutes par espèce).
