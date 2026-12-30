# Animations des amis par Gemini

30 décembre 2026. **Dans le jeu pour les six amis.** Le parent : « d'avoir des prompts qui permettent d'avoir les sprite sheets
ou ce qu'il faut dans le retour d'une seule image ». La recette A (planche déjà posée, fond magenta) a réussi du premier coup :
seize poses sans chevauchement, attente stable au pixel près. La recette B n'a pas été essayée, elle n'est plus utile.
Page de travail (privée) : https://claude.ai/artifact/51jwXWWaMjfWfsVzXUzFBi — source `bac-a-sable/animations-2026-12-30/page/`.

## Ce qui est dans le jeu

| Ligne de la planche | Où | Quand |
|---|---|---|
| Il attend | campement, « Qui vient avec toi ? » | tout le temps : il respire et cligne des yeux |
| Bravo | récompense, fiche d'un ami, exercice, plat préféré | dans l'exercice, une fois après chaque bonne réponse |
| Il cherche | exercice | « Aide-moi ! » ou explication d'une erreur ; couché, il garde le doigt levé au lieu de montrer le bord |
| À table | cuisine | il sent, mange, se régale ou grimace |

- Pendant que l'enfant lit, l'ami de l'exercice ne bouge pas. Animations calmes : une pose fixe.
- Un ami sous le pouvoir d'une potion garde son portrait fixe : la peau du pouvoir épouse cette image-là.
- Petites bêtes : papillon, bourdon et escargot au jardin. La coccinelle est découpée, pas encore posée.
- Effets : plouf et vapeur au chaudron, nuage et étoiles quand un plat sort. Rien ne passe sur un texte à lire.
- `gobi-mange` montre la crête de cristaux : elle sert aux stades « crete » et « couronne » seulement.
- **Nénu** : sa première planche montrait une autre grenouille, plus large (le parent : « en effet, nénu a l'air plus large »). Le prompt
  corrigé, ci-dessous, a donné la bonne du premier coup. Les bulles de son portrait ne comptent pas dans sa largeur (`A_COTE`).

## Comment refaire

Images reçues dans `contenu/brouillons/images-gemini/` (hors git), puis :

    .venv/Scripts/python.exe scripts/sprites/decouper-planches-gemini.py
    .venv/Scripts/python.exe scripts/images/preparer-images-gemini.py [nom …]

Le premier écrit les bandes et `client/src/composants/gestes/bandes.gen.ts` ; le composant est `gestes/Gestes.tsx`.
Contrôles : `tests/unitaires/gestes-peints.test.ts`, `tests/e2e/parcours-gestes.spec.ts`, `tests/e2e/parcours-cuisine.spec.ts`.
`filou-8.png` et `plume-8-v2.png` montrent d'anciens dessins : ne pas les réutiliser.

## Essai A, Filou

```text
The attached picture is a template for a children's game sprite sheet: the same character placed 16 times in an invisible grid of 4 columns and 4 rows, on a flat magenta background. Edit this picture: repaint the 16 figures in the 16 poses described below. Keep the layout of the template, each new figure takes the exact place and the exact size of the one it replaces.

KEEP IDENTICAL IN ALL 16 CELLS: the same character, a small sandy fennec fox standing on two legs, with huge ears, cream belly and muzzle, bushy tail on the left side of the picture, green bandana around the neck, brown leather satchel, brass magnifying glass. The same head size, the same body size, the same three-quarter view, the same colours and light, the same hand-painted storybook style with fine brown ink outlines. Accessories never change side. Outside row 2, the feet always stand on the same invisible ground line, at the same height in the cell.

POSES, from left to right in each row:
Row 1, quiet waiting. The four figures are almost identical, only the chest and the eyelids change: 1. standing calmly, soft smile, eyes open. 2. exactly the same, chest slightly raised, breathing in. 3. same as 1, eyes half closed. 4. same as 1, eyes fully closed, still smiling.
Row 2, a jump of joy: 1. knees deeply bent, ready to jump, excited smile. 2. body stretched upward, on tiptoe, arms starting to rise. 3. in the air, both feet clearly above the ground line, arms wide open, big laugh. 4. just landed, knees bent, arms up in victory, eyes closed with happiness.
Row 3, helping a child to look for an answer: 1. raises the magnifying glass in front of one eye, which looks comically big through the lens. 2. leans to the left side of the picture and looks through the magnifying glass at something small. 3. has just had a good idea: eyes wide open, big smile, one finger or wing tip pointing up. 4. points toward the right side of the picture with a stretched arm or wing, kind encouraging smile.
Row 4, tasting a meal: 1. holds a small wooden bowl with both hands and sniffs it, curious. 2. eats from the bowl with a wooden spoon, cheeks round and full. 3. delighted, eyes closed, one hand on the belly, the empty bowl in the other hand. 4. a very funny sour face: one eye shut, lips puckered, clearly amused, never sad or sick. The magnifying glass hangs from the satchel strap in this row.

In rows 2, 3 and 4, each pose must be clearly different from its neighbours at first glance.

BACKGROUND: one single flat colour, pure magenta #FF00FF, exactly the same everywhere, including the small gaps between arms, legs, tail and body. No gradient, no texture, no shadow on the ground, no magenta or pink light on the figures.

Every figure stays completely inside its own cell, with empty space all around it, and never touches a neighbour. No grid lines, no frames, no labels, no text, no numbers, no arrows, no motion lines, no other character. Square picture, highest resolution, exactly 16 figures.
```

## Essai B, Filou

```text
Create one square sprite sheet for a children's game with the character of the attached picture: exactly 16 full-body figures, arranged in an invisible grid of 4 columns and 4 equal rows, one figure centred in each square cell. Each figure fills about 70 percent of the height of its cell.

KEEP IDENTICAL IN ALL 16 CELLS: the same character, a small sandy fennec fox standing on two legs, with huge ears, cream belly and muzzle, bushy tail on the left side of the picture, green bandana around the neck, brown leather satchel, brass magnifying glass. The same head size, the same body size, the same three-quarter view, the same colours and light, the same hand-painted storybook style with fine brown ink outlines. Accessories never change side. Outside row 2, the feet always stand on the same invisible ground line, at the same height in the cell.

POSES, from left to right in each row:
Row 1, quiet waiting. The four figures are almost identical, only the chest and the eyelids change: 1. standing calmly, soft smile, eyes open. 2. exactly the same, chest slightly raised, breathing in. 3. same as 1, eyes half closed. 4. same as 1, eyes fully closed, still smiling.
Row 2, a jump of joy: 1. knees deeply bent, ready to jump, excited smile. 2. body stretched upward, on tiptoe, arms starting to rise. 3. in the air, both feet clearly above the ground line, arms wide open, big laugh. 4. just landed, knees bent, arms up in victory, eyes closed with happiness.
Row 3, helping a child to look for an answer: 1. raises the magnifying glass in front of one eye, which looks comically big through the lens. 2. leans to the left side of the picture and looks through the magnifying glass at something small. 3. has just had a good idea: eyes wide open, big smile, one finger or wing tip pointing up. 4. points toward the right side of the picture with a stretched arm or wing, kind encouraging smile.
Row 4, tasting a meal: 1. holds a small wooden bowl with both hands and sniffs it, curious. 2. eats from the bowl with a wooden spoon, cheeks round and full. 3. delighted, eyes closed, one hand on the belly, the empty bowl in the other hand. 4. a very funny sour face: one eye shut, lips puckered, clearly amused, never sad or sick. The magnifying glass hangs from the satchel strap in this row.

In rows 2, 3 and 4, each pose must be clearly different from its neighbours at first glance.

BACKGROUND: every figure is isolated on a transparent background. The small gaps between arms, legs, tail and body are transparent too. No cast shadow.

Every figure stays completely inside its own cell, with empty space all around it, and never touches a neighbour. No grid lines, no frames, no labels, no text, no numbers, no arrows, no motion lines, no other character. Square picture, highest resolution.
```

## Ce qui change pour chaque ami

- **Filou** : a small sandy fennec fox standing on two legs, huge ears, cream belly and muzzle, bushy tail on the left side of the picture, green bandana around the neck, brown leather satchel, brass magnifying glass. Ligne 3 : raises the magnifying glass in front of one eye, which looks comically big through the lens / leans to the left side of the picture and looks through the magnifying glass at something small. Ligne 4 : The magnifying glass hangs from the satchel strap in this row.
- **Bulle** : a gentle little girl made of water, long flowing aqua hair and dress made of water, small curl of water on top of the head, dark blue book with a golden clasp. Paint her as fully opaque, nothing shows through her. Ligne 3 : opens the blue book wide and reads it, eyes lowered / turns a page with one finger, head tilted, curious. Ligne 4 : The blue book is closed under one arm in this row.
- **Roc** : a sturdy, kind stone guardian, round grey stone head with a carved spiral on the forehead, green moss and small leaves on the head and shoulders, brown leather belt, moss-covered satchel. Ligne 3 : scratches the side of his stone head with one finger, eyes looking up / leans forward with one hand above the eyes, looking far away.
- **Plume** : a cheerful blue messenger bird, blue feather crest on the head, white face and belly, small golden beak, blue wings used like arms, brown leather satchel, thin brown legs. Ligne 3 : opens the satchel with one wing and looks inside / holds a small blank cream envelope in one wing tip and looks at it with curiosity. Ligne 4 : The satchel is closed in this row.
- **Nénu** : a tall, slim, long-legged green frog standing on two legs, with a hat made of one single drooping green leaf that covers the top of the head like a soft bonnet, with a short curled stem on top and jagged edges, a small pink water lily pinned on the LEFT side of the hat (never on top), a long beige knitted scarf that hangs down in front of the chest, a wooden flute tucked under the scarf strap, a narrow brown satchel on the left hip, a brass horn with a round coil held up on the right. Slim body, narrow shoulders, small round cream belly, long thin legs, big webbed feet. Do not make him wider, rounder or bigger than in the attached picture, and do not redesign the hat, the scarf or the horn. Ligne 3 : holds the brass horn against the side of the head like an ear trumpet and listens / leans to the left side of the picture, still listening with the horn, eyes wide. Ligne 4 : The brass horn hangs from the satchel strap in this row.
- **Braise** : a small orange salamander inventor standing on two legs, darker orange spots, long curled tail on the left side of the picture, brown leather flying cap with round goggles, brown leather apron, satchel, small glowing amber crystal. Ligne 3 : holds the glowing amber crystal up like a small lamp and looks around / has pulled the round goggles down over the eyes and leans forward to look closely. Ligne 4 : The crystal is put away in the satchel in this row.

## Les petites bêtes

```text
Create one square sprite sheet for a children's game: exactly 16 small animals, arranged in an invisible grid of 4 columns and 4 equal rows, one animal centred in each square cell, filling about 60 percent of the cell. Each row shows one single animal, four times, as four successive moments of one looping movement. Within a row it keeps exactly the same size, the same colours, the same side view facing right and the same place in the cell: only the parts named below move.

Row 1, an orange and cream butterfly, wings beating: 1. wings fully up, touching. 2. wings half open. 3. wings spread flat. 4. wings down.
Row 2, a round friendly bumblebee, flying: 1. small wings up. 2. wings half way, body a little lower. 3. wings down. 4. wings half way, body a little higher.
Row 3, a red ladybird: 1. walking, front legs forward. 2. walking, front legs back. 3. wing cases opening. 4. wing cases wide open, thin wings spread.
Row 4, a small snail with a golden spiral shell: 1. completely hidden in the shell. 2. head coming out. 3. fully out, eyes up, smiling. 4. body stretched forward, moving on.

BACKGROUND: one single flat colour, pure magenta #FF00FF, exactly the same everywhere, including the small gaps between arms, legs, tail and body. No gradient, no texture, no shadow on the ground, no magenta or pink light on the figures.

Every figure stays completely inside its own cell, with empty space all around it, and never touches a neighbour. No grid lines, no frames, no labels, no text, no numbers, no arrows, no motion lines, no other character. Art style: hand-painted children's storybook illustration, soft gouache textures, delicate fine brown ink outlines, warm natural colours, cozy and kind, not shiny 3D, not flat vector. Square picture, highest resolution.
```

## Les effets de la cuisine

```text
Create one square sprite sheet of painted effects for a children's cooking game: exactly 16 drawings, arranged in an invisible grid of 4 columns and 4 equal rows, one drawing centred in each square cell. Each row shows one single effect at four successive moments, from left to right. The change between two neighbours must be clear at first glance. Everything is painted as solid, opaque shapes with clean edges, like paper cut-outs: nothing is blurry, see-through or glowing.

Row 1, a splash of pale blue water seen from the side: 1. a small bump with three drops. 2. a high crown of water with many drops. 3. the crown falling, drops far apart. 4. two flat rings and a last drop.
Row 2, a surprise cloud, cream and white: 1. a small round puff. 2. a big plump cloud made of round curls. 3. the same cloud breaking into five separate curls. 4. three tiny curls far apart.
Row 3, a burst of golden stars and small coloured confetti: 1. one star. 2. six stars close together. 3. twelve stars and confetti in a wide circle. 4. a few tiny stars far apart.
Row 4, steam above a hot dish, one cream-coloured curl of steam: 1. short and low. 2. taller, bending left. 3. tall, bending right. 4. a thin curl at the top.

BACKGROUND: one single flat colour, pure magenta #FF00FF, exactly the same everywhere, including the small gaps between arms, legs, tail and body. No gradient, no texture, no shadow on the ground, no magenta or pink light on the figures.

Every figure stays completely inside its own cell, with empty space all around it, and never touches a neighbour. No grid lines, no frames, no labels, no text, no numbers, no arrows, no motion lines, no other character. No bowl, no cauldron, no hands. Art style: hand-painted children's storybook illustration, soft gouache textures, delicate fine brown ink outlines, warm natural colours, cozy and kind, not shiny 3D, not flat vector. Square picture, highest resolution.
```

## Phrases de rattrapage

- Les poses se ressemblent trop : "Good. Keep the layout, the sizes and the character exactly the same. In rows 2, 3 and 4, exaggerate the poses: bigger arm movements, stronger body bends, clearer faces. Two neighbours must never look alike. Change nothing else."
- Le personnage change d’une case à l’autre : "Compare each of the 16 figures with the attached picture and correct only what differs: face, colours, clothes, accessories and their side. Keep every pose, every place and every size identical. Change nothing else."
- La taille varie : "Redraw the figures so that the head has exactly the same size in all 16 cells and the feet stand on the same ground line in each row. Keep every pose, the character and the background identical. Change nothing else."
- Le fond est un damier, ou n’est pas uni : "Replace the whole background by one single flat colour, pure magenta #FF00FF, also in the small gaps between arms, legs and body. Keep the 16 figures, their poses, their sizes and their places identical. Change nothing else."
- Seules deux ou trois cases sont ratées : "Correct only the figure in row 2, column 3: [décris la pose en anglais ou en français]. Keep the 15 other figures and the background pixel for pixel identical. Change nothing else."
