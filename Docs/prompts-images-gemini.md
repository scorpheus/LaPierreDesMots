# Images à faire dans Gemini : tous les prompts

Le parent, le 23 décembre 2026 : « Je ferais les images avec Gemini un autre jour, il faut bien garder tout les
prompt et les noms des images ». Ce fichier les garde. La même liste se copie et se coche sur une page privée :
https://claude.ai/artifact/JbyCrAyQqK14CXxdMWyHTd.

**24 décembre 2026 : les 55 images sont reçues et dans le jeu.** Originaux dans
`contenu/brouillons/images-gemini/` (hors de git), versions du jeu fabriquées par
`scripts/images/preparer-images-gemini.py`, qu'on relance avec le nom d'une image pour la remplacer. La
Pierre avait huit creux pour six Éclats : le script en efface deux.

- Une image reçue se range dans `contenu/brouillons/images-gemini/<nom>.jpeg`, avec le nom exact donné ici.
- Aucune ne bloque : le jeu marche sans elles.
- Images à joindre quand c’est indiqué : la carte actuelle (`carte-six-regions.png`) et le campement d'avant
  (`campement-v6.png`), tous deux dans `production/archives/`.
- Jardin : une planche de trois âges se coupe en trois images, `-1`, `-2` et `-3`, à inscrire dans
  `client/src/jardin/images.ts`. Les huit plantes se remplacent ensemble.

**30 décembre 2026 : les 32 dernières images sont reçues.** 31 sont dans le jeu : cinq cristaux (E23), trois décors de
chemins, vingt mots, trois objets de E04. `joues` n'est pas utilisée : le dessin montre un visage, et E83 écrit « tu joues »,
du verbe jouer. Le prompt était mal choisi. 
**30 décembre 2026, plus tard : 17 images pour la cuisine du campement** (à la fin de ce fichier et en haut de la page).
La cuisine marche sans elles, avec des dessins du code. Images à joindre : `contenu/assets/campement/campement-couche.webp`,
`campement-debout.webp`, et les portraits de `contenu/assets/compagnons/`.

## Liste des noms

- [x] `monde-couleurs` : Le monde en couleurs
- [x] `pierre-brisee` : La Pierre brisée
- [x] `trois-mots` : Le pays des trois mots
- [x] `campement-couche` : Le campement, tablette couchée
- [x] `campement-debout` : Le campement, tablette debout
- [x] `coffre-dedans` : Le dedans du coffre
- [x] `jardin-campement` : Le décor
- [x] `jardin-radis` : Radis : trois âges
- [x] `jardin-tulipe` : Tulipe : trois âges
- [x] `jardin-carotte` : Carotte : trois âges
- [x] `jardin-marguerite` : Marguerite : trois âges
- [x] `jardin-salade` : Salade : trois âges
- [x] `jardin-tournesol` : Tournesol : trois âges
- [x] `jardin-tomate` : Tomate : trois âges
- [x] `jardin-citrouille` : Citrouille : trois âges
- [x] `objet-radis` : Radis : récolte
- [x] `objet-tulipe` : Tulipe : récolte
- [x] `objet-carotte` : Carotte : récolte
- [x] `objet-marguerite` : Marguerite : récolte
- [x] `objet-salade` : Salade : récolte
- [x] `objet-tournesol` : Tournesol : récolte
- [x] `objet-tomate` : Tomate : récolte
- [x] `objet-citrouille` : Citrouille : récolte
- [x] `jardin-outil-becher` : La bêche
- [x] `jardin-outil-planter` : Le sachet de graines
- [x] `jardin-outil-arroser` : L’arrosoir
- [x] `jardin-outil-recolter` : Le panier
- [x] `bouton-campement` : Le campement
- [x] `bouton-histoire` : L’histoire
- [x] `bouton-joueurs` : Changer de joueur
- [x] `bouton-clairiere` : La Clairière
- [x] `bouton-galeries` : Les Galeries
- [x] `bouton-marais` : Le Marais Jumeau
- [x] `bouton-foret` : La Forêt Muette
- [x] `bouton-volcan` : Le Volcan
- [x] `bouton-cite` : La Cité des Histoires
- [x] `bouton-vallee` : La Vallée des Nombres
- [x] `sceau-bientot` : Bientôt, région fermée
- [x] `luciole-jaune` : La luciole jaune
- [x] `cadeau` : Le cadeau
- [x] `abeille-fleur-rouge` : L’abeille sur la fleur rouge
- [x] `chat-gris-table` : Le chat gris sous la table
- [x] `gateau-fete` : Le gâteau de fête
- [x] `canard` : Le canard
- [x] `poisson-orange` : Le poisson orange
- [x] `orage` : L’orage
- [x] `enfant-ballon-rouge` : L’enfant au ballon rouge
- [x] `oncle-manteau` : L’oncle en manteau
- [x] `nid-feuilles` : Le nid de feuilles
- [x] `ours-hiver` : Les ours en hiver
- [x] `arbres-automne` : Les arbres d’automne
- [x] `noix-champignons` : Les noix et les champignons
- [x] `voiture-jaune-gare` : La voiture jaune et la gare
- [x] `cle-rouge` : La clé rouge
- [x] `filou-lunettes` : Filou avec ses lunettes

## La carte, l’histoire, le campement, le coffre (6)

À faire en premier si tu dis oui à la refonte. Les deux premières changent le plus ce que voit l’enfant.

### Le monde en couleurs (`monde-couleurs`)

Le fond de la carte. Celle d’aujourd’hui est peinte en gris : ici, je l’ai seulement teintée. Joins la carte actuelle à ta demande.
Image à joindre : la carte actuelle.

```text
Repaint the attached map of a small fantasy world as if all its colours had come back. Keep exactly the same composition, the same camera angle and the same position of every place, because the game places its buttons on them: the large round carved stone in the center, the volcano on the lower left, the desert ruins on the left, the purple forest on the upper right, the turquoise lagoon on the right, the crystal cave on the lower right. Everything that is grey today becomes alive: fresh green meadows and woods, a clear blue sky with a few soft clouds, small winding paths, tiny flowers. Add one new small place at the top center: a gentle green valley with a watermill and a little river. The round stone in the center is whole, with no cracks and no light coming out of it, and it has six empty diamond-shaped hollows evenly spaced around its rim. No floating crystals. Bright gentle morning light, light and dark areas clearly separated so that the picture still reads well when it is turned to grey. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals. Horizontal format, 3 by 2, high resolution.
```

### La Pierre brisée (`pierre-brisee`)

L’histoire : ce que l’enfant voit après avoir touché la Pierre. Joins l’image précédente.

