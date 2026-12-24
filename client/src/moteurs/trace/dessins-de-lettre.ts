/**
 * T88 — le dessin qu'une lettre réveille quand elle est tracée. Une donnée, avec les images du jeu.
 * Une lettre absente d'ici s'allume seulement : jamais un dessin qui ne commence pas par elle.
 */
export const DESSINS_DE_LETTRE: Readonly<Record<string, { readonly asset: string; readonly mot: string }>> = {
  b: { asset: 'assets/decoupes/ballon.webp', mot: 'ballon' },
  d: { asset: 'assets/cartes/volcan/dauphin.png', mot: 'dauphin' },
  p: { asset: 'assets/decoupes/pain.webp', mot: 'pain' },
};
