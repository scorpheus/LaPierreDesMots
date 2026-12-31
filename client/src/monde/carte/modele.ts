import type { CodeRegion, EtatRegion, IdNoeud } from '@pierre/partage';
import { imageBouton } from '../images-monde.js';

/** Un lieu de la carte peinte. Les mesures sont dans le repère du dessin, 1200 × 800. */
export interface LieuCarte {
  readonly code: CodeRegion;
  readonly libelle: string;
  /** Le centre du rond que l'enfant touche. */
  readonly rond: readonly [number, number];
  /** L'ellipse qui reprend ses couleurs : centre, puis rayons. */
  readonly tache: readonly [number, number, number, number];
  /** Phrase de fête (T40 : l'accord suit le nom du lieu). */
  readonly rendu: string;
  /** Le dessin de son rond. */
  readonly bouton: string;
  /** L'objet que le lieu fini donne au campement. */
  readonly objet: Readonly<{ readonly asset: string; readonly nom: string }>;
}

const lieu = (code: string, libelle: string, rond: LieuCarte['rond'], tache: LieuCarte['tache'], rendu: string, objet: string, nom: string, bouton = code): LieuCarte =>
  ({ code: code as CodeRegion, libelle, rond, tache, rendu, bouton: imageBouton(bouton), objet: { asset: `assets/coffre/objets/${objet}.png`, nom } });

/** Dans l'ordre de la progression, qui est aussi celui des creux de la Pierre. */
export const LIEUX_CARTE: readonly LieuCarte[] = [
  lieu('clairiere', 'La Clairière', [600, 572], [600, 500, 430, 310], 'La Clairière a retrouvé ses couleurs !', 'fanion-clairiere', 'le fanion'),
  lieu('galeries', 'Les Galeries', [1030, 552], [1030, 570, 330, 230], 'Les Galeries ont retrouvé leurs couleurs !', 'geode-galeries', 'la géode'),
  lieu('marais-jumeau', 'Le Marais Jumeau', [1040, 344], [1040, 345, 330, 190], 'Le Marais Jumeau a retrouvé ses couleurs !', 'nenuphar-marais', 'le nénuphar', 'marais'),
  lieu('foret-muette', 'La Forêt Muette', [960, 128], [950, 110, 400, 210], 'La Forêt Muette a retrouvé ses couleurs !', 'feuille-foret', 'la feuille', 'foret'),
  lieu('volcan', 'Le Volcan', [160, 572], [160, 610, 370, 250], 'Le Volcan a retrouvé ses couleurs !', 'braise-volcan', 'la braise'),
  lieu('cite-des-histoires', 'La Cité des Histoires', [145, 330], [130, 330, 380, 230], 'La Cité des Histoires a retrouvé ses couleurs !', 'livre-cite', 'le livre', 'cite')
];

/** La Pierre au centre du dessin : centre, puis taille. */
export const PIERRE_CARTE = { centre: [596, 444], taille: [280, 190] } as const;
/** Ses six creux peints, un par lieu, en points du dessin comptés depuis son centre. */
export const CREUX_PIERRE: readonly (readonly [number, number])[] = [[-70, -48], [72, -48], [107, 0], [76, 46], [-72, 46], [-110, 0]];
export const VALLEE_CARTE = [600, 178] as const;
/** Le livre des histoires, posé contre la Pierre. */
export const LIVRE_CARTE = [352, 436] as const;
/** Les mots croisés, en haut à gauche, et l'anglais, qui flotte à droite de la Clairière. */
export const CABANE_CARTE = [345, 150] as const;
export const MONTGOLFIERE_CARTE = [803, 548] as const;
/** Le petit tour de Gobi, entre la Pierre et le Marais. */
export const PETIT_TOUR_CARTE = [800, 318] as const;

/** Ce qu'il faut savoir d'un lieu pour en parler et y partir. */
export interface DestinationRegion {
  readonly region: EtatRegion;
  readonly lieu: LieuCarte;
  /** L'exercice de reprise, et son rang à partir de 1. */
  readonly noeud: IdNoeud | null;
  readonly rang: number;
  readonly noeudsAcquis: ReadonlySet<string>;
  /** T51 : la meilleure note de chaque exercice déjà joué, de 1 à 3 étoiles. */
  readonly etoilesParNoeud: ReadonlyMap<string, number>;
  readonly jouable: boolean;
}

/**
 * Combien d'exercices de la région sont réussis. Le pourcentage colorié ne redescend jamais (R14) :
 * après l'ajout d'exercices (T59, 19 déc. 2026), une région finie à 15 sur 15 se serait affichée
 * « 20 / 20 » avec cinq exercices neufs. On compte donc les réussites ; le pourcentage ne sert que
 * tant que la progression n'est pas chargée.
 */
export function nombreReussis(region: EtatRegion, noeudsAcquis: ReadonlySet<string>): number {
  const faits = region.noeuds.filter((noeud) => noeudsAcquis.has(String(noeud))).length;
  return faits > 0 ? faits : Math.round(region.pourcentageColorie * region.noeuds.length);
}

/** Part du rayon de l'ellipse : rien, puis un premier halo qui grandit, puis tout le lieu. */
export function etendueDeCouleur(part: number): number {
  if (part <= 0) return 0;
  return part >= 1 ? 1 : 0.36 + 0.34 * part;
}