```text
Close view of the attached round carved stone lying in a forest clearing, seen slightly from above, at the very moment after it broke: four large cracks full of warm golden light cross its surface, and the six diamond-shaped hollows around its rim are empty. The stone is alone in the center and fills about half of the width. Around it, calm grass and low bushes, with few details, because the game places a text panel over the bottom third. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no floating crystals. Square format, 1 by 1, high resolution. The center must still work when the picture is cropped to a wide or to a tall rectangle.
```

### Le pays des trois mots (`trois-mots`)

L’histoire : l’arbre, l’oiseau et la maison à réparer. Le dessin actuel montre un garçon de dos, alors que le joueur peut être une fille.

```text
A wide painted background for a French reading game for a 7-year-old child: a friendly countryside with three subjects that are clearly separated from left to right. On the left, one big round leafy tree. In the center, high in the open sky, one large blue bird flying, wings open. On the right, one small stone house with a red roof and a garden gate. Between them, open meadow and sky, so that the game can colour each subject on its own. The lower third is calm short grass with few details, because the game places a text panel on it. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people and no other animal. Horizontal format, 3 by 2, high resolution.
```

### Le campement, tablette couchée (`campement-couche`)

Le campement avec son potager peint dedans, et de la place pour Gobi et ses amis. Joins le campement actuel.
Image à joindre : le campement actuel.

```text
Repaint the attached forest camp with the same camera angle, the same light and the same objects in the same places: the big blue tent, the map on its wooden easel, the blue treasure chest with a star, the black cauldron full of paints, the stone fire circle on the blue blanket, the telescope and the hammock. Make four changes. First, in the lower left foreground, replace the flat carved stone and the small flowers with one raised wooden vegetable bed seen from the front, filled with dark soil, with a few young plants and a small watering can beside it. Second, remove the pile of carved stones on the left edge and leave grass there. Third, the map on the easel shows a small fantasy valley with a volcano, a forest and a lake, not the real Earth. Fourth, keep the grass on the right of the fire and in front of the blanket open and empty, because the game places its characters there. No fire in the stone circle, because the game animates it. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals. Horizontal format, 16 by 10, high resolution.
```

### Le campement, tablette debout (`campement-debout`)

Le même lieu en hauteur. Aujourd’hui, debout, le dessin n’occupe que 38 % de l’écran. Joins l’image précédente.

```text
The same forest camp as in the attached picture, repainted as a tall vertical scene. From top to bottom: the sky and the tree tops with the string of small flags, then the big blue tent in the middle, then the map on its easel and the blue treasure chest on the left, the black cauldron of paints on the right, then the stone fire circle on the blue blanket, then the raised wooden vegetable bed in the foreground. Every object is fully visible, large and clearly separated from the others, because each one is a button in the game. The bottom fifth is calm dark grass with no object. No fire in the stone circle. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals. Vertical format, 5 by 8, high resolution.
```

### Le dedans du coffre (`coffre-dedans`)

Facultatif : un fond peint derrière les trois onglets, au lieu du jaune uni.

```text
The inside of an open wooden treasure chest seen exactly from above, lined with soft plain cream velvet, with a thin border of blue painted wood and small brass corners. The velvet is completely empty, smooth and evenly lit, because the game places its cards on it. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No object, no jewel, no coin. Square format, 1 by 1, high resolution. The center must still work when the picture is cropped to a wide or to a tall rectangle.
```

## Le jardin (21)

Le jardin marche déjà avec mes dessins. Pour changer de style, il faut les huit plantes ensemble.

### Le décor (`jardin-campement`)

Le fond de la page du jardin.

```text
A wide painted background for a gentle gardening game for a 7-year-old child: a sunny kitchen garden at the edge of a small southern mountain village, seen from slightly above. The upper third shows a bright sky, blue mountains far away, a low dry-stone wall, a small wooden tool shed with a red tiled roof on the right and an old leafy tree on the left. The lower two thirds are one single calm, open lawn of short green grass that fills the whole width, with only soft brush variations and a few tiny flowers near the left and right edges. The game places its own six wooden planting beds on this lawn, so there are no planting beds, no rows, no dug soil, no crates, no pots and no path on the grass. The picture must still work when it is cropped to a tall vertical strip around its center. Bright gentle morning light. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters. Horizontal landscape format, 3 by 2, high resolution.
```

### Radis : trois âges (`jardin-radis`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one radish plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny sprout with two round green leaves. Middle: a small tuft of four rounded green leaves. Right: a full tuft of leaves with one round bright pink radish half out of the soil. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Tulipe : trois âges (`jardin-tulipe`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one tulip plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a short pointed green shoot. Middle: two long green leaves around a stem with one closed green bud. Right: three open tulips, one red, one yellow and one pink, with long green leaves. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Carotte : trois âges (`jardin-carotte`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one carrot plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny sprout with thin feathery leaves. Middle: a medium tuft of feathery green leaves. Right: a tall tuft of feathery leaves with the wide orange top of one carrot out of the soil. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Marguerite : trois âges (`jardin-marguerite`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one daisy plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny flat rosette of small green leaves. Middle: a leafy green bush with three small closed white buds. Right: a round bush covered with five large open white daisies with yellow hearts. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Salade : trois âges (`jardin-salade`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one lettuce plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny sprout with two soft light green leaves. Middle: a small open rosette of wavy light green leaves. Right: one big round head of lettuce with many wavy light green leaves. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Tournesol : trois âges (`jardin-tournesol`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one sunflower plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a small stem with two wide green leaves. Middle: a medium stem with four wide leaves and one closed green and yellow bud. Right: a tall straight stem with wide leaves and one very large open yellow sunflower with a brown heart. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Tomate : trois âges (`jardin-tomate`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one tomato plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny sprout with small jagged green leaves. Middle: a leafy bush tied to a wooden stick, with three small yellow flowers. Right: a full leafy bush tied to a wooden stick, with five large round red tomatoes. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Citrouille : trois âges (`jardin-citrouille`)

Une planche avec la plante à trois âges.

```text
A growth sheet of one pumpkin plant for a gardening game for a 7-year-old child: exactly three drawings of the same plant side by side in one horizontal row, from left to right. Left: a tiny sprout with two thick round leaves. Middle: a low spreading vine with large leaves and one wide orange flower. Right: one very large round orange pumpkin sitting on the soil with large green leaves behind it. The three drawings are at the same scale, seen exactly from the front, clearly separated by wide empty white gaps, and all three stand on the same invisible horizontal ground line, each rising from one very small mound of brown soil. The three silhouettes are clearly different from each other and easy to recognise at a very small size on a tablet. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No arrows, no pot, no planting bed, no tools, no hand, no character. Very wide horizontal format, 3 by 1 if possible, otherwise 16 by 9 with the row in the middle.
```

