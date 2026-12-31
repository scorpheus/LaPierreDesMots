/**
 * OÙ L'ON SAUTE — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `chemin`, et un repli. Tout est en pour cent de l'illustration 3:2,
 * relevé sur `contenu/assets/decors/exercices` : aucun exercice, aucun écran n'est nommé ici.
 *
 * L'enfant va du départ à la maison en un saut par colonne. Chaque colonne porte les mots proposés à ce
 * saut-là (`choixParSaut`) ; un saut prévu plus tard se lit déjà, comme sur la maquette.
 */
import type { ReglagesLecture } from '@pierre/partage/lecture';

import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Ce qui porte les mots : l'allure est dans chemin.css. */
export type AppuiDuSaut = 'feuille' | 'liane' | 'pierre' | 'basalte' | 'livre';

/** L'appui peint, sous le mot (31 déc. 2026). Le livre reste une page de papier. */
export const IMAGE_DE_L_APPUI: Readonly<Record<Exclude<AppuiDuSaut, 'livre'>, string>> = {
  feuille: 'assets/decoupes/appui-nenuphar.webp', liane: 'assets/decoupes/appui-feuille.webp',
  pierre: 'assets/decoupes/appui-pierre.webp', basalte: 'assets/decoupes/appui-basalte.webp',
};

export interface LieuDuChemin {
  readonly appui: AppuiDuSaut;
  /** `largeurPetitEcran` : en pixels, 96 px de haut quel que soit le téléphone. */
  readonly sauteur: { readonly image: string; readonly largeur: number; readonly largeurPetitEcran: number };
  /** Où se posent les pieds du sauteur au départ, puis à l'arrivée. */
  readonly depart: PointDuLieu;
  readonly maison: PointDuLieu;
  /** Le milieu de la première et de la dernière colonne. */
  readonly colonnes: readonly [premiere: number, derniere: number];
  /** Le milieu de la rangée la plus haute et de la plus basse : 52 d'écart, soit 64 px par mot sur un téléphone. */
  readonly rangees: readonly [haut: number, bas: number];
}

const GOBI = { image: 'assets/gobi/stades/stade-4.webp', largeur: 17.3, largeurPetitEcran: 98 } as const;

const REPLI: LieuDuChemin = {
  appui: 'pierre', sauteur: GOBI, depart: [9, 80], maison: [91, 44], colonnes: [29, 71], rangees: [28, 80],
};

export const LIEUX_DU_CHEMIN: Readonly<Record<string, LieuDuChemin>> = {
  // Du bord aux roseaux jusqu'à la rive d'en face.
  'marais.nenuphars': {
    appui: 'feuille', sauteur: { image: 'assets/decoupes/grenouille.webp', largeur: 21.6, largeurPetitEcran: 136 },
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

// ── Petit écran : on descend, une rangée par saut ──────────────────────────────────────────────────

/**
 * Sur 360 px de large, trois colonnes ne laissent pas la place d'écrire les mots au corps de lecture. Les sauts
 * s'y suivent donc de haut en bas, chacun sur sa rangée. Le sauteur se tient À CÔTÉ du mot atteint, à la place
 * des mots laissés de côté : il ne cache rien, et tout tient sans allonger la scène. En pixels.
 */
const SAUTEUR = 96;
/** La bande du départ, en haut, et celle de la maison, en bas : le sauteur entier, et un peu d'air. */
const BANDE = SAUTEUR + 14;
const MOT = 64;
/** D'une rangée à l'autre : le sauteur (96) ne touche ni celle du dessus ni celle du dessous. */
const PAS = 94;
/** Un saut dont les mots ne tiennent pas de front les met sur deux rangs. */
const PAS_DU_RANG = 70;
/** Le bord du mot et sa marge, à gauche et à droite. */
const BORDS = 20;

/** La largeur d'une lettre, en cadratin : assez juste pour ranger des mots, trop large plutôt que trop étroite. */
const FINES = 'ijltfrî’\'';
const LARGES = 'mwœæ';
export function largeurDuMot(mot: string, { corpsPx, interlettrageEm }: Pick<ReglagesLecture, 'corpsPx' | 'interlettrageEm'>): number {
  const cadratins = [...mot].reduce((somme, l) => somme + interlettrageEm + (FINES.includes(l) ? 0.36 : LARGES.includes(l) ? 0.94 : 0.6), 0);
  return Math.max(MOT, Math.round(cadratins * corpsPx + BORDS));
}

export interface Descente {
  /** La hauteur de la scène, en pixels. */
  readonly hauteur: number;
  /** Par saut, puis par mot : son milieu, et sa largeur en pixels. */
  readonly sauts: readonly (readonly { readonly point: PointDuLieu; readonly largeur: number }[])[];
  /** Le pied du sauteur au départ, à côté du mot atteint, puis à la maison. */
  readonly depart: PointDuLieu;
  readonly aCote: readonly (readonly PointDuLieu[])[];
  readonly maison: PointDuLieu;
  /** Le milieu des étiquettes « Départ » et « Maison ». */
  readonly etiquettes: { readonly depart: PointDuLieu; readonly maison: PointDuLieu };
}

/** Les rangées d'une étape. `largeurs` : celle de chaque mot, saut par saut ; `sauteur` : la sienne. */
export function descente(largeurs: readonly (readonly number[])[], largeurDuLieu: number, sauteur: number): Descente {
  const rangs = largeurs.map((mots) => {
    const deFront = mots.reduce((somme, l) => somme + l, 0) + 4 * (mots.length + 1) <= largeurDuLieu;
    const parRang = deFront ? mots.length : Math.ceil(mots.length / 2);
    return Array.from({ length: Math.ceil(mots.length / Math.max(1, parRang)) }, (_, r) => mots.slice(r * parRang, (r + 1) * parRang));
  });
  let y = BANDE;
  const poses = rangs.map((lignes) => lignes.flatMap((ligne, r) => {
    if (r > 0) y += PAS_DU_RANG - PAS;
    const vide = (largeurDuLieu - ligne.reduce((somme, l) => somme + l, 0)) / (ligne.length + 1);
    let x = 0;
    const milieu = y + MOT / 2;
    y += PAS;
    return ligne.map((largeur) => {
      x += vide + largeur / 2;
      const pose = { x, y: milieu, largeur };
      x += largeur / 2;
      return pose;
    });
  }));
  const hauteur = y - PAS + MOT + BANDE;
  const point = (px: number, py: number): PointDuLieu => [(100 * px) / largeurDuLieu, (100 * py) / hauteur];
  const bord = sauteur / 2 + 6;
  return {
    hauteur,
    sauts: poses.map((mots) => mots.map(({ x, y: py, largeur }) => ({ point: point(x, py), largeur }))),
    depart: point(bord, BANDE - 6),
    // Du côté où il reste le plus de place.
    aCote: poses.map((mots) => mots.map(({ x, y: py, largeur }) => {
      const aDroite = largeurDuLieu - x >= x;
      const px = aDroite ? Math.min(largeurDuLieu - bord, x + largeur / 2 + bord) : Math.max(bord, x - largeur / 2 - bord);
      return point(px, py + SAUTEUR / 2);
    })),
    maison: point(largeurDuLieu - bord, hauteur - 8),
    etiquettes: { depart: point(2 * bord + 52, BANDE / 2), maison: point(largeurDuLieu - 2 * bord - 56, hauteur - BANDE / 2) },
  };
}
