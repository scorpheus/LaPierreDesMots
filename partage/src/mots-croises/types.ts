/** Les mots croisés avec des dessins (T105), et leur version anglaise (T106). */

/** Un mot posé : la case de sa première lettre, comptée depuis zéro. Son dessin est dans la case d'avant. */
export interface MotPose { readonly mot: string; readonly l: number; readonly c: number; /** Vrai : le mot se lit de gauche à droite. */ readonly h: boolean }
export interface GrilleMots { readonly lignes: number; readonly colonnes: number; readonly mots: readonly MotPose[] }

export const TAILLES_GRILLE = ['petite', 'moyenne', 'grande'] as const;
export type TailleGrille = (typeof TAILLES_GRILLE)[number];
/** Les lettres en trop sur le plateau : l'enfant choisit sa difficulté en choisissant sa taille. */
export const LETTRES_EN_TROP: Readonly<Record<TailleGrille, number>> = { petite: 0, moyenne: 1, grande: 2 };
export interface GrilleDuJeu extends GrilleMots { readonly code: string; readonly taille: TailleGrille }

export interface Bilan { readonly erreurs: number; readonly aideUtilisee: boolean }
/** Une grille commencée : on la retrouve comme on l'a laissée. */
export interface GrilleEnCours extends Bilan { readonly trouves: readonly string[] }
export interface GrilleFinie { readonly grille: string; readonly etoiles: number }
export interface EtatGrilles {
  /** De la plus ancienne à la plus récente. */
  readonly finies: readonly GrilleFinie[];
  readonly enCours: Readonly<Record<string, GrilleEnCours>>;
}
export interface GarderGrille extends GrilleEnCours { readonly profilId: string; readonly grille: string; readonly finie: boolean }
export interface PortApiGrilles {
  readonly lireGrilles: (profilId: string) => Promise<EtatGrilles>;
  readonly garderGrille: (commande: GarderGrille) => Promise<EtatGrilles>;
}