### Radis : récolte (`objet-radis`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one round bright pink radish with a white tip, a thin root and a short tuft of green leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Tulipe : récolte (`objet-tulipe`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one red tulip flower with a short stem and two green leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Carotte : récolte (`objet-carotte`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one plump orange carrot, slightly tilted, with a tuft of feathery green leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Marguerite : récolte (`objet-marguerite`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one large open white daisy with a yellow heart, a short stem and one leaf. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Salade : récolte (`objet-salade`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one big round head of lettuce, light green, with wavy leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Tournesol : récolte (`objet-tournesol`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one large open yellow sunflower with a brown heart and two green leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Tomate : récolte (`objet-tomate`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one large round red tomato with a green star-shaped stem. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Citrouille : récolte (`objet-citrouille`)

La plante cueillie, pour le panier et le choix des graines.

```text
A single object for a gardening game for a 7-year-old child: one large round orange pumpkin with deep ribs and a short green stem. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La bêche (`jardin-outil-becher`)

Le bouton de l’outil.

```text
A single object for a gardening game for a 7-year-old child: a small garden spade with a short wooden handle and a shiny grey steel blade, tilted diagonally with the blade at the bottom left. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le sachet de graines (`jardin-outil-planter`)

Le bouton de l’outil.

```text
A single object for a gardening game for a 7-year-old child: a small upright brown paper seed packet, open at the top, seen from the front, with a simple green sprout painted in the middle and three plump seeds at its foot. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### L’arrosoir (`jardin-outil-arroser`)

Le bouton de l’outil.

```text
A single object for a gardening game for a 7-year-old child: a round blue metal watering can seen exactly from the side, with a curved handle on the left and a long spout with a wide rose on the right. No water is coming out. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le panier (`jardin-outil-recolter`)

Le bouton de l’outil.

```text
A single object for a gardening game for a 7-year-old child: an empty wicker harvest basket with one tall round handle, seen from the front and slightly from above. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

## Les boutons de la carte (11)

Facultatif : ils montrent déjà des morceaux des dessins du jeu.

### Le campement (`bouton-campement`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a blue canvas tent with a small glowing campfire in front of it, in a green forest. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### L’histoire (`bouton-histoire`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a round grey ancient stone disc carved with leaves, broken by bright golden glowing cracks, on green grass. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### Changer de joueur (`bouton-joueurs`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: two smiling children seen from the shoulders up, side by side, one with a yellow shirt and one with a blue shirt. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### La Clairière (`bouton-clairiere`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a sunny forest clearing with round green trees, soft grass and a few blue flowers. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### Les Galeries (`bouton-galeries`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: the entrance of a small cave surrounded by big purple crystals. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### Le Marais Jumeau (`bouton-marais`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a calm turquoise pond with two identical water lilies and tall reeds. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### La Forêt Muette (`bouton-foret`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: three round purple magical trees in a quiet pink light. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### Le Volcan (`bouton-volcan`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a small friendly brown volcano with thin orange lava streams. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### La Cité des Histoires (`bouton-cite`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a small golden sandstone city with one tall tower and a green cactus. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### La Vallée des Nombres (`bouton-vallee`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a blue river with five round stepping stones crossing a green valley. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

### Bientôt, région fermée (`sceau-bientot`)

Un petit bouton carré de la carte.

```text
A small square button picture for a French reading game for a 7-year-old child: a soft fluffy grey-blue cloud of mist sleeping peacefully, with a very faint path disappearing into it. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

## Les phrases à refaire (17)

Une fois détourées, elles vont dans `contenu/assets/decoupes/<nom>.webp` et se branchent par le champ `tableau` de leur phrase.
Image à joindre pour `filou-lunettes` : `contenu/assets/compagnons/filou.png`.

### La luciole jaune (`luciole-jaune`)

Le dessin d’une phrase refaite, exercice E78.

```text
A small picture for a French reading game for a 7-year-old child: a small smiling firefly with a glowing yellow belly, dancing in the air. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Le cadeau (`cadeau`)

Le dessin d’une phrase refaite, exercice E78.

```text
A single object for a French reading game for a 7-year-old child: a wrapped gift box with a big red ribbon. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### L’abeille sur la fleur rouge (`abeille-fleur-rouge`)

Le dessin d’une phrase refaite, exercice E103.

```text
A small picture for a French reading game for a 7-year-old child: a cheerful bee dancing just above one big red flower. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Le chat gris sous la table (`chat-gris-table`)

Le dessin d’une phrase refaite, exercice E103.

```text
A small picture for a French reading game for a 7-year-old child: a grey cat sitting under a small wooden table. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Le gâteau de fête (`gateau-fete`)

Le dessin d’une phrase refaite, exercice E103.

```text
A single object for a French reading game for a 7-year-old child: a big round birthday cake with candles, no number. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le canard (`canard`)

Le dessin d’une phrase refaite, exercice E85 et E112.

```text
A small picture for a French reading game for a 7-year-old child: a plump white duck swimming, seen from the side. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Le poisson orange (`poisson-orange`)

Le dessin d’une phrase refaite, exercice E85.

```text
A small picture for a French reading game for a 7-year-old child: an orange fish seen from the side. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### L’orage (`orage`)

Le dessin d’une phrase refaite, exercice E85 et E117.

```text
A single object for a French reading game for a 7-year-old child: a big dark storm cloud with one yellow lightning bolt. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### L’enfant au ballon rouge (`enfant-ballon-rouge`)

Le dessin d’une phrase refaite, exercice E112.

```text
A small picture for a French reading game for a 7-year-old child: a child holding one round red ball. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### L’oncle en manteau (`oncle-manteau`)

Le dessin d’une phrase refaite, exercice E112.

```text
A small picture for a French reading game for a 7-year-old child: a kind man wearing a long winter coat and gloves. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Le nid de feuilles (`nid-feuilles`)

Le dessin d’une phrase refaite, exercice E90.

```text
A single object for a French reading game for a 7-year-old child: a cosy round nest made of dry leaves on the ground. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Les ours en hiver (`ours-hiver`)

Le dessin d’une phrase refaite, exercice E90.

```text
A small picture for a French reading game for a 7-year-old child: two brown bears huddled together, shivering, with snow on their backs. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Les arbres d’automne (`arbres-automne`)

Le dessin d’une phrase refaite, exercice E90.

```text
A small picture for a French reading game for a 7-year-old child: three tall trees with red and yellow leaves. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### Les noix et les champignons (`noix-champignons`)

Le dessin d’une phrase refaite, exercice E117.

```text
A small picture for a French reading game for a 7-year-old child: walnuts and small mushrooms half hidden under autumn leaves. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### La voiture jaune et la gare (`voiture-jaune-gare`)

