/** Lecture des tables maths. Les pierres des six chemins ont leur service : `chemins-maths.ts`. */
import type { Base } from '../contrat.js';
import type { RecompenseMaths, TentativeMaths } from '../../mathematiques/types.js';

export async function lireGenerationMaths(base: Base, profilId: string): Promise<number | null> {
  const ligne = await base.uneLigne<{ generation_maths: number }>(
    'SELECT generation_maths FROM profils WHERE id = ?', [profilId],
  );
  return ligne === undefined ? null : Number(ligne.generation_maths);
}

interface LigneTentativeMaths {
  readonly id: string;
  readonly instance_id: string;
  readonly famille: string;
  readonly niveau: TentativeMaths['niveau'];
  readonly projet_id: string | null;
  readonly nb_erreurs: number;
  readonly aide_utilisee: TentativeMaths['aide'];
  readonly etoiles: number;
  readonly solution_json: string;
  readonly notions_json: string;
  readonly contexte_json: string;
  readonly termine_le: string;
  readonly modele_id: string;
  readonly version_modele: number;
  readonly version_generateur: number;
  readonly graine: number;
}

export async function lireTentativesMaths(base: Base, profilId: string): Promise<readonly TentativeMaths[]> {
  const lignes = await base.lignes<LigneTentativeMaths>(
    `SELECT t.id, t.instance_id, t.famille, t.niveau, t.projet_id, t.nb_erreurs,
            t.aide_utilisee, t.etoiles, t.solution_json, t.notions_json, t.contexte_json, t.termine_le,
            i.modele_id, i.version_modele, i.version_generateur, i.graine
     FROM tentatives_maths t JOIN instances_maths i ON i.id = t.instance_id AND i.profil_id = t.profil_id
     WHERE t.profil_id = ? ORDER BY t.termine_le, t.rowid`, [profilId],
  );
  return lignes.map((ligne) => ({
    id: ligne.id,
    instanceId: ligne.instance_id,
    definition: { modeleId: ligne.modele_id, versionModele: Number(ligne.version_modele),
      versionGenerateur: Number(ligne.version_generateur), graine: Number(ligne.graine) },
    termineLe: ligne.termine_le,
    famille: ligne.famille,
    niveau: ligne.niveau,
    projetId: ligne.projet_id,
    erreursValidees: Number(ligne.nb_erreurs),
    aide: ligne.aide_utilisee,
    solution: JSON.parse(ligne.solution_json) as TentativeMaths['solution'],
    etoiles: Number(ligne.etoiles) as TentativeMaths['etoiles'],
    notions: JSON.parse(ligne.notions_json) as TentativeMaths['notions'],
    contexte: JSON.parse(ligne.contexte_json) as TentativeMaths['contexte'],
  }));
}

export async function lireRecompensesMaths(base: Base, profilId: string): Promise<readonly RecompenseMaths[]> {
  const lignes = await base.lignes<{
    projet_id: string; cadeau_id: string; categorie: RecompenseMaths['categorie']; attribue_le: string;
  }>(`SELECT projet_id, cadeau_id, categorie, attribue_le
      FROM recompenses_maths WHERE profil_id = ? ORDER BY attribue_le, projet_id`, [profilId]);
  return lignes.map((ligne) => ({
    projetId: ligne.projet_id, cadeauId: ligne.cadeau_id,
    categorie: ligne.categorie, attribueLe: ligne.attribue_le,
  }));
}
