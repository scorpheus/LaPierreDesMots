# Refonte des maths : jugement des trois propositions et proposition recommandée

18 déc. 2026. Copié depuis `bac-a-sable/maths-refonte/proposition-recommandee.md` (campagne de
7 agents, run `wf_1c508fdc-ca1`, aucun code écrit). Demande du parent : « le truc des maths version
tablette ou avec la souris, c'est pas possible, c'est trop compliqué. Donc il faut refaire et
repenser à tout ça. »

## 0. Réponses du parent, 18 déc. 2026 — elles priment sur le reste du document

| Question | Réponse |
|---|---|
| Q1 Le gué comme base de tous les écrans de maths | **Oui, base** |
| Q6 La Vallée devient une région de la carte, chemin de nœuds, sans page du lieu ni choix de niveau | **Oui, une région** |
| Q2 Compétences de maths au référentiel | **Non, à part** : les maths ne nourrissent ni le référentiel, ni le BKT, ni la zone parent comme la lecture. Le lot L0 n'écrit donc rien dans `contenu/referentiel/competences.json`. |
| Q5 Mots permis hors lexique (centaine, dizaine, unité, cent, mille, somme, différence) | **Oui** (liste `MOTS_PERMIS_PAR_LE_PARENT`, `scripts/generer-phonologie.mjs`) |
| Q3 Aide de Gobi sur demande seulement | non posée, ouverte |
| Q4 Calcul posé jugé chiffre par chiffre, sans Vérifier | non posée, ouverte |

Conséquence de Q2 à trancher au contrat L0 : la variété par les moteurs de lecture (§ 2, point 6)
s'appuie sur R12 « 3 moteurs par compétence » ; sans compétence de maths au référentiel, R12 ne
s'applique pas aux maths, et la variété reste un choix de conception, pas une règle mesurée.

Le document ci-dessous est la proposition telle que les agents l'ont rendue. Sources : la mesure (`bac-a-sable/maths-refonte/mesure/table.txt`), le relevé
des décisions du parent, l'étude des gestes validés, les trois propositions
(`moteurs-lecture/`, `un-seul-geste/`, `manipuler/`).

Vérifié dans le code avant d'écrire (lecture seule) :
- `client/src/mathematiques/calcul/EcranCalcul.tsx:56` porte le `PAVE` en calculatrice et `:59` `chiffreDuClavier`.
- `partage/src/mathematiques/jeux/calcul/index.ts` (510 lignes) : cases par chiffre, verdict par case, retenue automatique, mais `colonne: 'u' | 'd'` (l.86) et `operateur: '+'` seulement en colonnes (l.114). Ni 3 chiffres, ni soustraction posée.
- `partage/src/moteurs/grave/types.ts:46` : le clavier de grave est fixé par exercice, pas par consigne.
- `partage/src/moteurs/commun/aide.ts:47-59` : depuis T20, l'aide des moteurs communs ne monte que sur demande. Un moteur de maths branché sur ce socle en hérite.
- `partage/src/moteurs/registre.ts` : registre des 14 moteurs, où un moteur de maths peut s'inscrire.

**Fait nouveau que les trois propositions ignorent.** Le 18 déc., le parent a dit « Enlève les voix. »
(CLAUDE.md, règles non négociables) : aucune voix n'est plus exigée, « Écouter » reste éteint. Les
clips, le haut-parleur et la « dictée » prévus par les trois propositions tombent. Conséquence : l'écran
doit se comprendre sans un mot entendu, et le moins de texte possible devient la seule voie.

---

## 1. Jugement des trois propositions

