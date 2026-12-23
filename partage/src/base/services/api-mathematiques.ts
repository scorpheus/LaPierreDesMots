/** Adaptateur de domaine partagé par HTTP et SQLite autonome. */
import type { Horloge } from '../../horloge.js';
import type { PortApiMaths, ResultatApiMaths } from '../../mathematiques/index.js';
import type { Base } from '../contrat.js';
import { ErreurMathematiques, lireEtatMaths } from './mathematiques.js';
import { finirPierreMaths, lireCheminsMaths } from './chemins-maths.js';

async function resultat<T>(action: () => Promise<T>): Promise<ResultatApiMaths<T>> {
  try { return { ok: true, valeur: await action() }; }
  catch (cause) {
    if (!(cause instanceof ErreurMathematiques)) throw cause;
    return { ok: false, erreur: { code: cause.code, message: cause.message } };
  }
}

export function creerApiMathematiques(base: () => Promise<Base>, horloge: Horloge): PortApiMaths {
  return {
    lireEtat: (profil) => resultat(async () => lireEtatMaths(await base(), profil)),
    lireChemins: (profil) => resultat(async () => lireCheminsMaths(await base(), profil)),
    finirPierre: (commande) => resultat(async () => finirPierreMaths(await base(), horloge, commande)),
  };
}
