/**
 * LES PLACES DU DÉCOR — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `eclair`, et un repli. Tout est en pour cent de l'illustration :
 * aucun exercice n'est nommé ici. Chaque lieu a sa source de lumière et ses places où dorment les mots.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/**
 * D'où vient la lumière : la luciole vole avec le rond de lumière, la lampe de Roc envoie son rayon,
 * le nuage lance un éclair sur le mot suivant quand on le touche.
 */
export type SourceDeLumiere = 'luciole' | 'lampe' | 'nuage';

export interface DispositionDuNoir {
  /** Où dort chaque mot, de haut en bas. Leur nombre est celui des mots à montrer, au plus. */
  readonly mots: readonly PointDuLieu[];
  /** Où la lumière attend le premier geste : jamais sur un mot. */
  readonly depart: PointDuLieu;
  /** Roc par son pied, le nuage par son milieu. La luciole suit la lumière : elle n'a pas de place à elle. */
  readonly source?: { readonly point: PointDuLieu; readonly largeur: number };
}

/** Petit écran : la hauteur de la nuit, en pixels. Trois rangées de mots, et la luciole entière entre deux. */
export const HAUTEUR_PETIT_ECRAN = 504;

export interface LieuEclair {
  readonly source: SourceDeLumiere;
  readonly large: DispositionDuNoir;
  /** Quand trois mots de front ne tiennent pas (téléphone, très grande police). */
  readonly etroit: DispositionDuNoir;
  /** Petit écran : la nuit y est plus haute que l'illustration, en pour cent de `HAUTEUR_PETIT_ECRAN`. */
  readonly petit: DispositionDuNoir;
}

const DEUX_COLONNES: readonly PointDuLieu[] = [[26, 18], [74, 18], [26, 50], [74, 50], [26, 82], [74, 82]];

/** Les mêmes deux colonnes, à trois hauteurs choisies. */
const rangees = (...hauteurs: readonly [number, number, number]): readonly PointDuLieu[] =>
  hauteurs.flatMap((y): readonly PointDuLieu[] => [[26, y], [74, y]]);

const LIEUX: Readonly<Record<string, LieuEclair>> = {
  // Les mots dorment dans le ciel, les sapins et l'herbe ; la souche et le centre du bas restent libres.
  'clairiere.luciole': {
    source: 'luciole',
    large: { mots: [[19, 19], [50, 14], [81, 27], [19, 60], [50, 50], [81, 66]], depart: [50, 86] },
    etroit: { mots: DEUX_COLONNES, depart: [50, 34] },
    petit: { mots: rangees(8, 39.7, 71.5), depart: [50, 94] },
  },
  // Sur la roche et le socle des cristaux ; Roc est devant, au milieu.
  'galeries.cristal': {
    source: 'lampe',
    large: {
      mots: [[17, 24], [50, 17], [83, 25], [18, 66], [50, 52], [82, 68]], depart: [58, 88],
      source: { point: [50, 99], largeur: 15.6 },
    },
    etroit: { mots: DEUX_COLONNES, depart: [50, 82], source: { point: [50, 99], largeur: 8 } },
    petit: { mots: rangees(9, 31, 53), depart: [84, 86], source: { point: [50, 99], largeur: 29.5 } },
  },
  // Le nuage noir du dessin est en haut, son éclair à droite : le nuage à toucher est là.
  'marais.orage': {
    source: 'nuage',
    large: {
      mots: [[17, 22], [44, 17], [17, 62], [50, 52], [83, 60]], depart: [74, 17],
      source: { point: [74, 17], largeur: 21 },
    },
    etroit: {
      mots: [[26, 18], [26, 50], [74, 50], [26, 82], [74, 82]], depart: [74, 17],
      source: { point: [74, 17], largeur: 27 },
    },
    petit: {
      mots: [[26, 10], [26, 42], [74, 42], [26, 74], [74, 74]], depart: [74, 13.5],
      source: { point: [74, 13.5], largeur: 34.5 },
    },
  },
};

const REPLI = LIEUX['clairiere.luciole'] as LieuEclair;

export function lieuEclair(habillage: string): LieuEclair {
  return LIEUX[habillage] ?? REPLI;
}
