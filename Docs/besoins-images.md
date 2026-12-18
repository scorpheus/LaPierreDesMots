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
  ambiguïté, question posée au parent (retirer la paire ?). Prompts à écrire quand il décide.
- E64, E74 : textes réécrits le 18 déc. sur les images existantes : aucune image nécessaire.
- Pose joyeuse de Gobi déclinée sur 10 stades (L-7 du bilan d'octobre) : à préciser.
