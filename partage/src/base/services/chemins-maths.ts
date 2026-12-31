/** Les pierres finies des chemins : un journal, et l'état qui s'en déduit. */
import type { Base } from '../contrat.js';
import type { Horloge } from '../../horloge.js';
import {
  CODES_CHEMINS, PIERRES_PAR_CHEMIN, etoilesChemin, pierreOuverte,
  type CodeChemin, type EtatChemins, type FinirPierre, type PierreFinie,
} from '../../mathematiques/index.js';
import { lireGenerationMaths } from '../depots/mathematiques.js';
import { ErreurMathematiques } from './mathematiques.js';

async function pierresFinies(base: Base, profilId: string, generation: number): Promise<readonly PierreFinie[]> {
  const lignes = await base.lignes<{ readonly chemin: CodeChemin; readonly rang: number; readonly etoiles: number }>(
    `SELECT chemin, rang, MAX(etoiles) AS etoiles FROM pierres_chemins_maths
     WHERE profil_id = ? AND generation_maths = ? GROUP BY chemin, rang ORDER BY chemin, rang`, [profilId, generation]);
  return lignes.map((l) => ({ chemin: l.chemin, rang: Number(l.rang), etoiles: Number(l.etoiles) }));
}

async function generationDe(base: Base, profilId: string): Promise<number> {
  const generation = await lireGenerationMaths(base, profilId);
  if (generation === null) throw new ErreurMathematiques('absente', 'Profil introuvable.');
  return generation;
}

export async function lireCheminsMaths(base: Base, profilId: string): Promise<EtatChemins> {
  const generationMaths = await generationDe(base, profilId);
  return { generationMaths, pierres: await pierresFinies(base, profilId, generationMaths) };
}

const entierPositif = (n: unknown): boolean => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

/** Inscrit une pierre finie. Réémettre la même clé rend le même état, sans seconde ligne. */
export async function finirPierreMaths(base: Base, horloge: Horloge, demande: FinirPierre): Promise<EtatChemins> {
  const { profilId, generationMaths, cleGeste, chemin, rang, erreurs, aideUtilisee, dureeMs } = demande;
  if (typeof cleGeste !== 'string' || cleGeste.trim() === '' || !CODES_CHEMINS.includes(chemin) || !entierPositif(rang) ||
      rang >= PIERRES_PAR_CHEMIN || !entierPositif(erreurs) || typeof aideUtilisee !== 'boolean' ||
      (dureeMs !== undefined && !entierPositif(dureeMs))) {
    throw new ErreurMathematiques('requete-invalide', 'Cette pierre finie est mal décrite.');
  }
  return base.transaction(async (transaction) => {
    if (await generationDe(transaction, profilId) !== generationMaths) {
      throw new ErreurMathematiques('conflit', 'Cette pierre appartient à une ancienne génération maths.');
    }
    const deja = await transaction.uneLigne<{ readonly chemin: string; readonly rang: number }>(
      'SELECT chemin, rang FROM pierres_chemins_maths WHERE profil_id = ? AND generation_maths = ? AND cle_geste = ?',
      [profilId, generationMaths, cleGeste]);
    if (deja) {
      if (deja.chemin !== chemin || Number(deja.rang) !== rang) {
        throw new ErreurMathematiques('conflit', 'La clé désigne une autre pierre.');
      }
      return { generationMaths, pierres: await pierresFinies(transaction, profilId, generationMaths) };
    }
    if (!pierreOuverte(await pierresFinies(transaction, profilId, generationMaths), chemin, rang)) {
      throw new ErreurMathematiques('requete-invalide', 'Cette pierre n’est pas encore ouverte.');
    }
    await transaction.lancer(
      `INSERT INTO pierres_chemins_maths
       (profil_id, generation_maths, cle_geste, chemin, rang, erreurs, aide_utilisee, etoiles, termine_le, duree_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [profilId, generationMaths, cleGeste, chemin, rang, erreurs, aideUtilisee ? 1 : 0,
        etoilesChemin({ aideUtilisee, erreurs }), String(horloge.maintenant()), dureeMs ?? null]);
    return { generationMaths, pierres: await pierresFinies(transaction, profilId, generationMaths) };
  });
}
