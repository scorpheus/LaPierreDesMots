/**
 * Le domaine maths hors des six chemins : réponses d'API et lecture du passé.
 *
 * L'ancienne Vallée (ateliers, niveaux, projets) a été retirée le 23 déc. 2026. Ses tables restent
 * en base : les réussites et les trouvailles qu'elles portent se lisent encore, rien n'y écrit plus.
 */
export type AideMaths = 'aucune' | 'indice' | 'demonstration';

/** Une réussite de l'ancienne Vallée, telle que le journal l'a gardée. */
export interface TentativeMaths {
  readonly id: string;
  readonly instanceId: string;
  /** Définition réellement jouée, conservée pour l'historique et l'export parent. */
  readonly definition: {
    readonly modeleId: string; readonly versionModele: number;
    readonly versionGenerateur: number; readonly graine: number;
  };
  readonly termineLe: string;
  readonly famille: string;
  readonly niveau: 'decouverte' | 'exploration' | 'defi';
  readonly projetId: string | null;
  readonly erreursValidees: number;
  readonly aide: AideMaths;
  readonly solution: Readonly<Record<string, unknown>>;
  readonly etoiles: 1 | 2 | 3;
  readonly notions: readonly string[];
  readonly contexte: Readonly<Record<string, string | number>>;
}

/** Une trouvaille gagnée dans l'ancienne Vallée : un acquis n'est jamais repris. */
export interface RecompenseMaths {
  readonly projetId: string;
  readonly cadeauId: string;
  readonly categorie: 'souvenir' | 'objet' | 'fete';
  readonly attribueLe: string;
}

export interface EtatMaths {
  readonly generationMaths: number;
  readonly recompenses: readonly RecompenseMaths[];
  readonly tentatives: readonly TentativeMaths[];
}

export interface ErreurApiMaths {
  readonly code: 'conflit' | 'absente' | 'stockage' | 'requete-invalide';
  readonly message: string;
}
export type ResultatApiMaths<T> = { readonly ok: true; readonly valeur: T } | { readonly ok: false; readonly erreur: ErreurApiMaths };