Le dessin d’une phrase refaite, exercice E125.

```text
A small picture for a French reading game for a 7-year-old child: a small yellow car parked in front of a little train station, no sign. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

### La clé rouge (`cle-rouge`)

Le dessin d’une phrase refaite, exercice E125.

```text
A single object for a French reading game for a 7-year-old child: one big old-fashioned red key. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Filou avec ses lunettes (`filou-lunettes`)

Le dessin d’une phrase refaite, exercice E125. Joins l’image de Filou à ta demande.

```text
A small picture for a French reading game for a 7-year-old child: the same fennec fox as the attached picture, now wearing round black glasses and reading a book. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery. Square format, 1 by 1.
```

## En plus, si tu veux (3)

Trois objets de E04 sont coloriés sur l’ancien trait. Le jeu marche avec. Une image reçue sous le même nom les
remplace dans `contenu/assets/decoupes/`.

### Le soleil (`soleil`)

```text
A single object for a French reading game for a 7-year-old child: a big round yellow sun with orange rays, with no face. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le ballon (`ballon`)

```text
A single object for a French reading game for a 7-year-old child: one red and yellow play ball. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le parapluie (`parapluie`)

```text
A single object for a French reading game for a 7-year-old child: one open red umbrella with a curved brown wooden handle. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

## Les mots sans dessin (21), ajoutés le 24 décembre, reçus le 30

Le jeu marche sans eux : le mot se joue avec sa phrase, sans image. Chaque image reçue se range sous son nom dans
`contenu/assets/decoupes/`, puis une ligne dans `client/src/scene-jeu/DessinDuMot.tsx` la montre. Les mots qui ne se
dessinent pas sans tromper l’enfant n’ont pas de demande : grand, lundi, midi, marche, marchons, signe.

### La noix (`noix`)

Pour graver, E32.

```text
A single object for a French reading game for a 7-year-old child: one whole brown walnut and one open walnut half showing the nut inside, no leaves. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le dos (`dos`)

Pour graver, E17.

```text
A small picture for a French reading game for a 7-year-old child: a child seen from behind in a blue sweater, standing, with the back clearly in the middle. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La barbe (`barbe`)

Pour assembler, E19.

```text
A small picture for a French reading game for a 7-year-old child: a friendly grandfather face with a long white beard. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La tortue (`tortue`)

Pour assembler, E19.

```text
A single object for a French reading game for a 7-year-old child: one small green tortoise walking, seen from the side. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le moulin (`moulin`)

Pour assembler, E71.

```text
A single object for a French reading game for a 7-year-old child: one old stone windmill with four wooden sails. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le papier (`papier`)

Pour assembler, E71.

```text
A small picture for a French reading game for a 7-year-old child: one blank sheet of white paper with a folded corner, next to a yellow pencil. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le lavabo (`lavabo`)

Pour assembler, E105.

```text
A single object for a French reading game for a 7-year-old child: one white bathroom washbasin with a silver tap. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le domino (`domino`)

Pour assembler, E105.

```text
A single object for a French reading game for a 7-year-old child: one white domino tile with black dots, three dots on one half and two dots on the other half. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La sirène (`sirene`)

Pour assembler, E105.

```text
A single object for a French reading game for a 7-year-old child: one friendly cartoon mermaid with a green fish tail and a modest seashell-coloured long-sleeved top, sitting on a rock. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La sardine (`sardine`)

Pour assembler, E108.

```text
A single object for a French reading game for a 7-year-old child: one small silver-blue sardine fish, seen from the side. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le serpent (`serpent`)

Pour assembler, E108.

```text
A single object for a French reading game for a 7-year-old child: one friendly green snake coiled with its head raised. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le moustique (`moustique`)

Pour assembler, E108.

```text
A single object for a French reading game for a 7-year-old child: one big friendly mosquito with two clear wings and long thin legs, seen from the side. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le mouton (`mouton`)

Pour assembler, E113.

```text
A single object for a French reading game for a 7-year-old child: one white woolly sheep standing, seen from the side. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le savon (`savon`)

Pour assembler, E113.

```text
A single object for a French reading game for a 7-year-old child: one pink bar of soap with a few soap bubbles. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### L’agneau (`agneau`)

Pour assembler, E121.

```text
A single object for a French reading game for a 7-year-old child: one small white baby lamb standing on thin legs, much smaller and younger than a sheep. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le chemin (`chemin`)

Pour assembler, E121.

```text
A small picture for a French reading game for a 7-year-old child: one winding dirt path crossing a small patch of green grass. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La moto (`moto`)

Pour assembler, E07.

```text
A single object for a French reading game for a 7-year-old child: one red motorbike, seen from the side, with no writing. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le vélo (`velo`)

Pour assembler, E07.

```text
A single object for a French reading game for a 7-year-old child: one blue bicycle, seen from the side. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La télé (`tele`)

Pour assembler, E07.

```text
A single object for a French reading game for a 7-year-old child: one television set on a small wooden stand, with a plain blue screen. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Les joues (`joues`)

Pour assembler, E83.

```text
A small picture for a French reading game for a 7-year-old child: a smiling child face with two big round pink cheeks. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La danse (`danse`)

Pour assembler, E83.

```text
A small picture for a French reading game for a 7-year-old child: two happy children in everyday clothes dancing and holding hands. The subject is centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

## Les cristaux qui se répondent (5), ajoutés le 25 décembre

Pour E23 (`galeries-11`), où l'enfant confond « b » et « p ». Le parent, le 25 décembre 2026, sur « remplacer des
cartes-mots par des cartes-images et retirer la paire bas / pas » : « Je prend tes recommandations ». L'exercice a
changé le 30 décembre, avec les cinq dessins. Le sixième dessin, `pain`, existe déjà. Le bol et le pot
ont des formes et des couleurs bien différentes exprès : l'enfant ne doit hésiter que sur le mot.

### Le bain (`bain`)

Pour les paires, E23.

```text
A single object for a French reading game for a 7-year-old child: one white bathtub seen from the side, full of thick white and pale blue soap foam, with a few round bubbles just above it, nobody in it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La boule (`boule`)

Pour les paires, E23.

```text
A single object for a French reading game for a 7-year-old child: one plain round red Christmas tree bauble with a small golden cap and ring on top. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### La poule (`poule`)

Pour les paires, E23.

```text
A single object for a French reading game for a 7-year-old child: one whole brown hen standing, seen from the side, with a red comb, no eggs and no chicks. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no other character, no hand, no second object. Square format, 1 by 1.
```

### Le bol (`bol`)

Pour les paires, E23.

