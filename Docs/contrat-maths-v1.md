# Contrat du moteur `calcul` — maths v1 (lot L0, gelé le 18 déc. 2026)

Source : [maths-refonte-proposition-2026-12-18.md](maths-refonte-proposition-2026-12-18.md), § 0
(réponses du parent, elles priment), § 2 et § 3. Demande du parent : « le truc des maths version
tablette ou avec la souris, c'est pas possible, c'est trop compliqué. Donc il faut refaire et
repenser à tout ça. » Puis « fonce, en termes de code ».

Ce contrat est **gelé** : les lots L1 à L4 écrivent contre lui. Un défaut trouvé se signale dans le
rapport du lot, il ne se corrige pas dans le fichier d'un autre lot.

## 1. Décisions qui s'imposent à tous les lots

| Décision | Source | Conséquence au code |
|---|---|---|
| Le gué est la base de tous les écrans de maths | Q1, « Oui, base » | Un seul écran à trois zones, une seule case allumée, un seul geste : toucher une tuile (2 à 4) ou une touche du pavé collé à la case. Verdict immédiat. Ni Vérifier, ni Annuler, ni Pause, ni choix de niveau. Commandes hors jeu : maison et Gobi, deux. |
| La Vallée devient une région à nœuds | Q6, « Oui, une région » | Une activité = un exercice = un nœud. Le branchement sur la carte est le lot L7 (`routeur.tsx`, `EcranCarte.tsx`, `regions.json`), **hors de ce contrat**. |
| Les maths restent hors du référentiel | Q2, « Non, à part » | Aucun lot n'écrit dans `contenu/referentiel/competences.json`. Journal : § 5. R12 (3 moteurs par compétence) ne s'applique pas aux maths : la variété (chemin, chrono, eclair) reste un choix de conception, pas une règle mesurée. |
| Aide de Gobi sur demande, un palier par appui | T20 (18 déc.), socle `partage/src/moteurs/commun/aide.ts` | `aideAutomatique` de l'ancien calcul (2 puis 3 erreurs) **n'est pas reprise**. Seul `demanderAide` monte le palier, par `aideDemandeeSuivante`. |
| Calcul posé jugé chiffre par chiffre | brief du lot L0 (Q4 proposée, reprise par l'orchestrateur) | Un chiffre faux n'est jamais écrit. Rien de posé n'est retiré. |
| Voix enlevées | « Enlève les voix. » (CLAUDE.md, 18 déc.) | Aucun champ `audio` dans le contenu, aucun haut-parleur à l'écran, aucune action `ecouterConsigne`. L'écran se comprend sans un mot entendu. |
| Mots permis | Q5, « Oui » | centaine, dizaine, unité, cent, mille, somme, différence (`MOTS_PERMIS_PAR_LE_PARENT`, `scripts/generer-phonologie.mjs`, pas écrit par ce lot). |

## 2. Le contenu (`jeu.contenu` d'un exercice `calcul`)

Types : `partage/src/moteurs/calcul/types.ts`. Schéma : `partage/src/moteurs/calcul/schema-contenu.ts`
(`SCHEMA_CONTENU_CALCUL`). **Pas de `contenu/schemas/calcul.schema.json`** : vérifié sur les 14 moteurs,
chacun publie le schéma de son bloc dans `partage/src/moteurs/<code>/schema-contenu.ts`, et
`contenu/schemas/exercice.schema.json` déclare l'enveloppe. Le calcul fait pareil.

### 2.1 Forme

```json
{
  "activite": "ligne",
  "consigne": { "texte": "Combien font ?" },
  "etapes": [ { "palier": "ligne-faits-10", "tuiles": 3 }, { "palier": "ligne-dizaines" } ]
}
```

- `activite` : `ligne` (le gué, « 8 + 7 = ▢ »), `colonnes` (la pierre, addition posée), `nombre`
  (écris le nombre depuis un modèle dessiné).
- `consigne.texte` : six mots au plus, la même formule pour toute l'activité (« Combien font ? »,
  « Calcule. », « Écris le nombre. »). Pas de champ `audio`.
- `etapes` : 1 à 12, jouées dans l'ordre. Chaque étape ne dit **que** son palier, et `tuiles` (2, 3
  ou 4) pour un palier à tuiles seulement. Un palier d'une autre activité est refusé.
- Interdits par le schéma (`additionalProperties: false`) : nombres écrits, `competence`, `audio`.

### 2.2 Les trois sortes d'étape tirée

- **ligne** : `termes[0] op termes[1] = termes[2]`, `op` ∈ {+, −}, `trou` ∈ {0, 1, 2} (un terme ou le
  résultat). Le trou est découpé en cases-chiffres, remplies de gauche à droite.
