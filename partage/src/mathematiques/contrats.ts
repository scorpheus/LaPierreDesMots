import type { EtatMaths, ResultatApiMaths } from './types.js';
import type { EtatChemins, FinirPierre } from './chemins/progression.js';

/** Le moteur des maths, à côté des moteurs de lecture dans la disposition commune. */
export type CodeMoteurMaths = 'chemin';

/** Les deux ports (HTTP et PWA) exposent les mêmes opérations et les mêmes conflits. */
export interface PortApiMaths {
  /** Les trouvailles et les réussites d'avant les six chemins, en lecture seule. */
  lireEtat(profilId: string): Promise<ResultatApiMaths<EtatMaths>>;
  /** Les six chemins : pierres finies et meilleures étoiles. */
  lireChemins(profilId: string): Promise<ResultatApiMaths<EtatChemins>>;
  finirPierre(commande: FinirPierre): Promise<ResultatApiMaths<EtatChemins>>;
}

/** Correspondance commune, indépendamment de l'adaptateur de transport. */
export const STATUT_HTTP_MATHS = {
  conflit: 409,
  absente: 404,
  stockage: 503,
  'requete-invalide': 400,
} as const;
