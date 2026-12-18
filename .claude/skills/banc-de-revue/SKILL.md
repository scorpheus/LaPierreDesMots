---
name: banc-de-revue
description: Lancer le banc de revue du parent (revue.bat) et reporter ses retours. À utiliser quand le parent veut « tester rapidement », valider ce qui reste, voir le jeu « comme sur la tablette », vérifier Gobi et les compagnons selon la progression, ou quand bac-a-sable/revue/retours.jsonl a de nouvelles lignes.
---

# Le banc de revue

Demande du parent (18-12) : « utiliser un système où je puisse tester rapidement, faire un retour
rapide de tout ce qui reste, quoi, tout ce qui n'est pas validé ». Détail et mesures :
`Docs/plan-chantier-francais-multiagents-2026-12-18.md` § 1.6 à 1.8.

## Lancer

`revue.bat` (ou `node scripts/revue/lancer.mjs`). Options : `--sans-construire`, `--neuf` (nouvelle
base datée, si des parties jouées ont fait dériver les profils), `--tout` (montre aussi les validés),
`--sans-navigateur`, `--progression` (un élément campement, carte et coffre à trois moments), `--transverses` (les T non validés). Ports : `PIERRE_REVUE_PORT`, `PIERRE_REVUE_PORT_JEU`. Page : `http://localhost:8090/revue`. Ports 8090 (page et relais), 8091 (jeu de
production), 8092 et 8093 le temps du semis. Base : `bac-a-sable/revue/revue.db`. Le jeu de l'enfant
(8080, `donnees/pierre.db`) n'est jamais touché.

Ce qu'il montre se recalcule à chaque lancement depuis `Docs/tableau-retours.md` (tout ce qui n'est
pas « ✅ Validé ») et depuis le vrai serveur (un profil par stade de Gobi et par fin de région).
**Un élément par moteur** (le parent, 18-12 : « Faut simplifier, les reviews là, il y en a beaucoup
trop ») : ses exercices se feuillettent dedans (boutons, Ctrl+↓), un verdict, la note cite les numéros.
Gobi et les compagnons se vérifient à la machine, pas à son œil.
Mettre le tableau à jour, c'est donc mettre le banc à jour.

## Reporter les retours

`bac-a-sable/revue/retours.jsonl`, une ligne par clic : `id` (`M-tri` pour un moteur, `vue` dit l'exercice affiché ; T15 ; `P-campement`),
`verdict` (`bon`, `pas-bon`, `note`), `note`, `vue`, `formats`. La dernière ligne d'un `id` fait foi.
Les reporter dans le tableau avec le skill `retours` : `bon` → ✅ Validé ; `pas-bon` → 🔧 À corriger
avec la note citée telle quelle, datée. Un retour `M-…` se range sous les exercices que sa note cite ; sans numéro, sous l'exercice de sa `vue`. Un retour `P-…` va en point transverse.

## Vérifier sans le parent

`node bac-a-sable/revue/verifier-page.mjs [id…]` (banc lancé) relève, dans chaque cadre : écran,
nœud, stade de Gobi avant et après chargement, compagnons ralliés affichés, défilement de page.
Script d'inspection, pas un test : il attend 1,5 s. 90 éléments en 8 min.

## Pièges connus

- Sonde de progression sur base `:memory:` (port 8093) : sur la base durable, elle repartirait de
  l'état du lancement précédent et ne verrait plus la courbe (défaut vu le 18-12).
- Un cadre lit le joueur dans `localStorage['pierre.joueur']`, partagé par tous les cadres : la page
  le pose avant chaque élément. Les exercices passent `&profil=<id>` à `/debug/exercice`.
- Le banc clique à la souris et tourne sur le PC : il ne dit rien du doigt, de la vitesse de la
  tablette, ni de la PWA publiée que la tablette joue réellement.