| Critère | A. Moteurs de lecture | B. Un seul geste | C. Manipuler |
|---|---|---|---|
| 1. Simplicité du geste | Bonne, mais 7 écrans et 3 gestes différents (toucher, touche dans un trou, prendre puis poser). Prendre puis poser = 2 touchers par réponse. | La meilleure : 1 sorte de cible, 1 toucher par réponse ou par chiffre, une seule case allumée, 3 commandes hors jeu. Généralise ce que la mesure trouve simple (gué : 0 défilement, 5 commandes, 1 à 2 touchers). | La plus risquée : la « colonne de 9 » (toucher la k-ième place) n'a jamais été vue. Un enfant qui touche 7 fois la première place retombe à « une unité = un toucher ». Objets qui volent, tas à lier : plus de choses qui bougent. |
| 2. Respect du parent | Respecte Q1, § 6 bis, Q6. Déplace le tirage au build : défendable, mais perd la variété. | Respecte « À un moment, il faut bien rentrer les chiffres » (§ 6 bis l.767), Q1, Q3, Q6. Enfreint R12 (3 moteurs par compétence) par construction. | Respecte les mêmes, mais remet de la manipulation alors que le parent jugeait « grouper par 10 » plutôt CP (T07). Le grenier est la partie la plus CP. |
| 3. Couverture CE1-CE2 | Large (nombres, calcul mental, posé, problèmes, rangement, suites). Monnaie et heure en choix de réponse. | Nombres, calcul mental, posé (avec cassage), problèmes. Le reste en « plus tard » sur le même écran. | Nombres et groupements non canoniques très bien couverts. Calcul et problèmes comme B. Heure, mesures, fractions sans remplaçant. |
| 4. Réutilisation du validé | Maximale côté écran (moteurs validés en lecture). Mais jette l'écran du gué, le seul de maths que la mesure trouve simple, pour le refaire dans grave. | Réutilise la logique de calcul déjà écrite et testée (`calcul/index.ts`) et les pièces du socle (DispositionMoteur, Question, RepereEtape, `.cible`, refus). | Réutilise gué, pierre, histoire, chrono. La pièce centrale est neuve. |
| 5. Coût et risque | Faible en code, fort en contenu. Risque : grave en colonnes = un lot neuf de toute façon, et le pavé à 10 touches n'est pas plus validé dans grave qu'ailleurs. | Moyen (4 à 6 jours d'agent, calcul). Risques : monotonie, le nombre de cases annonce le nombre de chiffres, deviner parmi 3 tuiles. | Le plus élevé (5 à 6 lots) et le seul dont le gain dépend d'un comportement d'enfant non observé. |

**Verdict.** B donne la base : un seul écran de calcul, un seul geste, bâti sur la logique qui existe.
A apporte ce qui manque à B : la variété par les moteurs validés (histoire, chemin, chrono, eclair), qui
lève l'objection R12 et la monotonie, et l'idée « une activité = un nœud du monde ». C apporte une bonne
idée, mais pas comme geste : les objets (plaques, barres, cubes) deviennent le **dessin** du modèle et
l'**indice** de Gobi, jamais une chose à manipuler pour répondre. C apporte aussi l'exigence de coller
le pavé à la case (écart mesuré de 300 à 550 px au gué).

Ce qui reste inconnu et commande tout : ce que le parent a essayé le 18 déc. Si c'est le gué qu'il juge
« trop compliqué », la base B tombe, et avec elle une partie de A. C'est la question 1.

---

## 2. La proposition recommandée

### Principe en 3 phrases

1. Les maths deviennent un moteur `calcul` du socle commun, inscrit au registre comme les 14 autres : un seul écran à trois zones (bandeau, champ sur parchemin, réserve), une seule case allumée à la fois, et un seul geste, toucher une grosse cible (une tuile parmi 2 à 4, ou une touche du pavé 0-9, ou un chiffre du clavier du PC) qui remplit cette case et reçoit tout de suite son verdict.
2. Chaque activité est un nœud de la Vallée qui s'ouvre directement au défilement 0, sans page du lieu ni choix de niveau, et la variété vient de quatre moteurs de lecture déjà validés (histoire, chemin, chrono, eclair) nourris de contenu de maths, sans code.
3. Les objets de classe (plaques de cent, barres de dix, cubes) sont dessinés par le code comme modèle à lire et comme indice de Gobi, jamais comme geste obligatoire, et on observe l'enfant sur un premier jet de deux activités avant d'en construire une troisième.

### L'écran commun (moteur `calcul`)

- **Bandeau, 88 px** : maison (64 px), consigne de 6 mots au plus, toujours la même formule par activité (« Combien font ? », « Calcule. », « Écris le nombre. »), « Étape n sur N » (T10). Pas de haut-parleur (voix enlevées).
- **Champ**, au centre, parchemin opaque, Andika : seulement l'objet mathématique, rendu par le code. Chiffres de 88 à 96 px. Une seule case a le cadre jaune (thème question, T19). Rien n'y bouge.
- **Réserve** : 2 à 4 tuiles de 200×150 px, ou le pavé (portrait : 2 rangées de 5 touches de 112 px, paysage et PC : calculatrice 7 8 9 / 4 5 6 / 1 2 3 / 0). Elle est **collée** à la case allumée : sous le champ en portrait, à sa droite immédiate en paysage (greffe de C). Gobi dans le coin de la réserve.
- **Commandes hors jeu** : maison, Gobi. Deux. Ni Vérifier, ni Annuler, ni Pause, ni Changer de niveau. Un chiffre faux n'est jamais écrit, donc il n'y a rien à défaire.
- **Refus** : la touche oscille de 6 px, son neutre, case vide, jamais de rouge. Le message de Gobi dit ce qu'on cherche (« On cherche le chiffre des unités. »), jamais « non », « faux » ni la réponse.
- **Aide** : celle du socle (T20), sur demande, un palier par appui. Indice dessiné dans le champ, puis la bonne touche ou tuile s'allume. Coûte seulement l'étoile « sans aide ».
- **Clavier physique** : `chiffreDuClavier` sorti d'EcranCalcul vers le socle du moteur, AZERTY, avec ou sans Maj, pavé numérique.
- **Fluence** : temps entre l'affichage et le premier toucher, au journal `tentatives`, vu du parent seul. Aucun chronomètre.

### Les activités

**1. Le gué (calcul en ligne et faits)** — moteur `calcul`
- Écran : « 8 + 7 = ▢ », un trou qui peut être un terme ou le résultat, découpé en cases-chiffres.
- Geste : 1 toucher sur une tuile (paliers bas), puis 1 toucher par chiffre au pavé, de gauche à droite.
- Aide : indice dessiné (8 points et 7 points regroupés par 10, ou une barre de 15 dont 7 cases pleines, ou pour + 9 la flèche + 10 puis − 1). Puis la touche s'allume. Les phrases `indiceSomme`, `indicePlusNeuf`… existent.
- Progression : CE1 facile, faits ≤ 10 à 3 tuiles. CE1 : faits ≤ 20 au pavé, compléments à 10 et 100. CE1 difficile : dizaines et centaines entières (234 + 60, 765 − 200), + 9, + 19, + 29, − 9, doubles et moitiés. CE2 : + 8 à + 38, − 9 à − 39, champ ≤ 10 000.

**2. La pierre (addition posée)** — moteur `calcul`
- Écran : nombres empilés et alignés à droite, cases de 96×112 px, rangée de petites cases de retenue au-dessus, trait, ligne du résultat. Une case allumée, les unités d'abord.
- Geste : 1 toucher par chiffre. Pour 38 + 47 au palier « retenue montrée » : 5, la retenue s'écrit seule, 8.
- Aide : la colonne courante se surligne, Gobi écrit le fait (« 8 et 7 »). Puis la touche s'allume.
- Progression (Q4, proposée, à valider) : sans retenue, retenue posée seule et montrée, retenue écrite par l'enfant (même geste, une case de plus), 3 chiffres, 3 termes. CE2 : 4 chiffres.

**3. La pierre qui casse (soustraction par cassage)** — moteur `calcul`, maquette montrée au parent avant le code
- Écran : celui de l'addition avec « − ». Au-dessus de chaque chiffre du haut, une petite case de cassage. Le chiffre cassé se barre d'un trait fin en un seul changement d'état, le nouveau s'écrit au-dessus.
- Geste : 1 toucher par chiffre. Aux paliers où l'enfant casse, deux cases de plus s'insèrent dans l'ordre (nouveau chiffre des dizaines, nouvelles unités), remplies au pavé. Aucune autre sorte de cible.
- Aide : la colonne s'encadre, « 2, c'est moins que 7. On casse une dizaine. », et le dessin montre une barre de dix qui devient dix cubes (greffe de C, c'est le décor qui change, pas le texte). Puis la touche s'allume.
- Progression : même schéma que la retenue (sans, posé seul, écrit par l'enfant), puis 3 chiffres. CE2 : 4 chiffres, cassage à travers un 0 (403 − 158).

**4. Écris le nombre (numération jusqu'à 1 000)** — moteur `calcul`
- Écran : en haut le modèle dessiné par le code, un seul à la fois : collection en plaques, barres et cubes (greffe de C), ou nombre en lettres (« trois cent sept »), ou décomposition (« 600 + 30 + 5 »). Dessous, cases-chiffres étiquetées « c d u ».
- Geste : 1 toucher par chiffre, centaines d'abord (307 = 3 touchers). Paliers bas : 1 tuile parmi 3 (307, 370, 37), confusions d'inversion choisies exprès.
- Aide : le groupe du modèle qui correspond à la case allumée s'entoure. Puis la touche s'allume.
- Progression : collections ≤ 100 à tuiles, ≤ 1 000 au pavé, avec zéros, groupements non canoniques (« 2 centaines, 27 dizaines, 14 unités » dessinés), trou dans la décomposition (635 = 600 + ▢ + 5). CE2 : case « m ». La dictée est remplacée par les lettres (voix enlevées).

**5. Les problèmes** — moteur histoire (validé, contenu seul)
- Écran : récit de 2 ou 3 phrases courtes en haut, toujours visible, question au thème question, 3 réponses dessous.
- Geste : 1 toucher par réponse. « Étape 1 sur 2 » : quel calcul (« 23 + 15 », « 23 − 15 »), puis le résultat parmi 3.
- Aide : socle commun (relire, puis la bonne réponse s'allume).
- Progression : parties-tout ≤ 20, puis ≤ 100 avec la comparaison, puis 2 étapes. Le résultat au pavé et le schéma en barres viennent plus tard, dans `calcul`, seulement si l'observation le demande (le schéma est abstrait pour un CE1, risque relevé par C).

**6. La variété, sans code** — moteurs chemin, chrono, eclair (contenu seul, après l'observation du premier jet)
- Chemin, « Les bonds » : avancer de 10 en 10 ou de 100 en 100 sur des pierres (pièges 248 contre 257). 1 toucher par pierre.
- Chrono, « La file des nombres » : une frise dont la première case est remplie, un toucher range l'étiquette suivante. 1 toucher par réponse.
- Eclair, « Le nombre caché » : la bande montre « 600 + 30 + 5 » ou « deux cent quarante », 3 options. 1 toucher. Identifiants d'option uniques par consigne (défaut vécu dans `cristal-bd-01.json`).
- Ces trois moteurs donnent les 3 moteurs par compétence de R12 et cassent la monotonie de l'écran unique.

**Plus tard, une à la fois, après observation (R18)** : monnaie en premier (modèle dessiné de pièces et billets, case « En tout : ▢ € »), puis l'heure (cadran dessiné, non touchable, tuiles puis pavé). Les générateurs de `partage/src/mathematiques/jeux/{marche,horloge}` servent de logique. Le défaut MAR-01 F sur PC est à revérifier si la logique du Marché est reprise. Le « grenier » de C (colonne de 9, lier et casser des tas) n'est construit que si l'observation montre qu'il manque de la manipulation.

### Le tirage

Les nombres restent tirés à l'exécution par `Alea` depuis des paliers déclarés (déjà écrit, rejouable par la graine, plus varié qu'un contenu fixe). Ce qui se relit par le parent, ce sont les bornes des paliers et tous les textes : consignes, énoncés de problèmes, phrases de Gobi, qui passent par `contenu/brouillons/` et le contrôle du lexique CE1 (avec une liste nommée de mots exemptés si le parent l'accepte).

### Ce qui disparaît

- La page du lieu : 28 commandes, 187 à 279 mots, 823 à 1 459 px à défiler avant de jouer. Le jeu commence au 2e ou 3e toucher depuis la carte.
- Le choix Découverte, Défi, Exploration et « Changer de niveau » (Q1, l.768). Le parcours qui monte décide.
- Les 7 commandes fixes autour de l'atelier et le second « Annuler mon geste ». Il reste maison et Gobi.
- Les interfaces des 18 ateliers : « Ajouter » par unité, « + pale », « Verser 1 », « Couvrir une part » (jusqu'à 121 touchers en MOU-02 F), compteurs − 10 / − 1 / + 1 / + 10, « choisir dans une liste puis toucher la place » (jusqu'à 24 sélections sur 37 touchers en CHA-02 F), grille de 289 boutons, cadres qui défilent à l'horizontale, boutons qui portent déjà la réponse (PON-02, HOR-01, HOR-02), les deux représentations de JAR-03.
- « Audio en préparation » (36 scènes sur 36) et tout haut-parleur.
- L'écran actuel du gué et de la pierre (`EcranCalcul`) et l'accueil de la vallée (`ChoixVallee`, `CollectionMaths`, `AteliersPonts`, `lieux/`), retirés comme code mort une fois remplacés (règle du 30 oct.).
- L'aide automatique après 2 puis 3 erreurs du calcul actuel (`aideAutomatique`), remplacée par l'aide du socle, si le parent le confirme.
- Gardé : toute la logique de `partage/src/mathematiques/` (décision du 9 oct., bilan-audit:202-206), comme générateurs.

---

## 3. Ordre de construction en lots à fichiers disjoints

Règle D10 : contrat gelé sur disque, lots parallèles à fichiers disjoints, compilation et installation par l'orchestrateur seul. Rien ne démarre avant les réponses du parent aux questions 1 à 3.

| Lot | Contenu | Fichiers (seul écrivain) | Dépend de |
|---|---|---|---|
| **L0** contrat (orchestrateur) | Contrat gelé : types de contenu du moteur `calcul` (étapes ligne, colonnes, nombre), schéma JSON, réponses du parent, mots exemptés. Inscription au registre et au rendu. Compétences de maths au référentiel (si accord). | `Docs/contrat-maths-v1.md`, `partage/src/moteurs/calcul/types.ts`, `contenu/schemas/calcul.schema.json`, `partage/src/moteurs/registre.ts`, `client/src/moteurs/registre-rendu.ts`, `contenu/referentiel/competences.json` | réponses Q1 à Q3 |
| **L1** logique | Moteur `calcul` sur le socle commun : reprend `jeux/calcul/index.ts`, ajoute 3 chiffres, 3 termes, cases de cassage, étape « nombre », écriture au journal par le socle. Tests T1 et rejeu. | `partage/src/moteurs/calcul/*` (hors `types.ts`), `tests/moteurs/calcul/logique/*` | L0 |
| **L2** écran | Écran à trois zones, pavé collé à la case, clavier physique, refus, repère d'étape. | `client/src/moteurs/calcul/*` (hors `dessins/`), `tests/moteurs/calcul/ecran/*` | L0 |
| **L3** dessins | Modèles et indices dessinés par le code en SVG : plaques, barres, cubes, points groupés, barre de complément, chiffre barré du cassage. | `client/src/moteurs/calcul/dessins/*`, `tests/moteurs/calcul/dessins/*` | L0 |
| **L4** contenu premier jet | Nœuds de la Vallée (gué, pierre addition, un problème histoire), bornes des paliers, consignes, en brouillons pour relecture. | `contenu/brouillons/maths/*` | L0 |
| — | **Compilation, `npm run verifier`, sonde de mise en page sur les 7 formats (0 défilement, distance case-touche), puis premier jet montré au parent et essai sur l'enfant (Q6, R18).** | orchestrateur | L1 à L4 |
| **L5** cassage | Maquette statique de la soustraction montrée au parent, puis paliers de cassage dans L1 et L3 (mêmes dossiers, donc après L1 et L3). | `partage/src/moteurs/calcul/*`, `client/src/moteurs/calcul/dessins/*` | essai, accord maquette |
| **L6** variété | Contenu chemin, chrono, eclair et activité « Écris le nombre ». | `contenu/brouillons/maths-variete/*` | essai |
| **L7** nettoyage | Retrait de l'ancienne vallée et branchement de la Vallée comme région à nœuds sur la carte. | `client/src/mathematiques/*`, `client/src/routeur.tsx`, `client/src/ecrans/EcranCarte.tsx`, `contenu/monde/regions.json` | L2 validé. À coordonner : ces trois derniers fichiers sont modifiés dans la copie de travail actuelle. |

Estimation (calcul, pas une mesure) : L0 à L4 environ 3 jours d'agent, L5 à L7 environ 2 jours.

---

## 4. Questions au parent (fermées, option recommandée en premier)

1. **Le gué** (un calcul, 3 réponses à toucher ou les chiffres à taper) : tu le gardes comme base des maths ?
   **Oui, il était jouable (recommandé)** / Non, lui aussi est trop compliqué. Si non, cette proposition est à revoir entièrement.
2. **Référentiel** : j'ajoute des compétences de maths, pour que les maths comptent dans le journal, les étoiles et la zone parent comme la lecture ?
   **Oui (recommandé)** / Non, les maths restent à part.
3. **Aide de Gobi en maths** : comme en français, seulement quand l'enfant touche Gobi, un palier par appui ?
   **Oui, comme en français (recommandé)** / Non, aide qui vient seule après 2 puis 3 erreurs.
4. **Calcul posé** : chaque chiffre est jugé dès qu'il est tapé, sans bouton Vérifier (le nombre de cases dit alors combien de chiffres a la réponse) ?
   **Oui, chiffre par chiffre (recommandé)** / Non, un bouton Vérifier à la fin.
5. **Mots** : centaine, dizaine, unité, cent, mille, somme, différence entrent dans une liste de mots permis hors lexique CE1 ?
   **Oui, liste permise (recommandé)** / Non, on reformule sans eux.
6. **Vallée des Nombres** : une région de la carte avec un chemin de nœuds qui montent, sans page du lieu et sans choix de niveau par l'enfant ?
   **Oui (recommandé)** / Non, les nœuds de maths se mêlent aux régions de lecture.

## 5. Risques qui restent

- Ce que le parent a essayé le 18 déc. n'est consigné nulle part (question 1).
- Le pavé à 10 touches n'a jamais été validé, ni sur la tablette réelle. La tenue sans défilement des colonnes à 3 termes en paysage 700 px est un calcul.
- Deviner parmi 3 tuiles : tuiles seulement aux paliers bas, passage au pavé tôt.
- Deux ordres de remplissage (gauche à droite en ligne, unités d'abord en colonnes) : l'unique case allumée devrait suffire, à observer.
- La progression de la retenue et du cassage (Q4) est une proposition de Claude, pas une décision.
- Aucun seuil de passage de palier n'est fixé : il est à proposer au parent, pas à inventer.

## 6. Premier jet construit, 18 déc. 2026 (run `wf_9470cfd9-089`, 5 agents, 16 min)

Contrat gelé : `Docs/contrat-maths-v1.md`. Pièces livrées, compilées ensemble par l'orchestrateur
(`npm run typescript` 0, 66 tests verts, lint propre) :
- L1 logique `partage/src/moteurs/calcul/` : 17 paliers tirés par Alea, verdict case par case, aide
  sur demande avec dessin et phrase ; tests `calcul-logique-*`.
- L2 écran `client/src/moteurs/calcul/` : champ, pavé, tuiles, clavier physique, refus neutre ;
  test `calcul-ecran-rendu`. **0 défilement non mesuré** (moteur non inscrit, la garde ne peut pas
  le monter).
- L3 dessins `client/src/moteurs/calcul/dessins/` : plaques, barres, cubes, points par dix, barre
  de complément, flèche ; couleurs de la palette. **Pas encore importés par l'écran.**
- L4 contenu `contenu/brouillons/maths/` : 7 nœuds (gué ×3, pierre ×2, nombres, problème).

**Reste pour que l'enfant y joue** : inscription du 15e moteur (`CodeMoteur`, registres, schémas,
assertions « 14 », contrat § 6), filtre `mat.` dans `serveur/src/routes/tentatives.ts`, branchement
des dessins, mesure aux 7 formats, habillages vallee.*, branchement de la Vallée sur la carte (L7).
**Lexique** : cinq, six, sept, huit, combien, retenue manquent (les consignes sont « Trouve le
nombre. », « Trouve la somme. », « Écris le nombre. »). `valider-brouillons.mjs` ne lit pas
`contenu/brouillons/maths/` : son « aucun mot hors lexique » sur ces fichiers est un faux vert.

## 7. Redesign « comprendre sans lire », 23 déc. 2026 — proposition en attente de l'accord du parent

Demande du parent : « La pierre des mots pourrait partir directement sur un redesign pour les enfants
parce que la c'est vraiment impossible a comprendre. […] Donc design et artefact pour que je valide ».
Maquette jouable (artefact privé) : https://claude.ai/artifact/711zMG8ZXhRYxkwLerJK7N. Sources et
essais : `bac-a-sable/redesign-2026-12-23/`. **Aucun code du jeu n'est écrit avant son oui.**

- **Mesuré sur le jeu actuel, 800×1100** (mots et nombres affichés) : carte 102, entrée de la Vallée
  121, un calcul du gué 32. Maquette : 22, 10, 7.
- **Tient** : le gué comme base, la Vallée en région à nœuds, un seul geste, ni Vérifier ni niveau,
  verdict chiffre par chiffre, pavé près de la case, aide sur demande.
- **Changé, à valider** : plus de consigne écrite (une main montre la première réponse d'un jeu
  nouveau), plus de message d'erreur écrit (la pierre coule puis revient, Gobi lève la patte), des
  cailloux et le paysage qui se recolorie à la place de « Étape n sur N » en maths (revient sur T10),
  problèmes en histoire repoussés parce qu'ils demandent de lire.
- **Trois pistes jouables** : les pierres (conseillée), le pont (proche des « planches bout à bout »
  jugées CP, T07), la porte à code.
- **Trois questions posées** : la piste, la nouvelle carte pour tout le jeu ou non, les cailloux.

### 7 bis. Réponse du parent, 23 déc. 2026, et deuxième maquette

« La carte principale reste, mais quand on va dans la vallée en effet il faut tout refaire, tout les
exercices que tu m'a montré en calcul sont bien, et apporte de la variété c'est pour ça que je dis oui,
mais en fait la d autres exercices et ceux la sont a redesign, les enfants en entrant dans la vallée
peuvent choisir quel path faire. Tes idées sont bonne pour le calcul, c'est le reste que je veux voir.
Dans la vallée il y a plusieurs choix. »

- **Décidé** : la carte du monde ne change pas. Pierres, pont, porte à code, pierre vide et calcul posé
  sont tous gardés. L'entrée de la Vallée offre plusieurs chemins au choix, ce qui remplace le « sans
  page du lieu » de Q6 (18-12).
- **Proposé, en attente de son accord** : six chemins ouverts (rivière, marché, horloge, jardin, moulin,
  chantier), six pierres chacun, et quinze exercices redessinés : payer, deux objets, rendre la monnaie,
  quelle heure, régler l'horloge, le voyage, les graines, les pancartes, les récoltes, les charrettes, le
  partage, les parts, la scie, le quatrième clou, la balance.
- **Proposé à l'écart** : le patron du cube (CHA-02), le tableau des départs (HOR-03), les 18 « projets ».
- **Pas dessinés** : le coffre des maths, les histoires à problèmes.
- Même artefact, sources `bac-a-sable/redesign-2026-12-23/`. Prompts Gemini : `Docs/besoins-images.md` § 3.
  **Toujours aucun code du jeu avant son oui.**

### 7 ter. Les textes reviennent, dans le cadre du français, 23 déc. 2026

« Il faut quand même mettre les règles et ce qu'on doit faire, ce n'est pas totalement sans texte non
plus et ça doit être cohérent par rapport aux exercices en français aussi »

- **Décidé** : chaque exercice de maths affiche sa consigne et sa règle. Le « sans texte » du § 7 et les
  cailloux à la place de « Étape n sur N » sont abandonnés (T10 reste valable en maths).
- **Repris du français** (relevé sur l'écran réel, `captures/fr-*.png`) : retour en haut à gauche avec son
  nom, consigne jaune pâle en haut, « Étape n sur N » dessous (T10), règle du moment jaune vif près de ce
  qu'on touche (T30), bulle de Gobi et « Aide-moi ! », bonne réponse entourée de bleu (T42).
- **Gardé en plus** : l'erreur se voit dans la scène, et la bulle dit ce qui ne va pas. Premier appui sur
  l'aide : une phrase et un dessin. Deuxième appui : le bleu.
- **Dans le jeu, cela doit passer par les composants communs** `EnteteActivite`, `RepereEtape`,
  `RegleDuMoment`, `Gobi`, pas par une copie.
- **Reste à faire avant le jeu** : le lexique. `estAuLexique` refuse « heure », « monnaie », « combien »,
  « reste », « règle » et la plupart des verbes de ces phrases (`lexique.mjs`). Soit la liste s'étend au
  vocabulaire des maths, soit les phrases changent. Textes : `artefact/textes.js`.

### 7 quater. Accord du parent, 23 déc. 2026

À la question « est-ce que je construis ces six chemins dans le jeu, en ajoutant les mots des maths à la
liste CE1 ? » : « C'est mieux , il manque le bouton de retour et on est bon ». Bouton ajouté partout
(petits écrans, réussite). **La construction peut commencer**, rivière d'abord, puis marché et horloge.
Pas de publication sur la tablette sans son accord explicite. Non répondu : les cinq décors peints
(brouillons) et la mise à l'écart de CHA-02 et HOR-03, proposés avec un conseil favorable.

**Pas de main qui montre** (parent, même jour, pendant la construction) : « La petite main que tu a rajouté
n'est pas nécessaire,les enfants appuient sur les boutons ». Retirée de la maquette, jamais dans le jeu.
