/** Les leçons d'anglais. Ce module ne se charge qu'avec la Montgolfière. */
import type { GrilleMots } from '@pierre/partage/mots-croises';
import brut from '../../../contenu/anglais/lecons.json' with { type: 'json' };
import type { Dessin } from '../mots-croises/DessinMot.js';

export interface LeconAnglais { readonly code: string; readonly nom: string; readonly decor: string; readonly mots: readonly string[]; readonly grille: GrilleMots }
const MOTS = brut.mots as Readonly<Record<string, Dessin & { readonly fr: string }>>;
export const LECONS: readonly LeconAnglais[] = brut.lecons;
export const DECOR_MONTGOLFIERE = 'assets/decors/regions/clairiere.webp';
export const codeGrille = (lecon: LeconAnglais): string => `anglais-${lecon.code}`;
export const dessinAnglais = (en: string): Dessin => MOTS[en]!;
export const enFrancais = (en: string): string => MOTS[en]!.fr;
