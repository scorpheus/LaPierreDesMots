/** Ce qui reste d'une partie à l'autre. Une étoile gagnée ne se reprend jamais. */
import type { Bilan, EtatGrilles, GarderGrille } from './types.js';

export const GRILLES_VIDES: EtatGrilles = { finies: [], enCours: {} };
/** Le même barème que les chemins de maths. */
export const etoilesGrille = ({ erreurs, aideUtilisee }: Bilan): number => 3 - (aideUtilisee ? 1 : 0) - (erreurs > 0 ? 1 : 0);

export function garderGrille(etat: EtatGrilles, { grille, trouves, erreurs, aideUtilisee, finie }: Omit<GarderGrille, 'profilId'>): EtatGrilles {
  if (!finie) return { ...etat, enCours: { ...etat.enCours, [grille]: { trouves, erreurs, aideUtilisee } } };
  const { [grille]: _finie, ...enCours } = etat.enCours;
  const etoiles = Math.max(etoilesGrille({ erreurs, aideUtilisee }), etoilesDe(etat, grille));
  return { finies: [...etat.finies.filter((f) => f.grille !== grille), { grille, etoiles }], enCours };
}
export const etoilesDe = (etat: EtatGrilles, grille: string): number => etat.finies.find((f) => f.grille === grille)?.etoiles ?? 0;

/** Celle qui est commencée, puis une neuve, puis celle qui a le moins d'étoiles, la plus ancienne d'abord. */
export function prochaineGrille<G extends { readonly code: string }>(grilles: readonly G[], etat: EtatGrilles): G {
  const faites = etat.finies.filter((f) => grilles.some((g) => g.code === f.grille));
  const moins = Math.min(...faites.map((f) => f.etoiles));
  const ancienne = faites.find((f) => f.etoiles === moins)?.grille;
  return grilles.find((g) => etat.enCours[g.code] !== undefined) ?? grilles.find((g) => faites.every((f) => f.grille !== g.code)) ?? grilles.find((g) => g.code === ancienne)!;
}
