/**
 * COMMENT LE LIEU RÉPOND — T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une entrée par habillage du moteur `histoire`, et un repli. Chaque bonne réponse change le lieu, même
 * quand le dépôt n'a pas l'image de ce que dit l'histoire : le feu grandit, le livre se remplit, le bassin
 * s'éclaire. Jamais une image fausse pour combler un manque.
 *
 * Les dessins, eux, sont dans l'exercice (`question.dessin`). Tout est en pour cent de l'illustration.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

export type ReponseDuLieu =
  /** Le feu grandit ; `foyer` est le pied de la flamme, `taille` sa hauteur quand l'histoire est finie. */
  | { readonly genre: 'feu'; readonly foyer: PointDuLieu; readonly taille: number }
  /** Le hibou garde une feuille d'or par réponse ; `feuilles` : la première et la dernière. */
  | { readonly genre: 'feuilles'; readonly feuilles: readonly [PointDuLieu, PointDuLieu]; readonly foyer: PointDuLieu; readonly taille: number }
  /** Un grand livre s'écrit, un passage par réponse ; `lutrin` : d'où il sort. */
  | { readonly genre: 'livre'; readonly milieu: PointDuLieu; readonly lutrin: PointDuLieu }
  /** Le drap s'éclaire, et les dessins y passent en ombre ; `rampe` : la première et la dernière lampe. */
  | { readonly genre: 'theatre'; readonly drap: readonly [PointDuLieu, PointDuLieu]; readonly rampe: readonly [PointDuLieu, PointDuLieu] }
  /** L'écho fait des ronds dans l'eau, et le cristal s'éclaire. */
  | { readonly genre: 'bassin'; readonly milieu: PointDuLieu; readonly cristal: PointDuLieu };

export const REPONSES_DU_LIEU: Readonly<Record<string, ReponseDuLieu>> = {
  'clairiere.veillee': { genre: 'feu', foyer: [55.4, 54], taille: 34 },
  'foret.veillee-automne': { genre: 'feuilles', feuilles: [[10, 60], [31, 52]], foyer: [47.8, 81], taille: 26 },
  'cite.bibliotheque': { genre: 'livre', milieu: [51.5, 29], lutrin: [49.5, 60] },
  'cite.theatre-ombres': { genre: 'theatre', drap: [[29, 12], [74, 58.5]], rampe: [[34, 66.5], [70, 66.5]] },
  'galeries.echo-conte': { genre: 'bassin', milieu: [73, 86], cristal: [22, 78] },
};

const REPLI: ReponseDuLieu = { genre: 'livre', milieu: [50, 30], lutrin: [50, 60] };

export function reponseDuLieu(habillage: string): ReponseDuLieu {
  return REPONSES_DU_LIEU[habillage] ?? REPLI;
}
