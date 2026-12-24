/**
 * LES PLACES DU DÉCOR — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `grave`, et un repli : où dort le dessin, où se lit le mot, où attendent
 * les lettres. En pour cent de l'illustration ; aucun écran, aucun exercice n'est nommé ici.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

export interface LieuGrave {
  /** Le socle : le pied du dessin, et sa largeur. */
  readonly socle: PointDuLieu;
  readonly largeur: number;
  /** Le milieu du mot à trous. */
  readonly mot: PointDuLieu;
  /** Le milieu de la rangée des lettres. */
  readonly lettres: PointDuLieu;
  /** La matière de la dalle du mot et des lettres : la pierre, la buée, le sable. */
  readonly matiere: 'pierre' | 'buee' | 'sable';
  /** Où restent, par leur pied, les dessins déjà réveillés. */
  readonly souvenirs: readonly PointDuLieu[];
}

const LIEUX: Readonly<Record<string, LieuGrave>> = {
  // Le grand cercle : le dessin dort dans la niche du fond, le mot est gravé sur le cercle.
  'galeries.pierre': {
    socle: [51, 43], largeur: 18, mot: [50, 57], lettres: [50, 86], matiere: 'pierre',
    souvenirs: [[10, 47], [82, 47], [20, 50], [91, 74], [9, 66], [72, 46]],
  },
  // Le tunnel de la mine : le dessin dort à l'entrée, le mot est sur la paroi.
  'galeries.veine': {
    socle: [27, 53], largeur: 21, mot: [66, 37], lettres: [66, 82], matiere: 'pierre',
    souvenirs: [[88, 70], [10, 52], [46, 72], [36, 82], [25, 72], [10, 97]],
  },
  // La fenêtre : on écrit dans la buée, et le dehors apparaît.
  'foret.buee': {
    socle: [52, 66], largeur: 18, mot: [52, 26], lettres: [52, 86], matiere: 'buee',
    souvenirs: [[32, 63], [72, 63], [10, 50], [90, 63], [10, 90], [90, 90]],
  },
  // La plage : le dessin sort de l'eau, le mot est tracé dans le sable.
  'volcan.sable': {
    socle: [52, 43], largeur: 18, mot: [52, 57], lettres: [52, 86], matiere: 'sable',
    souvenirs: [[80, 46], [92, 52], [20, 48], [8, 66], [92, 72], [36, 40]],
  },
};

/**
 * Petit écran : sur une illustration de 240 px de haut, le dessin n'en faisait que 65. La scène en prend 300
 * (grave.css) : le dessin, le mot et les lettres s'y suivent au milieu, sans se toucher.
 */
export const PLACES_PETIT_ECRAN = { socle: [50, 42.5], largeur: '124px', mot: [50, 54.5], lettres: [50, 81.5] } as const satisfies {
  readonly socle: PointDuLieu; readonly largeur: string; readonly mot: PointDuLieu; readonly lettres: PointDuLieu;
};

const REPLI: LieuGrave = {
  socle: [50, 43], largeur: 18, mot: [50, 57], lettres: [50, 86], matiere: 'pierre',
  souvenirs: [[10, 46], [90, 46], [20, 46], [80, 46], [10, 70], [90, 70]],
};

export const lieuGrave = (habillage: string): LieuGrave => LIEUX[habillage] ?? REPLI;
