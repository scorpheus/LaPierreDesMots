// Le premier écran est le choix du joueur : les autres arrivent juste derrière lui, chacun dans son morceau.
import { createElement, use } from 'react';
import type { FunctionComponent, ReactElement } from 'react';

/** Le temps entre deux demandes d'un écran qui n'arrive pas. */
export const REPRISE_MS = 1500;

const leSiteRepond = async (): Promise<boolean> =>
  fetch(import.meta.env.BASE_URL, { method: 'HEAD', cache: 'no-store' }).then((reponse) => reponse.ok, () => false);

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
  // Une coupure pendant qu'on y entre : on redemande, derrière l'écran d'attente. Jamais une page d'erreur.
  // Chromium garde l'échec d'un fichier tant que la page vit (mesuré le 31 déc. 2026) : seule une page neuve le
  // redemande vraiment, et seulement si le réseau répond. L'adresse et le joueur mémorisé ramènent au même endroit.
  const insister = (): Promise<E> => charger().catch(async () => {
    await new Promise((suite) => { setTimeout(suite, REPRISE_MS); });
    if (await leSiteRepond()) globalThis.location.reload();
    return insister();
  });
  let entree: Promise<E> | undefined;
  const Differe = (proprietes: Parameters<E>[0]): ReactElement =>
    createElement((ecran ?? use(entree ??= insister())) as unknown as FunctionComponent<object>, proprietes);
  return Object.assign(Differe, {
    preload: () => (ecran === undefined ? charger().then(() => undefined, () => undefined) : undefined),
  });
}

export const EcranCarte = ecranDiffere(async () => (await import('./EcranCarte.js')).EcranCarte);
export const EcranCampement = ecranDiffere(async () => (await import('./EcranCampement.js')).EcranCampement);
export const EcranCoffre = ecranDiffere(async () => (await import('./EcranCoffre.js')).EcranCoffre);
export const EcranOuverture = ecranDiffere(async () => (await import('./EcranOuverture.js')).EcranOuverture);
export const EcranRecompense = ecranDiffere(async () => (await import('./partie.js')).EcranRecompense);
export const EcranCodeParent = ecranDiffere(async () => (await import('./EcranCodeParent.js')).EcranCodeParent);
export const EcranReglagesLecture = ecranDiffere(async () => (await import('./EcranReglagesLecture.js')).EcranReglagesLecture);
export const EcranChevalet = ecranDiffere(async () => (await import('./EcranChevalet.js')).EcranChevalet);
export const EcranLivre = ecranDiffere(async () => (await import('../livre/EcranLivre.js')).EcranLivre);
export const EcranCabane = ecranDiffere(async () => (await import('../mots-croises/EcranCabane.js')).EcranCabane);
export const EcranMontgolfiere = ecranDiffere(async () => (await import('../anglais/EcranMontgolfiere.js')).EcranMontgolfiere);
export const EcranCuisine = ecranDiffere(async () => (await import('../cuisine/EcranCuisine.js')).EcranCuisine);
export const EcranJardin = ecranDiffere(async () => (await import('../jardin/EcranJardin.js')).EcranJardin);
export const ParcoursChemins = ecranDiffere(async () => (await import('../mathematiques/chemins/ParcoursChemins.js')).ParcoursChemins);
// Les outils des parents : jamais pris d'avance, le routeur les attend à leur ouverture.
export const EcranDashboard = ecranDiffere(async () => (await import('./EcranDashboard.js')).EcranDashboard);
export const EcranGalerieParent = ecranDiffere(async () => (await import('./EcranGalerieParent.js')).EcranGalerieParent);
export const VisiteDesEcrans = ecranDiffere(async () => (await import('../parent/VisiteDesEcrans.js')).VisiteDesEcrans);

/** La carte, le campement et l'histoire d'abord : ce sont les suites possibles du choix d'un joueur. */
export async function prechargerEcrans(): Promise<void> {
  await Promise.all([EcranCarte, EcranCampement, EcranOuverture].map((ecran) => ecran.preload()));
  await Promise.all([EcranRecompense, EcranCoffre, EcranCodeParent, EcranReglagesLecture].map((ecran) => ecran.preload()));
}

/**
 * Les autres lieux du jeu, après l'exercice. Un lieu demandé au moment du toucher montrait « La Pierre s'allume… » à
 * chaque fois, et React garde un écran d'attente au moins 300 ms, même quand la suite est prête en 10 (31 déc. 2026).
 */
export async function prechargerLieux(): Promise<void> {
  await Promise.all([ParcoursChemins, EcranLivre, EcranCabane, EcranMontgolfiere, EcranJardin, EcranCuisine, EcranChevalet].map((ecran) => ecran.preload()));
}
