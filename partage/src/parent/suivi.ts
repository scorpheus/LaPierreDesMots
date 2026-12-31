/**
 * Ce que la page des parents raconte (T108) : la semaine, ce qui avance, la chose à revoir.
 *
 * Tout se recalcule depuis le journal. Aucune phrase ici, seulement des faits : le client écrit
 * les phrases. Quand le journal ne permet pas de conclure, le champ reste vide.
 */
import type { CodeRegion } from '../identifiants.js';
import { PIERRES_PAR_CHEMIN, type CodeChemin } from '../mathematiques/index.js';
import { jourEnNombre, mediane } from './indicateurs.js';

/** Au-delà, la tablette est restée ouverte : la partie compte pour ce temps, pas plus. */
export const DUREE_MAX_PARTIE_MS = 15 * 60_000;
const JOURS_SEMAINE = 7;
const JOURS_RECENTS = 14;
const JOURS_MOIS = 30;
const ERREURS_MIN = 3;
const PARTIES_MIN = 5;
const MESURES_MIN = 5;
const MOIS_MONTRES = 6;
const MOTS_MONTRES = 8;
const LIGNES_AVANCE = 3;
/** Un écart plus petit ne se remarque pas à l'œil : on ne l'annonce pas comme un progrès. */
const GAIN_MIN = 0.1;
/** Les deux jeux où une étape est un seul mot à reconnaître : leurs temps se comparent d'un mois à l'autre. */
const MOTEURS_D_UN_MOT: readonly string[] = ['eclair', 'attrape'];

export interface PartieSuivie {
  readonly jour: string; readonly dureeMs: number; readonly noeud: string; readonly nbErreurs: number; readonly aide: boolean;
}
/** Une ligne par compétence : `cle` est la même pour toutes les lignes d'une même étape jouée. */
export interface EtapeSuivie {
  readonly cle: string; readonly jour: string; readonly noeud: string; readonly exercice: string; readonly identifiant: string;
  readonly moteur: string; readonly competence: string; readonly nbErreurs: number; readonly latenceMs: number | null;
}
export interface MaitriseSuivie { readonly competence: string; readonly p: number; readonly acquiseLe: string | null }
export interface LieuSuivi { readonly region: CodeRegion; readonly termines: number; readonly total: number }
/** `dureeMs` vaut `null` pour une étape finie avant que le jeu ne mesure le temps des maths. */
export interface PierreSuivie {
  readonly jour: string; readonly chemin: CodeChemin; readonly rang: number; readonly erreurs: number;
  readonly etoiles: number; readonly dureeMs: number | null;
}
export interface FaitsSuivi {
  readonly aujourdhui: string;
  readonly seuilAcquis: number;
  /** Dans l'ordre du journal, la plus ancienne d'abord. Il en va de même des étapes et des pierres. */
  readonly parties: readonly PartieSuivie[];
  readonly etapes: readonly EtapeSuivie[];
  readonly maitrises: readonly MaitriseSuivie[];
  readonly regions: readonly LieuSuivi[];
  readonly pierres: readonly PierreSuivie[];
  readonly mots: (exercice: string, identifiant: string) => string | null;
}

export interface JourSuivi { readonly jour: string; readonly francaisMs: number; readonly mathsMs: number; readonly joue: boolean }
export type Avancee =
  | { readonly sorte: 'lieu-fini'; readonly region: CodeRegion; readonly exercices: number; readonly sansAide: number }
  | { readonly sorte: 'son-acquis'; readonly competence: string }
  | { readonly sorte: 'chemin-fini'; readonly chemin: CodeChemin; readonly etoiles: number }
  | { readonly sorte: 'plus-vite'; readonly avantMs: number; readonly maintenantMs: number }
  | { readonly sorte: 'sans-erreur'; readonly matiere: 'francais' | 'maths'; readonly reussis: number; readonly total: number };
