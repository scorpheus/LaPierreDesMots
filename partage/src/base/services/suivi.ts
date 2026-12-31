/** Les faits de la page des parents, lus dans le journal et donnés au calcul pur (`parent/suivi.ts`). */
import type { Base } from '../contrat.js';
import type { ReferentielMonde } from '../depots/monde.js';
import type { DepotContenu } from '../../fournisseurs/depot-contenu.js';
import type { SuiviParent } from '../../parent/suivi.js';
import type { CodeChemin } from '../../mathematiques/index.js';
import { calculerSuivi, motDeLEtape } from '../../parent/suivi.js';
import { lireGenerationMaths } from '../depots/mathematiques.js';
import { regionsDuProfil } from './etat-profil.js';

export interface SourcesSuivi {
  readonly contenu: Pick<DepotContenu, 'listerExercices'>;
  readonly referentiel: ReferentielMonde;
  readonly seuilAcquis: number;
  readonly maintenant: string;
}

const jourDe = (instant: string): string => instant.slice(0, 10);

/** `null` quand le profil n'existe pas. Aucune agrégation en SQL : elles vivent toutes dans le calcul testé. */
export async function suiviDuProfil(base: Base, profilId: string, sources: SourcesSuivi): Promise<SuiviParent | null> {
  const generation = await lireGenerationMaths(base, profilId);
  if (generation === null) return null;

  const parties = await base.lignes<{ readonly termine_le: string; readonly duree_ms: number; readonly noeud_id: string;
    readonly nb_erreurs: number; readonly aide_utilisee: string }>(
    `SELECT termine_le, duree_ms, noeud_id, nb_erreurs, aide_utilisee FROM tentatives WHERE profil_id = ? ORDER BY termine_le, id`, [profilId]);
  const etapes = await base.lignes<{ readonly cle: string; readonly termine_le: string; readonly noeud_id: string; readonly exercice_id: string;
    readonly identifiant: string; readonly moteur: string; readonly competence: string; readonly nb_erreurs: number; readonly latence_ms: number | null }>(
    `SELECT e.tentative_id || ' ' || e.rang AS cle, t.termine_le, t.noeud_id, t.exercice_id, e.identifiant, t.moteur, e.competence, e.nb_erreurs, e.latence_ms
     FROM etapes_tentative e JOIN tentatives t ON t.id = e.tentative_id
     WHERE e.profil_id = ? ORDER BY t.termine_le, e.tentative_id, e.rang`, [profilId]);
  const maitrises = await base.lignes<{ readonly competence: string; readonly p: number; readonly acquise_le: string | null }>(
    'SELECT competence, p, acquise_le FROM maitrise_competence WHERE profil_id = ? ORDER BY competence', [profilId]);
  const pierres = await base.lignes<{ readonly termine_le: string; readonly chemin: CodeChemin; readonly rang: number; readonly erreurs: number;
    readonly etoiles: number; readonly duree_ms: number | null }>(
    `SELECT termine_le, chemin, rang, erreurs, etoiles, duree_ms FROM pierres_chemins_maths
     WHERE profil_id = ? AND generation_maths = ? ORDER BY termine_le, cle_geste`, [profilId, generation]);
  const regions = await regionsDuProfil(base, profilId, sources.referentiel);
  const exercices = new Map((await sources.contenu.listerExercices()).map((e) => [String(e.id), e]));

  return calculerSuivi({
    aujourdhui: jourDe(sources.maintenant),
    seuilAcquis: sources.seuilAcquis,
    parties: parties.map((p) => ({ jour: jourDe(p.termine_le), dureeMs: Number(p.duree_ms), noeud: p.noeud_id,
      nbErreurs: Number(p.nb_erreurs), aide: p.aide_utilisee !== 'aucune' })),
    etapes: etapes.map((e) => ({ cle: e.cle, jour: jourDe(e.termine_le), noeud: e.noeud_id, exercice: e.exercice_id, identifiant: e.identifiant,
      moteur: e.moteur, competence: e.competence, nbErreurs: Number(e.nb_erreurs), latenceMs: e.latence_ms === null ? null : Number(e.latence_ms) })),
    maitrises: maitrises.map((m) => ({ competence: m.competence, p: Number(m.p), acquiseLe: m.acquise_le === null ? null : jourDe(m.acquise_le) })),
    regions: regions.map((r) => ({ region: r.region, termines: r.noeudsTermines, total: r.noeudsLivres })),
    pierres: pierres.map((p) => ({ jour: jourDe(p.termine_le), chemin: p.chemin, rang: Number(p.rang), erreurs: Number(p.erreurs),
      etoiles: Number(p.etoiles), dureeMs: p.duree_ms === null ? null : Number(p.duree_ms) })),
    mots: (exercice, identifiant) => motDeLEtape(exercices.get(exercice), identifiant),
  });
}
