/**
 * Ce que Gobi dit après une pose refusée dans `phrase` — T81 et T83, 23 décembre 2026.
 *
 * La phrase parle du mot que l'enfant vient de poser et de la case où il l'a mis : la majuscule, le
 * point, ou les deux mots qui se suivent. Elle ne dit jamais quel mot va là. Calculée, jamais gardée :
 * ni l'état ni le journal ne la portent.
 */
import type { EtatPhrase, IdEtiquette } from './types.js';

/** Longueur au-delà de laquelle Gobi se tait sur les deux mots pour ne parler que d'un seul. */
const LONGUEUR_MAX = 60;

const commenceParUneMajuscule = (mot: string): boolean => /^\p{Lu}/u.test(mot);
const pointFinal = (mot: string): string | null => /[.!?]$/u.exec(mot)?.[0] ?? null;

/** `null` : ce geste n'est pas une erreur de lecture (case prise, mot inconnu), il n'y a rien à expliquer. */
export function expliquerRefusPhrase(etat: EtatPhrase, etiquette: IdEtiquette, rang: number): string | null {
  const etape = etat.etapes[etat.indexEtape];
  const motDe = (id: IdEtiquette | undefined): string | null =>
    etat.etiquettes.find((candidate) => candidate.id === id)?.mot ?? null;
  const mot = motDe(etiquette);
  const attendue = etape?.solution[rang];
  if (etape === undefined || mot === null || attendue === undefined) return null;
  if (etat.acquis[etiquette] !== undefined || etat.acquis[attendue] !== undefined) return null;
  if (motDe(attendue) === mot) return null;

  const derniere = etape.solution.length - 1;
  const premierMot = motDe(etape.solution[0]) ?? '';
  const dernierMot = motDe(etape.solution[derniere]) ?? '';

  if (rang === 0 && commenceParUneMajuscule(premierMot) && !commenceParUneMajuscule(mot)) {
    return 'Une phrase commence par une majuscule.';
  }
  const point = pointFinal(mot);
  if (rang < derniere && point !== null && etiquette === etape.solution[derniere]) {
    return point === '.' ? 'Le point est à la fin de la phrase.' : `Le point « ${point} » est à la fin de la phrase.`;
  }
  if (rang > 0 && etiquette === etape.solution[0] && commenceParUneMajuscule(mot)) {
    return 'La majuscule est au début de la phrase.';
  }
  if (rang === derniere && pointFinal(dernierMot) !== null && point === null) {
    return 'Une phrase finit par un point.';
  }

  const voisine = etape.solution[rang - 1];
  const avant = voisine !== undefined && etat.acquis[voisine] !== undefined ? motDe(voisine) : null;
  if (avant !== null) {
    const suite = `« ${avant} ${mot} » ne va pas ici.`;
    for (const phrase of [`${suite} Relis la phrase.`, `${suite} Relis.`]) {
      if (phrase.length <= LONGUEUR_MAX) return phrase;
    }
  }
  return `« ${mot} » ne va pas ici. Relis la phrase.`;
}