```text
A single object for a French reading game for a 7-year-old child: one wide empty round breakfast bowl, blue outside and cream inside, without a handle and without a spoon. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Le pot (`pot`)

Pour les paires, E23.

```text
A single object for a French reading game for a 7-year-old child: one empty terracotta flower pot, taller than it is wide, with a thick rim and nothing planted in it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

## La cuisine du campement (6)

La cuisine marche déjà, avec mes dessins à la place. Tes images les remplaceront une par une, dans l’ordre que tu veux.

### Le chevalet (`chevalet`)

À la place du mien, au campement. Image à joindre : `campement-couche`.

```text
One wooden painter's easel standing on its three legs, seen slightly from above and slightly from the left, the same viewpoint as the map stand in the attached picture. On the easel, a blank cream-coloured canvas with only three big cheerful brush strokes of paint, blue, yellow and pink. A small wooden shelf under the canvas carries four little open paint pots and two brushes. A few drops of paint on the wooden legs. The whole easel is visible with a wide empty margin on every side, and nothing else in the picture: no grass, no ground, no shadow on the ground. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le chaudron de cuisine, vide (`chaudron-cuisine`)

Le grand chaudron. Le jeu colore la soupe. Image à joindre : `campement-couche`.

```text
One big round black cast-iron cauldron standing on three short feet, seen slightly from above so that the whole round opening is visible as a wide ellipse. The cauldron is clean, with no paint and no coloured stains. It is filled almost to the rim with a perfectly plain, flat, very light grey liquid with no reflection, no bubbles, no steam and no ingredients. No spoon. Two small round iron handles, one on each side. The whole cauldron is visible with a wide empty margin on every side, and nothing else in the picture: no grass, no fire, no shadow on the ground. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### La cuillère en bois (`cuillere`)

Celle que l’enfant fait tourner.

```text
One long wooden cooking spoon, standing perfectly upright, the round bowl of the spoon at the bottom and the long straight handle at the top, seen from the front. Honey-coloured wood with visible grain and a few small marks of use, a thin red ribbon tied near the top of the handle. The whole spoon is visible with a wide empty margin on every side, and nothing else in the picture. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le coin cuisine, tablette couchée (`coin-cuisine-couche`)

Le décor derrière le chaudron. Image à joindre : `campement-couche`.

```text
An outdoor camp kitchen corner in the same forest clearing as the attached picture, in the soft light of late afternoon. On the left, a rough wooden table with a cutting board and an empty wicker basket. On the right, a tall wooden shelf between two trees with three completely empty shelves. In the exact centre, an empty round stone fire ring with small glowing embers, and a large free space above it, about one third of the width of the picture, where nothing is drawn except a softly blurred forest. Nobody in the picture, no cauldron, no food, no bottles. The upper fifth of the picture is calm foliage without any important detail. Landscape format 16:10. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le coin cuisine, tablette debout (`coin-cuisine-debout`)

Le même décor, en hauteur. Image à joindre : `campement-debout`.

```text
An outdoor camp kitchen corner in the same forest clearing as the attached picture, in the soft light of late afternoon. On the left, a rough wooden table with a cutting board and an empty wicker basket. On the right, a tall wooden shelf between two trees with three completely empty shelves. In the exact centre, an empty round stone fire ring with small glowing embers, and a large free space above it, about half of the width of the picture, where nothing is drawn except a softly blurred forest. Nobody in the picture, no cauldron, no food, no bottles. The upper fifth of the picture is calm foliage without any important detail. Portrait format 10:16, the table and the shelf lower in the picture and the calm foliage above them. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### La fiole de potion, vide (`fiole-vide`)

Une seule fiole. Le jeu change sa couleur pour chaque potion.

```text
One small round glass potion bottle with a short neck and a cork stopper, tied with a thin piece of string around the neck. The glass is completely clear and the bottle is filled with a perfectly plain, flat, very light grey liquid with no reflection inside it. The whole bottle is visible, standing upright, with a wide empty margin on every side, and nothing else in the picture. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Les plats, quatre par image (4)

Je découpe chaque image en quatre. Si deux plats se touchent, relance la même demande.

### Les plats, planche 1 (`plats-1`)

Quatre plats du livre de recettes.

```text
A picture sheet of four separate dishes arranged in two rows of two, each dish in the middle of its own quarter, all four the same size, seen slightly from above, with a wide empty white space between them so that they never touch. Top left: a small wooden plate of shiny pink radishes with their leaves, one of them bitten. Top right: a bowl of smooth bright orange carrot puree with a small carrot top planted in it. Bottom left: a bowl of thick lumpy dark green mush with two bubbles that look like a toad’s eyes. Bottom right: a bowl of bright red tomato soup with a green basil leaf. Everything looks funny and friendly, never frightening. No table, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les plats, planche 2 (`plats-2`)

Quatre plats du livre de recettes.

```text
A picture sheet of four separate dishes arranged in two rows of two, each dish in the middle of its own quarter, all four the same size, seen slightly from above, with a wide empty white space between them so that they never touch. Top left: a slice of orange pumpkin cake with cream on top. Top right: a bowl of pale pink soup with little round slices of radish and carrot. Bottom left: a wooden bowl of fresh green salad with slices of radish. Bottom right: a small pot of very red sauce with steam and tiny sparks coming out of it. Everything looks funny and friendly, never frightening. No table, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les plats, planche 3 (`plats-3`)

Quatre plats du livre de recettes.

```text
A picture sheet of four separate dishes arranged in two rows of two, each dish in the middle of its own quarter, all four the same size, seen slightly from above, with a wide empty white space between them so that they never touch. Top left: a bowl of grey-brown puree with an old striped sock hanging over the edge. Top right: a plate with a tall pile of lettuce leaves and carrots, like a feast for a rabbit. Bottom left: a bowl of glowing orange soup shaped like a little sun with rays drawn in cream. Bottom right: a small glass jar of smooth pale orange cream with a tiny wooden spoon. Everything looks funny and friendly, never frightening. No table, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les plats, planche 4 (`plats-4`)

Trois plats, et le bol fini.

```text
A picture sheet of four separate dishes arranged in two rows of two, each dish in the middle of its own quarter, all four the same size, seen slightly from above, with a wide empty white space between them so that they never touch. Top left: a plate of sliced red tomatoes and green lettuce. Top right: a bowl of thick brown mud-like soup with a leaf sinking in it. Bottom left: a bowl of orange-red soup with big round soap bubbles floating above it. Bottom right: an empty wooden bowl licked clean, with a wooden spoon inside. Everything looks funny and friendly, never frightening. No table, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## En bonus : chaque ami qui mange (7)

Facultatif. Joins le portrait de l’ami à la demande, sinon Gemini en invente un autre.

