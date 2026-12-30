// Écrit par `scripts/sprites/decouper-planches-gemini.py`. Ne pas corriger à la main.

/** `portrait` : la taille de l’image fixe. `pose` : où une pose de la bande s’y pose (x, y, largeur, hauteur). */
export const BANDES = {
  filou: { portrait: [422, 596], pose: [-42.6, -27.3, 513.2, 611.4] },
  roc: { portrait: [426, 582], pose: [-83.7, -18.0, 606.4, 586.1] },
  plume: { portrait: [432, 589], pose: [-45.7, -43.3, 500.1, 617.0] },
  bulle: { portrait: [454, 598], pose: [-7.9, -35.5, 547.0, 636.2] },
  braise: { portrait: [503, 600], pose: [-4.2, -29.6, 530.1, 622.8] },
  nenu: { portrait: [401, 600], pose: [-79.0, -30.6, 520.9, 623.9] },
} as const;

/** La taille d’une pose, pour les effets et les petites bêtes. */
export const TAILLES = {
  plouf: [422, 281],
  nuage: [419, 411],
  etoiles: [418, 400],
  vapeur: [235, 402],
  papillon: [423, 476],
  bourdon: [350, 367],
  coccinelle: [416, 326],
  escargot: [411, 248],
} as const;
