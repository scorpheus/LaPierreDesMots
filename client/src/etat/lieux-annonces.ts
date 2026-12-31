/**
 * Les lieux de la carte que la petite fenêtre a déjà présentés à ce joueur (parent, 31 déc. 2026).
 * Comme le compagnon mémorisé : sur cet appareil seulement. Perdu, il coûte une fenêtre montrée deux fois.
 */
const cleDe = (profil: string): string => `pierre.lieux-annonces.${profil}`;

export function lireLieuxAnnonces(profil: string): readonly string[] {
  try { return (globalThis.localStorage?.getItem(cleDe(profil)) ?? '').split(' ').filter(Boolean); } catch { return []; }
}
export function memoriserLieuxAnnonces(profil: string, codes: readonly string[]): void {
  try { globalThis.localStorage?.setItem(cleDe(profil), codes.join(' ')); } catch { /* navigation privée : la fenêtre reviendra */ }
}