### Gobi mange (`gobi-mange`)

Quand il goûte un plat. Image à joindre : `ami-gobi`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Filou mange (`filou-mange`)

Quand il goûte un plat. Image à joindre : `ami-filou`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Roc mange (`roc-mange`)

Quand il goûte un plat. Image à joindre : `ami-roc`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Plume mange (`plume-mange`)

Quand il goûte un plat. Image à joindre : `ami-plume`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Bulle mange (`bulle-mange`)

Quand il goûte un plat. Image à joindre : `ami-bulle`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Nénu mange (`nenu-mange`)

Quand il goûte un plat. Image à joindre : `ami-nenu`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Braise mange (`braise-mange`)

Quand il goûte un plat. Image à joindre : `ami-braise`.

```text
Exactly the same character as in the attached picture: same face, same colours, same proportions, same clothes and accessories, same drawing style. The character is sitting or standing and eating happily from a small wooden bowl held close to the mouth, with a wooden spoon in the other hand or paw, cheeks round and full, eyes half closed with pleasure, a tiny drop of soup on the chin. The bowl is seen from the side, so that the food inside is hidden. The whole character is visible from head to feet, with a wide empty margin on every side, and nothing else in the picture: no table, no ground, no shadow. Plain pure white background. Portrait format 2:3. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

# Demandées le 30 décembre au soir (8 images), reçues et dans le jeu

Le parent : « s'il y a besoin d'autres images il faut les noter ». Elles remplacent des dessins faits au trait par le programme.
`scripts/images/preparer-images-gemini.py` coupe chaque planche (`QUARTS`, `BACS`, `TRAIN`).
La planche de Nénu est à part : [les animations](animations-gemini-2026-12-30.md). Restent dessinés par le code, exprès : la route,
l'eau, les ondes, les confettis, la lumière (ils s'étirent ou bougent), les livres du tri et les scènes de maths (ils changent de couleur ou de nombre).

## Le bac du jardin (1)

C’est l’image la plus utile : au jardin, tout est peint sauf les bacs. Joins l’image à la demande, pour garder la même forme.

### Le bac, dans ses quatre états (`jardin-bacs`)

L’herbe, la terre bêchée, la terre sèche, la terre arrosée. Image à joindre : `jardin-bac`.

```text
A picture sheet showing the SAME empty wooden garden bed four times, arranged in two rows of two, each one in the middle of its own quarter, with a wide empty white space between them so that they never touch. The bed is a low rectangular box of light brown planks, wider at the front than at the back, seen from the front and slightly from above, exactly the same shape, angle and proportions as in the attached picture. The four boxes are identical in size, position, angle and planks: only what is inside changes. Top left: the bed is full of short fresh green grass with a few tiny white, yellow and pink wild flowers. Top right: freshly dug brown earth with soft furrows and one small round planting hole in the middle. Bottom left: dry light brown earth with a few thin cracks, a little dusty, nothing sad. Bottom right: dark rich wet earth, freshly watered, with a few small shiny puddles. No vegetable, no plant, no tool, no animal. No scenery, no ground around the box, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Les mots encore dessinés par le code (4)

Seize mots des exercices ont un dessin simple, moins beau que tes images. Quatre dessins par image, je découpe.

### Les mots, planche 1 (`mots-1`)

La balle, le banc, le bateau, le bus.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a red and yellow children's ball. Top right: a simple wooden village bench seen slightly from the side. Bottom left: a small wooden sailing boat with one cream sail and a blue hull, without water. Bottom right: a small friendly village bus, orange and cream, seen from the side, with no driver. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les mots, planche 2 (`mots-2`)

La cabane, le chapeau, le chat, le drapeau.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a small wooden garden hut with a plank door and a sloping roof. Top right: a straw hat with a blue ribbon. Bottom left: a sitting ginger cat, seen from the front, calm and friendly. Bottom right: a plain blue and yellow flag waving on a wooden pole, not the flag of any country. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les mots, planche 3 (`mots-3`)

La jupe, le pic de la montagne, le pied, le rideau.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a child's pleated red skirt, alone, laid flat as in a shop window, nobody wearing it. Top right: one single pointed rocky mountain peak with snow on the top. Bottom left: one bare human foot with the ankle, seen from the side, simple and clean, in a cartoon storybook way. Bottom right: a pair of green window curtains hanging from a wooden rod, tied open on both sides. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les mots, planche 4 (`mots-4`)

La robe, le tapis, le toit, la ville.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a child's blue dress with small white dots, alone, laid flat as in a shop window, nobody wearing it. Top right: a small rectangular woven rug with fringes, red and ochre stripes, seen slightly from above. Bottom left: a small village house where the big orange tiled roof is by far the largest and brightest part, the walls pale. Bottom right: a tight little group of tall and small town houses with coloured fronts and one clock tower without any number on its clock. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Les phrases qui se jouent (2)

Ces dessins apparaissent quand l’enfant a remis la phrase dans l’ordre.

### Les phrases, planche 1 (`phrases-1`)

Le rat, le feu rouge, la grande porte, le château.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a small friendly grey rat with a pink tail, seen from the side, looking to the right. Top right: a village traffic light on its pole, the red lamp on top brightly lit, the two other lamps dark. Bottom left: one big old castle door of dark wood with iron hinges and a stone arch around it, closed. Bottom right: a small fairy-tale castle of pale stone with two round towers and orange pointed roofs. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les phrases, planche 2 (`phrases-2`)

Le pont, les gants, la boîte, la lune.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a small curved stone bridge with one arch, seen from the side, with nothing under it and no water. Top right: a pair of red woollen gloves side by side. Bottom left: an open wooden box with its lid tilted back, empty. Bottom right: a thin golden crescent moon with a clear brown outline, without a face. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Le train (1)

La locomotive et le wagon portent les étiquettes à lire : il me faut des flancs tout simples.

### La locomotive, le wagon, la caisse (`train`)

Le train des syllabes et le tri dans les wagons.

