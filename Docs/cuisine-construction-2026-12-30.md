# La cuisine du campement, et les panneaux « C'est quoi ? »

30 décembre 2026. Deux demandes du parent, construites et livrées ensemble.

## 1. La cuisine

Le parent, sur la maquette : « tu vas pouvoir le polish. Et puis, si tu as besoin de nouvelles images, allons-y. Pour
l'instant, 2 ingrédients, c'est pas mal […] fais-moi un truc bien propre et bien sympa. »

- **Le chemin de l'enfant** : au jardin, le bouton « Au chaudron ! » du panier, ou le chaudron du campement. Deux récoltes sautent
  dans le chaudron, la cuillère fait trois tours (au doigt, ou en la touchant), un plat ou une potion en sort, un ami le goûte.
- **Rien ne se rate** : deux légumes font un plat (parfois un peu dégoûtant), deux fleurs une potion à pouvoir, une fleur et
  un légume une farce. Une récolte se reprend tant qu'on n'a pas remué.
- **Règles** : `partage/src/cuisine/` (`recettes.ts`, `regles.ts`). Un pouvoir dure 12 heures, une farce 10 minutes. Chaque ami, sauf
  Gobi, a un plat préféré. Tout se recalcule depuis deux journaux, `gestes_jardin` et `gestes_cuisine` (migration 019).
- **Un effet ne doit jamais avoir l'air de faire mal** (parent, 30 déc. : « On dirait qu'on est en train de le cuire […] ça reste des
  enfants ») : ni feu, ni glace, ni foudre sur un ami. D'où la fête, la neige et l'arc-en-ciel.
- **Écran** : `client/src/cuisine/`, route `/cuisine`. Les onze pouvoirs se voient partout où l'ami paraît
  (`client/src/composants/pouvoirs/`) : campement, carte, fiche, récompense.
- **Le coloriage libre** est passé du chaudron au **chevalet** (`/chevalet`, `client/src/chevalet/`). La base IndexedDB garde son
  ancien nom, `pierre-chaudron`, pour ne perdre aucun dessin.
- **Dessins** : provisoires, en code. Les 17 images à faire sont dans [les prompts](prompts-images-gemini.md). La marmite du
  campement est une retouche posée sur le dessin du parent (`marmite-{couche,debout}.webp`), dont l'original est intact.
- **Preuves** : `tests/unitaires/cuisine.test.ts`, `tests/api/cuisine.test.ts`, `tests/composants/cuisine/`, `tests/e2e/parcours-cuisine.spec.ts`.
- **Plus tard, à décider par le parent** : la commande écrite d'un ami (« Je voudrais une soupe de tomates. »), qui ferait lire.

## 2. « C'est quoi ? »

Le parent : « il y a des fois, en fait, mon garçon n'a pas encore appris. Alors, on ne doit pas faire des cours […] un panneau, par
exemple, qui s'ouvre avec juste une explication simple […] pas un panneau lié à l'exercice, lié à la technique qu'il faut apprendre ».

- **Dix-huit techniques** (`client/src/mathematiques/explications/notions.tsx`) : pair et impair, soustraction, casser une
  dizaine, retenue, passer par 10, dizaine et centaine, plus grand nombre, multiplication, partage, fraction, monnaie, heure,
  mètre, tour d'un champ, angle droit, miroir, faces, histoire à calculer.
- **Chacune** : deux ou trois dessins numérotés, une phrase courte par dessin, et un encadré « Pour les grands » qui dit à l'adulte
  comment l'expliquer et quelle erreur est fréquente.
- **Où** : un bouton « C'est quoi ? » dans l'exercice ouvre la technique du moment (`notionDeLExercice`), un autre dans la Vallée ouvre
  le carnet entier, et « Expliquer les maths » fait de même dans la zone parent. Cela ne coûte aucune étoile et l'exercice attend.
- **La soustraction** est expliquée par la dizaine cassée, comme dans le jeu. Le panneau dit au parent que la retenue ajoutée en bas
  donne le même résultat, et de garder la façon du cahier d'école si elle est différente. **La méthode de l'enseignante n'est pas connue.**
- **Français** : pas de panneau pour l'instant (« peut-être en français »).
- **Mots** : les phrases emploient des mots courants que la liste CE1 du projet ne porte pas (soustraction, multiplication,
  retenue, centimètre, partager, casser, paquets, demie), et la cuisine aussi (purée, potion, recette, bouillie, étagère).
  À relire par le parent.
- **Preuves** : `tests/composants/CestQuoi.test.tsx` (chaque technique est ouverte par au moins un exercice, aucun calcul faux),
  `tests/e2e/parcours-cest-quoi.spec.ts` (les 18 panneaux, trois formats, rien de coupé).

**À savoir pour la suite** : `client/public/polices/` et `contenu/audio/` ne sont pas dans git. Une copie de travail (`git worktree`) mesure
donc la mise en page avec une police de remplacement, moins haute qu'Andika : douze parcours y étaient verts à tort. La mise en page se
contrôle dans le dépôt principal.
