/**
 * LA CUISINE DU CAMPEMENT : deux récoltes dans le chaudron, un plat ou une potion, un ami qui la goûte.
 * Contrat : Docs/cuisine-construction-2026-12-30.md. Tout mélange donne quelque chose.
 */
import type { CodeEspece } from '../jardin/types.js';
import type { CodeCompagnon } from '../pedagogie/types.js';

/** Qui peut goûter : Gobi, toujours là, et les compagnons ralliés. */
export type CodeConvive = CodeCompagnon | 'gobi';
export const CODES_CONVIVES = ['gobi', 'filou', 'roc', 'plume', 'bulle', 'nenu', 'braise'] as const satisfies readonly CodeConvive[];

/** Les six beaux pouvoirs, puis les cinq farces d'une potion ratée. */
export type CodeEffet = 'feu' | 'glace' | 'lumiere' | 'eclair' | 'etoiles' | 'or' | 'hic' | 'mini' | 'pois' | 'ballon' | 'envers';

export type SorteRecette = 'plat' | 'drole' | 'pouvoir' | 'farce';

export interface Recette {
  readonly code: string;
  readonly sorte: SorteRecette;
  /** Les deux ingrédients. Une farce accepte n'importe quelle fleur : `premier` vaut alors `null`. */
  readonly premier: CodeEspece | null;
  readonly second: CodeEspece;
  /** Rempli pour les potions seulement. */
  readonly effet: CodeEffet | null;
}

/** Une ligne du journal, jamais modifiée. */
export type GesteCuisine =
  | { readonly geste: 'cuisiner'; readonly premier: CodeEspece; readonly second: CodeEspece; readonly cleGeste: string; readonly faitLe: string }
  | { readonly geste: 'donner'; readonly recette: string; readonly convive: CodeConvive; readonly cleGeste: string; readonly faitLe: string };

export interface PouvoirActif {
  readonly convive: CodeConvive;
  readonly effet: CodeEffet;
  /** ISO : le pouvoir s'en va à cet instant. */
  readonly jusquA: string;
}

export interface EtatCuisine {
  /** Ce qu'il reste à cuisiner : les récoltes du jardin, moins celles déjà utilisées. */
  readonly panier: Readonly<Partial<Record<CodeEspece, number>>>;
  /** Les plats et les potions prêts, pas encore donnés, par code de recette. */
  readonly etagere: Readonly<Record<string, number>>;
  /** Les recettes trouvées, dans l'ordre où l'enfant les a faites. */
  readonly connues: readonly string[];
  /** Les amis dont l'enfant a trouvé le plat préféré. */
  readonly preferesTrouves: readonly CodeConvive[];
  readonly pouvoirs: readonly PouvoirActif[];
}

type SansTrace<G> = G extends unknown ? Omit<G, 'faitLe'> : never;
export type PoserGesteCuisine = { readonly profilId: string } & SansTrace<GesteCuisine>;

export interface PortApiCuisine {
  lireCuisine(profilId: string): Promise<EtatCuisine>;
  /** Idempotent par `cleGeste`. Un geste devenu impossible ne lève rien : il rend l'état courant. */
  poserGesteCuisine(commande: PoserGesteCuisine): Promise<EtatCuisine>;
}
