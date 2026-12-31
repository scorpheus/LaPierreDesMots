/**
 * LES LIEUX QUI ARRIVENT PLUS TARD — parent, 31 déc. 2026 : « je voudrais pas qu'ils apparaissent tout de
 * suite […] C'est surtout pour pas que les gens arrivent la première fois avec plein trop de trucs. Et que
 * quand ça apparaît, il y a un petit pop-up d'explication ».
 *
 * Ils viennent un par un. Tout se recalcule depuis le monde : une remise à zéro les cache à nouveau.
 */
import type { EtatMonde } from '@pierre/partage';
import { IMAGE_CABANE, IMAGE_LIVRE, IMAGE_MONTGOLFIERE, IMAGE_PETIT_TOUR } from '../images-monde.js';
import { eclatsDuMonde } from './memoire-carte.js';

export type CodeLieuADecouvrir = 'cabane' | 'livre' | 'montgolfiere' | 'petit-tour';
export interface LieuADecouvrir {
  readonly code: CodeLieuADecouvrir; readonly nom: string; readonly image: string; readonly texte: string;
  /** Il arrive après tant d'exercices réussis, ou tant de lieux finis. */
  readonly apres: { readonly exercices: number } | { readonly lieux: number };
}
export const LIEUX_A_DECOUVRIR: readonly LieuADecouvrir[] = [
  { code: 'cabane', nom: 'La Cabane des mots', image: IMAGE_CABANE, apres: { exercices: 5 }, texte: 'Regarde les dessins et écris les mots, une lettre dans chaque case. Les mots se croisent !' },
  { code: 'livre', nom: 'Le livre des histoires', image: IMAGE_LIVRE, apres: { lieux: 1 }, texte: 'Quand tu finis un lieu, tu gagnes une histoire ! Le héros, c’est toi : tu choisis la suite.' },
  { code: 'montgolfiere', nom: 'La Montgolfière', image: IMAGE_MONTGOLFIERE, apres: { lieux: 2 }, texte: 'Elle vient d’Angleterre. Monte avec Gobi et apprends des mots anglais !' },
  { code: 'petit-tour', nom: 'Le petit tour de Gobi', image: IMAGE_PETIT_TOUR, apres: { lieux: 6 }, texte: 'Tout le pays est en couleurs ! Gobi choisit trois exercices, et tu les rejoues avec lui.' },
];

const exercicesReussis = (monde: EtatMonde): number => monde.carte.regions.reduce((n, r) => n + Math.round(r.pourcentageColorie * r.noeuds.length), 0);
export function lieuxDecouverts(monde: EtatMonde | null): readonly LieuADecouvrir[] {
  if (monde === null) return [];
  const lieux = eclatsDuMonde(monde).length, exercices = exercicesReussis(monde);
  return LIEUX_A_DECOUVRIR.filter(({ apres }) => ('lieux' in apres ? lieux >= apres.lieux : lieux > 0 || exercices >= apres.exercices));
}
