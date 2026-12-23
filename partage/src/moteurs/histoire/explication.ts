/**
 * Après une erreur dans une histoire : où relire, et ce que Gobi en dit. T81 et T82
 * (Docs/francais-t80-t85-2026-12-23.md), 23 décembre 2026.
 *
 * La phrase du récit s'allume en jaune : l'enfant sait OÙ chercher, jamais quoi répondre. Rien ici
 * n'entre dans l'état du moteur ni au journal : tout se recalcule depuis le contenu.
 */
import type { QuestionHistoire } from './types.js';

/** Une phrase du récit, par ses places de caractères : `[debut, fin)`. */
export interface PassageDuRecit {
  readonly debut: number;
  readonly fin: number;
}

/** Les phrases à relire pour cette question, à leur place dans le récit, dans l'ordre de lecture. */
export function passagesARelire(
  recit: string,
  question: Pick<QuestionHistoire, 'aRelire'> | undefined,
): readonly PassageDuRecit[] {
  return (question?.aRelire ?? [])
    .map((phrase) => ({ debut: recit.indexOf(phrase), fin: recit.indexOf(phrase) + phrase.length }))
    .filter((passage) => passage.debut >= 0)
    .sort((a, b) => a.debut - b.debut);
}

/** La phrase la plus longue que Gobi dise : elle tient sur deux lignes de sa bulle. */
const LONGUEUR_MAX = 60;

/**
 * Ce que Gobi dit de la réponse donnée. Le récit fermé, on ne parle pas d'une phrase jaune que
 * l'enfant ne voit pas : « Relis l'histoire », les mots mêmes du bouton qui la rouvre.
 */
export function explicationHistoire(reponse: string, nbPassages: number, recitVisible: boolean): string {
  const relire = !recitVisible || nbPassages === 0 ? 'Relis l’histoire.'
    : nbPassages === 1 ? 'Relis la phrase jaune.' : 'Relis les phrases jaunes.';
  const entiere = `Ce n’est pas « ${reponse} ». ${relire}`;
  if (entiere.length <= LONGUEUR_MAX) return entiere;
  // Une réponse longue : la même chose, en question. Trop longue encore, il reste où relire.
  const courte = `« ${reponse} » ? ${relire}`;
  return courte.length <= LONGUEUR_MAX ? courte : relire;
}
