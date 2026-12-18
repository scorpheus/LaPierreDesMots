# Chantier « finir le français » en multi-agents — audit et plan, 18 décembre 2026

Statut : **proposition, rien n'est lancé.** Aucun agent avant le « go » du parent. Fichier non commité.
Audit fait seul, sans sous-agent. Scripts et sorties : `bac-a-sable/audit-francais-2026-12-18/`.

## 0. La demande (mots du parent, 18-12, 07 h 55)

« à propos de la pierre des mots, surtout côté français, j'aimerais terminer. Là, je vais avoir un peu de token pour lancer en multi-agent. Genre, on booste à mort en utilisant les agents. Faut pas le lancer tout de suite, mais j'aimerais une session qui parte dessus, fasse un peu son audit et qui regarde tout ce qu'il peut faire d'analyse, de check, mais qui pourrait être amélioré et qui servirait à fond du multi-agent. Donc comme ça, quand je dirais go, on pourrait y aller à fond et optimiser tout ça »

« Je sais qu'il y a des exercices qui ont besoin de mon œil pour avoir mon avis, mais j'aimerais bien que ça soit un agent par exercice, ou par exercice maître, ou par lot d'exercices, parce qu'il y en a, je crois qu'il y a genre un template et plein d'exercices en dessous qui ressemblent »

« finir intégralement le côté français avec bien sûr tout ce qui va avec, c'est-à-dire le campement, voir si tout fonctionne bien »

« comme on va pas avoir du temps de machine, donc en termes de test, il va falloir être plutôt tranquille. Donc c'est plutôt de l'optimisation comme ça, où au lieu de lancer des grands tests, chaque agent pourra lancer son petit test. Comme c'est du web, je pense que c'est possible. »

« préparer le terrain pour, quand je dirais go, de lancer en fait tout ce chantier. Et du coup de m'expliquer un peu ce qui doit être fait et comment ça sera fait. »

Ajout du même jour, après lecture du premier plan :

« ce qu'il faudrait aussi, c'est pas que les exercices, il y a aussi tout de vérifier les différentes voies de progression pour voir si c'est affiché correctement avec le bon personnage, avec la bonne évolution du personnage. Aussi tout ce qui est le campement avec les différents trucs, il y a moyen de l'améliorer aussi. »

« malheureusement on peut pas faire d'images, donc s'il y a besoin d'images, il va falloir qu'on se débrouille, mais ou tout regrouper en un seul truc. Parce que je pourrais peut-être utiliser Gemini. »

« il faut regarder par rapport au problème de test, parce qu'il y a des tests qui disaient vrai, puis à chaque fois que je teste, en fait, c'est pas bon. Et là, il faudrait du coup, en prégo, utiliser un système où je puisse tester rapidement, faire un retour rapide de tout ce qui reste, quoi, tout ce qui n'est pas validé. Parce que j'ai pas beaucoup de temps. Mais au moins tu peux essayer de préparer ce test-là, que je puisse trouver une astuce pour valider toutes les choses, parce que chaque fois il y a des soucis. Donc je valide sur l'ordinateur, mais il faudrait que ça soit valide sur tablette, mais ça je peux pas le tester. »

Conflit apparent à faire trancher (protocole : jamais de révocation déduite) : le 12 octobre, « Nouveau
point, tu n'as plus le droit d'utiliser des sous-agents » (mémoire `plus-de-sous-agents`). Le « go » de
ce chantier doit dire explicitement qu'il lève cette interdiction, pour ce chantier seulement ou pour
de bon.

## 1. Audit mesuré — 18 décembre

### 1.1 Chiffres du dépôt (CLAUDE.md les dit périmés : ils le sont)

| Mesure | CLAUDE.md (2 août) | 18 déc. |
|---|---:|---:|
| `partage/src` *.ts | 110 | 163 |
| `client/src` *.ts(x) | 89 | 195 |
| `serveur/src` *.ts | 29 | 27 |
| fichiers de tests | 82 | 370 |
| migrations SQL | 6 | 14 |
| exercices JSON | 7 | 76 |
| nœuds | 7 | 76 |

Arbre git propre, dernier commit `bf1e6e1` (31 oct.). La session du 9 décembre ne contient qu'un `/context` : aucun travail depuis le 31 octobre.

### 1.2 Ce qui tourne — mesuré aujourd'hui, client de test privé, 2 travailleurs, 8 fils en priorité basse

