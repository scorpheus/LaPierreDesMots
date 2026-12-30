/**
 * LA BONNE RÉPONSE CHANGE DE PLACE — parent, 30 déc. 2026 : « les réponses étaient tout le temps celles du milieu […]
 * les enfants ont tendance à cliquer toujours au même endroit ».
 *
 * Deux habitudes répondraient sans calculer : toucher toujours la même place, ou toujours le nombre du milieu.
 * Contrôle : tests/unitaires/mathematiques/melange.test.ts, sur les calculs validés et sur les calculs tirés.
 */
import { schemasProposes } from './histoires.js';
import { pierresProposees, regleDe, tartesProposees } from './partie.js';
import type { ExerciceChemin } from './types.js';

/** `place` : où se touche la bonne réponse, parmi `parmi`. `taille` : 0 si c'est le plus petit nombre proposé. */
export interface PlaceReponse { readonly place: number; readonly parmi: number; readonly taille: number | null }

/** `null` : une réponse qui s'écrit, se construit ou se pose n'a pas de place à deviner. */
export function placeDeLaReponse(e: ExerciceChemin): PlaceReponse | null {
  const regle = regleDe(e), juste = regle.mode === 'suite' ? regle.attendus[0]! : -1;
  const parmiDesNombres = (l: readonly number[]): PlaceReponse => ({ place: l.indexOf(juste), parmi: l.length, taille: l.filter((n) => n < juste).length });
  const parmiDesDessins = (l: readonly number[]): PlaceReponse => ({ place: l.indexOf(juste), parmi: l.length, taille: null });
  switch (e.type) {
    case 'pierres': return parmiDesNombres(pierresProposees(e));
    case 'pont': case 'partage': return parmiDesNombres(e.choix);
    case 'lire-heure': case 'voyage': return parmiDesDessins(e.choix);
    case 'parts': return parmiDesDessins(tartesProposees(e));
    case 'histoire': return parmiDesDessins(schemasProposes(e));
    case 'comparer': return { place: juste, parmi: e.choix.length, taille: null };
    case 'equerre': return { place: juste, parmi: e.angles.length, taille: null };
    case 'croiser': return { place: juste, parmi: e.nombres.length * 2, taille: null };
    default: return null;
  }
}

/** Une pierre de quatre calculs montre la bonne réponse à toutes les places (trois au moins), et rarement au milieu des nombres. */
export function bienMelangee(exercices: readonly ExerciceChemin[]): boolean {
  const places = exercices.map(placeDeLaReponse).filter((p) => p !== null);
  if (places.length < exercices.length || places.length === 0) return true;
  const tailles = places.map((p) => p.taille).filter((t) => t !== null);
  return new Set(places.map((p) => p.place)).size >= Math.min(3, ...places.map((p) => p.parmi))
    && [0, 1, 2].every((t) => tailles.filter((x) => x === t).length <= 2);
}
