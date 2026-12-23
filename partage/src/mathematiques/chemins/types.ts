/**
 * LES CHEMINS DE LA VALLÉE — accord du parent du 23 déc. 2026
 * (Docs/maths-refonte-proposition-2026-12-18.md § 7 bis à 7 quater).
 *
 * Six chemins, six pierres par chemin, quatre exercices par pierre. L'enfant choisit son chemin ;
 * une pierre s'ouvre quand la précédente est finie. Ce dossier ne connaît ni écran, ni temps.
 */
export const CODES_CHEMINS = ['riviere', 'marche', 'horloge', 'jardin', 'moulin', 'chantier'] as const;
export type CodeChemin = (typeof CODES_CHEMINS)[number];

export const PIERRES_PAR_CHEMIN = 6;

/** Une égalité ; `trou` : le terme qui manque (1 : le deuxième, 2 : le résultat). */
interface Egalite { readonly a: number; readonly signe: '+' | '-'; readonly b: number; readonly trou: 1 | 2 }
/** Un instant du cadran, en minutes depuis minuit (de 0 h à 12 h 59). */
type Instant = number;
type Point = readonly [x: number, y: number];
type Fraction = readonly [parts: number, total: number];
/** Un objet du marché et son prix, en euros. */
type Article = readonly [objet: string, prix: number];

export type ExerciceChemin =
  // La rivière
  | ({ readonly type: 'pierres' } & Egalite)
  | ({ readonly type: 'pierre-vide' } & Egalite)
  | { readonly type: 'pose'; readonly a: number; readonly b: number }
  | { readonly type: 'pont'; readonly a: number; readonly reste: number; readonly choix: readonly number[] }
  | { readonly type: 'porte'; readonly a: number; readonly b: number }
  // Le marché : les montants sont en centimes, sauf les prix de `panier`, en euros
  | { readonly type: 'payer'; readonly prix: number; readonly objet: string; readonly pieces: readonly number[] }
  | { readonly type: 'rendre'; readonly donne: number; readonly prix: number; readonly objet: string; readonly pieces: readonly number[] }
  | { readonly type: 'panier'; readonly budget: number; readonly articles: readonly Article[] }
  // L'horloge
  | { readonly type: 'lire-heure'; readonly instant: Instant; readonly choix: readonly Instant[] }
  | { readonly type: 'regler'; readonly instant: Instant }
  | { readonly type: 'voyage'; readonly instant: Instant; readonly duree: number; readonly choix: readonly number[] }
  // Le jardin
  | { readonly type: 'graines'; readonly centaines: number; readonly dizaines: number; readonly unites: number }
  | { readonly type: 'pancartes'; readonly debut: number; readonly pas: number; readonly vues: readonly number[]; readonly cible: number }
  | { readonly type: 'recoltes'; readonly pas: number; readonly valeurs: readonly Article[] }
  // Le moulin
  | { readonly type: 'charrettes'; readonly charrettes: number; readonly sacs: number }
  | { readonly type: 'partage'; readonly total: number; readonly charrettes: number; readonly choix: readonly number[] }
  | { readonly type: 'parts'; readonly choix: readonly Fraction[]; readonly somme?: readonly [number, number] }
  // Le chantier
  | { readonly type: 'scie'; readonly debut: number; readonly longueur: number }
  | { readonly type: 'clous'; readonly poses: readonly [Point, Point, Point]; readonly cible: Point }
  | { readonly type: 'balance'; readonly cible: number; readonly poids: readonly number[] };

export type TypeExerciceChemin = ExerciceChemin['type'];
export type ExerciceDe<T extends TypeExerciceChemin> = Extract<ExerciceChemin, { type: T }>;

export interface PierreChemin {
  readonly type: TypeExerciceChemin;
  readonly exercices: readonly ExerciceChemin[];
}
export interface Chemin {
  readonly code: CodeChemin;
  readonly nom: string;
  /** Le signe dessiné sur la carte du lieu. */
  readonly signe: string;
  /** Ce qu'on y fait, en quelques mots. */
  readonly invitation: string;
  readonly pierres: readonly PierreChemin[];
}
