/**
 * OÙ L'ON SAUTE — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `chemin`, et un repli. Tout est en pour cent de l'illustration 3:2,
 * relevé sur `contenu/assets/decors/exercices` : aucun exercice, aucun écran n'est nommé ici.
 *
 * L'enfant va du départ à la maison en un saut par colonne. Chaque colonne porte les mots proposés à ce
 * saut-là (`choixParSaut`) ; un saut prévu plus tard se lit déjà, comme sur la maquette.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Ce qui porte les mots : l'allure est dans chemin.css. */
export type AppuiDuSaut = 'feuille' | 'liane' | 'pierre' | 'basalte' | 'livre';

export interface LieuDuChemin {
  readonly appui: AppuiDuSaut;
  readonly sauteur: { readonly image: string; readonly largeur: number };
  /** Où se posent les pieds du sauteur au départ, puis à l'arrivée. */
  readonly depart: PointDuLieu;
  readonly maison: PointDuLieu;
  /** Le milieu de la première et de la dernière colonne. */
  readonly colonnes: readonly [premiere: number, derniere: number];
  /** Le milieu de la rangée la plus haute et de la plus basse : 52 d'écart, soit 64 px par mot sur un téléphone. */
  readonly rangees: readonly [haut: number, bas: number];
  /** Ce que l'illustration n'a pas et que le jeu dessine : la lave à passer. */
  readonly traversee?: 'lave';
}

const GOBI = { image: 'assets/gobi/stades/stade-4.webp', largeur: 17.3 } as const;

const REPLI: LieuDuChemin = {
  appui: 'pierre', sauteur: GOBI, depart: [9, 80], maison: [91, 44], colonnes: [29, 71], rangees: [28, 80],
};

export const LIEUX_DU_CHEMIN: Readonly<Record<string, LieuDuChemin>> = {
  // Du bord aux roseaux jusqu'à la rive d'en face.
  'marais.nenuphars': {
    appui: 'feuille', sauteur: { image: 'assets/decoupes/grenouille.webp', largeur: 21.6 },
    depart: [9, 82], maison: [91, 44], colonnes: [29, 71], rangees: [28, 80],
  },
  // Les lianes tombent des arbres : un mot par nœud de la liane.
  'clairiere.lianes': {
    appui: 'liane', sauteur: GOBI, depart: [9, 84], maison: [91, 84], colonnes: [29, 71], rangees: [28, 81],
  },
  'foret.pas-japonais': {
    appui: 'pierre', sauteur: GOBI, depart: [9, 84], maison: [91, 52], colonnes: [29, 71], rangees: [27, 81],
  },
  'galeries.passage': {
    appui: 'pierre', sauteur: GOBI, depart: [9, 88], maison: [91, 44], colonnes: [29, 71], rangees: [27, 81],
  },
  'volcan.coulee': {
    appui: 'basalte', sauteur: GOBI, depart: [9, 88], maison: [91, 60], colonnes: [29, 71], rangees: [28, 82],
    traversee: 'lave',
  },
  // Le pont de livres, d'une tour à l'autre : les phrases se choisissent sur la place, en dessous.
  'cite.ponts': {
    appui: 'livre', sauteur: GOBI, depart: [17, 56], maison: [84, 56], colonnes: [34, 68], rangees: [51, 51],
  },
};

export function lieuDuChemin(habillage: string): LieuDuChemin {
  return LIEUX_DU_CHEMIN[habillage] ?? REPLI;
}

/** Le milieu de la colonne d'un saut, le premier valant 0. */
export function colonneDuSaut(lieu: LieuDuChemin, saut: number, nbSauts: number): number {
  const [premiere, derniere] = lieu.colonnes;
  return nbSauts <= 1 ? (premiere + derniere) / 2 : premiere + ((derniere - premiere) * saut) / (nbSauts - 1);
}

/** Les places d'une colonne : toute la hauteur pour trois mots, un peu de jeu d'une colonne à l'autre pour deux. */
export function placesDuSaut(lieu: LieuDuChemin, saut: number, nbSauts: number, nbMots: number): readonly PointDuLieu[] {
  const x = colonneDuSaut(lieu, saut, nbSauts);
  const [haut, bas] = lieu.rangees;
  if (nbMots === 1) return [[x, (haut + bas) / 2]];
  // Quatre mots prennent toute la hauteur du dessin : 64 px de prise chacun, même sur un téléphone.
  const [de, a] = nbMots >= 4 ? [12.5, 88.5]
    : nbMots === 3 ? [haut, bas]
      : saut % 2 === 0 ? [haut + (bas - haut) * 0.3, bas] : [haut, bas - (bas - haut) * 0.3];
  return Array.from({ length: nbMots }, (_, rang): PointDuLieu => [x, de + ((a - de) * rang) / (nbMots - 1)]);
}
