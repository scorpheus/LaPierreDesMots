/** Où en est l'enfant sur les chemins. Tout se déduit des pierres finies. */
import { PIERRES_PAR_CHEMIN, estUneSuite, lieuDuChemin, suiteDuLieu, type CodeChemin, type CodeLieu } from './types.js';

/** Une pierre finie et son meilleur résultat. */
export interface PierreFinie { readonly chemin: CodeChemin; readonly rang: number; readonly etoiles: number }
export interface EtatChemins { readonly generationMaths: number; readonly pierres: readonly PierreFinie[] }
export interface FinirPierre {
  readonly profilId: string;
  readonly generationMaths: number;
  /** Stable pendant les réémissions de la même pierre finie. */
  readonly cleGeste: string;
  readonly chemin: CodeChemin;
  readonly rang: number;
  readonly erreurs: number;
  readonly aideUtilisee: boolean;
  /** Le temps passé sur la pierre, pour la page des parents. Absent d'une commande d'avant sa mesure. */
  readonly dureeMs?: number;
}

export const etoilesDePierre = (pierres: readonly PierreFinie[], chemin: CodeChemin, rang: number): number =>
  pierres.find((p) => p.chemin === chemin && p.rang === rang)?.etoiles ?? 0;

/** Un lieu est toujours ouvert ; sa suite s'ouvre quand son premier chemin est fini. */
export const cheminOuvert = (pierres: readonly PierreFinie[], chemin: CodeChemin): boolean =>
  !estUneSuite(chemin) || prochainePierre(pierres, lieuDuChemin(chemin)) === null || pierres.some((p) => p.chemin === chemin);

/** La première pierre est ouverte avec son chemin ; les autres s'ouvrent quand la précédente est finie. */
export const pierreOuverte = (pierres: readonly PierreFinie[], chemin: CodeChemin, rang: number): boolean =>
  (rang === 0 && cheminOuvert(pierres, chemin)) || etoilesDePierre(pierres, chemin, rang) > 0 || (rang > 0 && etoilesDePierre(pierres, chemin, rang - 1) > 0);

export const pierresFiniesDe = (pierres: readonly PierreFinie[], chemin: CodeChemin): number =>
  pierres.filter((p) => p.chemin === chemin).length;

export const ETOILES_PAR_PIERRE = 3;
export const ETOILES_PAR_CHEMIN = PIERRES_PAR_CHEMIN * ETOILES_PAR_PIERRE;
export const etoilesDuChemin = (pierres: readonly PierreFinie[], chemin: CodeChemin): number =>
  pierres.reduce((total, p) => (p.chemin === chemin ? total + p.etoiles : total), 0);
/** Les dix-huit étoiles : la couronne du chemin. */
export const aToutesLesEtoiles = (pierres: readonly PierreFinie[], chemin: CodeChemin): boolean =>
  etoilesDuChemin(pierres, chemin) >= ETOILES_PAR_CHEMIN;

/** La pierre finie qui a le moins d'étoiles, la première en cas d'égalité ; `null` quand il n'en reste aucune à prendre. */
export function pierreARejouer(pierres: readonly PierreFinie[], chemin: CodeChemin): number | null {
  const incompletes = pierres.filter((p) => p.chemin === chemin && p.etoiles < ETOILES_PAR_PIERRE);
  return [...incompletes].sort((x, y) => x.etoiles - y.etoiles || x.rang - y.rang)[0]?.rang ?? null;
}

/** La pierre à jouer : la première qui n'est pas finie, ou `null` quand le chemin est complet. */
export function prochainePierre(pierres: readonly PierreFinie[], chemin: CodeChemin): number | null {
  for (let rang = 0; rang < PIERRES_PAR_CHEMIN; rang += 1) if (etoilesDePierre(pierres, chemin, rang) === 0) return rang;
  return null;
}

/** Le chemin sur lequel un lieu s'ouvre : le premier tant qu'il n'est pas fini, puis sa suite. */
export function cheminCourant(pierres: readonly PierreFinie[], lieu: CodeLieu): CodeChemin {
  const suite = suiteDuLieu(lieu);
  return suite !== null && prochainePierre(pierres, lieu) === null ? suite : lieu;
}
/** Le numéro écrit sur la pierre : la suite continue de 7 à 12. */
export const numeroDePierre = (chemin: CodeChemin, rang: number): number => rang + 1 + (estUneSuite(chemin) ? PIERRES_PAR_CHEMIN : 0);
