/**
 * Composer une sortie qui RESTE dans la région choisie, sur des exercices jamais réussis.
 *
 * T45 (parent, 19 déc. 2026) : « il y avait 2 sur 15 et juste après […] on était à 15 sur 16 […] peut-être
 * que ça refait des exercices, c'est étrange ». Quand les derniers exercices d'une région demandent une
 * maîtrise encore faible, le sélecteur propose un entraînement AILLEURS, ou complète avec un exercice
 * déjà fait. Pour l'enfant, le compteur saute et la région ne finit jamais. Tant qu'il reste un exercice
 * neuf dans la région, c'est lui qu'on joue.
 */
import type { IdNoeud, IdProfil } from '@pierre/partage';
import type { PlanSortie } from '@pierre/partage/pedagogie';

import { composerSortie, lirePaquetNoeud } from '../api/client.js';

const TAILLE_DE_REPLI = 5;

export async function composerDansLaRegion(
  profil: IdProfil,
  region: PlanSortie['region'],
  compagnon: PlanSortie['compagnon'],
  resteAFaire: readonly IdNoeud[],
  maintenant: PlanSortie['composeeLe'],
): Promise<PlanSortie> {
  const plan = await composerSortie(profil, { region: String(region), compagnon }).catch(() => null);
  const dansLeReste = (noeud: unknown): boolean => resteAFaire.some((reste) => String(reste) === String(noeud));
  if (plan !== null && plan.etapes.length > 0 && (resteAFaire.length === 0 || plan.etapes.every((etape) => dansLeReste(etape.noeud)))) {
    return plan;
  }
  if (resteAFaire.length === 0) throw new Error('Aucun exercice à proposer dans cette région.');
  const paquets = await Promise.all(resteAFaire.slice(0, TAILLE_DE_REPLI).map((noeud) => lirePaquetNoeud(noeud)));
  return {
    profil, region, compagnon, composeeLe: maintenant,
    etapes: paquets.map((paquet, rang) => ({
      rang: rang + 1, role: 'synthese', noeud: paquet.noeud.id, habillage: paquet.habillage.id,
      competences: paquet.exercice.competences, revisions: [],
    })),
  };
}