| Contrôle | Résultat | Durée |
|---|---|---:|
| `node scripts/test-contenu.mjs` | 655 contrôles, 0 problème, 134/134 SVG fermés | 0,5 s |
| `node scripts/qa/auditer-coherence-exercices.mjs` | 76 exercices, 0 problème | 0,1 s |
| `node scripts/qa/qa-rapide-visuelle.mjs --sans-http` | 12/13 : le rouge est un **faux rouge** (§ 1.5) | 0,1 s |
| construction du client de test dans un dossier privé | vert | 3,8 s |
| garde du socle, **un moteur** (`chemin`, 7 nœuds × 7 formats) | 7/7 | 9 s |
| garde du socle **entière** (76 nœuds × 7 formats) | **98/98** (E70 rouge le 30 oct., vert aujourd'hui) | 1 min 28 |
| Vitest du campement, coffre, étagère, Gobi, compagnons (21 fichiers) | 210/210 | 8 s |
| parcours navigateur du campement (3 specs) | 16/16 | 15 s |

Dernière campagne complète (`npm run verifier`, 30 oct., rapports `tests/rapports/*.json`) : **verte**.
Logique 3 168/3 168 (156 s), E2E 527/527 (634 s), qualité 325/325 (396 s), visuel 13/13, rejeu 1/1,
bundle 233,8 Ko gzip sur 250. Soit ≈ 20 min à 4 travailleurs.

**Verdict technique** : le jeu est vert, le socle commun tient sur les 76 nœuds. Ce qui reste n'est
presque plus du code cassé : c'est de la **relecture par le parent**, du **contenu** et des
**décisions en attente**.

### 1.3 Les 76 exercices : 14 moteurs (« exercices maîtres »), 58 habillages, 76 contenus

Le « template avec plein d'exercices en dessous » existe bien : un **moteur** (la mécanique) ×
un **habillage** (le décor) × un **contenu** (le JSON). Les défauts vus par le parent sur E01–E25
étaient presque tous **dans le moteur**, donc corrigés pour tous les exercices du même moteur
(éclair : mot fixe et fond ; tri : mots mélangés, paniers en haut, plus de cases jaunes ; assemble :
pose case par case). Ce qui reste propre à chaque exercice : le contenu (niveau, densité, réponse
trahie par une image ou une couleur, images manquantes) et l'habillage (décor, positions).

État du [tableau des retours](tableau-retours.md) au 18 déc. : **21 validés**, 1 à corriger (E08),
1 en cours (E23), 1 corrigé à revoir (E25), 3 questions (E64, E69, E70), **49 jamais vus** depuis le
socle commun (E15, E26 à E76 sauf les questions). Soit **55 exercices ouverts**.

| Lot | Moteur(s) | Exercices (✅ validé, 🔧 à corriger, 🟨 à revoir, ❓ question, sinon jamais vu) | Ouverts |
|---|---|---|---:|
| A | tri (11) | E03✅ E12✅ E16✅ E25🟨 E29 E37 E41 E49 E52 E60 E70❓ | 8 |
| B | paires (8) | E23🔧 E28 E36 E43 E54 E62 E64❓ E74 | 8 |
| C | chemin (7) | E08🔧 E20✅ E31 E42 E50 E55 E69❓ | 6 |
| D | attrape (7) | E06✅ E27 E35 E40 E48 E51 E59 | 6 |
| E | phrase (6) | E05✅ E30 E38 E45 E66 E76 | 5 |
| F | éclair (6) | E02✅ E11✅ E15 E26 E39 E47 | 4 |
| G | histoire (6) | E09✅ E22✅ E33 E63 E67 E73 | 4 |
| H | chrono (5) | E21✅ E57 E65 E68 E75 | 4 |
| I | colorie + place + libre (8) | E01✅ E04✅ E10✅ E24✅ E34 E46 E58 E72 | 4 |
| J | assemble (5) | E07✅ E19✅ E44 E56 E71 | 3 |
| K | grave + trace (7) | E13✅ E14✅ E17✅ E18✅ E32 E53 E61 | 3 |
| | | **Total** | **55** |

Taille du code par moteur (client + partage) : 40 à 100 Ko, soit 12 à 30 k jetons : un moteur se
lit en entier dans le budget d'une tâche (≈ 30 k jetons, protocole).

### 1.4 Le campement — fonctionne, à finir

Logique 210/210 et parcours 16/16 aujourd'hui. Ce qui reste ouvert :
- T04 (en-tête sur une ligne), T14 (écrans hors exercices au PC portable), T15 (défilement du
  campement et de la visite parent), T13.1 (le coffre en 1920×1200), T02 (« On y va ! » en fin de
  région) : statuts 🟨 ou ❓ dans le tableau, jamais revus par le parent.
- La correspondance stade → image de Gobi existe en **trois exemplaires** (`composants/Gobi.tsx`,
  `monde/carte/ChoixCompagnon.tsx`, `GalerieEvolutionsGobi.tsx`, [bilan § 7](bilan-audit-2026-10-09.md)) :
  c'est le motif exact d'un « Gobi pas bon à un endroit ». Une seule source, une garde.
- `NomDeRegion.tsx`, `VoileGrisaille.tsx` : testés mais montés nulle part ([nettoyage § 5](nettoyage-socle-2026-10-30.md)).
- Pose joyeuse de Gobi déclinée sur 10 stades (L-7) : visa.
- Aucune observation R18 consignée (`tests/observations/` vide) : l'enfant n'a jamais été observé
  jouant seul une sortie complète. Hors agents, c'est la recette finale.

### 1.5 Défauts d'outillage trouvés pendant l'audit

1. **Faux rouge** : `scripts/qa/qa-rapide-visuelle.mjs:337` cherche `services.alea.melanger(contenu.reserve)`
   dans `MoteurPlace.tsx` ; le moteur mélange bien, par `alea.melanger(reserve)` (`MoteurPlace.tsx:58`).
   Le contrôle est périmé, pas le moteur.
2. **Aucun filtre par nœud** : la garde du socle (`tests/qualite/socle-activite.spec.ts:40`) et les
   balayages (`noeudsBalayes`, `tests/e2e/qa-outils.ts:551`) prennent tous les nœuds d'un moteur. Un
   agent par exercice ne peut pas tester **son** exercice seul.
3. **`verifier:rapide` n'est pas fait pour plusieurs écrivains** : sans liste explicite, il prend les
   fichiers touchés dans `git status` (`scripts/verifier-rapide.mjs:28`), donc ceux de tous les
   agents ; son client figé a un chemin fixe (`verifier-rapide.mjs:60`) que deux agents écraseraient.
4. **`tsc -b` écrit `serveur/dist` et `partage/dist`, partagés** : le serveur de test les exécute
   (`tests/harnais-serveur.ts:180`). Deux agents qui compilent en même temps se marchent dessus.
5. **Aucune « planche de revue »** (résolu le 18 déc. par le banc de revue, § 1.8) : pour juger, le parent ouvre un lien par exercice
   (`/debug/exercice?noeud=…`) et joue. Le pilote tactile qui finit n'importe quel nœud avec de
   vrais gestes existe (`jouerProchainGesteDom`, `tests/e2e/gestes-dom.js`, employé par
   `parcours-tactile-exhaustif.spec.ts`) : il suffit de lui faire prendre une vignette par étape.
6. Le commentaire de `clairiere/collier-syllabes-01.json` signale que `scripts/valider-brouillons.mjs`
   audite les syllabes de `assemble` comme des mots : aucun brouillon `assemble` ne passerait la
   porte. À vérifier avant que le lot J écrive un brouillon.
7. **64 exercices sur 76** portent encore « À VALIDER PAR LE PARENT » dans `$commentaire`, y compris
   des validés (L-4 du bilan). La marque doit suivre le tableau des retours, pas l'inverse.

Hypothèse écartée : isoler chaque agent dans un worktree git. `node_modules/@pierre/*` sont des liens
**absolus** vers l'arbre principal (mesuré : `node_modules/@pierre/partage → …/LaPierreDesMots/partage`) :
un worktree testerait en silence le `partage` de l'arbre principal. On travaille donc dans un seul
arbre, fichiers disjoints, avec les verrous du § 3.3.

### 1.6 Progression : Gobi et compagnons — mesuré sur le vrai serveur

`scripts/revue/semer.mjs` sème une progression (3 étoiles, ordre E01 → E76, activité libre exclue)
par la vraie API et relit `/api/profils/:id/monde` après chaque nœud. Courbe obtenue :

| Exercices faits | Gobi | Formes | Compagnons ralliés |
|---:|---|---:|---|
| 0 | œuf (1/10) | 0 | aucun |
| 5 (E05) | La Lueur qui perce (2) | 1 | aucun |
| 10 (E10) | La Boule (3) | 2 | aucun |
| 12, fin Clairière | La Boule | 2 | filou |
| 20 (E20) | Le Premier Cristal (4) | 4 | filou |
| 25, fin Galeries | Le Premier Cristal | 5 | filou, roc |
| 30 (E31) | La Crête (5) | 6 | filou, roc |
| 37, fin Forêt | La Crête | 7 | + plume |
| 45 (E46) | La Couronne (6) | 9 | filou, roc, plume |
| 49, fin Marais | La Couronne | 9 | **aucun nouveau** |
| 60 (E61) | L'Équipé (7) | 12 | filou, roc, plume |
| 61, fin Volcan | L'Équipé | 12 | **aucun nouveau** |
| 75, fin Cité | L'Équipé | 15 | + bulle |

Une forme tous les 5 exercices (15 étoiles). Deux constats de conception, à trancher par le parent :
- **Tout le français fini à 3 étoiles mène Gobi au stade 7 sur 10.** Les stades 8 à 10 demandent 16,
  20 et 25 formes (`contenu/monde/gobi-stades.json`) : il faut des révisions ou les maths pour les voir.
- **Le Marais et le Volcan ne rallient aucun compagnon** (4 compagnons pour 6 régions).

Affichage, vérifié dans le navigateur sur les 13 états × campement, carte, coffre, exercice suivant ×
2 formats tablette (`bac-a-sable/revue/verification-tout.log`) : **le bon stade et les bons compagnons
finissent par s'afficher partout.** Mais :
- **Gobi s'affiche d'abord en œuf**, puis prend son vrai stade quand les données du monde arrivent :
  cinq écrans mettent `'oeuf'` par défaut pendant le chargement (`EcranCampement.tsx:262`,
  `EcranNoeud.tsx:596`, `EcranRecompense.tsx:560`, `EcranCarte.tsx:275`,
  `mathematiques/EcranMathematiques.tsx:86`). Sur une tablette plus lente que le PC, l'enfant voit
  le mauvais personnage un instant à chaque écran.
- **Défilement en tablette portrait** : campement 1 036 à 1 270 px, coffre 1 993 px ; carte en
  paysage 48 à 80 px dès la fin du Marais. C'est la question T15, toujours ouverte.

### 1.7 Pourquoi « les tests disaient vrai » et le parent voyait autre chose

Mesuré le même jour, sur le jeu de production, aux formats tablette, réglages de lecture par défaut :
**trois exercices font défiler la page en tablette**, alors que la garde du socle (98/98) l'interdit
(règle S2) et passe au vert :

| Exercice | Moteur | Défilement portrait 800×1100 | Défilement tournée 1100×700 |
|---|---|---:|---:|
| E35 `foret-muette-09` | attrape | 0 | 28 px |
| E51 `volcan-01` | attrape | 0 | 28 px |
| E59 `volcan-09` | attrape | 198 px | 615 px |

Les trois sont des `attrape`, dont les cibles bougent. Cause probable, **non prouvée** : la garde
mesure avant que les cibles ne se déplacent (animations sautées), le parent voit le jeu une fois les
cibles en mouvement. Même famille que l'œuf de Gobi : **les tests mesurent un instant figé, le parent
voit le jeu qui vit.** Les autres écarts relevés en octobre (mot qui change de place en éclair, fond
effacé, réponse donnée par une couleur) n'étaient décrits par aucune règle de test : ils relevaient
du jugement, pas de la géométrie.

Ce qu'on en tire pour le chantier :
1. Une mesure de mise en page se fait **après** un état de jeu réel (cibles en mouvement, données
   chargées), et pas seulement au premier rendu. À ajouter aux gardes (lot D pour `attrape`, lot M
   pour l'œuf).
2. Le parent ne valide plus en ouvrant des liens un par un : il passe par le banc de revue (§ 1.8).

### 1.8 Le banc de revue — prêt, hors chantier (`revue.bat`)

Fait le 18 décembre, sans agent :
- `revue.bat` (racine) lance `scripts/revue/lancer.mjs`. Il reconstruit le jeu (jamais une version
  périmée), lance le vrai serveur sur **sa propre base** (`bac-a-sable/revue/revue.db`, le jeu de
  l'enfant et `donnees/pierre.db` ne sont pas touchés), sème les 13 profils du § 1.6, puis sert le jeu
  de **production** et une page sur `http://localhost:8090/revue`.
- **Regroupé le 18 déc. après la première séance** (« Faut simplifier, les reviews là, il y en a
  beaucoup trop ») : **11 éléments, un par moteur**, ses exercices non validés feuilletés dedans, un
  verdict, la note cite les numéros. Campement et points transverses sur option (`--progression`,
  `--transverses`) ; Gobi et compagnons vérifiés à la machine. Première version :
- La page listait les **90 éléments non validés** du tableau des retours, dans l'ordre : progression
  (13 états, vues campement, carte, coffre, exercice suivant, avec ce qui est attendu écrit en clair),
  exercices groupés par moteur (55), points transverses (22).
- Chaque élément s'affiche dans des cadres **aux formats mesurés de la tablette** : 800×1100 en
  portrait, 1100×700 tournée ; téléphone et PC portable en option. La mise en page du jeu ne dépend que
  de la taille de la fenêtre (aucune règle CSS ne dépend du doigt ou de la souris, vérifié) : un cadre
  de 800×1100 sur le PC montre ce que la tablette montre.
- Chaque exercice s'ouvre avec le profil de l'état qui le précède : Gobi y est au stade que l'enfant
  aurait. Pour cela, `/debug/exercice` accepte `&profil=<id>` (`client/src/routeur.tsx`, test rouge
  puis vert dans `tests/composants/ApplicationNavigation.test.tsx`).
- Boutons « Bon » et « Pas bon », une note (dictée possible), raccourcis Ctrl+Entrée et Ctrl+Maj+Entrée.
  Les retours vont dans `bac-a-sable/revue/retours.jsonl` ; Claude les reporte dans le tableau des
  retours (skill `retours`). La page reprend au premier élément sans retour.
- Ce que le banc **ne couvre pas** : le doigt (il clique à la souris), la vitesse de la tablette, et la
  version que la tablette joue réellement, c'est-à-dire la PWA publiée le 31 octobre. Une correction
  n'atteint la tablette qu'après publication.

## 2. Ce que seul l'œil du parent peut juger — regroupé pour une seule séance

Tout le reste se mesure (décision D50). Ce qui suit se juge, et se présente sur **une seule page**
(le banc de revue, § 1.8), rangée par lot, chaque exercice avec ses vignettes, ce que l'agent a corrigé et
au plus trois questions fermées (oui/non ou A/B).

1. **Les 55 exercices ouverts** : « E27 : bon » ou une remarque, comme le 9 et le 12 octobre (skill
   `retours`).
2. **Contenus à refondre** : E64 (paires « phrase et image » : A images qui ne diffèrent que par un
   détail, B correction minimale, C retirer), E23 (images à produire), E69 et E70 (denses : la décision
   « découper d'abord » du 30 oct. est implantée, garde verte, à revoir).
3. **Questions transverses en attente depuis octobre**, qui changent du code dans plusieurs lots :
   T02 (révision en fin de région), T12 (6 questions d'étape et de gestes), T13 (coffre, 7 captures de
   référence, interligne 1,25), T15 (défilement), T20 (indice automatique de Gobi à 45 s, étiquettes
   des dessins en police de lecture, « À toi de choisir »), T21 (phrase posée case par case comme
   assemble).
4. **Visas esthétiques** : images nouvelles (ComfyUI), décors provisoires, pose joyeuse de Gobi.
5. **Seuil du lexique CE1** : 93,0 % des mots lus y figurent ; le contrôle reste éteint faute de seuil.

## 3. Comment le chantier tournerait

### 3.1 Les lots — un agent par moteur (« exercice maître »)

Couper **par moteur** plutôt que par exercice : un agent par exercice ferait lire le même moteur
55 fois, et deux agents du même moteur écriraient le même fichier. Par moteur, chaque agent **possède**
ses dossiers (`client/src/moteurs/<m>/`, `partage/src/moteurs/<m>/`, ses tests nommés `Moteur<M>*`) et
voit d'un coup tous les exercices qui se ressemblent.

| Agent | Possède | Fait | Son petit test |
|---|---|---|---|
| A à K (11) | son moteur, ses tests ; ses contenus **en brouillon** (`contenu/brouillons/chantier-fr/<lot>/`) | joue chaque exercice ouvert avec le pilote tactile, le confronte aux règles du parent (§ 3.4), corrige le moteur si le défaut est mécanique (test rouge d'abord), écrit en brouillon les corrections de contenu, écrit ses questions fermées pour le banc de revue | Vitest de son moteur (≈ 10 s), garde du socle de ses nœuds (≈ 10 s), pilote tactile de ses nœuds sur 2 formats, `test:contenu` (0,5 s) |
| L campement | `EcranCampement`, `EcranCoffre`, `client/src/monde/` hors carte | boucle complète campement → coffre → évolutions → chaudron sur 3 formats ; T04, T14, T15 vérifiés ; **améliorations proposées** (demande du 18-12) écrites en propositions fermées pour le parent, rien d'esthétique décidé seul | Vitest du campement (8 s), 3 specs du campement (15 s), banc de revue |
| M progression | `Gobi.tsx`, `GalerieEvolutionsGobi.tsx`, `EcranRecompense.tsx`, `monde/carte/ChoixCompagnon.tsx` | une seule source stade → image (3 copies aujourd'hui) ; plus d'œuf affiché pendant le chargement (§ 1.6) ; garde qui vérifie, sur chaque écran et chaque état semé, Gobi au stade du profil et les compagnons ralliés **après** chargement | les 13 états du banc, vérifiés par `bac-a-sable/revue/verifier-page.mjs` (à promouvoir en test) |
| Images (aucun agent dédié) | `Docs/besoins-images.md`, écrit par l'orchestrateur seul | chaque agent signale dans son rapport les images manquantes ; l'orchestrateur les regroupe en **un seul fichier** : usage, format, trait noir sur fond blanc ou raster, taille, et un prompt détaillé prêt pour Gemini | aucun |
| Orchestrateur (session principale) | socle commun (`client/src/activite/`, `moteurs/commun/`, `styles/`), `Docs/`, `tableau-retours.md`, commits | met le banc de revue à jour, compile, lance **une** campagne `verifier` à la fin, commite lot par lot | `verifier` complet, une fois |

Un agent qui trouve un défaut du socle commun **ne le corrige pas** : il l'écrit dans son rapport,
l'orchestrateur le traite une fois pour tous (cap d'octobre : « un correctif dans un socle commun
plutôt qu'un patch moteur par moteur »).

**Interdits rappelés par le fichier de règles, pas par chaque brief** : aucune écriture dans
`contenu/exercices/`, `habillages/`, `audio/` (brouillon puis relecture parent) ; jamais de `skip` ni
d'assertion assouplie ; jamais de référence visuelle mise à jour ; aucun `waitForTimeout` ; aucun
commit ; ComfyUI seulement par la file GPU.

### 3.2 Les trois vagues

1. **Vague 1 — préparer et corriger** (agents A à L) : jouer, mesurer, corriger le mécanique,
   écrire en brouillon, rédiger les questions. Puis l'orchestrateur met le banc de revue à jour, compile,
   lance `verifier` une fois.
2. **Séance du parent** : une page, 55 exercices rangés par moteur, plus les questions transverses
   et les visas. Il dicte ses retours ; le tableau est mis à jour.
3. **Vague 2 — appliquer ses décisions** : mêmes lots, mêmes propriétaires ; l'orchestrateur verse
   dans `contenu/exercices/` les brouillons validés, retire les « À VALIDER » des exercices validés,
   relance `verifier`, commite, publie sur son accord.

### 3.3 Faire tenir 12 agents sur une machine partagée

- Tous les tests sont déjà cantonnés aux **8 derniers fils logiques en priorité basse**
  (`scripts/priorite-basse.mjs`), quel que soit le nombre d'agents : la campagne entière ne peut pas
  gêner Endurance ni les autres projets. En revanche les agents se gênent **entre eux** sur ces 8 fils
  (le 30 oct., 7 délais dépassés sous charge, verts relancés seuls).
- D'où un **jeton navigateur** : au plus 3 suites Playwright en même temps, à 1 ou 2 travailleurs ;
  un agent qui attend son jeton ne consomme rien. Vitest et `test:contenu` restent libres.
- `tsc -b` et la construction du serveur passent par **un verrou** (un seul à la fois). Chaque agent
  construit **son** client de test dans son dossier (`bac-a-sable/chantier-fr/<lot>/client-fige`,
  3,8 s mesurées), passe `--output` et `--reporter=line` pour ne rien écrire dans `tests/rapports/`.
- **6 agents à la fois**, en deux tournées (A à F, puis G à L). Les agents passent l'essentiel de
  leur temps à lire et écrire, pas à tester : 6 suffit à occuper le jeton sans files d'attente.
- Ce qui reste **séquentiel** : la préparation (§ 4), la compilation, la campagne `verifier`
  finale, les corrections du socle commun, les commits, la publication.
- **Aucune image n'est produite dans ce chantier** (le parent, 18-12 : « on peut pas faire
  d'images »). Les besoins (E23, E64 option A, pose joyeuse de Gobi, ce que les lots trouveront) sont
  regroupés dans `Docs/besoins-images.md` pour qu'il les fasse avec Gemini ; une image reçue passe
  ensuite par les contrôles du dépôt (régions fermées, empreinte, `assets.lock.json`).

### 3.4 Un seul fichier de règles, donné par son chemin

`Docs/regles-du-parent-exercices.md`, à écrire en préparation : les règles qu'il a dites sur E01–E25
et dans les T, chacune avec sa citation, réduites à des contrôles. Exemples tirés du tableau :
- ne jamais donner la réponse (« un poisson à laisser », le « chat » bleu de E08) ;
- la question a la même couleur partout, la réponse une autre (T19) ;
- glisser **et** toucher partout où l'on déplace (T11) ;
- le mot montré ne bouge jamais, rien ne le cache (E02) ;
- mots mélangés, éparpillés, paniers en haut (E16, E25, T22) ;
- toucher = prendre sans juger, « non » seulement à la pose (E19) ;
- découper d'abord, défiler en filet déclaré, ne jamais rogner (30 oct.).

### 3.5 Coût — **calcul, pas mesure**

| Poste | Estimation |
|---|---|
| Agents | 13 en vague 1 (A à M, Opus, effort `high` : ils écrivent du code), 6 à la fois, en trois tournées ; les mêmes en vague 2 si besoin |
| Jetons par agent | lecture 40 à 60 k (moteur, contenus, règles) ; 60 à 120 appels ; 5 à 15 M jetons d'entrée cumulés, à plus de 90 % en cache ; 40 à 100 k de sortie |
| Total vague 1 | ≈ 60 à 180 M jetons d'entrée (surtout cache), ≈ 0,5 à 1,2 M de sortie |
| Durée | vague 1 : 3 à 5 h (2 tournées de 1 à 2 h) ; `verifier` final ≈ 20 min ; séance du parent 1 à 2 h ; vague 2 : 1 à 3 h |
| Machine | 8 fils en priorité basse tout du long ; GPU seulement si images |

Le réglage « taille des workflows » de Claude Code conseille moins de 10 agents par workflow : des
tournées de 6 au plus le respectent.

## 4. Préparation avant le go — une session, sans agent

| # | Quoi | Pourquoi |
|---|---|---|
| P1 | **fait** (`scripts/chantier/tester-lot.mjs`, filtre par titre `-g`, aucun changement des suites) — filtre `PIERRE_NOEUDS` dans `noeudsLivres`/`noeudsBalayes` et la garde du socle | chaque agent teste **ses** exercices seuls (§ 1.5, point 2) |
| P2 | **fait** (même script : client figé par lot, fichiers nommés obligatoires) — `verifier-rapide` : dossier du client figé par agent, liste de fichiers obligatoire en mode chantier | plusieurs écrivains dans un arbre (§ 1.5, point 3) |
| P3 | **fait** (même script ; `ajouter-noeud-region.mjs` pour `regions.json`) — jeton navigateur (3 places) et verrou de compilation | § 3.3 |
| P4 | **fait** : banc de revue `revue.bat` (§ 1.8) | la séance du parent en une page, aux formats tablette |
| P5 | **fait** — `Docs/regles-du-parent-exercices.md` | § 3.4 |
| P6 | **fait** (deux contrôles périmés : place, récompense ; 13/14, le 14e demande le jeu sur 8080) — réparer le faux rouge de `qa-rapide-visuelle.mjs:337` ; vérifier le point 6 du § 1.5 | un contrôle faux trompe chaque agent |
| P7 | **fait** — `Docs/chantier-francais-consignes-agents.md`, `bac-a-sable/chantier-fr/workflow-chantier.js` — gabarit de brief unique et schéma de rapport structuré (constats, corrections, questions, preuves) | la synthèse lit des données, pas de la prose |

Chaque outil se voit rouge sur un cas connu avant d'être cru (protocole). Estimation : une demi-journée.

## 5. Décisions du parent avant le go

1. **Le périmètre de « fini »** : (a) les 76 exercices actuels relus, corrigés et validés, plus le
   campement ; ou (b) en plus, monter le niveau vers le CE1-CE2 (T08 : 52 exercices de niveau CP,
   24 CE1, 0 CE2 ; 10 pistes au § 4 de l'[audit de niveau](audit-niveau-lecture-ce1-ce2.md)), soit
   de nouveaux exercices écrits en brouillon. (b) double à peu près le chantier.
2. **Le go lève-t-il l'interdiction des sous-agents du 12 octobre**, pour ce chantier seulement ?
3. **Les questions transverses** T02, T12, T13, T15, T20, T21 : y répondre avant le go (≈ 15 min),
   sinon les lots A, C, E, G, H, I et L s'arrêteront dessus.
4. **Le contenu reste en brouillon** jusqu'à sa séance (règle du projet), recommandé ; ou il autorise
   les corrections mécaniques directes (fautes, ordre, densité) dans `contenu/exercices/`.
5. **La progression de Gobi** (§ 1.6) : faut-il que tout le français mène au dernier stade, et que
   chaque région rallie un compagnon ? Aujourd'hui, stade 7 sur 10 et rien au Marais ni au Volcan.
6. **Avant le go, une séance de banc** : 90 éléments, « bon » ou « pas bon » en un clic. Ce qui est
   déjà bon sort du chantier, ce qui ne l'est pas devient la consigne précise de son lot.

### 5.1 Réponses du parent, 18 décembre (après la séance de banc)

| Question | Réponse | Conséquence |
|---|---|---|
| Périmètre | « tout » | les 76 exercices **et** la montée vers le CE1-CE2 (10 pistes de l'audit de niveau) : vague de contenu en plus, ≈ deux fois le chantier |
| Sous-agents | « Levée pour ce chantier » | l'interdiction du 12 oct. revient après le chantier français |
| Textes réécrits | « je verrais en testant tout a la fin, je veux qu'on avance a fond » | les agents écrivent directement dans `contenu/exercices/` ; la règle « aucun contenu n'atteint l'enfant sans validation humaine » tient par la **publication** : rien n'est publié vers la tablette avant sa séance de banc finale |
| Fin de région (T02) | « Campement ou carte » | plus de sortie de révision |
| Aide automatique (T20.3) | « Sur demande seulement » | plus rien ne brille tout seul au bout de 45 s |
| Phrase (T21) | « Oui, comme assemble » | prendre puis poser dans la case choisie |
| Gobi (T27) | « Stade 10 + 6 compagnons » | recalibrer les formes, deux compagnons nouveaux (`Docs/besoins-images.md`) |
| Montée CE1-CE2 | « Ajouter, garder » | les exercices validés ne bougent pas ; de nouveaux exercices plus durs s'ajoutent **après** eux |
| Pistes retenues | les quatre groupes : « Lire plus long, Grammaire, Phrases longues, Vocabulaire » | pistes 1, 2, 10 / 4, 5, 7 / 3, 9 / 8, 6 de l'[audit de niveau](audit-niveau-lecture-ce1-ce2.md) § 4 ; la fluence reste hors chantier |
| Emplacement | « Dans les régions » | quelques nœuds de plus à la fin de chaque région, dans son thème ; aucun décor nouveau. Le recalibrage de Gobi (T27) se fait sur le total final |
| Son d'étape (T12.3) | « Oui, un petit son » | un son court et neutre au changement d'étape, coupé avec le son du jeu |

Séance de banc du 18 déc. : 28 exercices validés en plus (49 sur 76), 7 à corriger, T23 à T27
ouverts ; 19 exercices non vus, à revoir au banc (4 éléments).

### 5.2 Le chantier tel qu'il part (18 déc., go du parent prévu vers 13 h, « 2 heures de multi-agent à fond »)

Deux heures au lieu de trois à cinq : **une seule vague, 9 agents ensemble**, fichiers disjoints,
sans séance intermédiaire du parent (il relit tout à la fin). Script :
`bac-a-sable/chantier-fr/workflow-chantier.js`.

| Lot | Retours | Possède |
|---|---|---|
| tri | T25, E25, E70 | moteur tri, contenus tri (mise en page) |
| paires | E64, E74 (textes), T13.3, E23 (besoins d'image) | moteur paires, contenus paires |
| attrape | E59, T24, E35, E51 (test qui mesure pendant le jeu) | moteur attrape, contenus attrape |
| phrase-chemin | T21, E69 | moteurs phrase et chemin |
| socle-colorie | T20.3 (aide sur demande), T12.3 (son d'étape), T26 (noir) | socle commun, global.css, colorie |
| campement | T23 | écrans campement et coffre |
| progression | T27 (stade 10, Nénu et Braise), T02, l'œuf au chargement | Gobi, récompense, compagnons, stades |
| contenu-lecture | T08 : pistes 1, 2, 10, 3, 9 | nouveaux nœuds `-20` à `-29` |
| contenu-langue | T08 : pistes 4, 5, 7, 8, 6 | nouveaux nœuds `-30` à `-39` |

Après les agents, l'orchestrateur seul : lecture des rapports, socle signalé, `regions.json`
relu, `npm run verifier` une fois, tableau des retours, banc de revue mis à jour pour la séance
finale. Rien n'est commité ni publié sans le parent. État de départ :
`bac-a-sable/chantier-fr/base-avant-go.patch` et `base-avant-go-status.txt`.


### 5.3 Résultat du chantier (18 déc., 9 agents, 34 min, 1,78 M jetons d'agents)

Rapports bruts : `bac-a-sable/chantier-fr/rapports.json`. Tableau des retours mis à jour (🟨 sur
chaque retour traité, E77 à E100 pour les 24 exercices ajoutés).

**Corrigé, à revoir par le parent** : T25/E25 (étiquettes de tri), E59/T24/E35/E51 (attrape tient
pendant le jeu), E64/E74 (textes sur les images), E69 (ponts), T21 (phrase comme assemble), T20
(aide sur demande seulement), T12 (son d'étape), T26/E46 (vrai noir), T23 (campement), T27 (stade
10, Nénu et Braise, migration 015), T02 (fin de région). **Ajouté** : 24 exercices CE1-CE2, 4 par
région (lecture `-20`, `-21` ; langue `-30`, `-31`), pilote tactile vert sur chacun.

**Intégration par l'orchestrateur** : renumérotation et chaîne des nœuds ajoutés
(`bac-a-sable/chantier-fr/renumeroter.mjs`) ; deux coloriages sans « gris » (ton et nuancier) ;
repères des coloriages ; migration 015 et ses quatre points (schéma du monde, sortie, compagnons,
sauvegarde PWA v15) ; vrai noir dans `partage/src/palette.ts` ; démonstration atteignable dans
place et trace ; pas d'œuf au campement pendant le chargement ; pilote tactile des paires en vagues.

**Reste rouge, et pourquoi (mesuré, `npm run test` : 15 sur 3 216)** :
- voix : 100 consignes et 46 mots sans clip, 8 clips de E64/E74 au texte ancien
  (`consignes-audibles`, `couverture-audio`, recette Marais) et la garde du socle S7/S1 sur les
  nœuds ajoutés. La chaîne voix est GPU : à lancer sur accord.
- lexique CE1 (`phonologie-couverture`, 9 mots) : ajouts au lexique à décider par le parent.
- **pédagogie, à arbitrer, aucune référence touchée** : `sortie-variete` (la synthèse d'une sortie
  n'est plus parmi les plus durs en Clairière et Galeries : le sélecteur garde un nœud par
  habillage et les nouveaux réutilisent des habillages faciles), `exercices-attribution-competence`
  (92 nœuds atteignables sur 100 au lieu de 70, et `gph.rare.ph` désormais journalisée),
  `sortie.test` (la remédiation Galeries passe d'abord par la Clairière), recettes rapides
  Clairière (12 → 16 nœuds) et Marais/Volcan/Cité (38 → 50).

### 5.4 Après la campagne `npm run verifier` (18 déc., soir)

Campagne complète après intégration : ROUGE, 5 étapes sur 15 (cohérence 3, unitaires 20/3216,
parcours 4/555, qualité 56/329). Décision du parent : « Enlève les voix. Et corrige ce que tu peux
faire tout seul. »

**Voix retirées des exigences.** Garde du socle (S7, et S1 « bouton écouter » quand aucun clip),
R15 (`consignes-audibles`), N2 100 % et variante syllabée obligatoire (`couverture-audio`), voix
des recettes Clairière et Marais/Volcan/Cité : un clip absent n'est plus un défaut, un clip
présent doit encore dire le texte de sa source. Les 8 clips périmés de E64 et E74 sont retirés de
`contenu/audio/manifeste.json` et de `production/voix.lock.json` (copies dans
`bac-a-sable/chantier-fr/`), les fichiers opus restent sur disque. CLAUDE.md mis à jour.

**Corrigé seul.** Cibles des deux nouveaux coloriages renommées avec les libellés du décor (audit de
cohérence 0) · refus stable des paires sur un plateau en vagues · comptes 75 → 99 nœuds,
12 → 16 (Clairière), 38 → 50 (Marais/Volcan/Cité), tris de la Clairière 2 → 3 ·
`comp.consigne.multiple` sort de l'inventaire des compétences muettes (`questions-en-attente.md`,
Lot S3) · portée du sélecteur 70 → 92 : sur les 76 nœuds d'origine elle reste 70, et avec
200 graines les 100 nœuds sont atteints, la variation vient de l'échantillon de 5 graines.

**Lancé : vague 2, 4 agents** (run `wf_a9d3cdaa-cf0`) :
E59 encore rouge dans la campagne, longues histoires qui défilent, choix du compagnon à 7 tuiles,
guillemets orphelins en fin de ligne.

**Reste à arbitrer par le parent, rien touché :**
- `sortie-variete` (R14, v2 § 5.2) : les exercices de difficulté 5 de la Clairière et des Galeries
  partagent leur décor avec un ancien (clairiere-20 avec 09, clairiere-21 avec 05, galeries-20
  avec 10, 21 avec 09, 30 avec 07). Le sélecteur ne garde qu'un exercice par décor (R13) : quand le
  tirage garde l'ancien, la sortie se ferme sur un exercice moins dur que le plus dur de la région.
  Voies : un décor propre aux nouveaux exercices, ou une clôture jugée sur le vivier.
- `sortie.test` (remédiation Galeries, arbitrage du 9 sept.) : galeries-20, 21 et 31 demandent
  `comp.litteral` ; un profil qui ne l'a pas est d'abord envoyé la travailler en Clairière.
- Lexique CE1 (`phonologie-couverture`, 9 mots) et compétences de grammaire au référentiel.
- Trois tests de composants (navigation maths, réinitialisation, exploration du modèle) rouges
  sous la charge de la campagne, verts seuls : à revoir à la prochaine campagne.

### 5.5 Vague 2 (18 déc., 4 agents, 24 min, 0,56 M jetons d'agents) et intégration

Les 4 lots sont rendus VERTS par leur petit test (`scripts/chantier/tester-lot.mjs`).
- **attrape-e59** : vert seul, rouge en campagne, à cause de l'ordre de mélange tiré par `Alea`,
  qui dépend de l'historique du profil. La grille rangeait les cibles en rangées contiguës ; un ordre
  défavorable demandait 4 rangées. Repli par rangée la moins remplie ou par largeur décroissante
  (`client/src/moteurs/attrape/MoteurAttrape.tsx:232`, `:327`), propriété fast-check sur 300 ordres.
  **Leçon générale** : tout moteur qui range un ordre mélangé (tri, paires, chemin) peut cacher le
  même défaut, vert seul et rouge en campagne.
- **histoire-longue** : récit long en pages mesurées, décor masqué tant que le récit déborde
  (`client/src/moteurs/histoire/MoteurHistoire.tsx:184-290`, `pages-recit.ts`). Défaut du socle
  relevé : une règle globale `transition: all 0.001s` fait lire une ancienne taille juste après un
  changement ; le moteur histoire s'en protège localement (`pages-recit.ts:165`). E22 change en
  paysage (2 pages, sans décor) : question au parent.
- **choix-compagnon** : 7 tuiles tiennent aux 4 formats (`client/src/styles/carte.css:52-72`),
  `Compagnon.tsx` sans style en ligne (`client/src/composants/compagnon.css`).
- **guillemets** : espace insécable après « et avant » ? ! : ; dans `ZoneDeLecture`.

Intégré par l'orchestrateur : retrait des `!important` de `campement.css` et du contournement de
`tri.css` · même règle d'insécables dans `client/src/lecture/TexteColore.tsx`
(test `tests/composants/TexteColoreInsecables.test.tsx`, rouge puis vert) · lexique :
`MOTS_PERMIS_PAR_LE_PARENT` (réponse « Oui, les deux listes ») et `NOMS_DU_MONDE` partagé entre
`valider-brouillons.mjs` et `phonologie-couverture.test.ts` (Nénu et Braise ajoutés). Restent hors
lexique, non accordés : « marchons » (galeries-30), « propres », « communs », « majuscule »
(clairiere-30).

### 5.6 Deuxième campagne `npm run verifier` (18 déc., fin de journée)

ROUGE, 5 étapes : parcours 555 VERTS ; unitaires 6 sur 3 224 ; qualité 1 sur 329 ; visuel 1 ;
ressources. Corrigé après : grave et trace (le texte porte l'insécable avant « : », assertions
exactes mises à jour), étiquette de galeries-21 « Elle répète : « Bulle ! » » devenue « Elle répète
son nom à l’écho. » (ligne de 13 caractères au téléphone ; copie dans `bac-a-sable/chantier-fr/`).
Restent : `sortie-variete` et `sortie.test` (arbitrage), « marchons » au lexique, capture
`carte.spec.ts:144` en délai dépassé pendant que les agents maths tournaient (verte à la campagne
précédente, à revoir seule), et 8 Opus orphelins de E64/E74 dans `contenu/audio/cite-des-histoires/`
que le contrôle des ressources refuse : les supprimer demande l'accord du parent.

Construction des maths lancée sur le go du parent (« fonce, en termes de code ») : run
`wf_9470cfd9-089`, L0 contrat puis L1 à L4 en parallèle. Q3 et Q4 prises à l'option recommandée
(aide sur demande, calcul posé chiffre par chiffre), faute de temps pour les poser.

### 5.7 Décisions du parent avant la publication (18 déc., soir)

Le parent : « build tout, upload tout, vérifie […] je vérifierai avec la page directement depuis
GitHub. » Réponses aux quatre blocages :
- 8 Opus périmés de E64/E74 : « Oui, supprime-les ». Supprimés un par un par leur nom ;
  `production/voix.lock.json` → `comptes.clipsAuManifeste` 665.
- Lexique : « Oui, ajoute-les » → marcher, marchons, danser, propre, commun, majuscule, contraire
  dans `MOTS_PERMIS_PAR_LE_PARENT`.
- Fin de sortie : « Finir sur le plus dur tiré » → `sortie-variete.test.ts` juge la clôture sur
  les exercices tirés.
- Remédiation des Galeries : ma première question était fausse (j'annonçais un détour par la
  Clairière ; la mesure montre un détour par la Cité, 6e région, parce que `comp.inference` exige
  `comp.litteral`, enseignée seulement à la Cité ; passer clairiere-20 en `comp.litteral` ne
  suffit pas, essayé et annulé). Réponse corrigée du parent : « met les dans la cité sinon ? met
  les au bon endroit ». Les 4 nœuds de compréhension deviennent `cite-des-histoires-22` (ex
  clairiere-20), `-23` (ex galeries-20), `-24` (ex galeries-21), `-25` (ex galeries-31), en
  chaîne après cite-des-histoires-31 ; exercices inchangés dans leurs dossiers
  (`bac-a-sable/chantier-fr/deplacer-vers-cite.mjs`, sauvegardes dans `deplacement-cite/`). Le
  parcours de remédiation du 9 septembre revient tel quel, avec galeries-30 en quatrième exercice
  manquant. Portée du sélecteur : 88 sur 100 à cinq graines, 100 sur 100 à 200 graines.
- Suite du déplacement, imposée par les gardes : les 4 exercices passent dans
  `contenu/exercices/cite-des-histoires/` (identifiants `cite-des-histoires-…`, `jeu.noeud` à
  jour) et prennent un décor de la Cité : veillée → `cite.theatre-ombres`, écho-conte →
  `cite.bibliotheque`, frise → `cite.pellicule`, grottes → `cite.rayonnages`. Garde du socle et
  pilote tactile verts sur les 4 nœuds. À juger au banc : les textes parlent encore de clairière
  et de grotte.
- Premier jet des maths mis de côté dans `bac-a-sable/maths-premier-jet/` avant la publication
  (non inscrit au registre, deux gardes refusent un moteur non déclaré). Le contrat
  (`Docs/contrat-maths-v1.md`) est publié ; le code se remet à sa place au moment de l'inscription.
- Première préparation de publication ROUGE (4 étapes) : marais-jumeau-20 débordait de 17 px au
  téléphone (« une grenouille verte », 394 px insécables pour 360) → morceaux coupés en
  « une grenouille » / « verte » et « le poisson » / « orange ». Les autres rouges
  (exploration-modele, chaudron raster, place clairiere-04, chemins volcan-01) sont des délais
  dépassés sous charge, verts relancés seuls.
- Seconde préparation VERTE (15 étapes sur 15), puis publication le 18 déc. :
  https://scorpheus.github.io/LaPierreDesMots/ , version 8bc02c26c5b022f1, `main` à 658a54e.
- Publication suivante le même jour (carte T28, départ en sortie T29), vérification 15 sur 15 :
  version 5afe16dc74c32aae, `main` à ee157b5.
