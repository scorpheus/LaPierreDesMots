/** Le carnet maths d'un profil, utilisé à l'identique en HTTP et dans la PWA. */
import type { Base } from '../contrat.js';
import type { EtatMaths } from '../../mathematiques/types.js';
import { lireGenerationMaths, lireRecompensesMaths, lireTentativesMaths } from '../depots/mathematiques.js';

export type CodeErreurMaths = 'conflit' | 'absente' | 'requete-invalide';

export class ErreurMathematiques extends Error {
  constructor(
    readonly code: CodeErreurMaths,
    message: string,
  ) {
    super(message);
    this.name = 'ErreurMathematiques';
  }
}

export async function lireEtatMaths(base: Base, profilId: string): Promise<EtatMaths> {
  const generationMaths = await lireGenerationMaths(base, profilId);
  if (generationMaths === null) throw new ErreurMathematiques('absente', 'Profil introuvable.');
  return {
    generationMaths,
    recompenses: await lireRecompensesMaths(base, profilId),
    tentatives: await lireTentativesMaths(base, profilId),
  };
}
