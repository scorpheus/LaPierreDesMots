---
name: dessiner-campement
description: Publier ou animer le campement illustré sans désaligner ses zones tactiles, ses calques raster ni ses réactions DOM. À utiliser pour toute modification de la composition du campement.
---

# Dessiner le campement

Le campement a deux dessins peints par le parent (24 décembre 2026) : `campement-couche.webp`, repère
1586 × 992, dès que l'écran est au moins aussi large que haut, et `campement-debout.webp`, repère
1000 × 1600, sinon. Les originaux sont dans `contenu/brouillons/images-gemini/`, et
`scripts/images/preparer-images-gemini.py` en fait les versions du jeu. Les anciens dessins (V6, blockout
SVG) sont dans `production/archives/`. Les noms, les amis et les objets rapportés sont placés dans
`client/src/monde/campement/decor.ts`, avec une place par format.

Les objets peints restent dans l’image. L’interactivité vient de boutons HTML transparents décrits
par `contenu/monde/campement.json`; la vie ambiante vient de calques raster/DOM indépendants. Ne
jamais tenter de convertir à nouveau toute la scène en SVG pour la rendre interactive.

## Procédure

1. Pour déplacer une prise, mesurer la boîte de l’objet dans chaque dessin et modifier `zone` (couché) et
   `zoneDebout` (debout, absente si l'objet n'y est pas peint) dans `contenu/monde/campement.json`.
2. Pour changer le décor, faire valider le brouillon par le parent, remplacer l'original puis relancer
   `scripts/images/preparer-images-gemini.py` avec le nom de l'image.
3. Pour ajouter un sprite, produire une ligne ou une grille sur fond uni, puis passer par le
   pipeline déterministe de `scripts/sprites/` : extraction, alpha, normalisation, contact sheet et
   rapport QA. Le générateur ne décide jamais de la géométrie finale de la planche. Avant toute
   intégration, vérifier que l'objet immobile a été retiré du fond : un sprite superposé à sa copie
   peinte, même techniquement valide, est refusé.
4. Exécuter les gardes ciblés :

   ```text
   npm run test -- --run tests/unitaires/campement-composition-v6.test.ts tests/composants/EcranCampement.test.tsx
   npm run test:contenu
   ```

5. Construire le client de test et lancer `parcours-campement` : il touche les objets sur la tablette
   debout puis couchée, 25 au moins doivent répondre.
6. Toucher au moins un objet décoratif et les dessins de la carte, du coffre et du chaudron.

## Invariants fragiles

- Le `viewBox` JSON est le repère couché ; les images ont le même rapport, en plus fin.
- Chaque zone reste entièrement comprise dans l’image et recouvre un objet reconnaissable.
- Les sprites de production ont huit cellules régulières, un fond transparent et un rapport QA;
  ne jamais servir directement une planche brute issue du générateur.
- Aucun objet animé ne double un objet encore peint dans le fond et aucun `mix-blend-mode` ou
  réglage d'opacité ne sert à masquer ce défaut de séparation.
- Les calques sont décoratifs (`aria-hidden`, `pointer-events: none`) et disparaissent quand les
  animations sont désactivées.
- Les zones tactiles mesurent au moins 64 px au rendu tablette.
- Les 30 interactions gratuites, les 10 animations uniques et les 6 répliques ne diminuent pas.
- Les références visuelles ne se mettent jamais à jour sans validation du parent.