export interface ARevoir {
  readonly competence: string; readonly semaine: number; readonly semaineAvant: number;
  readonly noeud: string; readonly mots: readonly string[];
}
export type EtatSon = 'acquis' | 'presque' | 'a-revoir' | 'en-cours';
/** `noeud` : le dernier exercice joué avec ce son, pour y retourner. */
export interface SonSuivi { readonly competence: string; readonly etat: EtatSon; readonly noeud: string | null }
export interface VitesseDuMois { readonly mois: string; readonly medianeMs: number; readonly mesures: number }
export interface SuiviParent {
  readonly jours: readonly JourSuivi[];
  /** Vrai quand des maths jouées cette semaine n'ont pas de durée : la page le dit. */
  readonly mathsSansDuree: boolean;
  readonly avance: readonly Avancee[];
  readonly aRevoir: ARevoir | null;
  readonly mathsARevoir: { readonly chemin: CodeChemin; readonly rang: number; readonly erreurs: number } | null;
  readonly sons: readonly SonSuivi[];
  readonly vitesse: readonly VitesseDuMois[];
  readonly motsARevoir: readonly string[];
  readonly lieux: readonly LieuSuivi[];
  readonly chemins: readonly { readonly chemin: CodeChemin; readonly finies: number; readonly etoiles: number }[];
}

/** L'inverse de `jourEnNombre`, sans construire de `Date` (algorithme civil-from-days de Hinnant). */
function jourDepuisNombre(nombre: number): string {
  const z = nombre + 719_468;
  const ere = Math.floor(z / 146_097);
  const dansEre = z - ere * 146_097;
  const annee = Math.floor((dansEre - Math.floor(dansEre / 1460) + Math.floor(dansEre / 36_524) - Math.floor(dansEre / 146_096)) / 365);
  const dansAnnee = dansEre - (365 * annee + Math.floor(annee / 4) - Math.floor(annee / 100));
  const m = Math.floor((5 * dansAnnee + 2) / 153);
  const mois = m < 10 ? m + 3 : m - 9;
  const deux = (n: number): string => String(n).padStart(2, '0');
  return `${String(annee + ere * 400 + (mois <= 2 ? 1 : 0))}-${deux(mois)}-${deux(dansAnnee - Math.floor((153 * m + 2) / 5) + 1)}`;
}

const borner = (ms: number): number => Math.min(Math.max(0, ms), DUREE_MAX_PARTIE_MS);
const somme = (nombres: readonly number[]): number => nombres.reduce((s, n) => s + n, 0);
function parCle<T>(liste: readonly T[], cle: (t: T) => string): Map<string, T[]> {
  const groupes = new Map<string, T[]>();
  for (const t of liste) groupes.set(cle(t), [...(groupes.get(cle(t)) ?? []), t]);
  return groupes;
}

