/**
 * LES CHEMINS DE LA VALLÉE — accord du parent du 23 déc. 2026
 * (Docs/maths-refonte-proposition-2026-12-18.md § 7 bis à 7 quater).
 *
 * Neuf lieux (30 déc. 2026 : les formes, le village et les histoires s'ajoutent aux six premiers).
 * Un chemin : six pierres de quatre exercices. L'enfant choisit son chemin ; une pierre s'ouvre quand la
 * précédente est finie. Les six premiers lieux ont une SUITE : un second chemin de six pierres, au même
 * endroit, qui s'ouvre quand le premier est fini. Ce dossier ne connaît ni écran, ni temps.
 */
export const CODES_LIEUX = ['riviere', 'marche', 'horloge', 'jardin', 'moulin', 'chantier', 'formes', 'village', 'histoires'] as const;
export type CodeLieu = (typeof CODES_LIEUX)[number];
export const CODES_CHEMINS = [...CODES_LIEUX,
  'riviere-suite', 'marche-suite', 'horloge-suite', 'jardin-suite', 'moulin-suite', 'chantier-suite'] as const;
export type CodeChemin = (typeof CODES_CHEMINS)[number];
/** Le lieu d'un chemin : son paysage, son nom, sa carte dans la Vallée. */
export const lieuDuChemin = (code: CodeChemin): CodeLieu => code.replace('-suite', '') as CodeLieu;
export const estUneSuite = (code: CodeChemin): boolean => code.endsWith('-suite');
/** Le second chemin d'un lieu, s'il en a un. */
export const suiteDuLieu = (lieu: CodeLieu): CodeChemin | null => CODES_CHEMINS.find((c) => c === `${lieu}-suite`) ?? null;

export const PIERRES_PAR_CHEMIN = 6;

/** Une égalité ; `trou` : le terme qui manque (1 : le deuxième, 2 : le résultat). */
interface Egalite { readonly a: number; readonly signe: '+' | '-'; readonly b: number; readonly trou: 1 | 2 }
/** Un instant, en minutes depuis minuit. */
type Instant = number;
type Point = readonly [x: number, y: number];
type Fraction = readonly [parts: number, total: number];
/** Un objet du marché et son prix, en euros. */
type Article = readonly [objet: string, prix: number];

export type FigurePlane = 'carre' | 'presque' | 'rect' | 'losange' | 'tri' | 'trid' | 'para' | 'trapeze' | 'penta' | 'disque';
export type CibleForme = 'carre' | 'rectangle' | 'triangle-droit' | 'quatre-cotes';
export type Solide = 'cube' | 'pave' | 'pyramide' | 'boule' | 'cylindre' | 'cone';
export type SolideAPeindre = 'cube' | 'pave' | 'pyramide' | 'prisme';
export type ObjetPortrait = FigurePlane | Solide;
export type Indice = 'cotes' | 'quatre' | 'pareils' | 'pas-pareils' | 'droits' | 'sans-droit' | 'plate' | 'roule-pas' | 'six' | 'carres' | 'pointe' | 'sans-pointe';
export type LieuDuPlan = 'arbre' | 'école' | 'pont' | 'moulin';
export type Relation = 'gauche' | 'droite' | 'dessus' | 'dessous' | 'entre';
export type ModeleHistoire = 'billes-donne' | 'billes-enleve' | 'bus-monte' | 'pommes-enleve' | 'images-ecart' | 'perles-plus' | 'sacs' | 'tables' | 'boites' | 'places'
  | 'billes-deux' | 'fleurs-deux' | 'achat' | 'rendu' | 'achat-deux';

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
  | { readonly type: 'balance'; readonly cible: number; readonly poids: readonly number[] }
  // Les formes. `figures` : la forme et son angle, en degrés
  | { readonly type: 'formes'; readonly cible: CibleForme; readonly figures: readonly (readonly [FigurePlane, number])[] }
  /** Chaque angle : de combien il est tourné, puis son ouverture, en degrés. Un seul est droit. */
  | { readonly type: 'equerre'; readonly angles: readonly (readonly [tourne: number, ouverture: number])[] }
  /** Un dessin à refaire sur 5 × 5 points, en partant du premier. */
  | { readonly type: 'points'; readonly points: readonly Point[] }
  | { readonly type: 'peindre'; readonly solide: SolideAPeindre; readonly angle: number }
  /** Chaque indice enlève exactement un objet ; il en reste un. */
  | { readonly type: 'portrait'; readonly objets: readonly ObjetPortrait[]; readonly indices: readonly Indice[] }
  /** La moitié gauche du dessin, quatre cases par ligne : `.` vide, sinon une couleur. */
  | { readonly type: 'miroir'; readonly motif: readonly string[] }
  // Le village
  /** Neuf places, trois par rang : des lieux, et des maisons partout ailleurs. */
  | { readonly type: 'maison'; readonly lieux: readonly (readonly [place: number, nom: LieuDuPlan])[]; readonly relation: Relation; readonly de: number }
  /** `murs` : cinq lignes de six cases, `#` ne se traverse pas. Départ : x, y et sens (0 droite, 1 bas, 2 gauche, 3 haut). */
  | { readonly type: 'guider'; readonly murs: readonly string[]; readonly depart: readonly [number, number, number]; readonly but: Point }
  | { readonly type: 'croiser'; readonly nombres: readonly (readonly [filles: number, garcons: number])[]; readonly ligne: number; readonly colonne: number }
  | { readonly type: 'empiler'; readonly tours: readonly (readonly number[])[] }
  | { readonly type: 'lire-barres'; readonly pas: number; readonly valeurs: readonly Article[]; readonly question: 'plus' | 'moins' | 'combien' | 'ecart'; readonly de: readonly [number, number] }
  // Les histoires
  | { readonly type: 'histoire'; readonly modele: ModeleHistoire; readonly a: number; readonly b: number; readonly c?: number }
  // Les suites
  | { readonly type: 'casser'; readonly a: number; readonly b: number }
  | { readonly type: 'ranger'; readonly nombres: readonly number[]; readonly unite?: 'g' }
  | { readonly type: 'pairs'; readonly cible: 'pair' | 'impair'; readonly nombres: readonly number[] }
  | { readonly type: 'lettres'; readonly nombre: number }
  | { readonly type: 'boites'; readonly total: number; readonly par: number }
  | { readonly type: 'comparer'; readonly choix: readonly Fraction[] }
  | { readonly type: 'metres'; readonly metres: number; readonly cm: number }
  | { readonly type: 'milieu'; readonly debut: number; readonly longueur: number }
  | { readonly type: 'perimetre'; readonly longueur: number; readonly largeur: number };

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