```text
A picture sheet of three separate drawings, one above the other in three rows, each one centred in its own row, with a wide empty white space between the rows so that they never touch. Top row: a small friendly old steam locomotive seen exactly from the side, facing LEFT, dark blue-grey body, red wheels and red cab roof, one round yellow lamp at the front, no smoke. Middle row: one open wooden goods wagon of the same train, seen exactly from the side, two wheels, wide and low, empty, its wooden side completely plain. Bottom row: one simple square wooden crate seen exactly from the front, plain planks. Each one is whole, with nothing cut off by the edge of the picture. No rails, no scenery, no ground, no shadow on the ground, no frame lines. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

# Les 32 images demandées le 30 déc. 2026

Paysages à reprendre, puis dessins encore au trait. Les paysages partent d’une image à joindre (celle du dépôt, nommée par le fichier sans `-2`).

## Les paysages à reprendre (10)

### La carte du monde (`monde-couleurs-2`)

La Cité était un désert, le Marais une plage.

```text
Edit the attached picture. Only two places change. 1. On the left, the orange desert with its rocks, ruins and cactus becomes a small old town of pale stone houses with blue slate roofs, two pointed towers and a paved square, on soft green ground. 2. On the right, the turquoise lagoon with palm trees becomes a calm green pond with tall reeds, cattails, lily pads and a small wooden pontoon, no palm tree and no beach. Everything else stays exactly the same and at exactly the same place: the round carved stone in the middle, the volcano, the violet crystals, the violet forest, the mill and its river, the paths and the sky. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### L’étang aux nénuphars (`marais-nenuphars-2`)

Des feuilles peintes gênent celles du jeu.

```text
Edit the attached picture. Remove the three lily pads and the frog, and paint calm open water in their place. The reeds on the left, the dragonfly, the far trees and the small green bank on the right stay. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### La coulée de lave (`volcan-coulee-2`)

La lave est un aplat orange posé par le code.

```text
Edit the attached picture. Remove all the round flat stones. Add a wide calm river of glowing orange lava that starts at the top of the volcano, comes down and gets wider until it fills most of the bottom of the picture, with soft darker crusts and a warm light on its edges. Leave a strip of grey rock on the left edge and on the right edge. Cosy and magical, not frightening. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Le passage des Galeries (`galeries-passage-2`)

On est dehors, alors que les Galeries sont des grottes.

```text
Edit the attached picture. Turn this open-air path into a wide passage inside a friendly blue cave: rock walls and a high rock ceiling instead of the sky and the trees, blue and violet crystals that give a soft light, a few small plants, the same lantern on the left and the same two little streams. Remove the three flat stones on the path and leave the path empty. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Le train du volcan (`volcan-train-2`)

Un train est déjà peint derrière celui du jeu.

```text
Edit the attached picture. Remove the train and its wagons completely. Keep the tunnel. The rails now come out of the tunnel, turn, and cross the whole lower part of the picture in a straight horizontal line, empty, about one quarter of the height above the bottom edge. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Les paniers (`clairiere-paniers-2`)

La table est coupée net, le dessin est plus plat que les autres.

```text
Edit the attached picture. Repaint the picture with the same rich detail as a storybook page: real grass, flowers, bark and leaves with light and shade. Replace the flat white table by a picnic blanket laid on the grass, with soft folds and a natural edge. The green basket on the left and the dark blue basket on the right keep exactly their place, their size and their colour, and are empty. Remove the apple, the pear, the plum and the bowl, and leave the blanket empty between the two baskets. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Le collier (`clairiere-collier-2`)

Des perles peintes se voient sous celles du mot.

```text
Edit the attached picture. Remove the three beads and leave the empty string lying in the grass, at the same place, well visible from left to right. The open wooden box stays. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Les grenouilles (`marais-grenouilles-2`)

Deux petites grenouilles de trop : on croit devoir les nourrir.

```text
Edit the attached picture. Remove the two small frogs, the one on the stone at the bottom and the one on the right bank. The two big lily pads, the stones, the reeds and the dragonfly stay exactly where they are. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Sous l’eau (`marais-poissons-2`)

Deux poissons peints ne se pêchent pas.

```text
Edit the attached picture. Remove the two fish and paint clear water in their place. The water lily, the plants, the bubbles and the stones stay. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

### Le théâtre d’ombres (`cite-theatre-ombres-2`)

L’oiseau reste sur l’écran, quelle que soit l’histoire.

```text
Edit the attached picture. Remove the shadow of the bird. The big white screen is empty, with its soft warm light in the middle. Keep the same framing, the same proportions, the same place for everything else, the same light and the same hand-painted storybook style with fine brown ink outlines. The added parts must look painted by the same hand. No text, no letters, no numbers, no signature, no frame.
```

## Le français, encore au trait (6)

### Ce qui porte les mots du chemin (`fr-appuis`)

Nénuphar, pierre, roche du volcan, feuille de liane.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one round green lily pad with a small notch, seen from slightly above, wide and flat. Top right: one flat grey stepping stone with a little moss on its edge, seen from slightly above, wide and flat. Bottom left: one flat slab of dark volcanic rock with a thin warm orange glow in its cracks near the edge, wide and flat. Bottom right: one single big pale green jungle leaf, wide and oval, with a short stem at the top. The middle of each one is large, plain and pale, because a word will be written there later. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les poissons à pêcher (`fr-poissons`)

Ils portent les mots de la pêche.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a friendly orange fish. Top right: a friendly blue fish. Bottom left: a friendly pink fish. Bottom right: a friendly green fish. All four are the same kind of fish, seen exactly from the side, long and wide, looking to the RIGHT, with a small round eye near the nose. The middle of each one is large, plain and pale, because a word will be written there later. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Luciole, étoile, seau, lanterne (`fr-prises`)

Les mots à attraper, et ce qui les reçoit.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a cute firefly seen from the front, with a big round glowing yellow body and two pale wings open on each side, no face on the body. Top right: a golden shooting star with a soft trail that goes to the LEFT, the star on the right. Bottom left: a small blue metal bucket filled with water, with its handle up. Bottom right: an empty glass lantern with a wooden base and a wooden lid, its glass clear and pale yellow. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Coquillage et géode (`fr-coquillages`)

Ils s’ouvrent à chaque paire trouvée.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a closed pink scallop shell seen from the front. Top right: the same pink scallop shell open, with one white pearl inside. Bottom left: a closed round grey geode, like a plain rough stone. Bottom right: the same grey geode open in two halves, with violet crystals shining inside. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les fruits du panier (`fr-fruits`)

Ils tombent dans le panier.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a red apple with one leaf. Top right: a violet plum with one leaf. Bottom left: a yellow pear with one leaf. Bottom right: an orange with one leaf. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les livres de l’étagère (`fr-livres`)

Ils se rangent un par un.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one thick red book standing upright. Top right: one thick blue book standing upright. Bottom left: one thick green book standing upright. Bottom right: one thick yellow book standing upright. Only the spine of each book is seen, exactly from the front, tall and narrow, with two thin golden bands and nothing written on it. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Les maths, encore au trait (13)

### La rivière (`ma-riviere`)

Les pierres, la berge, la haie du village.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one flat grey stepping stone seen from slightly above, wide and flat, its top plain. Top right: one flat cream-coloured stepping stone seen from slightly above, wide and flat, its top plain. Bottom left: one block of river bank seen exactly from the front: grass on top, brown earth and small stones below, straight on both sides. Bottom right: one square bush of dense green hedge seen exactly from above. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### L’eau de la rivière (`ma-eau`)

