# État courant et file de travail

Mise à jour : 31 décembre 2026. Cette page porte uniquement l'état actif.
Le contrat de la reconstruction est [le plan de réhabilitation](plan-rehabilitation-site.md).

## Décision et demande active

**31 décembre — mots croisés et anglais (T105, T106, T110).** Contrat : [mots croisés et anglais](mots-croises-et-anglais-2026-12-31.md).

- [x] soixante grilles françaises, neuf leçons d'anglais, sauvegarde, page « Essayer » ;
- [x] trois lieux qui arrivent un par un sur la carte, avec leur petite fenêtre ;
- [x] image de la montgolfière, peinte ;
- [x] les trois images de contrôle de la carte, refaites avec l'accord du parent (« Oui vas y ») ;
- [x] vérification complète verte (15 étapes sur 15), `main` envoyé (`a7fccf3`) ;
- [x] le son des mots anglais : refusé par le parent (« Non je ne veux pas de voix dans l app »).

**1er janvier 2027 — le petit tour de Gobi (T115), pour un jeu fini.** Accord du parent : « Oui vas y ». Règle du choix :
`client/src/monde/carte/petit-tour.ts`.

- [x] sur la carte, après le sixième Éclat, un cartable : trois exercices réussis à rejouer. D'abord une ou deux étoiles, puis une
  question à revoir, puis le plus ancien ; à égalité on change de lieu, et un exercice du jour laisse passer les autres ;
- [x] la carte garde le lieu choisi, même fini (elle revenait à La Clairière) ;
- [x] rejouer dans un lieu fini ne relance plus sa fête, et explique les étoiles ;
- [x] une révision par question d'un exercice (`cleRevision`), refaite depuis le journal par la migration 023 ;
- [ ] essai par l'enfant ;
- [ ] encore ouverts, à décider : la commande écrite d'un ami, des explications en français, rejouer avec d'autres mots.

