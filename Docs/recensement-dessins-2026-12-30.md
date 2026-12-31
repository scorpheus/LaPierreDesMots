# Les dessins au trait, les paysages, l'histoire du début

30 décembre 2026. Retours T102, T103 et T104 du parent. Vues prises en jeu dans 28 lieux et 41 exercices de maths.

## Ce qui se peint

**31 décembre : les 32 images sont reçues et posées.** Découpe et noms : `scripts/images/preparer-images-gemini.py` (`OBJETS`, `DECORS`).
Les matières (mur, planche, herbe) remplissent un cadre exact, une longueur à mesurer reste donc juste.

| Où | Encore au trait | Images demandées |
|---|---|---|
| Chemins (français) | nénuphars, pierres, basalte, feuilles de liane | `fr-appuis` |
| Attrape | poissons, lucioles, étoiles filantes, seau, lanterne | `fr-poissons`, `fr-prises` |
| Paires | coquillages, géodes | `fr-coquillages` |
| Tri | fruits, livres rangés | `fr-fruits`, `fr-livres` |
| La rivière | pierres, eau, berges, porte | `ma-riviere`, `ma-eau`, `ma-porte` |
| L'horloge | tour du cadran, gare | `ma-horloge` |
| Le jardin | sacs, caisses, graines, pancartes, terre | `ma-graines`, `ma-horloge` |
| Le moulin | charrettes, sacs, tartes | `ma-moulin`, `ma-graines` |
| Le marché | pièces, billets, bourse | `ma-pieces`, `ma-billets`, `ma-porte` |
| Le chantier | balance, poids, planche à clous, mur, planche, champ | `ma-balance`, `ma-chantier` |
| Le village | maisons, arbre, école, haie | `ma-maisons-1`, `ma-maisons-2`, `ma-village`, `ma-riviere` |
| Le coffre | treize trésors de maths | `tresors-1` à `tresors-3`, `ma-pieces` (lanterne) |
| La cuisine | livre, étagère | `ma-village` |

Sans image nouvelle, fait le 31 décembre : les trains (« Range les nombres », le voyage, les wagons de syllabes) et le pont et le moulin du plan.
Les billes restent tracées : elles ont cinq couleurs, l'image n'en a qu'une.

## Ce qui reste tracé

Le code doit pouvoir l'étirer, le compter ou le colorier juste : chiffres, opérations posées, barres et schémas, cubes, solides, figures à reconnaître,
équerre, règle graduée, aiguilles, quadrillages, parts de tarte (découpées dans l'image), cordes, ligne de pêche, halos, bulles, confettis,
panneaux « C'est quoi ? ».

## Les paysages à reprendre

Les 48 décors d'exercice, les neuf de maths et la carte ont été regardés. Dix ne conviennent pas, chacun repart de l'image actuelle.

| Image | Pourquoi |
|---|---|
| `monde-couleurs` | la Cité des Histoires est un désert, le Marais une plage à palmiers |
| `marais-nenuphars` | des feuilles peintes sous celles du jeu |
| `volcan-coulee` | la lave est un aplat orange du code |
| `galeries-passage` | en plein air, alors que les Galeries sont des grottes |
| `volcan-train` | un second train derrière celui du jeu |
| `clairiere-paniers` | table coupée net, dessin plus plat que les autres |
| `clairiere-collier` | des perles peintes sous celles du mot |
| `marais-grenouilles` | deux grenouilles de trop |
| `marais-poissons` | deux poissons qui ne se pêchent pas |
| `cite-theatre-ombres` | un oiseau sur l'écran, quelle que soit l'histoire |

Sans image nouvelle : le bandeau de la Cité montrait une enseigne vide, il est recoupé dans `cite-banniere` (31 déc.).

## L'histoire du début

Aujourd'hui l'enfant touche la Pierre et elle casse (« Crac ! »). Trois idées où il n'y est pour rien :

1. **Le vent gris (recommandée).** La Pierre est déjà fendue quand l'enfant arrive : un vent gris est passé. Il la touche, et ses fentes brillent.
   Son premier geste aide. C'est aussi le récit de la v2 : « La Pierre s'est brisée […] la Grisaille est montée ».
2. **La Pierre endormie.** Plus personne ne lisait les mots, elle s'est endormie et fendue toute seule. L'enfant la réveille.
3. **L'œuf de Gobi.** La Pierre s'ouvre exprès pour laisser sortir l'œuf de Gobi. Joyeux, mais il faut alors expliquer le gris autrement.

**Choisie et écrite le 31 décembre.** Textes en jeu (`contenu/monde/ouverture.json`) :

- en arrivant : « Voici la Pierre des Mots. Un vent gris l'a brisée, mais toi, tu peux l'aider ! »
- le geste : « Touche la Pierre. »
- après : « Regarde, elle brille encore ! Elle a besoin de toi pour retrouver ses mots. »

La première phrase a changé depuis la proposition : la garde C7 demande qu'une perte dise aussitôt ce que l'enfant peut faire.

Les deux scènes suivantes (réparer trois mots, dire bonjour à Gobi) ne changent pas.
