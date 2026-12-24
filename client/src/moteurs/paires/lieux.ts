/**
 * CE QUE LA SCÈNE RÉPOND — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `paires`, et un repli. Une paire reliée change UNE place ; tout relié,
 * la scène entière répond. Les places sont en pour cent de l'illustration, relevées sur
 * `contenu/assets/decors/exercices`. Elles évitent les deux rives : des images à droite laissent libre de 21 à 56 %
 * de la largeur, des phrases à gauche de 40 à 63 % au moins (mesuré en 1100 × 700).
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

export type ReponsePaires =
  | 'carte'      // deux cartes posées face cachée se retournent sur la table
  | 'bete'       // une bête sort du bois
  | 'lumiere'    // un cristal s'allume
  | 'coquillage' // le coquillage s'ouvre sur sa perle
  | 'geode'      // la pierre se fend et montre ses cristaux
  | 'traversee'; // Gobi avance d'un pas à chaque corde tendue

export interface LieuPaires {
  readonly reponse: ReponsePaires;
  /** Une place par paire, huit au plus. Pour `traversee` : le départ et l'arrivée. */
  readonly places: readonly PointDuLieu[];
  /** En pour cent de la largeur de l'illustration. */
  readonly largeur: number;
  /** Une image par place, dans le même ordre. */
  readonly images?: readonly string[];
}

const LIEUX: Readonly<Record<string, LieuPaires>> = {
  // Le plateau de la table.
  'cite.cartes': {
    reponse: 'carte',
    places: [[50.5, 58.5], [55, 58.5], [59.5, 58.5], [64, 58.5], [50.5, 67.5], [55, 67.5], [59.5, 67.5], [64, 67.5]],
    largeur: 3.9,
  },
  // Le chemin d'herbe devant le terrier.
  'foret.bestiaire': {
    reponse: 'bete',
    places: [[30, 82], [50, 80], [40, 70], [33, 97], [46, 97], [43, 34]],
    largeur: 9.5,
    images: ['lapin', 'hibou-gris', 'ours', 'grenouille', 'oiseau', 'luciole-jaune']
      .map((nom) => `assets/decoupes/${nom}.webp`),
  },
  // Les quatre cristaux dessinés, puis la dalle, puis le rayon qui descend du plafond.
  'galeries.echos': {
    reponse: 'lumiere',
    places: [[41.2, 58], [60.4, 58], [24.4, 58], [78.2, 58], [51, 81], [44, 22]],
    largeur: 21,
  },
  // Le sable, sous la ligne d'écume.
  'marais.coquillages': {
    reponse: 'coquillage',
    places: [[40, 80], [49, 78], [41, 91], [50, 90], [31, 77], [23, 93]],
    largeur: 8,
  },
  // Le fond du cratère, entre les géodes dessinées.
  'volcan.geodes': {
    reponse: 'geode',
    places: [[51.5, 52], [42.5, 60], [51.5, 66], [42.5, 74], [51.5, 80], [42.5, 88], [51.5, 94], [33, 98]],
    largeur: 8.6,
  },
};

/** Le pont de la maquette : Gobi traverse. Il vaut pour tout décor qui n'a pas encore ses places. */
const REPLI: LieuPaires = {
  reponse: 'traversee',
  places: [[26, 92], [74, 92]],
  largeur: 13,
  images: ['assets/gobi/stades/stade-4.webp'],
};

export const lieuPaires = (habillage: string): LieuPaires => LIEUX[habillage] ?? REPLI;