Le fond de la traversée. Une seule image, pleine.

```text
A calm river surface that fills the whole picture from edge to edge, seen from slightly above: clear blue-green water, a few soft light ripples, a little darker toward the bottom. Nothing else: no bank, no stone, no plant, no fish, no sky. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### La porte, la bourse, la boîte (`ma-porte`)

La porte à ouvrir, le marché, les billes.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a big old grey stone arch with its double wooden door closed, seen exactly from the front. Top right: the same stone arch at the same size with its double wooden door wide open and a warm golden light inside. Bottom left: a small brown leather purse with a golden clasp, closed. Bottom right: an empty open wooden box seen from slightly above, low and wide. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### L’horloge, la gare, le jardin (`ma-horloge`)

Le tour du cadran, l’arrivée du train, les pancartes.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a round clock seen exactly from the front, a carved wooden ring around a plain empty cream face, with NO hands, NO marks and nothing on the face, perfectly circular. Top right: a very small village train station with a red tile roof and one door, seen exactly from the front. Bottom left: a blank wooden garden sign on one straight post, seen exactly from the front, its board plain and wide. Bottom right: a long low strip of brown garden soil seen from the side, straight at both ends. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les graines (`ma-graines`)

Compter les centaines, les dizaines, les unités.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a full beige cloth sack tied with a string, with one large blank cream label in the middle. Top right: a small square wooden crate seen exactly from the front, with one large blank cream label in the middle. Bottom left: one single brown bean seed, plump and shiny. Bottom right: a small full flour sack, beige, tied at the top, with nothing on it. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le moulin (`ma-moulin`)

Les charrettes de sacs et la tarte à partager.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: an empty low wooden cart seen exactly from the side, wide, with two wooden wheels. Top right: one whole round apricot tart seen exactly from above, perfectly circular, with an even golden top that has no slices and no cuts. Bottom left: one empty round white plate with a thin blue line, seen exactly from above, perfectly circular. Bottom right: one square block of pale grey building stone seen exactly from the front, its face plain. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### La balance (`ma-balance`)

Le code les assemble et fait pencher le bras.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one cast-iron kitchen weight with a handle on top, dark grey, seen exactly from the front, its front face large and plain. Top right: the foot of an old balance: one straight vertical dark metal pole on a wide base, with a golden ball on top, no arms and no pans. Bottom left: one single golden balance pan hanging from three thin chains that meet in one ring at the top, empty, seen from the front. Bottom right: one single straight horizontal wooden beam with a golden ring in its middle and one small hook at each end. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le chantier (`ma-chantier`)

La planche à clous, le mur, le champ, la planche à scier.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one square board of light wood seen exactly from the front, plain, filling most of its quarter. Top right: one wide piece of pale stone wall seen exactly from the front, straight on its four sides. Bottom left: one square of short green grass seen exactly from above, straight on its four sides. Bottom right: one long horizontal plank of light wood seen exactly from the front, with straight ends and fine grain. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les pièces (`ma-pieces`)

Le code écrit la valeur dessus.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one round golden coin. Top right: one round coin with a silver centre and a golden ring around it. Bottom left: one round coin with a golden centre and a silver ring around it. Bottom right: a small old lantern with a handle and a warm light. The three coins are seen exactly from the front, perfectly circular, with a thin raised edge and a completely plain centre: nothing engraved, no face, no star. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les billets (`ma-billets`)

Des billets de jeu, sans valeur écrite.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one pale grey banknote. Top right: one pale red banknote. Bottom left: one pale blue banknote. Bottom right: one pale orange banknote. They are simple play-money notes for children, all the same size, horizontal, seen exactly from the front, with a thin decorative border, a small drawing of a stone bridge on the right side and a large plain empty space on the left. Not a copy of any real banknote. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les maisons, première planche (`ma-maisons-1`)

Le plan du village.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a tiny house with a red roof. Top right: a tiny house with a blue roof. Bottom left: a tiny house with a yellow roof. Bottom right: a tiny house with a green roof. All four are the same little house of cream walls, one round-topped wooden door in the middle and no window, seen exactly from the front. Only the colour of the roof changes. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les maisons, seconde planche (`ma-maisons-2`)

Le plan du village.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: a tiny house with an orange roof. Top right: a tiny house with a pink roof. Bottom left: a tiny house with a violet roof. Bottom right: a tiny house with a dark grey roof. All four are the same little house of cream walls, one round-topped wooden door in the middle and no window, seen exactly from the front. Only the colour of the roof changes. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Le village et la cuisine (`ma-village`)

L’arbre et l’école du plan, le livre et l’étagère de la cuisine.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one round green tree with a short brown trunk. Top right: a small village school with a blue roof, a bell on top and a double door, seen exactly from the front. Bottom left: a thick closed cookbook with a red cover and a golden carrot drawn on it. Bottom right: a small wooden shelf with two boards that carry little jars, bowls and bottles, seen exactly from the front. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

## Les petits trésors (3)

### Les trésors, première planche (`tresors-1`)

Les cadeaux gagnés en maths, dans le coffre.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one plump striped sunflower seed. Top right: one smooth oval blue-grey pebble. Bottom left: one soft white and blue feather. Bottom right: one red ribbon tied in a bow. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les trésors, deuxième planche (`tresors-2`)

Les cadeaux gagnés en maths, dans le coffre.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one small rough pointed stone with golden specks. Top right: one big shining white pearl. Bottom left: one small green watering can. Bottom right: one short wooden plank with two nails. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### Les trésors, troisième planche (`tresors-3`)

Les cadeaux gagnés en maths, dans le coffre.

```text
A picture sheet of four separate objects arranged in two rows of two, each one in the middle of its own quarter, all four about the same size, with a wide empty white space between them so that they never touch. Top left: one wooden wheel with spokes. Top right: one small wicker basket with a round handle, empty. Bottom left: one single terracotta brick. Bottom right: one ornate golden clock hand, upright, pointing up. Each one is whole, with a simple strong silhouette that a child recognises at a very small size, and every pale part has a clear brown outline that separates it from the white. No scenery, no ground, no shadow on the ground, no frame lines between the quarters. Plain pure white background. Square format. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border.
```

### La montgolfière (`montgolfiere`)

Faite le 31 décembre. Posée sur la carte, elle mène à l'anglais.

```text
A single object for a French reading game for a 7-year-old child: one hot air balloon, a big round cream and red striped balloon with one thin blue band, and a small brown wicker basket under it held by a few short ropes, the basket is empty. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that it can be cut out automatically; every pale part has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```
