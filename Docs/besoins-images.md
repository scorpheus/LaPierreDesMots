# Besoins d'images — un seul fichier, à produire par le parent avec Gemini

Demande du parent (18-12) : « malheureusement on peut pas faire d'images, donc s'il y a besoin
d'images, il va falloir qu'on se débrouille, mais ou tout regrouper en un seul truc. Parce que je
pourrais peut-être utiliser Gemini. » Puis : « c'est des personnages, ils sont pas animés, c'est
juste une belle image. Si tu me fais 2 prompts pour des nouveaux persos, je peux le faire assez
vite là. Par contre, ce sera en JPEG et pas en PNG détouré ».

**Seul l'orchestrateur écrit ce fichier.** Les agents du chantier signalent un besoin dans leur
rapport ; il est recopié ici. Une image reçue va dans `contenu/brouillons/images-gemini/`, puis :
détourage du fond blanc relié aux bords (même méthode que `scripts/images/detourer-stades-gobi.py`),
empreinte dans `production/assets.lock.json`, contrôle au banc de revue.

Style de référence, lu sur `contenu/assets/compagnons/{filou,roc,bulle}.png` : illustration jeunesse
peinte (gouache et aquarelle douces, contour d'encre fin et brun), personnage en pied de trois quarts,
grands yeux brillants, sourire doux, un accessoire d'explorateur (sacoche de cuir, foulard, loupe),
fond blanc uni, légère ombre au sol, format portrait environ 2:3.

## 1. Deux nouveaux compagnons (T27 : un compagnon par région)

**Livrés le 18 déc.** par le parent (« J'ai mis Nenu et Braise »), JPEG 1664 × 2496 :
`contenu/brouillons/images-gemini/{nenu,braise}.jpeg`. Détourés par
`scripts/images/detourer-compagnons.py` → `contenu/assets/compagnons/nenu.png` (401 × 600) et
`braise.png` (503 × 600), inscrits au verrou (`compagnon.nenu.v1`, `compagnon.braise.v1`). Planche
de contrôle à côté des quatre autres : `bac-a-sable/compagnons-gemini/planche.png`, détourage net,
style cohérent. **Pas encore branchés** : type `CodeCompagnon`, `compagnons.json`, voix, port
local et tests listent quatre compagnons ; c'est le lot M (T27), avec le recalibrage de Gobi.

Noms, valeurs et domaines : **proposition de Claude, à valider ou à changer par le parent.** Ils
complètent `contenu/monde/compagnons.json` (Filou, Roc, Plume, Bulle) et la v2 § 4.3.

### 1.1 Marais Jumeau — « Nénu », petite rainette musicienne

- Valeur : l'écoute. Domaine : les sons jumeaux (an, on, in, ou, oi : deux lettres pour un son).
- Couleur dominante : vert tendre (Bulle est déjà bleue et aquatique).

```text
A children's storybook illustration of a small, friendly tree frog character named Nénu, the companion of a misty marsh in a French reading game for a 7-year-old child. Full body, standing upright on two legs in a gentle three-quarter front view, centered, the whole character visible from the top of the head to the feet with some margin around it. Nénu has soft leaf-green skin with a pale cream belly and a few tiny darker green speckles on the back, very large round glossy dark eyes with bright white highlights, rosy cheeks and a warm, shy, attentive smile. She wears a small round hat made from a water-lily leaf with one tiny pink water-lily flower on the side, and a little woven reed scarf around the neck. Across her body she carries a small worn brown leather satchel on a strap, in the same style as the satchel of a fennec fox explorer. In one hand she holds a short reed flute; with the other hand she cups an old brass listening horn shaped like a seashell up to the side of her head, as if listening very carefully to a sound. Two tiny round water droplets float in the air near the listening horn. Art style: hand-painted children's book illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm muted natural palette, cozy and kind, not scary, not shiny 3D, no cartoon flat vector style. Plain pure white background, only a very light soft grey shadow on the ground under the feet. No text, no letters, no logo, no frame, no border, no scenery, no other character. Vertical portrait format, about 2 by 3.
```

### 1.2 Le Volcan — « Braise », petite salamandre forgeronne

- Valeur : la persévérance. Domaine : les lettres rares (eau, ch, qu, ph, ill, gn).
- Couleur dominante : orange chaud et rouge braise.

```text
A children's storybook illustration of a small, friendly fire salamander character named Braise, the companion of a gentle volcano in a French reading game for a 7-year-old child. Full body, standing upright on its two back legs in a gentle three-quarter front view, centered, the whole character visible from the top of the head to the tip of the tail with some margin around it. Braise has smooth warm orange skin with soft rounded spots in deep red and golden yellow that glow very slightly like warm embers, a long curled tail, very large round glossy dark eyes with bright white highlights, rosy cheeks and a proud, determined, cheerful smile. It wears a small brown leather blacksmith apron with a little pocket, slightly too big for it, and a pair of small round goggles pushed up on top of its head. Across its body it carries a small worn brown leather satchel on a strap, in the same style as the satchel of a fennec fox explorer. In one hand it holds a tiny blacksmith hammer; in the other hand it proudly holds up a small glowing crystal shaped like a rough gemstone. Two or three tiny friendly sparks float in the air near the crystal. Art style: hand-painted children's book illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm muted natural palette, cozy and kind, not scary, no flames on the body, not shiny 3D, no cartoon flat vector style. Plain pure white background, only a very light soft grey shadow on the ground under the feet. No text, no letters, no logo, no frame, no border, no scenery, no other character. Vertical portrait format, about 2 by 3.
```

Conseil de production : demander la même image deux ou trois fois et garder la plus proche de
Filou et Roc. Le fond doit rester blanc uni : c'est lui qui permet le détourage automatique.

## 2. À venir

- E23 (`galeries-11`, paires b/p) : précisé le 18 déc. par le lot paires du chantier. Cartes
  512 × 512, même style que `contenu/assets/cartes/cite/` (gouache, objet seul, centré, fond blanc
  uni) : **bain** (une baignoire avec de la mousse), **boule** (une balle), **poule** (une poule
  entière), **bol** (un bol vide), **pot** (un pot en terre ou de confiture). « pain » existe déjà
  (`contenu/assets/cartes/marais/pain.png`). « bas » et « pas » : difficiles à dessiner sans
  ambiguïté, paire retirée, accord du parent le 25 déc. 2026. Prompts écrits dans
  `Docs/prompts-images-gemini.md` ; l'exercice change quand les cinq dessins sont là.
- E64, E74 : textes réécrits le 18 déc. sur les images existantes : aucune image nécessaire.
- Pose joyeuse de Gobi déclinée sur 10 stades (L-7 du bilan d'octobre) : à préciser.

## 3. La Vallée des Nombres redessinée (23 déc. 2026)

Demande du parent (23-12) : « S'il faut du décor ou des images, prépare aussi quelque part tout les
prompts pour les images pour Gemini ». Les 27 prompts ci-dessous sont aussi dans l'artefact de la
maquette, avec un bouton pour les copier. Aucun n'est indispensable : la maquette a déjà un dessin à
la place de chacun. Source : `bac-a-sable/redesign-2026-12-23/prompts.py`.

- Réception : `contenu/brouillons/images-gemini/<fichier>.jpeg`, puis détourage et verrou (voir en tête).
- **Jamais de nombre dans l'image** : le jeu l'écrit. Restent dessinés par le code, parce qu'ils
  doivent être exacts : horloges, pièces et billets, règle, graphique, fractions, position des clous.

### À faire en premier

Un décor et huit objets. Ce sont eux qui changent le plus ce que voit l’enfant.

**L’entrée de la Vallée** (`vallee-entree`). Le fond de l’écran où il choisit son chemin, vert uni aujourd’hui.

```text
A wide painted background for a French maths game for a 7-year-old child: a gentle green valley seen from a low hill, where one sandy path arrives from the bottom center and opens like a fan into six smaller paths. Each small path leads to a tiny place far away: a blue river with stepping stones, a village market with striped awnings, a stone clock tower with a completely blank dial, a vegetable garden in neat rows, a watermill with a wooden wheel, and a little building site with wooden scaffolding. The six places are small, clearly separate and evenly spread from left to right. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

**Le sac** (`sac`). Les graines, les charrettes et le partage. Le jeu écrit 100 dessus.

```text
A single object for a French maths game for a 7-year-old child: a plump burlap grain sack standing upright, tied at the top with a simple rope, seen straight from the front. The belly of the sack is large, smooth, plain and empty, because the game will write a number on it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La caisse** (`caisse`). Les graines : une caisse vaut 10.

```text
A single object for a French maths game for a 7-year-old child: a small square wooden garden crate made of light brown slats, seen exactly from the front, closed, with one wide smooth plank in the middle left empty, because the game will write a number on it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La graine** (`graine`). Les graines : une graine vaut 1.

```text
A single object for a French maths game for a 7-year-old child: one single big plump brown bean seed, slightly tilted, with a small soft highlight. It is a very simple rounded shape. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La charrette** (`charrette`). Les charrettes et le partage. Le jeu pose les sacs dedans.

```text
A single object for a French maths game for a 7-year-old child: an empty wooden farm cart seen exactly from the side, perfectly horizontal, with a long low rectangular box, short side walls, an open top and two small round wooden wheels. The inside of the box is empty and the front side wall is low and plain, because the game will place grain sacks standing in it. No horse and no handles. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Horizontal format, 3 by 2.
```

**Le train** (`train`). Le voyage : il roule vers la droite.

```text
A single object for a French maths game for a 7-year-old child: a small friendly toy-like steam train seen exactly from the side, driving to the right, with one blue locomotive with a short round chimney and one yellow wagon attached behind it. The wheels are all on the same straight horizontal line. No rails and no smoke. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Horizontal format, 2 by 1.
```

**La maison d’arrivée** (`maison-gare`). Le voyage : le train doit s’arrêter là.

```text
A single object for a French maths game for a 7-year-old child: a very small country train station house seen exactly from the front, cream stone walls, a red tiled roof, one round-topped wooden door in the middle and one little window on each side, with a flower box. The bottom edge is perfectly horizontal. No clock and no sign. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La pancarte** (`pancarte`). Les pancartes : le jeu écrit le nombre.

```text
A single object for a French maths game for a 7-year-old child: a garden sign made of one wide smooth pale wooden board, nailed on a single straight wooden stake with a pointed lower end, seen exactly from the front and perfectly vertical. The board is large, plain and completely empty, because the game will write a number on it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Vertical format, 2 by 3.
```

**La bourse** (`bourse`). Deux objets : l’argent à dépenser.

```text
A single object for a French maths game for a 7-year-old child: a small round brown leather coin purse with a flap, a brass button and a thin leather cord, plump as if it were full of coins, seen from the front. No coins are visible. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Ensuite, le chantier et la rivière

Le jeu les fait bouger, les coupe ou les allonge : il faut les voir bien de face.

**La planche** (`planche`). La scie et le pont. Le jeu la coupe à la bonne longueur.

```text
A single object for a French maths game for a 7-year-old child: one long straight wooden plank lying perfectly horizontal, seen exactly from the front, with the same height from one end to the other, straight cut ends, a warm honey colour and thin regular wood grain along its whole length. No knots, no nails and no cracks, because the game will cut it at any place. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Very wide horizontal format, 4 by 1 if possible, otherwise 16 by 9 with the plank in the middle.
```

**Le mur** (`mur`). La scie : le jeu y creuse le trou à combler.

```text
A single object for a French maths game for a 7-year-old child: one long low piece of old village stone wall, seen exactly from the front, perfectly horizontal, made of regular beige stones with thin pale joints, with a flat top, a flat bottom and straight ends. No plants, no window and no hole. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Very wide horizontal format, 4 by 1 if possible, otherwise 16 by 9 with the wall in the middle.
```

**Le pied de la balance** (`balance-pied`). La balance, pièce 1 sur 3 : elle ne bouge pas.

```text
A single object for a French maths game for a 7-year-old child: only the stand of an old market balance scale: one straight vertical brass column on a wide dark wooden base, with a small round brass pivot at the very top. Seen exactly from the front and perfectly symmetrical. The horizontal beam, the chains and the pans are absent, because the game adds them separately. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Vertical format, 2 by 3.
```

**Le bras de la balance** (`balance-bras`). La balance, pièce 2 sur 3 : elle penche.

```text
A single object for a French maths game for a 7-year-old child: only the horizontal beam of an old market balance scale: one long slim brass bar, perfectly horizontal and perfectly symmetrical, with a round hole exactly in the middle and a small hook at each end. The stand, the chains and the pans are absent, because the game adds them separately. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Very wide horizontal format, 4 by 1 if possible, otherwise 16 by 9 with the bar in the middle.
```

**Le plateau de la balance** (`balance-plateau`). La balance, pièce 3 sur 3 : le jeu s’en sert deux fois.

```text
A single object for a French maths game for a 7-year-old child: only one hanging pan of an old market balance scale: a shallow round brass dish seen from the side, held by two thin straight chains that meet at one small ring at the top, forming a tall triangle. The dish is empty and perfectly horizontal. The beam and the stand are absent. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**Le poids** (`poids`). La balance : le jeu écrit 500 g, 200 g ou 100 g.

```text
A single object for a French maths game for a 7-year-old child: one old cast-iron market weight, dark blue-grey, shaped like a short wide block that is a little narrower at the top, with a small handle ring on top, seen exactly from the front. Its front face is large, smooth, plain and empty, because the game will write a number on it in white. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**Le bloc de pierre** (`bloc-pierre`). La balance : ce que l’on pèse.

```text
A single object for a French maths game for a 7-year-old child: one square block of beige building stone with slightly rounded corners, seen exactly from the front, with a large, smooth, plain and empty front face, because the game will write a number on it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La planche à clous** (`planche-clous`). Le quatrième clou : le jeu place les clous.

```text
A single object for a French maths game for a 7-year-old child: one large flat rectangular wooden workshop board seen exactly from above, light warm brown, with soft regular wood grain and slightly rounded corners. Its surface is completely empty: no nails, no holes, no lines and no string, because the game will place them. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Horizontal format, 4 by 3.
```

**Le battant de la porte** (`porte-battant`). La porte à code : le jeu le retourne pour faire l’autre côté.

```text
A single object for a French maths game for a 7-year-old child: only the left half of an old double stone door, one tall heavy grey stone panel seen exactly from the front, with a straight right edge, a top that curves like the left half of a round arch, three carved horizontal lines and a few soft moss spots. No handle, no wall and no arch around it. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Vertical format, 1 by 2.
```

### Pour varier le marché

Quatre objets chers, pour que les grands prix paraissent normaux.

**Le cerf-volant** (`cerf-volant`). Payer, Deux objets, Rendre la monnaie.

```text
A single object for a French maths game for a 7-year-old child: a diamond-shaped paper kite, red and yellow, with a short curled tail with three little bows, slightly tilted. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**Le chapeau de paille** (`chapeau`). Payer, Deux objets, Rendre la monnaie.

```text
A single object for a French maths game for a 7-year-old child: a wide straw sun hat with a blue ribbon, seen from the front and slightly from above. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**La lanterne** (`lanterne`). Payer, Deux objets, Rendre la monnaie.

```text
A single object for a French maths game for a 7-year-old child: a small explorer's lantern with a brass frame, warm yellow glass and a round handle on top, seen from the front. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

**Le tambour** (`tambour`). Payer, Deux objets, Rendre la monnaie.

```text
A single object for a French maths game for a 7-year-old child: a small child's drum, red with golden zigzag cords and two wooden drumsticks resting on top of it, seen from the front and slightly from above. The object is alone, centered, fully visible with a clear margin all around it, and easy to recognise at a very small size on a tablet, so its silhouette is simple and strong. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. Plain pure white background, completely empty, with no shadow on the ground, so that the object can be cut out automatically; every pale part of the object has a clear brown outline that separates it from the white. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No scenery, no character, no hand, no second object. Square format, 1 by 1.
```

### Seulement si un décor ne te plaît pas

Ces cinq décors sont déjà peints, tu les vois plus haut. Ne les refais que si tu réponds non.

**Le marché** (`decor-marche`). Fond du chemin et de ses exercices.

```text
A wide painted background for a French maths game for a 7-year-old child: the small paved square of a southern village on market day. On the left and right edges, wooden stalls with red and cream striped awnings, baskets of fruit and vegetables and flower pots. In the center, an empty square of pale paving stones. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

**L’horloge** (`decor-horloge`). Fond du chemin et de ses exercices.

```text
A wide painted background for a French maths game for a 7-year-old child: a quiet village terrace beside an old stone bell tower standing on the right side. The tower has one large round clock dial that is completely blank, with no hands and no marks. On the left, an old olive tree and climbing flowers. In the center, an empty terrace of pale stones above the valley. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

**Le jardin** (`decor-jardin`). Fond du chemin et de ses exercices.

```text
A wide painted background for a French maths game for a 7-year-old child: a sunny terraced vegetable garden. On the left and right edges, leafy plants, flowers, clay pots and a watering can beside a low stone wall. In the center, a wide empty area of raked brown soil. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

**Le moulin** (`decor-moulin`). Fond du chemin et de ses exercices.

```text
A wide painted background for a French maths game for a 7-year-old child: an old stone watermill beside a clear stream, with its big wooden wheel on the right side and a small waterfall. On the left, trees and wild flowers. In the center, an empty meadow of short grass and a sandy path. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

**Le chantier** (`decor-chantier`). Fond du chemin et de ses exercices.

```text
A wide painted background for a French maths game for a 7-year-old child: a small, tidy village building site where a stone house is being built. On the right side, unfinished stone walls and simple wooden scaffolding. On the left, a neat pile of planks and stone blocks. In the center, a wide empty area of flat sandy ground. The game places its own buttons and boards on top, so the middle of the picture is calm, open and simple, with few details and soft contrast, while the richer details stay on the left and right edges and in the upper third. The lower third is a quiet, readable ground. The picture must still work when it is cropped to a tall vertical strip around its center, and it must still read well when it is turned to grey, so light and dark areas are clearly separated. Bright gentle morning light, blue mountains far away, a small friendly valley. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm sunny natural palette of a small southern mountain village, cozy and kind, not shiny 3D, not flat vector, not photographic. No text, no letters, no numbers, no digits, no logo, no signature, no frame, no border. No people, no animals, no characters, no writing on any sign. Horizontal landscape format, 3 by 2, high resolution.
```

## 4. Les boutons de la carte du monde (23 déc. 2026, T67)

Demande du parent : « faudrait les faire plus, stylisés, mais peut-être remettre dans Gemini des prompts pour
les mettre les images ou retrouver les images qu'on a déjà fait ». Les boutons montrent déjà des morceaux des
dessins du jeu (carte peinte, campement, rivière des maths). Ces images les remplaceraient, aucune n'est
indispensable. Réception : `contenu/brouillons/images-gemini/<fichier>.jpeg`.

**Le campement** (`bouton-campement`)

```text
A small square button picture for a French reading game for a 7-year-old child: a blue canvas tent with a small glowing campfire in front of it, in a green forest. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**L’histoire** (`bouton-histoire`)

```text
A small square button picture for a French reading game for a 7-year-old child: a round grey ancient stone disc carved with leaves, broken by bright golden glowing cracks, on green grass. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**Changer de joueur** (`bouton-joueurs`)

```text
A small square button picture for a French reading game for a 7-year-old child: two smiling children seen from the shoulders up, side by side, one with a yellow shirt and one with a blue shirt. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**La Clairière** (`bouton-clairiere`)

```text
A small square button picture for a French reading game for a 7-year-old child: a sunny forest clearing with round green trees, soft grass and a few blue flowers. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**Les Galeries** (`bouton-galeries`)

```text
A small square button picture for a French reading game for a 7-year-old child: the entrance of a small cave surrounded by big purple crystals. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**Le Marais Jumeau** (`bouton-marais`)

```text
A small square button picture for a French reading game for a 7-year-old child: a calm turquoise pond with two identical water lilies and tall reeds. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**La Forêt Muette** (`bouton-foret`)

```text
A small square button picture for a French reading game for a 7-year-old child: three round purple magical trees in a quiet pink light. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**Le Volcan** (`bouton-volcan`)

```text
A small square button picture for a French reading game for a 7-year-old child: a small friendly brown volcano with thin orange lava streams. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**La Cité des Histoires** (`bouton-cite`)

```text
A small square button picture for a French reading game for a 7-year-old child: a small golden sandstone city with one tall tower and a green cactus. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**La Vallée des Nombres** (`bouton-vallee`)

```text
A small square button picture for a French reading game for a 7-year-old child: a blue river with five round stepping stones crossing a green valley. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

**Bientôt, région fermée** (`sceau-bientot`)

```text
A small square button picture for a French reading game for a 7-year-old child: a soft fluffy grey-blue cloud of mist sleeping peacefully, with a very faint path disappearing into it. One single clear subject, large and centered, simple strong silhouette, easy to recognise at 48 pixels on a tablet, very simple soft background that fills the whole square. Art style: hand-painted children's storybook illustration, soft gouache and watercolor textures, delicate fine brown ink outlines, gentle shading, warm natural colours, cozy and kind, not shiny 3D, not flat vector, not photographic. Square format, 1 by 1. No text, no letters, no numbers, no logo, no signature, no frame, no border.
```

## 5. Tout réunir pour Gemini (23 déc. 2026)

Les 38 prompts restants (refonte de la carte, de l’histoire, du campement et du coffre, jardin, boutons) sont sur une
page privée où chacun se copie et se coche : https://claude.ai/artifact/JbyCrAyQqK14CXxdMWyHTd. Texte complet et noms :
[prompts-images-gemini.md](prompts-images-gemini.md). Les images reçues : `contenu/brouillons/images-gemini/<nom>.jpeg`.

## 6. Trois décors pour les nouveaux chemins de maths (30 déc. 2026, facultatif)

Aussi sur la page à cocher : https://claude.ai/artifact/JbyCrAyQqK14CXxdMWyHTd (32 images à faire, 30 déc.).
Les chemins empruntent pour l'instant un décor de région de lecture. Images à déposer dans
`contenu/brouillons/images-gemini/<nom>.jpeg`.

**Les formes** (`chemin-formes`)

```text
A wide background picture for a maths game for a 7-year-old child: a sunlit crystal cave whose rocks and crystals naturally look like simple geometric solids, cubes, pyramids, prisms and spheres, with a soft winding sandy path crossing the cave from the lower left to the upper right. Art style: hand-painted children's storybook illustration, soft gouache and watercolour textures, warm gentle light, clean readable shapes, calm uncluttered centre where round stepping stones will be placed over the picture. Wide landscape format, 16:9. No people, no animals, no text, no letters, no numbers.
```

**Le village** (`chemin-village`)

```text
A wide background picture for a maths game for a 7-year-old child: a small cheerful village seen slightly from above, with neat rows of colourful little houses, square gardens, a stone bridge over a stream and a big round tree in the village square, and a pale winding path crossing it from the lower left to the upper right. Art style: hand-painted children's storybook illustration, soft gouache and watercolour textures, warm gentle light, clean readable shapes, calm uncluttered centre where round stepping stones will be placed over the picture. Wide landscape format, 16:9. No people, no animals, no text, no letters, no numbers.
```

**Les histoires** (`chemin-histoires`)

```text
A wide background picture for a maths game for a 7-year-old child: a cosy open-air library in a meadow, with tall wooden bookshelves under the trees, big closed books used as steps, lanterns and cushions, and a pale winding path crossing it from the lower left to the upper right. Art style: hand-painted children's storybook illustration, soft gouache and watercolour textures, warm gentle light, clean readable shapes, calm uncluttered centre where round stepping stones will be placed over the picture. Wide landscape format, 16:9. No people, no animals, no text, no letters, no numbers.
```
