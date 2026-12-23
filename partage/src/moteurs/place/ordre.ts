/** L'ordre des dessins dans la réserve de `place`. Règle commune : `../commun/melange.ts` (T77). */
import type { Alea } from '../../alea.js';
import { motifsDeSuite, tirerSansMotif } from '../commun/index.js';
import type { ContenuPlace, ElementPlacable } from './types.js';

/** Jamais les dessins demandés de gauche à droite dans l'ordre des consignes. */
export function tirerReserve(alea: Alea, contenu: ContenuPlace): readonly ElementPlacable[] {
  const demandes = contenu.consignes.flatMap((consigne) => consigne.depots.map((depot) => depot.element));
  return tirerSansMotif(
    () => alea.melanger(contenu.reserve),
    (reserve) => motifsDeSuite(reserve.map((element) => element.id), demandes),
  );
}
