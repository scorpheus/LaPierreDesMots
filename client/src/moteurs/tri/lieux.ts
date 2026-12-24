/**
 * QUI REÇOIT LES MOTS, ET OÙ — moteur `tri`, T88. Des données, une entrée par habillage.
 *
 * Tout est en pour cent de l'illustration 3:2 (`LieuDuJeu`), relevé sur chaque dessin de
 * `contenu/assets/decors/exercices/`. Les receveurs sont en haut et le mot arrive en dessous : c'est la
 * décision du parent du 12 octobre 2026 (T22). La règle de chacun s'écrit au-dessus de lui.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Ce que le dessin met à cette place. */
export type DessinDuReceveur =
  /** Un animal du dépôt. Il grossit à chaque mot juste (`GROSSIT`) : repu, il tient encore sous sa règle. `miroir` : il regarde le mot. */
  | { readonly type: 'bete'; readonly image: string; readonly largeur: number; readonly miroir?: true }
  /** Un wagon dessiné en SVG : ceux de l'illustration sont trop petits pour trois règles. */
  | { readonly type: 'wagon'; readonly largeur: number }
  /** Le panier ou l'étagère est déjà dans l'illustration : rien à ajouter. */
  | { readonly type: 'dessine' };

export interface Receveur {
  /** De gauche à droite : ce qui se touche, et la place de la règle écrite. */
  readonly colonne: readonly [gauche: number, droite: number];
  /** Le bas de ce qui se touche. Le mot arrive toujours plus bas. */
  readonly bas: number;
  /** Où finit la règle écrite, juste au-dessus du dessin. */
  readonly basDeLaRegle: number;
  /** Le milieu du pied du dessin. */
  readonly pied: PointDuLieu;
  /** Là où le mot disparaît : une bouche, un panier, une étagère. */
  readonly bouche: PointDuLieu;
  readonly dessin: DessinDuReceveur;
  /** Où se posent les choses gagnées, dans l'ordre. Vide pour un animal, qui les mange. */
  readonly places: readonly PointDuLieu[];
}

export interface LieuDuTri {
  /** Ce qu'un mot juste laisse dans le receveur. */
  readonly gain: 'rien' | 'fruit' | 'livre' | 'caisse';
  /** Le mot est écrit sur un livre plutôt que sur une étiquette. */
  readonly motEnLivre?: true;
  /** À la fin, les receveurs s'en vont (le train part) au lieu de sauter de joie. */
  readonly depart?: true;
  /** Le milieu du HAUT du mot qui arrive. */
  readonly mot: PointDuLieu;
  /** Les receveurs quand il y en a deux, puis quand il y en a trois. */
  readonly receveurs: { readonly 2: readonly Receveur[]; readonly 3: readonly Receveur[] };
}

const grille = (xs: readonly number[], ys: readonly number[]): readonly PointDuLieu[] =>
  ys.flatMap((y) => xs.map((x): PointDuLieu => [x, y]));

const DEUX = [[1, 48], [52, 99]] as const;
const TROIS = [[0.5, 33], [33.5, 66.5], [67, 99.5]] as const;

const bete = (image: string, largeur: number, pied: PointDuLieu, colonne: Receveur['colonne'], bas: number, basDeLaRegle: number,
  bouche: PointDuLieu, miroir?: true): Receveur => ({
  colonne, bas, basDeLaRegle, pied, bouche, places: [],
  dessin: { type: 'bete', image, largeur, ...(miroir === undefined ? {} : { miroir }) },
});

const DECOUPES = 'assets/decoupes/';
const GRENOUILLE = `${DECOUPES}grenouille.webp`;

/** Les fruits forment un tas dans l'ouverture du panier. */
const panier = (x: number, colonne: Receveur['colonne']): Receveur => ({
  colonne, bas: 83.5, basDeLaRegle: 50, pied: [x, 83], bouche: [x, 64], dessin: { type: 'dessine' },
  places: [[x - 5, 62], [x + 5, 62], [x, 63], [x - 2.7, 58], [x + 2.7, 58], [x - 6.5, 58.5], [x + 6.5, 58.5], [x, 54.5]],
});

const wagon = (x: number, largeur: number, colonne: Receveur['colonne'], basDeLaRegle: number, haut: number): Receveur => ({
  colonne, bas: 81, basDeLaRegle, pied: [x, 79.5], bouche: [x, haut + 4], dessin: { type: 'wagon', largeur },
  places: [
    ...grille([-0.3, -0.1, 0.1, 0.3].map((part) => x + part * largeur), [haut + 2]),
    ...grille([-0.2, 0, 0.2].map((part) => x + part * largeur), [haut - 3]),
    [x, haut - 8],
  ],
});

