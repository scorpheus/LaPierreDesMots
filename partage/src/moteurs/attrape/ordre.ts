/** L'ordre des cibles de `attrape` sur le plateau. Règle commune : `../commun/melange.ts` (T77). */
import type { Alea } from '../../alea.js';
import { tirerSansMotif } from '../commun/index.js';
import type { ContenuAttrape, IdCibleAttrape } from './types.js';

/** Combien de questions ont toutes leurs réponses côte à côte. */
function questionsCollees(ordre: readonly IdCibleAttrape[], contenu: ContenuAttrape): number {
  return contenu.consignes.filter((consigne) => {
    if (consigne.aAttraper.length < 2) return false;
    const rangs = consigne.aAttraper.map((id) => ordre.indexOf(id));
    return Math.max(...rangs) - Math.min(...rangs) === rangs.length - 1;
  }).length;
}

/**
 * Le catalogue est rangé par identifiant AVANT le tirage : l'ordre d'édition ne choisit jamais la
 * première place. Une question groupée passe, deux feraient une habitude ; n'en permettre aucune
 * dirait à l'enfant que la réponse n'est jamais à côté de celle qu'il vient de toucher.
 */
export function tirerOrdreCibles(alea: Alea, contenu: ContenuAttrape): readonly IdCibleAttrape[] {
  const catalogue = [...contenu.cibles].sort((gauche, droite) => gauche.id.localeCompare(droite.id));
  return tirerSansMotif(
    () => alea.melanger(catalogue).map((cible) => cible.id),
    (ordre) => Math.max(0, questionsCollees(ordre, contenu) - 1),
  );
}
