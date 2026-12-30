# Maths : le programme de CE1 face au jeu (30 déc. 2026)

**Accord du parent le 30 décembre (« Donc très bien, t'as mon go, tu peux y aller »). Construit dans le jeu le même
jour (T94 à T96), en ligne le soir même.** Ce qui a été construit est à la fin.

Demande du parent (début de phrase perdu) : « on programme de CE1 de cette année, voire début CE2, et de voir du
côté géométrie, mathématiques, si d'autres trucs qu'on a oubliés, qu'il faudrait rajouter ou pas, si on a tout bon
par rapport à cette année ou si on pousse un peu plus loin. Et comment on le design? Ne le code pas tout de suite.
Propose-moi des designs et des exercices. »

Maquette jouable : `bac-a-sable/programme-2026-12-30/artefact/` (moteur de la maquette validée le 23 déc.,
nouveaux exercices dans `nouveaux.js`, textes de la page dans `page.js`). Essai : `essai.mjs debout|couche|tel`,
avec `PLAYWRIGHT_BROWSERS_PATH=outils/navigateurs`.

## Comparaison

Programme : `reference-programmes-ce1-ce2.md` et le texte officiel (BOENJS n° 41 du 31 oct. 2024, en vigueur à la
rentrée 2025, ce qui lève le doute du § 0 point 1 de cette référence). Jeu : `partage/src/mathematiques/chemins/contenu.ts`
et `tirage.ts`, lus en entier.

| Domaine CE1 | Jeu | Manque |
|---|---|---|
| Nombres jusqu'à 1 000 | en partie | comparer, ranger cinq nombres, parité, écriture en lettres |
| Addition | en partie | trois chiffres, trois termes, + 9, + 19, + 29 |
| Soustraction posée | absent | tout (programme : période 3 au plus tard) |
| Multiplication, partage | en partie | produits au-delà de 40, nombre de parts |
| Problèmes | absent | aucune histoire à lire |
| Fractions | en partie | comparer, soustraire |
| Monnaie | presque tout | écriture à virgule |
| Heure, durées | presque tout | 13 h à 24 h |
| Longueurs, masses | en partie | m, km, estimer, ordonner des masses |
| Figures | en partie | seul le rectangle (« clous ») existe |
| Solides, repérage | absent | tout |
| Données | en partie | lire un diagramme, tableau à double entrée |

Français, au passage : une seule activité de conjugaison trouvée (`stalagmites-verbes-assemble-01.json`, au présent).
Le programme de CE1 demande présent, imparfait, futur et passé composé.

## Proposé

- **Trois chemins** de six pierres : Les formes, Le village, Les histoires. La Vallée passe de six à neuf cartes.
- **Six pierres de plus** (7 à 12) sur chacun des six chemins, ouvertes après les six premières.
- **Début CE2** en fin de chemin seulement : symétrie, nombres jusqu'à 10 000, heure à la minute, losange, périmètre.
- **Écarté** : tracés aux instruments, construction de solides, patron du cube.
- **Treize exercices maquettés** : formes, équerre, même dessin (points), solide à peindre, qui suis-je, miroir,
  guide Gobi, tableau, cubes empilés, histoire en barres, casse une dizaine, train des nombres, et en français
  hier / aujourd'hui / demain.

Cela revient sur le classement « hors jeu » de la géométrie (`reconception-maths-ce1-ce2-2026-10-09.md` § 2, ES1, ES2,
ES4, ES5), qui venait de Claude : le solide se tourne, donc ses faces cachées se voient, et les figures se
reconnaissent et se construisent sur des points au lieu de se tracer.

## Questions posées au parent (réglées par son accord)

1. Les trois chemins : tous, les formes seulement, ou pas encore ?
2. Les six pierres de plus par chemin ?
3. Par quoi commencer ? Conseil : la soustraction posée, puis les formes.
4. « En route ! » dans Guide Gobi : seul bouton de lancement du jeu, à garder ou non ?

## Construit

- **Modèle** : `CODES_LIEUX` (9 lieux) et `CODES_CHEMINS` (15 chemins de six pierres). La suite d'un lieu
  (`riviere-suite`…) s'ouvre quand ses six premières pierres sont finies et se numérote de 7 à 12. Une étoile, une
  couronne ou une pierre gagnée ne se perd jamais.
- **Contenu** : `partage/src/mathematiques/chemins/contenu-suite.ts` (216 calculs), géométrie dans `figures.ts`,
  problèmes dans `histoires.ts`, d'autres nombres à chaque fois dans `tirage.ts`.
- **Règles de jeu nouvelles** : tout trouver dans n'importe quel ordre, refaire un dessin dans un sens ou l'autre,
  écrire un trajet (tout trajet qui arrive est accepté). « En route ! » est le seul bouton de lancement du jeu.
- **CE2** : seulement en dernière pierre (nombres jusqu'à 10 000, périmètre, miroir).
- **Mots** : `MOTS_DE_LA_SUITE_DES_CHEMINS`, ceux de la maquette validée et les nombres en lettres. Les autres phrases
  ont été réécrites pour rester dans la liste CE1.
- **Preuves** : oracle indépendant (`tests/unitaires/mathematiques/oracle-chemins.ts`), 300 tirages par pierre, et
  `tests/e2e/parcours-chemins.spec.ts` qui joue puis rejoue les quinze chemins au doigt en trois formats (93 parcours).

## Limites

Trois décors empruntés aux régions de lecture, à peindre (`besoins-images.md` § 6). Exercices joués par un script,
jamais par un enfant.
