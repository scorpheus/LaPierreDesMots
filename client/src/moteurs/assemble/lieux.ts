/**
 * LES PLACES DU DÉCOR — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `assemble`, et un repli. Tout est en pour cent de l'illustration :
 * aucun écran, aucun exercice n'est nommé ici. Un décor de plus = une entrée de plus, sans code.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Ce que les syllabes deviennent : l'allure des places, dessinée dans assemble.css. */
export type FormeDePlace = 'pierre' | 'perle' | 'planche' | 'wagon' | 'case';

/** Les places d'un mot de `n` syllabes : l'écart entre deux centres et la largeur de chacune. */
export interface EcartDesPlaces {
  readonly pas: number;
  readonly largeur: number;
}

export interface LieuAssemble {
  readonly forme: FormeDePlace;
  /** Le milieu de la rangée des places. */
  readonly rangee: PointDuLieu;
  /** De une à quatre places. Au-delà, l'écart de quatre sert encore : la rangée se serre d'elle-même. */
  readonly places: readonly [EcartDesPlaces, EcartDesPlaces, EcartDesPlaces, EcartDesPlaces];
  /** De combien les bouts de la rangée remontent (la corde du collier), en pour cent de la hauteur. */
  readonly arc?: number;
  /** La hauteur d'une place, en pour cent de la hauteur (64 px au moins, toujours). */
  readonly hauteur: number;
  /** Une locomotive ouvre la rangée. */
  readonly locomotive?: boolean;
  /** Où la chose écrite apparaît, par son pied. */
  readonly chose: PointDuLieu;
  /** Ce qui se passe quand le mot est juste : la goutte tombe, une lueur, la fumée du train. */
  readonly effet: { readonly genre: 'goutte' | 'lueur' | 'fumee'; readonly point: PointDuLieu };
  /** Où restent, par leur pied, les choses déjà trouvées : le lieu se peuple. */
  readonly souvenirs: readonly PointDuLieu[];
}

const LIEUX: Readonly<Record<string, LieuAssemble>> = {
  // Les trois socles ronds ; la goutte tombe de la pointe du plafond.
  'galeries.stalagmites': {
    forme: 'pierre',
    rangee: [49, 71],
    places: [{ pas: 31.5, largeur: 21 }, { pas: 63, largeur: 21 }, { pas: 31.5, largeur: 21 }, { pas: 23, largeur: 20 }],
    hauteur: 15,
    chose: [49, 58],
    effet: { genre: 'goutte', point: [52.5, 29] },
    souvenirs: [[31, 58], [67, 58], [10, 58], [90, 58], [21, 58], [79, 58]],
  },
  // La corde devant le coffret : les syllabes sont des perles, la chose sort du coffret.
  'clairiere.collier': {
    forme: 'perle',
    rangee: [51, 81],
    places: [{ pas: 24, largeur: 17 }, { pas: 25, largeur: 17 }, { pas: 25, largeur: 17 }, { pas: 21, largeur: 16 }],
    arc: 4,
    hauteur: 20,
    chose: [34, 67],
    effet: { genre: 'lueur', point: [35, 62] },
    souvenirs: [[62, 66], [74, 65], [86, 66], [9, 66], [68, 60], [80, 60]],
  },
  // Les trois planches : la chose arrive sur le ponton, puis passe sur la rive ou dans la barque.
  'marais.ponton': {
    forme: 'planche',
    rangee: [49.5, 62],
    places: [{ pas: 30, largeur: 28 }, { pas: 23, largeur: 22 }, { pas: 15.8, largeur: 15 }, { pas: 14, largeur: 13.4 }],
    hauteur: 22,
    chose: [49.5, 50],
    effet: { genre: 'lueur', point: [49.5, 40] },
    souvenirs: [[81, 69], [10, 96], [27, 96], [44, 97], [61, 96], [76, 96]],
  },
  // Un second train, sur la plaine claire, à la taille du doigt.
  'volcan.train': {
    forme: 'wagon',
    rangee: [48, 80],
    places: [{ pas: 20, largeur: 19 }, { pas: 21, largeur: 20 }, { pas: 19, largeur: 18 }, { pas: 16, largeur: 15.4 }],
    hauteur: 16,
    locomotive: true,
    chose: [48, 68],
    effet: { genre: 'fumee', point: [24, 62] },
    souvenirs: [[9, 70], [21, 69], [33, 69], [92, 70], [3, 69], [80, 60]],
  },
  // Les trois cases creusées dans le bois de l'enseigne ; la lanterne s'allume.
  'cite.enseigne': {
    forme: 'case',
    rangee: [54.7, 50.7],
    places: [{ pas: 26, largeur: 24 }, { pas: 18.6, largeur: 17.4 }, { pas: 12.6, largeur: 10.8 }, { pas: 10, largeur: 9.2 }],
    hauteur: 22,
    chose: [20, 90],
    effet: { genre: 'lueur', point: [79, 51] },
    souvenirs: [[42, 92], [54, 96], [66, 92], [90, 97], [78, 97], [35, 99]],
  },
};

const REPLI: LieuAssemble = {
  forme: 'case',
  rangee: [50, 72],
  places: [{ pas: 26, largeur: 24 }, { pas: 26, largeur: 22 }, { pas: 24, largeur: 21 }, { pas: 20, largeur: 18 }],
  hauteur: 20,
  chose: [50, 58],
  effet: { genre: 'lueur', point: [50, 45] },
  souvenirs: [[10, 60], [90, 60], [22, 60], [78, 60], [10, 92], [90, 92]],
};

export const lieuAssemble = (habillage: string): LieuAssemble => LIEUX[habillage] ?? REPLI;

/** L'écart et la largeur pour `n` places. */
export function ecartDesPlaces(lieu: LieuAssemble, n: number): EcartDesPlaces {
  return lieu.places[Math.min(Math.max(n, 1), 4) - 1] ?? lieu.places[3];
}

/** De combien la place de rang `rang` remonte, sur une rangée de `n`, en pour cent de la hauteur du lieu. */
export function remonteeDeLaPlace(lieu: LieuAssemble, rang: number, n: number): number {
  if (lieu.arc === undefined || n < 2) return 0;
  const ecart = (2 * rang) / (n - 1) - 1;
  return lieu.arc * ecart * ecart;
}
