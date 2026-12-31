/**
 * L'HABIT DES CIBLES, PAR DÉCOR — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `attrape`, et un repli : ce qu'on attrape, et où va ce qui est pris.
 * Aucun exercice n'est nommé ici. L'habit est peint, posé par attrape.css ; la grille mesurée ne le connaît que
 * par la place qu'il demande autour du mot.
 */

export type Habit = 'poisson' | 'luciole' | 'feuille' | 'etoile';

export interface LieuAttrape {
  readonly habit: Habit;
  /** Place demandée autour du bouton, en px, de chaque côté : queue, ailes, tige, branches. */
  readonly orne: { readonly x: number; readonly y: number };
  /** Tirées de l'identifiant de la cible, jamais de sa réponse. */
  readonly teintes: readonly string[];
  /** L'habit peint, un par teinte, dans le même ordre (`assets/decoupes`). */
  readonly peints: readonly string[];
  /** Où les mots pris se rangent ; `null` : ils restent où ils étaient, dans le ciel. */
  readonly recolte: 'seau' | 'lanterne' | 'nid' | null;
}

const LIEUX: Readonly<Record<string, LieuAttrape>> = {
  'clairiere.lucioles': { habit: 'luciole', orne: { x: 30, y: 8 }, teintes: ['#ffd23f'], peints: ['prise-luciole'], recolte: 'lanterne' },
  'foret.feuilles': { habit: 'feuille', orne: { x: 30, y: 16 }, teintes: ['#e8a23a', '#dd7440', '#a3b84a'], peints: ['appui-feuille', 'appui-feuille', 'appui-feuille'], recolte: 'nid' },
  'marais.poissons': { habit: 'poisson', orne: { x: 34, y: 18 }, teintes: ['#ff9d57', '#58bfe3', '#f286ab', '#8fbf6a'], peints: ['peche-orange', 'peche-bleu', 'peche-rose', 'peche-vert'], recolte: 'seau' },
  'volcan.etoiles-filantes': { habit: 'etoile', orne: { x: 26, y: 12 }, teintes: ['#ffd23f'], peints: ['prise-etoile'], recolte: null },
};

const REPLI = LIEUX['clairiere.lucioles'] as LieuAttrape;

export function lieuAttrape(habillage: string): LieuAttrape {
  return LIEUX[habillage] ?? REPLI;
}
