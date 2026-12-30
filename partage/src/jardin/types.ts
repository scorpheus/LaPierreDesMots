/**
 * LE JARDIN DU CAMPEMENT (T48) : bêcher, planter, arroser, attendre, récolter.
 * Contrat et règles : Docs/jardin-construction-2026-12-23.md. Une plante ne meurt jamais.
 */
export const NOMBRE_PARCELLES = 6;
export const CODES_ESPECES = ['radis', 'tulipe', 'carotte', 'marguerite', 'salade', 'tournesol', 'tomate', 'citrouille'] as const;
export type CodeEspece = (typeof CODES_ESPECES)[number];
export type CodeGesteJardin = 'becher' | 'planter' | 'arroser' | 'recolter';

/** Une ligne du journal, jamais modifiée. `espece` n'est rempli que pour « planter ». */
export interface GesteJardin {
  readonly cleGeste: string;
  readonly parcelle: number;
  readonly geste: CodeGesteJardin;
  readonly espece: CodeEspece | null;
  /** ISO, posé par l'horloge injectée du service. */
  readonly faitLe: string;
}

/** 0 : graine, 1 : pousse, 2 : jeune plante, 3 : mûre, prête à récolter. */
export type StadePlante = 0 | 1 | 2 | 3;

export interface EtatParcelle {
  readonly parcelle: number;
  readonly terre: 'herbe' | 'bechee' | 'plantee';
  readonly espece: CodeEspece | null;
  readonly stade: StadePlante;
  /** La plante attend de l'eau : elle ne grandit pas, et ne perd rien. */
  readonly soif: boolean;
  /** ISO du prochain stade quand elle a bu, sinon `null`. */
  readonly prochainStadeLe: string | null;
}

export interface EtatJardin {
  readonly parcelles: readonly EtatParcelle[];
  /** Graines disponibles : gagnées en jouant, moins celles plantées. Jamais négatif. */
  readonly graines: number;
  /** Nombre de récoltes par espèce, depuis toujours. */
  readonly recoltes: Readonly<Partial<Record<CodeEspece, number>>>;
  /** Ce qu'il en reste dans le panier, une fois passé par le chaudron. */
  readonly panier: Readonly<Partial<Record<CodeEspece, number>>>;
  /** Espèces qu'on peut planter, dans l'ordre de `CODES_ESPECES`. */
  readonly especesOuvertes: readonly CodeEspece[];
}

export interface PoserGesteJardin {
  readonly profilId: string;
  /** Stable pendant les réémissions du même geste. */
  readonly cleGeste: string;
  readonly parcelle: number;
  readonly geste: CodeGesteJardin;
  readonly espece: CodeEspece | null;
}

/** Côté client : `client/src/api/contrat.ts`, repris par `port-http.ts` et `port-local.ts`. */
export interface PortApiJardin {
  lireJardin(profilId: string): Promise<EtatJardin>;
  /** Idempotent par `cleGeste`. Un geste devenu impossible ne lève rien : il rend l'état courant. */
  poserGesteJardin(commande: PoserGesteJardin): Promise<EtatJardin>;
}