/** Quatre livres par planche, à droite de l'échelle. */
const etagere = (xs: readonly number[], colonne: Receveur['colonne'], x: number): Receveur => ({
  colonne, bas: 75, basDeLaRegle: 27, pied: [x, 75], bouche: [x, 45], dessin: { type: 'dessine' },
  places: grille(xs, [37, 49.3, 61]),
});

/** Sans décor connu : deux ou trois grenouilles côte à côte. */
const REPLI: LieuDuTri = {
  gain: 'rien',
  mot: [50, 78],
  receveurs: {
    2: [
      bete(GRENOUILLE, 21.5, [25, 66], DEUX[0], 72, 40, [25, 56], true),
      bete(GRENOUILLE, 21.5, [75, 66], DEUX[1], 72, 40, [75, 56]),
    ],
    3: TROIS.map(([gauche, droite]) =>
      bete(GRENOUILLE, 21.5, [(gauche + droite) / 2, 66], [gauche, droite], 72, 42, [(gauche + droite) / 2, 57])),
  },
};

const LIEUX: Readonly<Record<string, LieuDuTri>> = {
  // Une grenouille sur chaque grande feuille de nénuphar.
  'marais.grenouilles': {
    ...REPLI,
    mot: [39, 77],
    receveurs: {
      2: [
        bete(GRENOUILLE, 21.5, [24.7, 65.5], DEUX[0], 72, 40, [24.7, 56], true),
        bete(GRENOUILLE, 21.5, [75.3, 65.5], DEUX[1], 72, 40, [75.3, 56]),
      ],
      3: REPLI.receveurs[3],
    },
  },
  // Un animal sur chaque souche.
  'foret.souche': {
    ...REPLI,
    mot: [48, 80],
    receveurs: {
      2: [
        bete(`${DECOUPES}lapin.webp`, 10.5, [16.5, 68.5], DEUX[0], 77, 37, [16.5, 55]),
        bete(`${DECOUPES}hibou.webp`, 11.2, [77.3, 62], DEUX[1], 77, 33, [77.3, 50]),
      ],
      3: REPLI.receveurs[3],
    },
  },
  'clairiere.paniers': {
    gain: 'fruit',
    mot: [50, 84],
    receveurs: {
      2: [panier(14, DEUX[0]), panier(86.2, DEUX[1])],
      3: REPLI.receveurs[3],
    },
  },
  // Trois grottes dessinées : la grande, celle du milieu, la petite. Une bête devant chacune.
  'galeries.grottes': {
    ...REPLI,
    mot: [45, 78],
    receveurs: {
      2: [
        bete(`${DECOUPES}ours.webp`, 18, [26, 67], [1, 43.5], 74, 34, [28, 52]),
        bete(`${DECOUPES}renard.webp`, 10, [55.3, 71], [44.5, 86], 74, 39, [55.3, 56]),
      ],
      3: [
        bete(`${DECOUPES}ours.webp`, 18, [23, 67], TROIS[0], 74, 34, [25, 52]),
        bete(`${DECOUPES}renard.webp`, 10, [55.3, 71], TROIS[1], 74, 39, [55.3, 56]),
        bete(`${DECOUPES}lapin.webp`, 9, [78.3, 73], TROIS[2], 76, 42, [78.3, 60], true),
      ],
    },
  },
  'volcan.wagons': {
    gain: 'caisse',
    depart: true,
    mot: [50, 82.5],
    receveurs: {
      2: [wagon(23, 35, DEUX[0], 39, 50), wagon(74, 35, DEUX[1], 39, 50)],
      3: TROIS.map(([gauche, droite]) => wagon((gauche + droite) / 2, 28, [gauche, droite], 44, 55)),
    },
  },
  'cite.rayonnages': {
    gain: 'livre',
    motEnLivre: true,
    mot: [50, 78],
    receveurs: {
      2: [etagere([24.5, 27.5, 30.5, 33.5], [3, 46], 25), etagere([72, 75, 78, 81], [57, 99], 78.5)],
      3: REPLI.receveurs[3],
    },
  },
};

export function lieuDuTri(habillage: string): LieuDuTri {
  return LIEUX[habillage] ?? REPLI;
}

/** Les receveurs d'un exercice : le contenu en donne deux ou trois (`SCHEMA_CONTENU_TRI`). */
export function receveursDuLieu(lieu: LieuDuTri, nombre: number): readonly Receveur[] {
  return nombre >= 3 ? lieu.receveurs[3] : lieu.receveurs[2];
}
