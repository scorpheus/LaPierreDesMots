import { jourEnNombre } from '@pierre/partage/parent';

const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Le 1ᵉʳ janvier 1970, jour zéro du calcul, était un jeudi. */
export const nomDuJour = (jour: string): string => JOURS[(((jourEnNombre(jour) + 3) % 7) + 7) % 7]!;
export const nomDuMois = (mois: string): string => MOIS[Number(mois.slice(5, 7)) - 1] ?? mois;
