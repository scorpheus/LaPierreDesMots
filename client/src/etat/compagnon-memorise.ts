/**
 * QUI VIENT AVEC TOI, RETENU SUR L'APPAREIL (T70) : « le dernier choisi reste choisi ».
 *
 * Une préférence d'appareil, comme le joueur retenu (`profil-memorise.ts`) : rien n'en dépend dans la
 * progression. On n'écrit que les choix de l'enfant, jamais une valeur par défaut.
 */
const cleDe = (profil: string): string => `pierre.compagnon.${profil}`;

/** Le code de Gobi dans cette préférence : partout ailleurs, partir avec Gobi seul se note `null`. */
export const GOBI_SEUL = 'gobi';

/** Le dernier choix de ce joueur, `GOBI_SEUL` compris, ou `null` s'il n'a jamais choisi. */
export function lireCompagnonMemorise(profil: string): string | null {
  try {
    const brut = globalThis.localStorage?.getItem(cleDe(profil)) ?? null;
    return brut === null || brut.trim() === '' ? null : brut;
  } catch {
    return null;
  }
}

export function memoriserCompagnon(profil: string, code: string): void {
  try {
    globalThis.localStorage?.setItem(cleDe(profil), code);
  } catch {
    // Sans stockage, le choix vaut pour cet écran seulement. Rien n'est perdu.
  }
}
