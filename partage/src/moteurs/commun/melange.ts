/**
 * LA RÈGLE COMMUNE DU MÉLANGE — retour T77 du parent (23 déc. 2026) : « revoir dans tous les
 * exercices de français que ce soit bien mélangé parce qu'il y a des patterns ».
 *
 * Les moteurs mélangeaient déjà, au hasard pur. Un hasard pur laisse des motifs qui se voient :
 * mesuré sur les exercices livrés, trois parties de paires sur quatre montraient deux cartes de la
 * même paire côte à côte, et un mot sur six à trois syllabes arrivait déjà rangé.
 *
 * Le remède est un TIRAGE REPRIS, jamais un ordre retouché : on tire, on compte les motifs voyants,
 * on retire s'il y en a. Toutes les dispositions acceptables gardent ainsi la même chance, et la
 * correction ne fabrique pas à son tour un motif (échanger deux cartes voisines enverrait toujours
 * la paire à la même distance). Quand le premier tirage convient, il sort tel quel.
 *
 * Tout se tire dans `creerEtat`, ou une seule fois par session : reprendre une partie, se tromper ou
 * tourner la tablette ne redistribue rien.
 */

import type { Alea } from '../../alea.js';

/**
 * Le motif le plus tenace du catalogue (six paires texte et image, `../paires/composition.ts`) ne
 * laisse passer que 33 tirages sur 720 : à 256 essais, une partie sur 170 000 garde un motif.
 */
const ESSAIS = 256;

/**
 * Le premier tirage sans motif ; à défaut, le moins marqué des `ESSAIS`. Ne boucle jamais : un
 * contenu trop court pour échapper à tout motif reçoit quand même une disposition.
 */
export function tirerSansMotif<T>(tirer: () => T, compterMotifs: (tirage: T) => number): T {
  let meilleur = tirer();
  let moindre = compterMotifs(meilleur);
  for (let essai = 1; essai < ESSAIS && moindre > 0; essai += 1) {
    const tirage = tirer();
    const motifs = compterMotifs(tirage);
    if (motifs < moindre) {
      meilleur = tirage;
      moindre = motifs;
    }
  }
  return meilleur;
}

/**
 * Les motifs d'une suite de places, une par question : la même place trois fois de suite, ou deux
 * places qui alternent sans faute du début à la fin. La même place DEUX fois de suite est permise :
 * l'interdire dirait à l'enfant où la réponse n'est pas.
 */
export function motifsDeRangs(rangs: readonly number[]): number {
  let motifs = 0;
  for (let i = 2; i < rangs.length; i += 1) {
    if (rangs[i] === rangs[i - 1] && rangs[i] === rangs[i - 2]) motifs += 1;
  }
  const alterne = rangs.length >= 4 && rangs[0] !== rangs[1]
    && rangs.every((rang, i) => i < 2 || rang === rangs[i - 2]);
  return alterne ? motifs + 1 : motifs;
}

/**
 * Les motifs d'une suite à ranger : déjà dans l'ordre de la solution, ou trois éléments de suite
 * déjà rangés. Les intrus ne comptent pas. À deux éléments, rien n'est un motif : il n'y a que deux
 * ordres, et interdire le bon rendrait l'autre certain.
 */
export function motifsDeSuite(affiche: readonly string[], solution: readonly string[]): number {
  if (solution.length < 3) return 0;
  const rangs = affiche.map((id) => solution.indexOf(id)).filter((rang) => rang >= 0);
  if (rangs.every((rang, i) => rang === i)) return 1;
  if (solution.length < 4) return 0;
  return rangs.some((rang, i) => rangs[i + 1] === rang + 1 && rangs[i + 2] === rang + 2) ? 1 : 0;
}

/** Une question à choix : ce qu'on offre, et la réponse dont la place se surveille. */
export interface QuestionAChoix {
  readonly options: readonly string[];
  readonly reponse: string;
  /** Un ordre naturel qui aide à lire : la question garde celui-ci et ne se mélange pas. */
  readonly ordreNaturel?: readonly string[] | null;
}

/** L'ordre des choix de chaque question, tiré pour toute la partie d'un coup. */
export function melangerChoix(alea: Alea, questions: readonly QuestionAChoix[]): readonly (readonly string[])[] {
  return tirerSansMotif(
    () => questions.map((question) => question.ordreNaturel ?? alea.melanger(question.options)),
    (ordres) => motifsDeRangs(ordres.map((ordre, i) => ordre.indexOf(questions[i]?.reponse ?? ''))),
  );
}

/**
 * L'ordre de lecture des choix qui en ont un : « oui » avant « non », des nombres du plus petit au
 * plus grand. `null` pour tous les autres, qui se mélangent.
 */
export function ordreNaturel(choix: readonly { readonly id: string; readonly libelle: string }[]): readonly string[] | null {
  const mots = choix.map((c) => c.libelle.trim().toLocaleLowerCase('fr-FR'));
  if (choix.length === 2 && mots.includes('oui') && mots.includes('non')) {
    return mots[0] === 'oui' ? choix.map((c) => c.id) : choix.map((c) => c.id).reverse();
  }
  if (choix.length >= 2 && mots.every((mot) => /^\d+$/u.test(mot))) {
    return [...choix].sort((a, b) => Number(a.libelle) - Number(b.libelle)).map((c) => c.id);
  }
  return null;
}

/** Une question à ranger : ce que l'enfant voit, dans l'ordre, et la solution. */
export interface SuiteAffichee {
  readonly affiche: readonly string[];
  readonly solution: readonly string[];
}

/** Les motifs d'une partie faite de suites à ranger (`phrase`, `chrono`, `assemble`). */
export function motifsDeSuites(suites: readonly SuiteAffichee[]): number {
  return (
    motifsDeRangs(suites.map((suite) => suite.affiche.indexOf(suite.solution[0] ?? ''))) +
    suites.reduce((motifs, suite) => motifs + motifsDeSuite(suite.affiche, suite.solution), 0)
  );
}