**31 décembre — le site publié allégé (« une passe d'optimisation »).** Mesuré avant et après, tablette simulée
(processeur ralenti quatre fois), sur le même poste :

| | Avant | Après |
|---|---|---|
| Poids du site | 229 Mo | 41,5 Mo |
| Script de départ (`port-local`, compressé) | 704 Ko | 71 Ko |
| Premier affichage, 20 Mbit/s | 1,05 s | 0,15 s |
| Joueurs prêts à toucher, 20 Mbit/s | 1,95 s | 1,06 s |
| Premier affichage, 5 Mbit/s | 2,75 s | 0,15 s |
| Joueurs prêts à toucher, 5 Mbit/s | 5,88 s | 2,32 s |

Le débit est réglé côté serveur (médiane de cinq essais) : celui du navigateur ne ralentit pas le Worker de la base, et faussait
les premières mesures.

- [x] 206 PNG de `contenu/assets` allégés dans `client/dist-pwa` seulement : AVIF (qualité 70) pour les images pleines, WebP pour
  les détourées, sans perte sous 100 Ko. 194 → 16 Mo ; écart minimal des 148 AVIF 35,2 dB, la pire regardée, invisible. Les originaux du dépôt, le mode PC et l'APK gardent leurs PNG ; `contenu/habillages`
  aussi, son masque est lu pixel par pixel (`scripts/images/alleger-pour-le-site.py`) ;
- [x] 298 clips de voix sortis du script de départ, et les `$commentaire` retirés des données (`client/allegement-site.ts`) ;
- [x] les images se prennent d'avance en fond, quatre par quatre, sauf en économie de données ou en réseau mobile
  (`client/src/pwa/images-d-avance.ts`) : les 474 se lisent ensuite hors connexion ;
- [x] une mise à jour recopie les fichiers inchangés de `assets/` au lieu de les redemander. Effet à partir de la deuxième
  publication : la première n'a pas encore d'empreintes à comparer ;
- [x] première passe (`76d14d4`) vérifiée : verte, après un premier passage où le serveur de test n'avait pas répondu ;
- [x] un écran d'attente dans la page elle-même (`client/index.html`), qui reste tant qu'aucun écran n'est posé (`main.tsx`) ;
- [x] sept écrans, les exercices et les règles de la Vallée arrivent après les joueurs (`ecrans-differes.ts`, `contenu-embarque.ts`,
  `@pierre/partage/base/maths`) ; le HTML annonce dès le début les scripts et la base ; l'installation hors connexion attend la base ;
- [x] un écran qui n'arrive pas (coupure) reste derrière « La Pierre s'allume… », puis la page se recharge dès que le site répond :
  Chromium garde l'échec d'un fichier tant que la page vit. La récompense voyage avec l'exercice (`partie.ts`), elle enregistre la réussite ;
- [x] non retenu : couper la feuille de style par écran. Elle ne retient plus l'affichage, et l'ordre des règles changerait ;
- [x] publié en direct le 31 décembre : version `f3e8e816fcdb1a8f` (optimisation), puis `f4e06cf1b5b22393`, source `1b5bd1b` (les 32 images, T102) ;
- [x] « à chaque fois qu'on clique sur un truc […] la pierre s'allume » (T109) : le livre, le jardin, la cuisine, le chevalet, les maths et les
  outils des parents se chargeaient au toucher, et React garde un écran d'attente au moins 300 ms. Ils sont pris d'avance (`prechargerLieux`),
  et le routeur garde l'ancien écran jusqu'au suivant. Même promenade, site construit : 5 attentes de 0,3 s avant, aucune après, de 0 à 51 ms par
  lieu (281 ms au plus, processeur 4 fois plus lent). Garde : `tests/e2e/parcours-sans-attente.spec.ts`. À essayer sur la vraie tablette ;
- [x] envoi de `main`, fait depuis (`a7fccf3`) : vérification complète de `1b66dde` rouge, quatre cas. Deux délais dépassés sur machine surchargée, rejoués verts ;
  deux de l'explorateur, qui n'attendait pas les sept écrans chargés à part, corrigé (`tests/modele/explorateur.tsx`) ;
- [x] trois captures de référence de la carte refaites avec l'accord du parent (31 déc., « Oui tu peux ») : le livre, la Cité et le marais y apparaissent ;
- [x] mots croisés en français (T105) et espace d'anglais (T106) : maquettes acceptées (« Oui fait les deux »), dans le jeu ;
- [x] livre dont l'enfant est le héros (T107) : deux histoires écrites, relues par un autre agent, corrigées, page privée à lire (`bac-a-sable/livre-heros-2026-12-31/`) ;
- [x] livre (T107) : six histoires de trois niveaux, relues par un second agent, puis par le chef de chantier à la demande du parent
  (« vérifie que c'est bon pour un enfant de 7 ans ») ; codé dans le jeu, contrat : [le livre des histoires](livre-des-histoires-2026-12-31.md) ;
- [x] page des parents (T108) : maquette validée (« Je valide, la page des parents, elle est trop bien »), codée ;
- [x] 28 images du livre peintes le 31 déc. dans Gemini, avec le compte du parent et à sa demande, puis posées (51 dessins) ;
- [x] « Boum, boum » donne le bon exemple (parent, 31 déc. : « oui il vaut mieux donner le bon exemple ») : dans la grotte, l'enfant ne touche
  plus les dessins, n'écrit plus sur les murs et ne tape plus sur les pierres. Relue par la « maîtresse de CE1 ». Une règle pour les prochaines histoires ;
- [x] révisions espacées : une boîte par question d'un exercice depuis le 1er janv. 2027 (migration 023), lues par le petit tour de Gobi.

**30 décembre (soir) — la cuisine du campement et les panneaux « C'est quoi ? » (T97, T98).** Contrat et preuves :
[la cuisine et les explications](cuisine-construction-2026-12-30.md). Publication directe demandée par le parent
(« pour tout ce qu'on a demandé […] tu peux passer en publish rapide »).
- [x] cuisine, onze pouvoirs, chevalet, tests ciblés ;
- [x] dix-huit explications de maths, dans l'exercice, la Vallée et la zone parent ;
- [x] 17 images demandées au parent (`prompts-images-gemini.md`, et la page privée) ;
- [x] publié en direct le 30 décembre : version `3dcee0d3edb8e6ed`, source `aab3d07`, site contrôlé en ligne ;
- [x] retours en séance : appui long (T99), effets des potions (T100), place des bonnes réponses en maths (T101) ;
- [x] retours en ligne : version `52c1cf2ff0c74ffe`, source `dff93b7` ;
- [x] vérification complète verte sur `dff93b7` (15 étapes, 4 904 tests), `main` envoyé sur GitHub ;
- [x] cinq amis animés avec les planches du parent, dix-sept images peintes posées à la cuisine et au campement (T55)
  ([le détail](animations-gemini-2026-12-30.md)) ;
- [x] publié en direct le 30 décembre au soir (« Mais oui publi on veut tester ») : version `39f38b2f94b7628d`, source `9913044`, site contrôlé ;
- [x] seconde publication directe du soir, avec Nénu et les huit autres images : version `c5b8a4960eeff174`, source `991f01d`, site contrôlé ;
- [x] la Pierre de la carte est fendue tant qu'il manque un Éclat (T103) ;
- [x] 32 images reçues le 31 décembre et posées (T102) : dix paysages, 81 découpes ([le tri](recensement-dessins-2026-12-30.md)) ;
- [x] l'histoire du début : « le vent gris », accord du 31 déc. (« Tu peux tout améliorer ») (T104) ;
- [x] vérification complète de `a52c4a7`, rouge : la locomotive et les wagons peints comptaient comme des images à reconnaître
  (treize cas du socle, corrigés : ce sont des fonds, comme les autres décors), un accident de serveur rejoué 56 fois vert,
  et trois captures de référence qui montrent l'ancienne Pierre entière ;
- [x] trois captures de la carte refaites avec le même accord ; seule la zone de la Pierre y change ;
- [x] publié en direct le 31 décembre : version `235970c1f07119da`, source `18b62cb` ; vérification complète verte, `main` envoyé ;
- [x] Nénu animé avec sa nouvelle planche : les six amis bougent ;
- [x] récompense : à deux étoiles avec de l'aide, la phrase ne dit plus « tout seul » ;
- [x] les huit autres images du parent, reçues le soir même : le bac du jardin et ses quatre terres, seize mots, huit dessins de
  phrases, le train. Les dessins au trait correspondants sont retirés du code (`gravures.tsx`, `Locomotive.tsx`) ;
- [ ] à décider par le parent : la commande écrite d'un ami, des explications en français.

**30 décembre — le programme de CE1 en entier (T94, T95, T96), en ligne.** Source `769c05a`, version `cf13189fed20a319`,
vérifiée sur le vrai site. Une seule plaque de consigne dans
tous les jeux, quinze chemins de maths, sept exercices de conjugaison. Détail :
[la proposition devenue construction](maths-programme-ce1-proposition-2026-12-30.md).
- [x] plaque de consigne (`101a3b0`) ;
- [x] neuf lieux et quinze chemins (`a955b3b`), base en version 18 ;
- [x] sept exercices de conjugaison, 139 exercices ;
- [x] accord du parent sur les mots ajoutés et les phrases, et sur la publication (« Mais ça me va, mais tu peux publish aussi ») ;
- [x] première vérification complète (30 déc., machine partagée avec une compilation Unreal) : 40 rouges. 19 étaient le compteur
  d'exercices écrit en dur (131, devenu 138), 3 la garde T94 qui visait un saut en phrases, 15 des délais dépassés ou
  des mesures sous charge. Tous corrigés ou rejoués verts, machine calme (56 et 26 cas), et les 138 exercices joués
  jusqu'à la récompense. Restent les 3 captures de référence du coloriage : l'étape est passée à droite de la consigne
  (T94) ; elles sont remplacées depuis, avec l'accord du parent ;
- [x] coloriage et placement : la phrase est dans la plaque du haut (« donc corrige ») ;
- [x] démarrage allégé : la Vallée est un morceau à part (`partage-vallee`, `client/vite.config.ts`), chargé avec son
  premier écran et gardé hors ligne. Poids initial : 229,4 Ko sur 250, contre 249,5 (mode LAN ; le site publié embarque la
  base locale et charge encore ce morceau au départ) ;
- [x] serveur du PC : `contenu/` se range une seule fois, au démarrage. Avant, chaque `POST /sortie` simultané relisait
  les 340 fichiers un par un : 10 à 11 s dans les traces, machine chargée. Cinq départs ensemble : 6 ms, machine calme
  (`tests/api/depot-contenu-disque.test.ts`). Le site publié n'est pas concerné, il embarque son contenu ;
- [x] vérification de `f91976d` : 4 846 tests, 341 contrôles d'affichage et 884 parcours sur 886 verts. Les deux autres,
  rejoués quatre fois, passent : une connexion refusée par Windows, et l'audit de la zone parent qui changeait de
  serveur page ouverte (corrigé). Les 3 captures du coloriage sont remplacées,
  avec l'accord du parent du 30 décembre (« Oui, finis tout jusqu'au bout ») ;
- [x] publié le 30 décembre avec l'accord du parent : version `cf13189fed20a319`, source `769c05a`, site contrôlé en
  ligne. Vérification complète verte (15 étapes, 886 parcours, 4 846 tests, 341 contrôles, 13 captures), et `main` envoyé ;
- [x] les 32 images du parent, reçues le 30 décembre : 31 dans le jeu (cinq cristaux de E23, trois décors de chemins,
  vingt mots, trois objets de E04). `joues` reste de côté : E83 écrit « tu joues », du verbe jouer ;
- [x] images publiées en direct le 30 décembre avec l'accord du parent (« Oui tu publie ») : version `dd55617cb1f14348`, source `3c21109` ;
- [ ] retours du parent après essai ;
- [x] trois décors peints (`besoins-images.md` § 6).

**24 décembre — les 55 images du parent dans le jeu, et les exercices au même style (T86).** Originaux dans
`contenu/brouillons/images-gemini/` (hors de git, une seule copie), versions du jeu fabriquées par
`scripts/images/preparer-images-gemini.py`. Décor d'exercice : image entière, et la même, floue, dans les marges
(`client/src/habillages/MargeFloue.tsx`). Campement : deux dessins, chacun avec ses places
(`client/src/monde/campement/decor.ts`) et ses zones tactiles (`zone`, `zoneDebout`). Facultatif : trois images de
plus (soleil, ballon, parapluie), prompts à la fin de [prompts-images-gemini.md](prompts-images-gemini.md).

**23 décembre (soir) — carte, histoire, campement et coffre refaits, et le français qui explique.** Maquettes
validées par le parent (T70, T80 à T85 du [tableau des retours](tableau-retours.md)). **Publié** en mode « retours en
direct » : source `fd13799`, version `ecdd5ffa55b1f24f`, puis `0fa4f5c`, version `f1cbb94650cf626e`, et `83c952e`, version `aa56ee5df3a62d2d`, le 24 décembre, vérifiées sur le vrai site, sauvegarde ancienne reprise sans perte.
Contrôlé : 3 868 tests Vitest, 423 mises en page de tablette, environ 690 parcours sur le nouveau client.
Reste à faire :
- **T88 (jeux de français refaits) et T91 (chaudron)** : en ligne depuis le 24 décembre (source `2ee4f01`, version
  `f42efbceaf1b44f4`, vérifiée sur le vrai site, ancienne sauvegarde reprise sans perte), à revoir par le parent. Contrat : [la refonte](contrat-refonte-francais-2026-12-24.md). Les 194 clips qui disaient
  d'anciennes consignes sont retirés du manifeste (fichiers gardés dans `bac-a-sable/archives-audio-2026-12-24/`).
  Dernière version en ligne : `95b8e7d8c2799e99`, le même soir (les sauts disent « le même son que dans », règle CE1).
  Puis `c347940`, version `2dd4aca32adf0a17`, le même jour : récit d'histoire qui cachait 12 px, quatre mots de saut
  coupés sur téléphone. Parcours rejoués et verts : chaudron, sauts, histoires, cordes, mots à ranger, « Trop vite ! »,
  et tous les écrans de tablette et de téléphone (`responsive-tous-ecrans`).
  Vérification complète du 24 décembre : rouge sur quatre étapes, puis corrigée en ciblé. Dans le jeu : la pêche passait
  sous le panneau de Gobi sur téléphone, les mots des sauts, des wagons et des livres suivent la taille de lecture, les
  grenouilles, le nid et les vignettes à placer font 96 px. Dans les tests : le crochet `graine` était inerte depuis
  toujours (il crée maintenant un générateur neuf), 131 exercices au lieu de 125, balayages découpés en lots.
  En ligne : `812aa5e`, version `3f7414cf76599387`, le 24 décembre, contrôlée sur le vrai site. Décision du parent le
  même soir (« je prend tes recommandations ») : lapin, hibou, renard et luciole gardent leur taille sur tablette et
  PC, les lettres à graver ne comptent pas dans les styles de texte (contrat du socle, S4 et S9). Roc agrandi.
  **Finir tous les chantiers** (« bien fini tout les chantiers, et tu peux utiliser des sous agents ») :
  - [x] règle des tailles adaptée, Roc à 96 px au moins sur tablette et PC ;
  - [x] vérification complète du 25 décembre (`2af9d82`) : 5 rouges. Trois connexions refusées par Windows
    (`ERR_NO_BUFFER_SPACE`), vertes une fois rejouées. Deux vrais, corrigés : « Départ » était un bouton éteint trop
    petit, il devient une étiquette ; l'histoire agrandie défile sur ses deux axes déclarés. En plus, trouvé en rejouant :
    syllabes bleues sur jaune à 4,32 dans E69, jaune éclairci (`#ffe8a0`, 4,59) partout où des syllabes s'y posent ;
  - [x] dessins et mots trop petits sur téléphone : tri, éclair, chemin, trace, grave, phrase, assemble ;
  - [x] inventaire du tableau : T07, T08, T13, T17 et T54 étaient faits ; volumes de la zone parent reliés (T12) et fête
    finale à revoir depuis la Pierre (T54), corrigés ; 21 demandes d'images ajoutées ;
  - [x] accord du parent du 25 décembre (« Oui tu peux changer ») : cinq phrases de E70, « chaise » et « phrase » dans E52,
    sept images de référence du test visuel remplacées par le jeu actuel ;
  - [x] E23 : cartes illustrées, accord du parent le 25 déc., dessins reçus et exercice refait le 30 déc. ;
  - [ ] point 7 de T78 (rejouer avec d'autres mots) : plus tard, après ses retours ;
  - [x] planche avant / après des références visuelles, validée par le parent ;
  - [x] publication de `2af9d82`, version `bffa9f2ff3c07515`, le 25 décembre, contrôlée sur le vrai site ;
  - [x] publication des trois corrections (`091f02d`), version `14f03072d886acf0`, contrôlée sur le vrai site ;
  - [x] le jardin entre dans l'audit de tous les écrans : il n'y avait jamais été inscrit, et le contrat de couverture ne
    tourne que lorsque tous les parcours sont verts. Trouvé aussitôt : 4 px de trop sur un téléphone de 360 px, corrigé ;
  - [x] deux tests corrigés : cadrage des paires (réponse en route à la fermeture) et preuve de vérification (son
    `git init` atteignait le vrai dépôt quand un crochet partait d'une copie de travail) ;
  - [x] vérification complète verte depuis une copie propre, `main` poussé et site publié (`af2d7ee`) ;
  - [x] T77 : la règle commune du mélange aussi dans `eclair` et `attrape` (25 déc.).
  - [x] T92 (licence, crédits) et T93 (reprendre ce qu’on a posé en maths), le 26 décembre ;
  - [x] vérification complète verte (15 étapes, 27 déc. 17 h 58), envoyé sur GitHub : T77, T92 et T93 ensemble. Site à jour.
    Trouvé en route : `attendreGeometrieStable` attendait trois images, un plateau de paires se redécoupe à la quatrième
    après une rotation (`galeries-11`, 4 échecs sur 20 ; six images : 0 sur 80). Défaut du test, pas du jeu.
    27 déc. : ouverture d'un exercice qui sautait. Animations réduites, `transition-duration: 1ms !important` sur tout
    élément retardait d'une image chaque mise en page (`transition-property` vaut `all`). Passé à 0 s. Sonde sur 264
    ouvertures, processeur ralenti quatre fois : 52 bougeaient, 4 après. Le cadre commun (`useMesureCadre`) se mesure avant la peinture.
    Trou de contrôle fermé : enchaînés sans autre écran, sept des huit exercices d'attrape s'ouvraient vides, et la garde du
    socle les jugeait verts (`key` par nœud dans `EcranNoeud`). Elle a alors trouvé des dessins de 93 px au lieu de 96, corrigés.
- T87 (phrases rangées lisibles, aide qui vise la suite) et T89 (erreur en une demi-seconde) : commités le 24 décembre.
- T86 publié à la demande du parent avant la fin des parcours (« publish quand meme et on verra les tests plus tard
  quand la machine sera libre ») : 3 886 tests Vitest verts au commit, le reste à rejouer sur machine libre :
  `parcours-place-premiere-image` (3 délais dépassés au chargement), `parcours-paires-*` (préparation de
  `parcours-paires-cadrage` réparée ; 9 échecs sur les 45 cas lancés, 2 à l'arrêt du test, 7 où l'exercice ne
  s'ouvre pas en 10 s, ceux relevés restant sur « On prépare les sacs… » ; cause supposée : la charge, à confirmer,
  car sur le vrai site l'exercice s'ouvre en 50 à 60 ms), `parcours-attrape-tient`, `parcours-chemins`,
  `parcours-tri-tactile`, `responsive-tous-ecrans` et `socle-activite` ;
- `npm run verifier` complet en fin de séance, puis l'essai du parent sur la tablette ;
- T84 : les six exercices à placer sont dans le jeu depuis le 24 décembre (« Oui ajoute »), un à la fin de chaque
  région, 132 exercices en tout. Une région déjà finie garde son Éclat et propose ce nouvel exercice ;
- `main` non poussé : références visuelles et une phrase attendent le parent, et les nouveaux écrans changent aussi
  les références de la carte et du campement.

**23 décembre — la Vallée des Nombres refaite en six chemins.** Maquette validée par le parent, puis « Et bien
go » : rivière, marché, horloge, jardin, moulin, chantier, six pierres chacun, dans le cadre des exercices de
français. Choix, suivi et limites : [construction des chemins](chemins-maths-construction-2026-12-23.md).
L'ancienne Vallée est supprimée à sa demande, réussites et trouvailles passées gardées. **Publié** le 23 décembre
(source `05df878`, version `d209bae68bc51931`), une pierre de chaque chemin jouée sur le vrai site. `main` n'est
pas poussé : le crochet exige une vérification verte, et deux étapes attendent le parent. Une pierre finie se
rejoue avec d'autres nombres (sa demande du 23 décembre).

**30 octobre (suite) — décisions du parent sur la densité, implantées.** Découper d'abord, défiler
en filet déclaré, ne jamais rogner (contrat du socle § 12 et § 12.1) : vagues en tri et paires,
plateau réduit puis filet en chemin, dispositions mesurées en chrono et place, éclair au
téléphone, « Revoir l'histoire » sorti du campement. Vérifié sur le client final : garde du
socle 98/98, parcours tri et paires 122/123, Vitest 3 168/3 168 (13 délais sous charge, verts
relancés seuls), `tsc` et lint verts. **31 oct. — disposition de `paires` corrigée** : le dernier
choix mesurait une géométrie qui changeait ensuite sans que la scène bouge (phrase repliée sur
4 lignes après coup ; image choisie sur un état transitoire de rotation) ; les cartes sont
désormais observées et le choix refait, au plus deux corrections par taille de scène. Lot 1
responsive 6/6 (3 à 5 rouges sur 6 avant), `parcours-paires-cadrage` 96/96 répété, autres
parcours paires 56/56, socle 98/98, responsive complet 46/46 — détail au § 6.3 du
[nettoyage du 30 octobre](nettoyage-socle-2026-10-30.md). **31 oct. — fusionné sur `main` et
publié** : source `e8013a2`, site `9f7175a5c385dba3` vérifié en HTTPS
(https://scorpheus.github.io/LaPierreDesMots/). Quatre passages de préparation ont été
nécessaires ; les décisions du parent (références visuelles, défilement des écrans de parcours)
et les trois corrections qu'ils ont fait apparaître sont au § 7 du même document. On travaille
désormais directement sur `main` (demande du parent).

**30 octobre — bilan et nettoyage du socle.** Détail : [nettoyage du 30 octobre](nettoyage-socle-2026-10-30.md).
Bilan : `tsc` et lint verts, 3 153 tests de logique verts ; dernière campagne complète (12 oct.)
rouge sur visuel 7/13 et défilements (décisions du parent T13/T15), E70, et un geste mort sur
l'écran « Bravo ». Corrigés : police du profil enfin transmise aux moteurs (`--lecture-famille`
à la racine) ; un seul module de fentes (`moteurs/commun/fentes.tsx`) pour phrase, tri,
assemble et chrono ; « Voir la carte » répond pendant la sauvegarde ; code mort de chemin
retiré. Garde du socle 97/98 (reste E70). **Toujours rien de commité.** Puis, avec l'accord
du parent : orphelins supprimés, mise en scène partagée déménagée dans `moteurs/commun/`,
7 exports et 4 classes CSS morts retirés. Budget de bundle tenu : 292 → 233,5 Ko gzip
(écrans du nœud et du chaudron chargés à part, préchargés au démarrage). Dette `responsive`
triée (ligne de la file ci-dessous).

**12 octobre — retours du parent sur la Clairière et les Galeries.** Tri : mots mélangés et
éparpillés, paniers en haut partout (E16, E25, T22) ; assemble : pose case par case (E19).
Détail : [tri](tri-mots-eparpilles-2026-10-12.md), [assemble](assemble-pose-par-case-2026-10-12.md),
[tableau des retours](tableau-retours.md).

**9 octobre, après-midi — socle d'activité commun en cours.** Les 14 moteurs sont migrés sur
`DispositionMoteur` ; `moteurs.css` n'est plus importé. Garde `tests/qualite/socle-activite.spec.ts`
(7 formats, règles S1–S10) : 91 cas verts sur 98. Gobi au stade réel pendant les exercices,
glisser-déposer de chrono réparé. **Rien n'est commité** : la dernière campagne complète est ROUGE
(78 échecs E2E). Une partie a été corrigée depuis (grave, tri), et le reste attend des décisions
du parent. Détail et décisions en attente : [contrat du socle](contrat-socle-activite.md) § 8–9.

**9 octobre — bilan et audit demandés par le parent.** État mesuré, durée des tests, constat
maths sur la version publiée et liste des tâches jusqu'au jeu fini : voir
[le bilan du 9 octobre](bilan-audit-2026-10-09.md). Aucun code modifié. Le parent précise
qu'il n'y a plus qu'un seul agent sur le projet : le verrou périmé `bac-a-sable/verification.lock`
(PID 33648, 27 septembre) a été retiré à sa demande, et une campagne complète de référence a été relancée.

**Publication anticipée autorisée le 27 septembre.** Le parent demande explicitement :
« on verra plus tard pour finir proprement, skip toutes les procedure, et commit push deploy
directement toi meme ». La version actuelle est donc livrée avec les décors provisoires,
les voix maths reportées et la qualification incomplète décrite ci-dessous. Les crochets de
validation sont ignorés pour ce commit et ces push uniquement ; aucune règle permanente,
référence de test ni preuve de réussite n'est modifiée. Le livrable local visé est
`e7d538bb622061bd`. Les identifiants effectifs source/Pages et le constat HTTPS sont conservés
dans `bac-a-sable/publication-gh-pages-etat.json`. Les travaux de finition restent à reprendre.

**Clôture du 27 septembre, à la demande du parent.** Travail suspendu pour aujourd'hui.
La campagne `npm run verifier` et le serveur d'aperçu PWA ont été arrêtés ; aucun processus
Node de ce chantier ne reste actif. Aucun commit, push ni déploiement effectué.
Le livrable local `client/dist-pwa/` reste disponible, version `e7d538bb622061bd`.

**Point de reprise :** la campagne interrompue a passé ancrages, ressources, cohérence,
lint, TypeScript, contenu et construction test. La logique rend **3 064 succès / 3 071** :
les sept échecs concernent deux inventaires de tests restés au schéma v13 :

1. `tests/api/fuzz-api.test.ts` : ajouter le descripteur de `PUT /api/mathematiques/niveaux`.
2. `tests/api/parent-reinitialisation.test.ts` : semer `preferences_niveaux_maths` et
   mettre à jour les comptes exacts (complète 27, progression 25, maths 9).
3. Exécuter ces familles, puis reprendre la qualification complète après gel des corrections.
   Aucun patch de ces inventaires n'a été appliqué avant l'arrêt. L'E2E de la campagne globale
   a été interrompu ; son état « non exécuté » n'est pas un verdict sur les parcours.
4. Obtenir les visas déjà demandés pour les cinq décors peints et les trois références de carte,
   puis intégrer uniquement les éléments approuvés et vérifier leur composition réelle.

Journal interrompu : `bac-a-sable/vallee-campagne-finale-27.log` ; détails des sept cas dans
`tests/rapports/test.json`. `tests/rapports/RAPPORT.md` est intermédiaire, pas une recette finale.
Les preuves ciblées et les deux recettes PWA réussies ci-dessous restent conservées.
Les voix restent explicitement reportées ; l'observation de l'enfant et la publication restent
à faire après les validations correspondantes. Ne pas relancer automatiquement pendant cette pause.

**26 septembre — mise à jour PWA depuis la tablette.** Implantation autorisée : recherche au
démarrage/retour, téléchargement en fond, notification hors exercice avec report, boutons et
version locale dans l'espace parent. Activation explicite après confirmation des activités,
sans purge de la progression, refus si un autre onglet du jeu est ouvert. Contrat dans
[le contrat PWA](contrat-pwa-github-pages.md#mise-à-jour-sur-un-appareil-déjà-utilisé).
Code et qualification ciblée terminés : 82 cas, cycle Chromium et recette SQLite réelle verts.
Build local `abe8d7c665d1c051` ; une vraie réussite conserve exactement son profil, son journal,
ses acquis et ses récompenses après le tap de mise à jour. Formats tablette/téléphone vérifiés.
Campagne intégrée à conduire après gel de la Vallée des Nombres ; aucune campagne complète
concurrente. Aucun commit ni déploiement demandé. Ce lot conserve intégralement le chantier
Vallée des Nombres et ses changements préexistants.

**26 septembre — La Vallée des Nombres.** Le parent confirme la zone inutilisée au nord de
la Pierre centrale et valide une aventure de maths accessible dès le début et à tout moment :
six lieux, Gobi et compagnons acquis, projets qui transforment durablement la vallée, exercices
générés hors ligne, difficulté choisie et activités libres renouvelables. Il demande les specs
détaillées et la planification, avec innovation de gameplay et sous-agents choisis selon le
risque et le coût. Dossier rédigé : [spécifications](specifications-vallee-des-nombres.md),
[catalogue de 18 familles et 18 projets](catalogue-jeux-mathematiques.md),
[plan M0–M10](plan-vallee-des-nombres.md). La cible ajoute trois niveaux par famille et une fête.
Réalisation autorisée après remise du plan : les six lieux et les 18 familles sont raccordés,
avec migrations 013/014, services local/HTTP, reprise durable de lecture et accès nord/campement.
Les 18 projets et la fête sont implantés. Les variantes avancées des Ponts font mesurer
deux morceaux liés, puis retirer un module abîmé et réparer un pont existant.
Points structurants identifiés : journaux séparés par domaine, vraie reprise durable des
14 moteurs de lecture désormais conservés, audio variable préproduit, migrations/imports et portées
de remise à zéro explicites. Les preuves et responsabilités sont définies dans le plan.
Le prototype conservé dans `bac-a-sable/vallee-prototype-non-integre-2026-09-26/` a servi de
point de départ après autorisation et revue. Les changements du jeu sont maintenant actifs.
Les preuves ciblées couvrent les journaux séparés, le reset par domaine, les générations,
l'idempotence, les 14 moteurs de lecture et la reprise. Le tour SQL accomplit 54 couples
famille/niveau ; le parcours navigateur du 27 septembre accomplit les 57 étapes des 18 projets
puis de la fête, par les gestes visibles et l'aide de Gobi, sans crédit de lecture ni cadeau en
double. La première traversée passe sur téléphone et grand écran ; les 18 ateliers libres
passent sur quatre formats. Les préférences de niveau persistent par famille et montrent un
exemple ; changer pendant un projet conserve ce projet et ouvre un jeu libre. Les horaires,
les fractions bande/disque et le choix de variantes limitent les répétitions. Suivi parent,
conseil facultatif et export JSON sont intégrés.
La recette PWA `execution-93387c6f` passe sur le livrable local `e7d538bb622061bd` : fermeture,
reprise hors ligne, transfert par l'interface parent vers un second navigateur et égalité des
onze tables concernées. Trois réussites maths, un cadeau, préférence Explorer conservée,
zéro tentative de lecture ajoutée ; une reprise de lecture conservée. Les navigateurs de recette
et leurs anciennes données sont préservés ; un ancien livrable refuse correctement une base v14.
La recette de mise à jour `execution-PEEOIb` passe aussi sur ce build : une réussite lecture
et un projet maths interrompu restent exactement conservés avant/après activation du worker,
puis un geste supplémentaire est enregistré sur la même instance hors ligne. Même schéma SQL
dans ce scénario ; les migrations sont couvertes séparément par les tests de contrats.
La première campagne intégrée rendait 10/15, code 1. Les défauts de navigation, cibles, coffre,
et retour carte pendant la sauvegarde sont corrigés et passent les familles ciblées. Les trois
écarts de références visuelles correspondent aux nouvelles entrées de carte ; visa demandé,
références protégées inchangées. La prochaine campagne complète doit qualifier ces corrections.
La campagne intégrée fait foi dans `tests/rapports/RAPPORT.md` : lire sa date et son verdict,
sans substituer ces résultats ciblés à la qualification complète.
Le décor des rives, généré par l'outil intégré de Codex, est validé par le parent et intégré
dans `contenu/assets/mathematiques/`, avec sa provenance dans le verrou des assets.
Le parent refuse les voix proposées : trop de silence entre les fragments, phrases peu fluides.
Il demande explicitement de terminer le reste du jeu et de reprendre les voix plus tard.
Les voix restent en brouillon, sans promotion ni activation. Travail reporté : reconstruire des
phrases fluides (silences et raccords), écouter les assemblages réels, puis obtenir un nouveau visa.
La qualification ne se réduit pas aux tests de logique. Aucun commit ni déploiement.
Référentiel, assets et sauvegardes familiales préservés. Les validations de contenu et du livrable
public restent à obtenir sur des résultats concrets. Les demandes antérieures restent présentes.
Les cinq remplaçants peints des décors SVG hors Ponts sont générés et présentés, en attente
de visa avant intégration. Ils restent dans `contenu/brouillons/mathematiques/images/` ; leur
intégration préparée dans `bac-a-sable/vallee-decors-proposition/` devra être recapturée en jeu.
L'observation de l'enfant reste distincte des parcours automatisés. Le dossier éditorial reproductible est préparé dans
`contenu/brouillons/mathematiques/inventaire-v1/` (54 secours, textes, transformations et gains).
Inventaire et contrôle lexical régénérés le 27 septembre : 766 textes, aucune des formulations
abstraites signalées encore présente ; 516 mots restent hors du lexique source, à relire sans
élargissement silencieux du référentiel. Le rapport n'est pas un visa pédagogique.

**22 septembre — protocole de livraison économique.** Chantier suivant explicitement demandé :
réutiliser une campagne complète si ses entrées et ses rapports sont inchangés, au lieu de la
répéter au commit, à la préparation et au push. Les fichiers sources, tests, ressources locales,
dépendances installées et navigateurs participent à la preuve. Aucune garde désactivée ; campagne
forcée toujours accessible par `npm run verifier`. Fichiers : scripts de vérification/publication,
crochets Git et procédure PWA ; aucun changement de jeu, de données ni de références visuelles.
Qualification : tests des invalidations, campagne intégrée puis mesure du chemin de réutilisation.
Résultat de la campagne dans `tests/rapports/RAPPORT.md` ; détails dans la réalisation.

**22 septembre — nettoyage et qualification du dépôt.** Le parent demande de diagnostiquer
les tests rouges, corriger les bugs et les attentes périmées, puis vérifier l'ensemble.
Les corrections couvrent navigation, stabilité des consignes, géométrie tactile et budget
du premier chargement. Bilan consolidé : **15 étapes vertes sur 15** ; 2 807 tests de logique,
921 parcours, 321 contrôles de qualité et 13 tests visuels passent. Le parent a validé toutes
les vues présentées ; leurs références sont intégrées. La recette PWA locale passe. Détails et preuves dans la section du 22 septembre de
[la réalisation](realisation-rehabilitation-site.md). Livraison terminée : source `996a78f`, `gh-pages` `abd745a`, version `66e0bee4f2f07a39`, Action Pages `35709558384` réussie et recette HTTPS verte.

Le parent demande une reconstruction cohérente de la présentation et une méthode économique,
avec un design présentable sur PC, tablette et téléphone. Il refuse la poursuite d'une boucle
illimitée « tests de progression/cadrage, correctif local, nouvelle campagne ».

Direction approuvée : conserver assets, voix, contenus, journal, sauvegardes et services ;
reconstruire les compositions des écrans sur des services et composants partagés, puis retirer
les anciens styles. Carte, campement et activités gardent leur gameplay et leurs présentations.
Le parent approuve aussi la répartition des modèles et les contextes courts. Le questionnaire
de cadrage est clos ; il veut découvrir l'ensemble reconstruit et propre avant de tester puis
de le montrer à son enfant et à sa femme. Aucun délai imposé, aucun visa de prototype attendu.
Décisions reçues : campement vivant à l'entrée, reprise accessible directement ; carte
interactive où toucher un lieu montre le trajet puis ouvre sa scène ; décors immersifs et
carte au trésor sur parchemin ; vue de région avec lieux/chemin ; activités composées selon leur
mécanique ; prochaine étape conseillée et lieux acquis revisitables ; portrait et paysage
également utilisables ; appareil habituel avec sauvegarde transférable, sans nouvelle synchronisation.
Réponses 1A–5A et attente de livraison enregistrées dans le plan § 10. Les questions éventuelles
doivent rester visibles directement dans le chat, sans demander une relecture du document.
R1–R2 servent aux contrôles internes ; première présentation familiale prévue à R4, complète.
Aucun effacement autorisé. Le parent a demandé de démarrer et d'aller jusqu'au bout ; seuls
l'orchestrateur et ses sous-agents travaillent désormais sur ce dossier.
L'implantation est en cours sur `codex/rehabilitation-interface` ; contrat d'exécution et preuves
dans [la réalisation](realisation-rehabilitation-site.md).

**Livraison anticipée demandée le 14 septembre vers 16 h 10.** Campagne complète interrompue
à la demande du parent ; PWA locale `77456385be2f7f38` construite, serveur 4196 disponible.
Les 2 806 tests de logique/composants/API passent. Qualification finale incomplète et défaut
grand écran des six coloriages encore ouvert. Sources non commitées, aucune publication.
Le détail de reprise immédiate est à la fin du document de réalisation.

**Publication ensuite autorisée et réalisée par Luna.** Version `77456385be2f7f38` en ligne,
source `0477867`, `gh-pages` `74dc513f`, action Pages `34854401493` réussie ; version HTTPS et
297 visuels vérifiés. Cette publication anticipée ne clôt pas les limites de qualification ci-dessus.

## File active

| Lot | État | Prochain résultat |
|---|---|---|
| Vallée des Nombres | Refaite en six chemins le 23 décembre, première version (ateliers, projets) supprimée | Essai du parent sur le site, puis ses retours. Décision : nombres au hasard ou fixes. |
| R0 — référence conservée | Référence vérifiée, intégration Git à clore | 16 fichiers locaux copiés avec SHA-256, diff binaire et HEAD conservés ; assets et données en place. |
| R1 — référence visuelle interne | Revue navigateur effectuée, intégration finale | Campement, monde, région, activité et récompense revus ; 12 formats d'en-têtes passent. |
| R2 — tranche complète | Parcours téléphone et tablette réussis | Vraie réussite, rechargement du même profil, revisite sans crédit supplémentaire et abandon vérifiés. |
| R3 — migration | Écrans migrés, gel fonctionnel | Feuilles spécialisées, 14 moteurs et 25 cas de repères coloriage validés ; file durable et reset intégrés. |
| R4 — livraison et présentation | Après migration complète et contrôles | Version entière prête aux essais du parent et de sa famille ; livrable identifié, recette finale, visa parent et publication explicitement autorisée. |
| Protocole de livraison | Réutilisation implantée, qualification dans le rapport courant | Une seule campagne par contenu ; mesure des gardes de réutilisation et conservation des contrôles distants. |
| Nettoyage du 22 septembre | Clos localement : 15/15 étapes vertes, recette PWA et visa parent obtenus | Références approuvées intégrées et 13 comparaisons visuelles réussies. Publication réalisée et vérifiée en HTTPS. |
| Nettoyage du socle (30 oct.) | Fait, vérifié ciblé ; pas de campagne complète (machine à ménager) | Campagne `npm run verifier` dans une fenêtre où la machine est libre. |
| Dette `responsive` (constat du 12 oct.) | 11 rouges reproductibles, antérieurs aux changements du 12 oct. (mesuré : rouges aussi avec le code tri d’avant) | Le projet Playwright `responsive` n’entre ni dans `npm run verifier` ni dans `verifier:complet` ; seul `verifier:rapide` le lance. Rouges : composition après rotation (tri cite-08, chemin cite-07, paires cite-02, chrono cite-06), lot 1 tablette portrait, en-tête du campement trop haut sur petit téléphone (179 px pour 125), chrono tablette, photos tablette (place, récit, tri en grande police). À trier avec le parent avant d’y toucher. **30 oct.**, relancé seul : histoire et phrase passent (délais de charge) ; en-tête du campement mesuré, 5 cibles de 64 px ne tiennent pas en 299 px, déplacer ou retirer « revoir l’histoire » est au parent ; chrono « ≥ 480 px » heurte S1 ; chrono cite-06 en paysage mesuré : 3 légendes de 5 lignes (465 px) dans 284 px, même question de densité que E70 ; détail dans [nettoyage du 30 octobre](nettoyage-socle-2026-10-30.md) § 5. |

Les anciens sujets ne sont pas effacés : F1 progression rejoint R2/R3 ; F2 cadrage et calques
rejoint R1/R3 ; F3 accueil/carte/campement rejoint R1/R3 ; F4 informations parent et version
rejoint R3 ; F5 livraison rejoint R4. F0 est la base locale validée décrite ci-dessous.

## Base et coordination

- Référence Git actuelle : `996a78f`, poussée sur `codex/rehabilitation-interface`. Le nettoyage
  du 22 septembre est publié ; le protocole de livraison garde son périmètre propre. La demande
  de mode maths du 26 septembre s'ajoute à la file, avec son plan distinct.
- La tâche « Résoudre les problèmes de campagne » a clos F0 et rendu le jeton de tests le
  14 septembre à 13 h 58. Elle n'engage aucun lot suivant. Le nettoyage du 22 septembre est
  conduit par la tâche courante, avec une seule campagne à la fois.
- À la demande du parent, « Analyser transcript et agents code »
  (`01a090c2-67cb-7f71-a72f-ddef5b5c430a`) a clos son aide documentaire : skill mutation
  recentré (30 609 → 4 560 octets), description de génération clarifiée ; rapport et diff relus.
  AGENTS n'a pas été regrossi, aucun guide supplémentaire créé. Skill PWA/code intacts.
  La conduite produit reste ici ; aucune nouvelle sollicitation de l'ancienne tâche de campagne.
- F0 : campagne unique `npm run verifier`, rapport `2026-09-14T11:58:05.302Z`, code 0,
  15/15 étapes vertes, 962,5 secondes. Les étapes navigateur représentent environ 90 % du temps.
  Détails et preuves : [audit PWA](audit-fiabilite-pwa-2026-09-14.md).
- Corrections PWA de la livraison précédente : caches versionnés, reprises et expiration d'installation,
  nettoyage atomique, empreinte stable sensible au worker, contrôle du bon point de montage.
  Le nettoyage du 22 septembre est publié. La version active sur l'appareil familial n'est
  pas requalifiée ici ; aucune sauvegarde familiale n'a été modifiée.
- Le parent a validé les vues de carte et de récompense, puis les trois vues école/coloriage
  après comparaison à la même échelle, le 22 septembre. Les sept références approuvées
  sont intégrées ; les 13 tests visuels passent. La campagne F0 reste une preuve historique.

## Contraintes et décisions ouvertes

- Conserver les acquis sans crédit artificiel. La cadence reste cinq inédits par forme ;
  la proposition trois/cinq est un arbitrage pédagogique distinct, pas une réparation implicite.
- Fermeture avant accusé : file durable conservée au dernier geste, reprise idempotente et
  génération de profil au reset intégrées. Le changement d'appareil/origine ne synchronise pas les données.
- Les défauts reproduits de cadrage, orientation, superposition et stabilité de consigne sont
  corrigés et leurs parcours passent. La qualité a été rejouée entièrement après une erreur
  `ERR_NO_BUFFER_SPACE` de Chromium ; aucun test ou seuil n'a été assoupli.
- Lexique CE1 incomplet, atlas de compagnons, nouveaux textes et variantes artistiques non
  approuvés : leur statut reste inchangé. Ils ne sont pas promus par la reconstruction.
- La récompense montre le stade courant de Gobi. Une future tranche artistique devra décliner
  sa pose joyeuse pour les dix stades et la faire valider ; l'asset de joie unique n'est plus
  employé comme substitut d'un stade et aucune nouvelle image n'est produite dans ce correctif.
- Site web de référence ; LAN et APK conservés sans nouveaux portages pendant la réhabilitation.
- La direction visuelle est choisie ; le visa esthétique sur le résultat intervient à la fin.
  Les agents portent les contrôles intermédiaires, la qualité mécanique et la détection des
  défauts de composition ordinaires. Les règles pédagogiques restent inchangées.
- Le protocole de livraison demandé le 22 septembre porte sur son coût ; les ajouts au jeu du
  26 septembre appartiennent au chantier distinct Vallée des Nombres.

## Historique à consulter seulement au besoin

Le suivi antérieur intégral, avec toutes ses demandes et preuves, est conservé dans
[l'archive du suivi](archives/suivi-avant-rehabilitation-2026-09-14.md). Ses liens relatifs
conservent leur écriture d'origine ; ils se lisaient depuis `Docs/`.
La [comparaison avec Raboliots](comparaison-hoop-effort-finition-2026-09-14.md) explique le
constat initial. L'[audit de progression](audit-qa-progression-2026-09-06.md) et les bilans
régionaux restent des preuves datées, pas une seconde file active.