export function calculerSuivi(faits: FaitsSuivi): SuiviParent {
  const aujourdhui = jourEnNombre(faits.aujourdhui);
  /** Le nombre de jours écoulés ; un jour à venir (horloge reculée) n'est jamais récent. */
  const depuis = (jour: string): number => aujourdhui - jourEnNombre(jour);
  const dans = (jour: string, jours: number): boolean => depuis(jour) >= 0 && depuis(jour) < jours;
  const cetteSemaine = <T extends { readonly jour: string }>(liste: readonly T[]): readonly T[] => liste.filter((t) => dans(t.jour, JOURS_SEMAINE));

  const jours = Array.from({ length: JOURS_SEMAINE }, (_, i): JourSuivi => {
    const jour = jourDepuisNombre(aujourdhui - (JOURS_SEMAINE - 1 - i));
    const parties = faits.parties.filter((p) => p.jour === jour);
    const pierres = faits.pierres.filter((p) => p.jour === jour);
    return { jour, francaisMs: somme(parties.map((p) => borner(p.dureeMs))), mathsMs: somme(pierres.map((p) => borner(p.dureeMs ?? 0))),
      joue: parties.length + pierres.length > 0 };
  });

  // Une étape qui porte deux compétences n'a été jouée qu'une fois.
  const uniques = [...new Map(faits.etapes.map((e) => [e.cle, e])).values()];

  const vitesse = [...parCle(uniques.filter((e) => e.latenceMs !== null && MOTEURS_D_UN_MOT.includes(e.moteur)), (e) => e.jour.slice(0, 7))]
    .map(([mois, etapes]): VitesseDuMois => ({ mois, medianeMs: mediane(etapes.map((e) => e.latenceMs!)), mesures: etapes.length }))
    .filter((v) => v.mesures >= MESURES_MIN)
    .sort((a, b) => (a.mois < b.mois ? -1 : 1)).slice(-MOIS_MONTRES);

  const chemins = [...parCle(faits.pierres, (p) => p.chemin)].map(([chemin, pierres]) => {
    const parRang = [...parCle(pierres, (p) => String(p.rang)).values()];
    return { chemin: chemin as CodeChemin, finies: parRang.length, etoiles: somme(parRang.map((r) => Math.max(...r.map((p) => p.etoiles)))),
      // Le jour où la dernière étape manquante a été finie pour la première fois.
      finiLe: parRang.length < PIERRES_PAR_CHEMIN ? null : parRang.map((r) => r[0]!.jour).sort().at(-1)! };
  });

  const recents = faits.etapes.filter((e) => e.nbErreurs > 0 && dans(e.jour, JOURS_RECENTS));
  const erreursPar = parCle(recents, (e) => e.competence);
  const aRevoir = [...erreursPar]
    .filter(([competence, erreurs]) => !competence.startsWith('comp.consigne') && erreurs.length >= ERREURS_MIN)
    .sort(([a, x], [b, y]) => y.length - x.length || (a < b ? -1 : 1))
    .map(([competence, erreurs]): ARevoir => ({
      competence, semaine: cetteSemaine(erreurs).length, semaineAvant: erreurs.length - cetteSemaine(erreurs).length,
      noeud: erreurs.at(-1)!.noeud, mots: motsDe(erreurs, faits.mots).slice(0, 4),
    }))[0] ?? null;

  const mathsARevoir = [...parCle(faits.pierres.filter((p) => dans(p.jour, JOURS_MOIS)), (p) => `${p.chemin} ${String(p.rang)}`).values()]
    .map((parties) => parties.at(-1)!).filter((p) => p.erreurs >= ERREURS_MIN)
    .sort((a, b) => b.erreurs - a.erreurs).map(({ chemin, rang, erreurs }) => ({ chemin, rang, erreurs }))[0] ?? null;

  const sons = faits.maitrises.map(({ competence, p, acquiseLe }): SonSuivi => ({
    competence,
    etat: acquiseLe !== null ? 'acquis' : (erreursPar.get(competence)?.length ?? 0) >= ERREURS_MIN ? 'a-revoir' : p >= faits.seuilAcquis ? 'presque' : 'en-cours',
    noeud: faits.etapes.findLast((e) => e.competence === competence)?.noeud ?? null,
  }));

  /** Le dernier essai de chaque étape du mois : si elle est passée sans erreur, le mot n'est plus à revoir. */
  const derniers = [...parCle(uniques.filter((e) => dans(e.jour, JOURS_MOIS)), (e) => `${e.exercice} ${e.identifiant}`).values()].map((l) => l.at(-1)!);

  return {
    jours, vitesse, aRevoir, mathsARevoir, sons, lieux: faits.regions,
    mathsSansDuree: cetteSemaine(faits.pierres).some((p) => p.dureeMs === null),
    avance: avancees(),
    motsARevoir: motsDe(derniers.filter((e) => e.nbErreurs > 0), faits.mots).slice(0, MOTS_MONTRES),
    chemins: chemins.map(({ chemin, finies, etoiles }) => ({ chemin, finies, etoiles })),
  };

  function avancees(): readonly Avancee[] {
    const nouvelles: { readonly jour: string; readonly fait: Avancee }[] = [];
    for (const { region, termines, total } of faits.regions) {
      if (total === 0 || termines < total) continue;
      const duLieu = [...parCle(faits.parties.filter((p) => p.noeud.startsWith(`${region}-`)), (p) => p.noeud).values()];
      const jour = duLieu.map((p) => p[0]!.jour).sort().at(-1);
      // « Sans aide » : la première fois, avant de connaître l'exercice.
      if (jour !== undefined) nouvelles.push({ jour, fait: { sorte: 'lieu-fini', region, exercices: total, sansAide: duLieu.filter((p) => !p[0]!.aide).length } });
    }
    for (const { chemin, etoiles, finiLe } of chemins) {
      if (finiLe !== null) nouvelles.push({ jour: finiLe, fait: { sorte: 'chemin-fini', chemin, etoiles } });
    }
    for (const { competence, acquiseLe } of faits.maitrises) {
      if (acquiseLe !== null) nouvelles.push({ jour: acquiseLe, fait: { sorte: 'son-acquis', competence } });
    }
    const recentes = nouvelles.filter((n) => dans(n.jour, JOURS_MOIS)).sort((a, b) => (a.jour < b.jour ? 1 : a.jour > b.jour ? -1 : 0)).map((n) => n.fait);
    // Une nouvelle de chaque sorte d'abord, pour que trois sons acquis ne cachent pas un lieu fini.
    const premieres = recentes.filter((f, i) => recentes.findIndex((g) => g.sorte === f.sorte) === i);
    return [...premieres, ...plusVite(), ...sansErreur('francais', cetteSemaine(faits.parties).map((p) => p.nbErreurs)),
      ...sansErreur('maths', cetteSemaine(faits.pierres).map((p) => p.erreurs)), ...recentes.filter((f) => !premieres.includes(f))].slice(0, LIGNES_AVANCE);
  }

  function plusVite(): readonly Avancee[] {
    const [avant, maintenant] = vitesse.slice(-2);
    if (avant === undefined || maintenant === undefined || !dans(`${maintenant.mois}-01`, JOURS_MOIS * 2) ||
      maintenant.medianeMs > avant.medianeMs * (1 - GAIN_MIN)) return [];
    return [{ sorte: 'plus-vite', avantMs: avant.medianeMs, maintenantMs: maintenant.medianeMs }];
  }
}

