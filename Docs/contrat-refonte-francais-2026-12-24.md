# Contrat : les dix jeux de français dans le vrai jeu (T88)

24 décembre 2026. Accord du parent : « je prends les exercices que tu as fait et aussi du coup le petit tutut quand on a faux. C'est très bien. »

## But
Le français doit plaire autant que les maths. Ses mots : « quitte à refaire de 0 l'exercice, on a le contenu, mais tu peux carrément l'améliorer, et vérifier les phrases des consignes et du reste » ; « il y a même des décors qui étaient prévus à mettre des choses dedans qui pour l'instant nous servent que de décor qui se colore » ; « les enfants ils veulent pas attendre, ils veulent recommencer » ; « à faire en sorte que ça marche aussi sur tablette avec les doigts, et aussi avec la souris ».

## Ce qui fait foi
- La maquette acceptée, jeu par jeu : `bac-a-sable/francais-2026-12-24/artefact/` (`jeu.js` = la mécanique, `jeu.css` = l'allure, `textes.js` = `JEUX_DITS`, `DECORS` le rôle de chaque décor, `PHRASES` les consignes réécrites). Ne pas réinventer un autre jeu.
- Le détail des décisions : `Docs/francais-refonte-proposition-2026-12-24.md`.
- Les règles du dépôt : `AGENTS.md`, « Contrats à préserver ».

## La règle commune
**Le décor porte le jeu.** Ce que l'enfant touche ou pose est SUR l'illustration, à la place que le dessin prévoit (socle, dalle, case, feuille), et une réussite change quelque chose dans la scène. Un exercice qui a un autre décor que la maquette reçoit le même jeu, avec ses propres places.
- Calque commun : `client/src/scene-jeu/LieuDuJeu.tsx` (`LieuDuJeu`, `Place` en pour cent de l'illustration 3:2, `secousse`), classes `lieu-nait`, `lieu-hop`, `lieu-miam`. Il se pose par-dessus `SceneDecor` en `ajustement="contenir"`. Ne pas le modifier sans le dire au rapport.
- Les places d'un décor sont des DONNÉES : `client/src/moteurs/<moteur>/lieux.ts`, une entrée par habillage et une entrée de repli. Regarder chaque illustration (`contenu/assets/decors/exercices/*.png`, vignette de 600 px) avant d'écrire ses places. Aucune condition par exercice dans le code.
- Images : seulement celles du dépôt (`contenu/assets/decoupes`, `compagnons`, `gobi/stades`, `vignettes`, `objets`). Il manque une image : dessin simple en CSS ou SVG, et le dire au rapport. Aucune image générée, aucune dépendance.

## Ne pas casser
- Règles pures, journal, reprise, acquis : `partage/src/moteurs/<moteur>` garde ses actions, ses refus, ses résumés. Une règle de jeu qui doit changer se signale au rapport avant tout.
- Tous les `data-*` lus par `tests/e2e/gestes-dom.ts`, `tests/e2e/audit-interactions.ts` et les tests du moteur. Toutes les réponses d'une étape restent atteignables à l'écran.
- Toucher suffit toujours ; tirer est un plus. Doigt, souris et clavier. Une prise fait 64 px au moins.
- Une erreur : `DUREE_ERREUR_MS` (0,5 s, `client/src/moteurs/commun/refus-nouveau.ts`), le lieu secoue, l'enfant rejoue tout de suite, et la phrase de Gobi reste écrite. Jamais d'écran d'échec, de vie, de chronomètre.
- Une animation de réussite ne bloque jamais le doigt plus d'une seconde, et rien ne bouge dans un texte que l'enfant est en train de lire. `animationsDesactivees` montre directement l'état final.
- La fin se regarde : après le geste qui termine, l'écran du jeu reste 1,1 s avant la récompense (`client/src/etat/finale.ts`, commun, ne rien y changer). Un moteur qui a plus à montrer pose `data-finale="en-cours"` sur un de ses éléments tant que ça joue, puis `"vue"`. Un toucher passe à la suite. Avec `animationsDesactivees`, la récompense vient tout de suite.
- Le titre du bandeau vient de `client/src/scene-jeu/titre-du-lieu.ts` (à l'orchestrateur : proposer au rapport, ne pas y écrire).
- Texte à lire : Andika, réglages de lecture du profil, sur parchemin. La couleur des syllabes reste (`TexteColore`).
- `Alea` et `Horloge` seulement. Aucun `waitForTimeout` dans un test, aucun test sauté, aucune assertion relâchée. Un test qui décrit l'ANCIEN dessin se réécrit pour exiger le nouveau, au moins aussi fort, et se liste au rapport.
- Formats : 1100×700, 800×1100, 1280×800, 412×860 et 860×412. Rien de coupé, rien de recouvert ; les deux tablettes sans défilement.
- Pas de voix, pas d'aide automatique, pas de petite main, jamais la solution avant l'essai.
- L'ancien code du moteur devenu inutile se supprime (fichiers et règles CSS du moteur seulement).

## Consignes
L'agent du moteur réécrit aussi les phrases de SES exercices (`contenu/exercices/**`, ceux dont `jeu.moteur` est le sien) d'après `PHRASES` : une phrase courte, un seul verbe, ce qu'on fait puis pourquoi, du début CE1 (Clairière, Galeries) au début CE2 (Volcan, Cité). Interdits : « aussi », « autre », « derniers » pour parler de l'étape d'avant, « gauche » et « droite », « les éléments demandés », une phrase dont la réponse ne peut pas se savoir. Les mots à lire, les réponses, les identifiants et l'ordre ne changent pas. `npm run test:contenu` doit rester vert.

## Fichiers
Un écrivain par fichier. Un agent écrit dans `client/src/moteurs/<moteur>/`, dans `partage/src/moteurs/<moteur>/` (explications seulement), dans les exercices de son moteur et dans les tests propres à son moteur. Dans un test partagé, il ne touche que les lignes de son moteur, par petites éditions. `CLAUDE.md` n'est à personne ici.
L'agent ne commite pas, ne publie pas, ne construit pas, ne lance ni `npm run verifier` ni Playwright.

## Le banc
Serveur sur une base jetable et client en développement : `http://127.0.0.1:5183/debug/exercice?noeud=<id>`. Il est démarré, ne pas l'arrêter. Photographier :
`PLAYWRIGHT_BROWSERS_PATH=$PWD/outils/navigateurs node bac-a-sable/francais-2026-12-24/banc/vue.mjs <nom> <noeuds,…> <formats,…> "<sélecteur;sélecteur;…>"` (une image par geste, dans `banc/vues/`). Vérifications : `npx vitest run <fichiers>`, `npx eslint <fichiers>`, `npx tsc -p client/tsconfig.json --noEmit`. Autres scripts jetables : `bac-a-sable/francais-2026-12-24/<moteur>/`.

## Preuve de sortie
Chaque exercice du moteur ouvert sur le banc et joué jusqu'au bout au moins une fois avec une erreur, sans erreur de script ; les cinq formats vus sur un exercice par décor ; tests du moteur, `test:contenu`, eslint et tsc verts. Rapport court : fichiers, tests réécrits et pourquoi, ce qui n'a pas été vu, ce que tu ferais autrement.