- **colonnes** : addition seulement, 2 ou 3 termes de 2 ou 3 chiffres, alignés à droite. Cases :
  résultat par colonne, **unités d'abord**, et une case de retenue au-dessus de chaque colonne qui en
  reçoit une. Retenue `auto: true` au palier « montrée » (s'écrit seule, jamais allumée),
  `auto: false` au palier « écrite » (une case de plus, même geste). La soustraction posée (cassage)
  est le lot L5, après la maquette montrée au parent : **hors v1**.
- **nombre** : un modèle (`collection` en plaques, barres, cubes ; `lettres` ; `decomposition`), et
  des cases étiquetées c, d, u, remplies **centaines d'abord**.

### 2.3 Le tirage

Les nombres sont tirés **à la création de l'état** par l'`Alea` de `EntreeMoteur` (graine
journalisée dans `tentatives.graine`), jamais écrits dans le contenu. Logique reprise de
`partage/src/mathematiques/jeux/calcul/index.ts` (`genererEtape`, `choixAutour`, `colonnes`, 50
essais sans doublon d'`id` dans une partie). Ce fichier reste en place (décision du 9 oct.) : L1 le
recopie et l'étend, il ne l'importe pas et ne le modifie pas.

### 2.4 Les paliers

| Palier | Saisie | Bornes | Origine |
|---|---|---|---|
| `ligne-faits-10` | tuiles | a + b ≤ 10, trou sur le résultat | neuf |
| `ligne-tables` | tuiles | termes 2 à 9, ≤ 18, les deux sens, trou 1 ou 2, soustraction | `gue-tables` |
| `ligne-tables-pave` | pavé | même tirage | `gue-tables` |
| `ligne-complement-10` | pavé | a + ▢ = 10 (a de 1 à 9) ou dizaines + ▢ = 100 | neuf |
| `ligne-dizaines` | pavé | 10 à 99, + ou − des dizaines entières, unités inchangées | `gue-dizaines` |
| `ligne-centaines` | pavé | 100 à 999, + ou − des dizaines ou centaines entières, sans franchissement | neuf |
| `ligne-neuf` | pavé | + 9, + 19, − 9, toujours avec passage, 10 à 99 | `gue-neuf` |
| `colonnes-sans-retenue` | pavé | 2 termes de 10 à 99, chaque colonne ≤ 9 | `pose-sans-retenue` |
| `colonnes-retenue-montree` | pavé | 2 termes de 10 à 99, une retenue, somme ≤ 99, retenue auto | `pose-retenue-montree` |
| `colonnes-retenue-ecrite` | pavé | idem, retenue écrite par l'enfant | neuf |
| `colonnes-3-chiffres` | pavé | 2 termes de 100 à 999, somme ≤ 999, retenues écrites | neuf |
| `colonnes-3-termes` | pavé | 3 termes de 10 à 99, somme ≤ 299, retenues écrites | neuf |
| `nombre-collection-100` | tuiles | 10 à 99 en barres et cubes, tuiles : le nombre, son inversion, un voisin | neuf |
| `nombre-collection-1000` | pavé | 100 à 999, au moins un zéro une fois sur trois | neuf |
| `nombre-lettres` | pavé | 100 à 999, texte en lettres généré par le code | neuf |
| `nombre-decomposition` | pavé | 600 + 30 + 5, parties dans l'ordre c, d, u | neuf |
| `nombre-non-canonique` | pavé | 2 c, 27 d, 14 u dessinés, total ≤ 999 | neuf |

Aucun seuil de passage d'un palier à l'autre n'est fixé : le parcours est la liste `etapes` du
contenu, écrite par L4 et relue par le parent. Un seuil adaptatif est à proposer, pas à inventer.

## 3. Le geste, les tuiles, le pavé

- **Tuiles** : 2 à 4, valeurs distinctes et positives, la bonne comprise, ordre tiré par `Alea`.
  200 × 150 px. Une tuile fausse touchée oscille et **reste offerte** (`tuilesEssayees` ne la
  retire pas : on ne réduit pas les choix jusqu'à la bonne par élimination visible).
- **Pavé** : 0 à 9. Portrait : 2 rangées de 5 touches de 112 px, sous le champ. Paysage et PC :
  calculatrice 7 8 9 / 4 5 6 / 1 2 3 / 0, à droite immédiate du champ. **Collé à la case allumée**
  (écart mesuré de 300 à 550 px à l'ancien gué : la sonde de l'orchestrateur mesure la distance
  case-touche).
- **Clavier physique** : `chiffreDuClavier` sorti de `client/src/mathematiques/calcul/EcranCalcul.tsx:59`
  vers `client/src/moteurs/calcul/` (L2 le recopie, l'ancien fichier n'est pas touché), AZERTY avec
  ou sans Maj, pavé numérique. Produit `toucherTouche`.
- Une seule case allumée : `caseCourante` = première case non `auto` non remplie.

## 4. État, actions, refus, aide

- **État** (`EtatCalcul`) : auto-suffisant (embarque les étapes tirées et la consigne), comme les
  14 moteurs. `etapes[i]` porte les champs d'`EtatAidable` (`nbErreurs`, `niveauAide`, `debutMs`,
  `derniereActionMs`, `instantIndiceMs`) pour hériter de l'aide du socle sans adaptateur.
- **Actions** : `toucherTuile { valeur }`, `toucherTouche { chiffre }`, `demanderAide`,
  `battementHorloge`. Pas d'`ecouterConsigne`.
- **Verdict** : juste → la case est écrite, la retenue `auto` suivante s'écrit seule, la case
  suivante s'allume ; dernière case → étape suivante ; dernière étape → `termineMs` posé.
- **Refus** (`RefusCalcul`) : `chiffre-faux`, `tuile-fausse` (comptés dans `nbErreurs`),
  `tuile-inconnue`, `hors-saisie` (ignorés, non comptés). Effet à l'écran : la touche oscille de
  6 px, son neutre, case vide, **jamais de rouge**. Message écrit de Gobi : ce qu'on cherche
  (« On cherche le chiffre des unités. »), jamais « non », « faux » ni la réponse.
- **Aide** (`AideCalcul`) : 1er appui sur Gobi → `indice` (dessin dans le champ, L3 : points groupés
  par 10, barre de complément, flèche + 10 − 1, colonne surlignée, groupe du modèle entouré) ; 2e
  appui → `demonstration` (la bonne touche ou tuile s'allume, `montre`). Monotone, jamais retirée.
  Coûte seulement l'étoile « sans aide ». Le palier redescend à `aucune` à l'étape suivante (comme
  les moteurs du socle) ; le plus haut palier demandé de la partie va au résumé.
- **Aucun état d'échec** : la partie ne peut que continuer ou se finir sur une réussite (R14).

## 5. Le journal, sans compétence du référentiel

Mesuré dans le code (lecture seule) :

- `tentatives` (`serveur/migrations/001_socle.sql:16`) n'a **pas** de colonne de compétence :
  `moteur` est un `TEXT` libre, `detail_json` porte le résumé. Une tentative de maths s'y écrit telle
  quelle, avec `moteur = 'calcul'` et la graine.
- `etapes_tentative` (`003_pedagogie.sql`, `competence TEXT NOT NULL`) et le BKT ne sont alimentés
  que si `pedagogie` est défini, et `serveur/src/routes/tentatives.ts:73` le laisse `undefined`
  quand l'exercice n'a **aucune** compétence.
- Mais `contenu/schemas/exercice.schema.json` exige `competences` `minItems: 1` avec le motif
  `^(gph|syl|mot\.outil|lex|flu|comp|enc)\.`.

Décision du contrat, sans casser le schéma du journal : **un exercice de maths déclare
`"competences": ["mat.calcul"]`**, code hors référentiel. Deux changements à faire par
l'orchestrateur (fichiers hors de tous les lots) :

1. `exercice.schema.json` (et sa copie inline de `partage/src/contenu/validation.ts`) : ajouter
   `mat` au motif des compétences.
2. `serveur/src/routes/tentatives.ts:44` : `competences` filtré des codes `mat.` avant de construire
   `pedagogie`. Une tentative de maths donne alors `pedagogie = undefined` : ligne dans
   `tentatives`, étoiles et cascade comme tout nœud, rien dans `etapes_tentative`, ni BKT, ni
   Leitner, ni zone parent de lecture. La **fluence** (`latenceMs` de chaque étape) reste dans
   `detail_json`, lisible plus tard par le parent seul.

`ResumeEtape.modeReponse` : 2 tuiles → `vrai-faux`, 3 → `qcm-3`, 4 → `qcm-4`, pavé → `saisie`.
`nbElements` : toujours `null`. `confusion` : `null` en v1.

## 6. Inscription au registre : **reportée**, à faire par l'orchestrateur

Mesuré : inscrire un 15e moteur casse aujourd'hui, sans qu'aucun lot ne puisse le réparer :

| Fichier | Ligne | Ce qui casse |
|---|---|---|
| `partage/src/identifiants.ts` | 78-91 | `CodeMoteur` ne contient pas `'calcul'` : `code: 'calcul'` ne compile pas |
| `contenu/schemas/exercice.schema.json` | 36-39 | énumération des moteurs, sans `calcul` |
| `partage/src/contenu/validation.ts` | copie inline | même énumération |
| `tests/unitaires/enumerations-moteurs.test.ts` | 60 | `toHaveLength(14)` sur le registre |
| `tests/unitaires/palier-verifier.test.ts` | 69 | `toBe(14)`, et un nœud par moteur à chaque rotation (aucun nœud `calcul` avant L4 et L7) |
| `tests/unitaires/propriete-tentative-coherente.test.ts` | 80 | `toBe(14)` |
| `tests/unitaires/fuzz-contenu.test.ts` | 431 | ≥ 14 moteurs éprouvés (tient, mais le fuzz ira tirer du contenu `calcul`) |
| `tests/qualite/mise-en-page-tablette.spec.ts` | 478 | `toBe(14)` |
| `tests/unitaires/consigne-sans-doublon.test.ts`, `melange-des-reponses.test.ts` | 44, 68 | population dérivée de `CodeMoteur` : `calcul` y entrera, à vérifier |

L0 n'inscrit donc **ni** `partage/src/moteurs/tous.ts` / `registre.ts`, **ni**
`client/src/moteurs/registre-rendu.ts`. Ce que l'orchestrateur fera, une fois L1 et L2 livrés, en un
seul geste : `'calcul'` dans `CodeMoteur`, dans les deux énumérations de schéma, `moteurCalcul` dans
`MOTEURS` (`tous.ts`), `renduCalcul` dans `registreRendu`, et les quatre assertions « 14 » passées à
15 **avec** un nœud `calcul` livré (sinon `palier-verifier` reste rouge, à juste titre). Passer 14 à
15 n'est pas assouplir : le registre compte réellement un moteur de plus.

## 7. Les lots, et leurs fichiers (seul écrivain)

Les tests vont là où Vitest les cherche (`vitest.config.ts:177`, `:192`) : `tests/unitaires/`,
`tests/composants/`. Le dossier `tests/moteurs/` de la proposition n'est lu par aucun projet Vitest.

| Lot | Fichiers | Ne touche pas |
|---|---|---|
| **L0** contrat (fait) | `Docs/contrat-maths-v1.md`, `partage/src/moteurs/calcul/types.ts`, `partage/src/moteurs/calcul/schema-contenu.ts`, `tests/unitaires/calcul-contrat.test.ts` | registres (§ 6), référentiel |
| **L1** logique | `partage/src/moteurs/calcul/moteur.ts` (export `moteurCalcul: Moteur<ContenuCalcul, EtatCalcul, ActionCalcul>`, `code: 'calcul'` provisoirement transtypé tant que § 6 n'est pas fait), `partage/src/moteurs/calcul/tirage.ts`, `partage/src/moteurs/calcul/validation.ts`, `partage/src/moteurs/calcul/aide.ts`, `partage/src/moteurs/calcul/index.ts`, `tests/unitaires/calcul-logique-*.test.ts` | `types.ts`, `schema-contenu.ts` (L0, gelés) ; `partage/src/mathematiques/**` (lu, jamais modifié) |
| **L2** écran | `client/src/moteurs/calcul/index.ts` (export `renduCalcul`), `client/src/moteurs/calcul/MoteurCalcul.tsx`, `client/src/moteurs/calcul/Pave.tsx`, `client/src/moteurs/calcul/Tuiles.tsx`, `client/src/moteurs/calcul/clavier.ts`, `client/src/moteurs/calcul/calcul.css`, `tests/composants/calcul-ecran-*.test.tsx` | `client/src/moteurs/calcul/dessins/**` (L3), `client/src/mathematiques/**`, `registre-rendu.ts` |
| **L3** dessins | `client/src/moteurs/calcul/dessins/*` (plaques, barres, cubes, points groupés, barre de complément, flèche + 10 − 1 ; export d'un composant par `DessinIndiceCalcul` et un par `ModeleNombre`), `tests/composants/calcul-dessins-*.test.tsx` | tout le reste |
| **L4** contenu premier jet | `contenu/brouillons/maths/*` : nœuds du gué (`ligne`), de la pierre (`colonnes`), un problème `histoire` ; consignes passées à `node scripts/valider-brouillons.mjs` | `contenu/exercices/`, `contenu/noeuds/`, `regions.json` |
| orchestrateur | § 5 (schéma d'exercice, route des tentatives), § 6 (registres, `CodeMoteur`, assertions « 14 »), compilation, `npm run verifier`, sonde de mise en page sur 7 formats (0 défilement, distance case-touche) | — |

L2 et L3 dépendent l'un de l'autre seulement par les types `DessinIndiceCalcul` et `ModeleNombre`
de `types.ts` : L2 importe `client/src/moteurs/calcul/dessins/index.ts` par ces noms ; tant que L3
n'a pas livré, L2 rend `null` à la place du dessin.
