# Chantier « finir le français » — consignes communes à tous les agents

Lancé au « go » du parent, 18 déc. 2026, pour deux heures. Plan :
`Docs/plan-chantier-francais-multiagents-2026-12-18.md`. Ce fichier est donné par son chemin à
chaque agent ; son brief ne dit que son lot.

## 1. Lire avant d'écrire

1. Ton brief (ton lot, les fichiers que tu possèdes, les retours du parent à traiter).
2. `Docs/regles-du-parent-exercices.md` : les règles à vérifier sur chaque exercice.
3. Les lignes de `Docs/tableau-retours.md` citées par ton brief (ne pas modifier ce fichier).

## 2. Plusieurs agents écrivent dans le même arbre, en même temps

- **Tu n'écris que dans les fichiers que ton brief te donne.** Un défaut ailleurs (socle commun
  `client/src/activite/`, `moteurs/commun/`, `styles/` sauf si ton brief te les donne, un autre
  moteur, `Docs/`) : tu le décris dans ton rapport, tu ne le corriges pas.
- `git status` montre les fichiers des autres agents : ne jamais les restaurer, les formater ni les
  « nettoyer ». Aucun `git checkout`, `git stash`, `git reset`, aucun commit.
- Aucune installation, aucun `npm install`.
- Ne lance **pas** `npm run verifier`, `verifier:rapide`, ni une suite Playwright entière : seul
  l'orchestrateur le fait, une fois, à la fin.

## 3. Ton petit test

```
node scripts/chantier/tester-lot.mjs --lot <ton-lot> [--moteurs m1,m2] [--noeuds id1,id2] [--specs tests/e2e/x.spec.ts] <fichiers touchés et tests Vitest…>
```

- Il ne teste que ce que tu nommes. Il construit **ton** client de test, prend le verrou de
  compilation et une des 3 places navigateur (il attend son tour tout seul), n'écrit rien dans
  `tests/rapports/`. Journaux : `bac-a-sable/chantier-fr/<ton-lot>/`.
- `--moteurs` : garde du socle (`tests/qualite/socle-activite.spec.ts`) de tes moteurs, 7 formats.
  `--noeuds` : pilote tactile réel jusqu'au bout, tablette et téléphone, avec rotation.
- Mesuré le 18 déc. : 20 s pour un moteur et un nœud.
- **Un test se voit rouge pour la bonne raison avant le correctif.** Jamais de `skip`, jamais
  d'assertion assouplie, jamais de référence visuelle mise à jour, jamais de `waitForTimeout`.
- Pour regarder un écran : une sonde Playwright dans `bac-a-sable/chantier-fr/<ton-lot>/`, qui
  mesure (géométrie, défilement, recouvrements) ; une capture seulement si le jugement est visuel,
  réduite à 512 px. Skill `sonde-mise-en-page`.

## 4. Le contenu

- Le parent a autorisé l'écriture directe dans `contenu/exercices/` et `contenu/noeuds/` pour ce
  chantier ; il relira tout à la fin. Tout texte passe `node scripts/valider-brouillons.mjs --fichiers <tes fichiers,séparés par des virgules>`
  (zéro refus sur tes fichiers ; mesuré le 18 déc. : le dépôt porte déjà 207 refus dans des
  exercices existants, ce ne sont pas les tiens) et `node scripts/test-contenu.mjs`.
- Un exercice existant **validé** (✅ dans le tableau) ne change pas de fond. Mécanique, mise en
  page, densité : oui. Texte : seulement si le parent l'a demandé (E64, E74, E69).
- Aucune image produite. Un besoin d'image va dans le rapport (usage, sujet, taille) : l'orchestrateur
  le regroupe dans `Docs/besoins-images.md`.

## 5. Ton rapport (sortie structurée)

- `fait` : chaque correctif, avec fichier:ligne et la preuve (commande `tester-lot` et sa ligne
  VERT, chiffres mesurés avant/après).
- `fichiers` : la liste exacte des fichiers que tu as modifiés ou créés.
- `pas_fait` : ce qui reste, et pourquoi (bloqué, hors de tes fichiers, à décider).
- `questions` : ce que seul le parent peut trancher, en une phrase fermée chacune.
- `pour_l_orchestrateur` : défauts du socle commun, besoins d'image, ajouts de lexique, lignes à
  ajouter à `contenu/monde/regions.json`.
- `retours_traites` : pour chaque numéro (E.., T..) que tu as traité, « corrigé » et comment le
  vérifier en une phrase.

Ne dis « corrigé » que si `tester-lot` est VERT sur ce que tu as touché, dans ce même travail.