/** Au moins cinq parties, et une majorité sans erreur : en dessous, ce n'est pas « ce qui avance ». */
function sansErreur(matiere: 'francais' | 'maths', erreurs: readonly number[]): readonly Avancee[] {
  const reussis = erreurs.filter((n) => n === 0).length;
  return erreurs.length >= PARTIES_MIN && reussis * 2 > erreurs.length ? [{ sorte: 'sans-erreur', matiere, reussis, total: erreurs.length }] : [];
}

function motsDe(etapes: readonly EtapeSuivie[], mots: FaitsSuivi['mots']): readonly string[] {
  return [...new Set(etapes.map((e) => mots(e.exercice, e.identifiant)).filter((m) => m !== null))];
}

/** Le mot que l'étape fait lire ou écrire, quand il n'y en a qu'un ; `null` sinon. */
export function motDeLEtape(exercice: unknown, identifiant: string): string | null {
  const contenu = (exercice as { readonly jeu?: { readonly contenu?: {
    readonly consignes?: readonly { readonly id?: unknown; readonly mot?: unknown; readonly aAttraper?: readonly unknown[] }[];
    readonly cibles?: readonly { readonly id?: unknown; readonly libelle?: unknown }[];
  } } } | null)?.jeu?.contenu;
  const consigne = contenu?.consignes?.find((c) => c.id === identifiant);
  if (consigne === undefined) return null;
  if (typeof consigne.mot === 'string') return consigne.mot;
  const libelles = new Set((consigne.aAttraper ?? []).map((id) => contenu?.cibles?.find((c) => c.id === id)?.libelle));
  const [seul] = libelles;
  return libelles.size === 1 && typeof seul === 'string' ? seul : null;
}
