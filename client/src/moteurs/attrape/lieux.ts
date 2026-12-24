/**
 * L'HABIT DES CIBLES, PAR DÉCOR — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `attrape`, et un repli : ce qu'on attrape, et où va ce qui est pris.
 * Aucun exercice n'est nommé ici. L'habit est dessiné dans attrape.css ; la grille mesurée ne le connaît que
 * par la place qu'il demande autour du mot.
 */

export type Habit = 'poisson' | 'luciole' | 'feuille' | 'etoile';

export interface LieuAttrape {
  readonly habit: Habit;
  /** Place demandée autour du bouton, en px, de chaque côté : queue, ailes, tige, branches. */
  readonly orne: { readonly x: number; readonly y: number };
  /** Tirées de l'identifiant de la cible, jamais de sa réponse. */
  readonly teintes: readonly string[];
  /** Où les mots pris se rangent ; `null` : ils restent où ils étaient, dans le ciel. */
  readonly recolte: 'seau' | 'lanterne' | 'nid' | null;
}

const LIEUX: Readonly<Record<string, LieuAttrape>> = {
  'clairiere.lucioles': { habit: 'luciole', orne: { x: 30, y: 8 }, teintes: ['#ffd23f'], recolte: 'lanterne' },
  'foret.feuilles': { habit: 'feuille', orne: { x: 26, y: 8 }, teintes: ['#e8a23a', '#dd7440', '#a3b84a'], recolte: 'nid' },
  'marais.poissons': { habit: 'poisson', orne: { x: 34, y: 12 }, teintes: ['#ff9d57', '#58bfe3', '#f286ab'], recolte: 'seau' },
  'volcan.etoiles-filantes': { habit: 'etoile', orne: { x: 26, y: 12 }, teintes: ['#ffd23f'], recolte: null },
};

const REPLI = LIEUX['clairiere.lucioles'] as LieuAttrape;

export function lieuAttrape(habillage: string): LieuAttrape {
  return LIEUX[habillage] ?? REPLI;
}
