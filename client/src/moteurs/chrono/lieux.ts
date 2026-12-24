/**
 * OÙ SE POSE LE FILM — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Les cases dessinées de chaque illustration : la pellicule, les losanges du vitrail, les pierres claires
 * de la fresque, les cases gravées de la frise. Des DONNÉES, relevées sur `contenu/assets/decors/exercices`,
 * en pour cent de l'illustration 3:2. Un habillage inconnu reçoit une bande de cases égales.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

export interface CaseDuLieu {
  /** Le milieu de la case. */
  readonly point: PointDuLieu;
  readonly largeur: number;
  readonly hauteur: number;
}

export interface LieuDuFilm {
  /** La découpe de l'image posée (`chrono.css`, `data-forme`). */
  readonly forme: 'vue' | 'losange' | 'pierre' | 'gravee' | 'bande';
  readonly cases: readonly CaseDuLieu[];
  /** La part du dessin qui doit rester à découvert, du haut au bas : au-delà, les cartes peuvent se poser. */
  readonly utile: readonly [haut: number, bas: number];
  /** Une case de plus que d'images : la fin du film. */
  readonly fin?: CaseDuLieu;
}

export const LIEUX_DU_FILM: Readonly<Record<string, LieuDuFilm>> = {
  'cite.pellicule': {
    forme: 'vue',
    utile: [27, 62],
    cases: [
      { point: [23.9, 44.5], largeur: 27.4, hauteur: 25 },
      { point: [52.3, 44.5], largeur: 27, hauteur: 25 },
      { point: [81.4, 44.5], largeur: 28.3, hauteur: 25 },
    ],
  },
  'cite.vitrail': {
    forme: 'losange',
    utile: [20, 86],
    cases: [
      { point: [31.3, 53], largeur: 17.4, hauteur: 53 },
      { point: [49, 53], largeur: 15.4, hauteur: 49 },
      { point: [66.4, 53], largeur: 17.4, hauteur: 53 },
    ],
  },
  'volcan.fresque': {
    forme: 'pierre',
    utile: [15, 77],
    cases: [
      { point: [16.1, 54.5], largeur: 17.6, hauteur: 37 },
      { point: [50.8, 46.2], largeur: 41, hauteur: 51 },
      { point: [85.9, 56], largeur: 17.6, hauteur: 34 },
    ],
  },
  'galeries.frise': {
    forme: 'gravee',
    utile: [23, 67],
    cases: [
      { point: [19.7, 49.4], largeur: 16.8, hauteur: 27.5 },
      { point: [40, 49.4], largeur: 17.2, hauteur: 27.5 },
      { point: [60.3, 49.4], largeur: 17, hauteur: 27.5 },
    ],
    fin: { point: [80.4, 49.4], largeur: 16.8, hauteur: 27.5 },
  },
};

/** Des cases égales au milieu du dessin, pour un décor sans case ou une histoire plus longue que ses cases. */
function bandeDeRepli(nombre: number): LieuDuFilm {
  const part = 92 / Math.max(1, nombre);
  return {
    forme: 'bande',
    utile: [28, 72],
    cases: Array.from({ length: nombre }, (_, rang): CaseDuLieu => ({
      point: [4 + part * (rang + 0.5), 50], largeur: part * 0.92, hauteur: Math.min(40, part * 1.1),
    })),
  };
}

export function lieuDuFilm(habillage: string, nombre: number): LieuDuFilm {
  const lieu = LIEUX_DU_FILM[habillage];
  return lieu === undefined || lieu.cases.length < nombre ? bandeDeRepli(nombre) : lieu;
}
