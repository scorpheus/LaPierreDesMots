/**
 * « Trop vite ! » — T50, accord du parent le 19 déc. 2026 (« Oui, mets en place le trop vite. »).
 *
 * Retour d'origine : l'enfant touche au hasard jusqu'à tomber juste. Deux réponses fausses données
 * sans le temps de lire, parmi les quatre dernières, déclenchent une courte pause. Une réponse JUSTE
 * ne la déclenche jamais, même instantanée : un enfant qui sait n'est pas ralenti.
 *
 * Fonctions pures : le magasin fournit l'instant (horloge injectée) et dit si la réponse est fausse.
 * Étude, taux mesurés et limites : Docs/pause-trop-vite-2026-12-19.md.
 */

export interface ReglagesRythme {
  /** Sous cette durée depuis la réponse précédente, une erreur ne suit pas une lecture. */
  readonly viteMs: number;
  /** Temps en plus quand la réponse demande deux gestes (prendre puis poser). */
  readonly secondGesteMs: number;
  readonly fenetre: number;
  readonly erreursVitesAvantPause: number;
  /** Durée de la première pause, de la deuxième, puis de toutes les suivantes. */
  readonly dureesMs: readonly [number, ...number[]];
  /** Nombre de réponses posées qui effacent la surveillance. */
  readonly reponsesCalmes: number;
}

export const REGLAGES_RYTHME: ReglagesRythme = {
  viteMs: 2_000,
  secondGesteMs: 1_000,
  fenetre: 4,
  erreursVitesAvantPause: 2,
  dureesMs: [4_000, 6_000, 8_000],
  reponsesCalmes: 4,
};

export interface EtatRythme {
  /** Instant de la dernière réponse, du début de l'exercice ou de la fin d'une pause. */
  readonly repereMs: number;
  /** Gestes faits depuis ce repère. */
  readonly gestes: number;
  /** Les dernières réponses : vrai = fausse ET trop vite. */
  readonly recentes: readonly boolean[];
  /** Pauses déjà données sans retour au calme. Au-dessus de zéro, une seule erreur vite suffit. */
  readonly pauses: number;
  readonly calmes: number;
  /** Ce que l'enfant a répondu à sa dernière erreur ; `null` après une réponse juste. */
  readonly derniereErreur: string | null;
}

export function creerRythme(maintenantMs: number): EtatRythme {
  return { repereMs: maintenantMs, gestes: 0, recentes: [], pauses: 0, calmes: 0, derniereErreur: null };
}

export function noterGeste(rythme: EtatRythme): EtatRythme {
  return { ...rythme, gestes: rythme.gestes + 1 };
}

/** Repart d'un nouvel instant : fin de pause, ou retour dans un exercice quitté. */
export function reprendreRythme(rythme: EtatRythme, maintenantMs: number): EtatRythme {
  return { ...rythme, repereMs: maintenantMs, gestes: 0 };
}

/** Note une réponse. `pauseMs` vaut `null` quand l'enfant continue sans interruption. */
export function noterReponse(
  rythme: EtatRythme,
  reponse: {
    readonly fausse: boolean;
    readonly maintenantMs: number;
    /** Ce qui a été répondu : la même erreur tapotée deux fois ne compte qu'une fois. */
    readonly cle?: string;
  },
  reglages: ReglagesRythme = REGLAGES_RYTHME,
): { readonly rythme: EtatRythme; readonly pauseMs: number | null } {
  const limite = reglages.viteMs + (rythme.gestes > 1 ? reglages.secondGesteMs : 0);
  const precipitee = reponse.fausse && reponse.maintenantMs - rythme.repereMs < limite;
  const derniereErreur = reponse.fausse ? (reponse.cle ?? null) : null;
  if (precipitee && derniereErreur !== null && derniereErreur === rythme.derniereErreur) {
    return { rythme: { ...rythme, gestes: 0 }, pauseMs: null };
  }
  const recentes = [...rythme.recentes, precipitee].slice(-reglages.fenetre);
  const repere = { repereMs: reponse.maintenantMs, gestes: 0, derniereErreur };

  if (!precipitee) {
    const calmes = rythme.calmes + 1;
    const apaise = calmes >= reglages.reponsesCalmes;
    return {
      rythme: { ...repere, recentes, calmes: apaise ? 0 : calmes, pauses: apaise ? 0 : rythme.pauses },
      pauseMs: null,
    };
  }

  const seuil = rythme.pauses > 0 ? 1 : reglages.erreursVitesAvantPause;
  if (recentes.filter(Boolean).length < seuil) {
    return { rythme: { ...repere, recentes, calmes: 0, pauses: rythme.pauses }, pauseMs: null };
  }
  const rang = Math.min(rythme.pauses, reglages.dureesMs.length - 1);
  return {
    rythme: { ...repere, recentes: [], calmes: 0, pauses: rythme.pauses + 1 },
    pauseMs: reglages.dureesMs[rang] ?? reglages.dureesMs[0],
  };
}
