// Le premier écran est le choix du joueur : les autres arrivent juste derrière lui, chacun dans son morceau.
import { createElement, use } from 'react';
import type { FunctionComponent, ReactElement } from 'react';

type Ecran = (proprietes: never) => ReactElement;

export interface EcranDiffere<E extends Ecran> {
  (proprietes: Parameters<E>[0]): ReactElement;
  /** `undefined` quand l'écran est déjà là : le routeur change alors d'écran dans l'instant, sans attendre un tour. */
  readonly preload: () => Promise<void> | undefined;
}

/**
 * Comme `lazyRouteComponent`, à deux différences près : un écran reçu ne se fait plus attendre, et un chargement
 * manqué se retente. Celui du routeur garde l'erreur : une coupure pendant le fond aurait condamné l'écran.
 */
export function ecranDiffere<E extends Ecran>(importer: () => Promise<E>): EcranDiffere<E> {
  let ecran: E | undefined;
  let attente: Promise<E> | undefined;
  const charger = (): Promise<E> => {
    attente ??= importer().then(
      (recu) => { ecran = recu; return recu; },
      (cause: unknown) => { attente = undefined; throw cause; }
    );
    return attente;
  };
  const Differe = (proprietes: Parameters<E>[0]): ReactElement =>
    createElement((ecran ?? use(charger())) as unknown as FunctionComponent<object>, proprietes);
  return Object.assign(Differe, {
    preload: () => (ecran === undefined ? charger().then(() => undefined, () => undefined) : undefined),
  });
}

export const EcranCarte = ecranDiffere(async () => (await import('./EcranCarte.js')).EcranCarte);
export const EcranCampement = ecranDiffere(async () => (await import('./EcranCampement.js')).EcranCampement);
export const EcranCoffre = ecranDiffere(async () => (await import('./EcranCoffre.js')).EcranCoffre);
export const EcranOuverture = ecranDiffere(async () => (await import('./EcranOuverture.js')).EcranOuverture);
export const EcranRecompense = ecranDiffere(async () => (await import('./EcranRecompense.js')).EcranRecompense);
export const EcranCodeParent = ecranDiffere(async () => (await import('./EcranCodeParent.js')).EcranCodeParent);
export const EcranReglagesLecture = ecranDiffere(async () => (await import('./EcranReglagesLecture.js')).EcranReglagesLecture);

/** La carte, le campement et l'histoire d'abord : ce sont les suites possibles du choix d'un joueur. */
export async function prechargerEcrans(): Promise<void> {
  await Promise.all([EcranCarte, EcranCampement, EcranOuverture].map((ecran) => ecran.preload()));
  await Promise.all([EcranRecompense, EcranCoffre, EcranCodeParent, EcranReglagesLecture].map((ecran) => ecran.preload()));
}
