/**
 * Les vingt-six recettes. Une seule règle à comprendre : deux légumes font un plat, deux fleurs un pouvoir,
 * une fleur et un légume une potion ratée dont le légume choisit la farce.
 */
import { CODES_ESPECES, type CodeEspece } from '../jardin/types.js';
import type { CodeConvive, CodeEffet, Recette, SorteRecette } from './types.js';

export const FLEURS = ['tulipe', 'marguerite', 'tournesol'] as const satisfies readonly CodeEspece[];
export const LEGUMES = ['radis', 'carotte', 'salade', 'tomate', 'citrouille'] as const satisfies readonly CodeEspece[];

const estFleur = (espece: CodeEspece): boolean => (FLEURS as readonly CodeEspece[]).includes(espece);
const recette = (sorte: SorteRecette, premier: CodeEspece, second: CodeEspece, effet: CodeEffet | null = null): Recette =>
  ({ code: `${premier}-${second}`, sorte, premier, second, effet });
const farce = (second: CodeEspece, effet: CodeEffet): Recette => ({ code: `farce-${second}`, sorte: 'farce', premier: null, second, effet });

/** L'ordre du livre. */
export const RECETTES: readonly Recette[] = [
  recette('plat', 'radis', 'radis'),
  recette('plat', 'carotte', 'carotte'),
  recette('plat', 'tomate', 'tomate'),
  recette('plat', 'citrouille', 'citrouille'),
  recette('plat', 'radis', 'carotte'),
  recette('plat', 'radis', 'salade'),
  recette('plat', 'carotte', 'salade'),
  recette('plat', 'carotte', 'tomate'),
  recette('plat', 'carotte', 'citrouille'),
  recette('plat', 'salade', 'tomate'),
  recette('drole', 'salade', 'salade'),
  recette('drole', 'radis', 'tomate'),
  recette('drole', 'radis', 'citrouille'),
  recette('drole', 'salade', 'citrouille'),
  recette('drole', 'tomate', 'citrouille'),
  recette('pouvoir', 'tulipe', 'tulipe', 'feu'),
  recette('pouvoir', 'marguerite', 'marguerite', 'glace'),
  recette('pouvoir', 'tournesol', 'tournesol', 'lumiere'),
  recette('pouvoir', 'marguerite', 'tournesol', 'eclair'),
  recette('pouvoir', 'tulipe', 'marguerite', 'etoiles'),
  recette('pouvoir', 'tulipe', 'tournesol', 'or'),
  farce('radis', 'hic'),
  farce('carotte', 'mini'),
  farce('salade', 'pois'),
  farce('tomate', 'ballon'),
  farce('citrouille', 'envers'),
];

const PAR_CODE: ReadonlyMap<string, Recette> = new Map(RECETTES.map((r) => [r.code, r]));
export const recetteDuCode = (code: string): Recette | null => PAR_CODE.get(code) ?? null;

/** Ce que donnent deux récoltes, dans n'importe quel ordre. Aucun mélange n'est sans réponse. */
export function recetteDe(a: CodeEspece, b: CodeEspece): Recette {
  if (estFleur(a) !== estFleur(b)) return PAR_CODE.get(`farce-${estFleur(a) ? b : a}`)!;
  return (PAR_CODE.get(`${a}-${b}`) ?? PAR_CODE.get(`${b}-${a}`))!;
}

/** Le plat que chaque ami préfère, faisable avec les légumes ouverts tôt. Gobi aime tout. */
export const PLAT_PREFERE: Readonly<Partial<Record<CodeConvive, string>>> = {
  filou: 'carotte-carotte', roc: 'radis-radis', plume: 'carotte-tomate',
  bulle: 'tomate-citrouille', nenu: 'salade-salade', braise: 'radis-tomate',
};

/** Deux récoltes du panier qui donnent cette recette, ou `null` s'il en manque une. */
export function ingredientsPour(r: Recette, panier: Readonly<Partial<Record<CodeEspece, number>>>): readonly [CodeEspece, CodeEspece] | null {
  const a = (espece: CodeEspece, nombre = 1): boolean => (panier[espece] ?? 0) >= nombre;
  if (r.premier === null) {
    const fleur = CODES_ESPECES.find((espece) => estFleur(espece) && a(espece));
    return fleur !== undefined && a(r.second) ? [fleur, r.second] : null;
  }
  return (r.premier === r.second ? a(r.premier, 2) : a(r.premier) && a(r.second)) ? [r.premier, r.second] : null;
}
