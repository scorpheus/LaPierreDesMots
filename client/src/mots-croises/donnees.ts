/** Les grilles et les mots de la Cabane. Ce module ne se charge qu'avec son écran. */
import { TAILLES_GRILLE, type GrilleDuJeu, type TailleGrille } from '@pierre/partage/mots-croises';
import grilles from '../../../contenu/mots-croises/grilles.json' with { type: 'json' };
import mots from '../../../contenu/mots-croises/mots.json' with { type: 'json' };
import type { Dessin } from './DessinMot.js';

const GRILLES = grilles as readonly GrilleDuJeu[];
const MOTS = mots as Readonly<Record<string, { readonly article: string; readonly image: string }>>;
export const DECOR_CABANE = 'assets/decors/exercices/cite-bibliotheque.png';
export const TAILLES = TAILLES_GRILLE.map((code) => ({ code, grilles: GRILLES.filter((g) => g.taille === code) }));
export const grillesDe = (taille: TailleGrille): readonly GrilleDuJeu[] => TAILLES.find((t) => t.code === taille)!.grilles;
export const dessinDuMot = (mot: string): Dessin => ({ image: MOTS[mot]!.image });
export const avecArticle = (mot: string): string => `${MOTS[mot]!.article} ${mot}`;
