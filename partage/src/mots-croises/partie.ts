/**
 * UNE GRILLE EN COURS. L'enfant choisit un dessin, puis touche les lettres du plateau : elles vont seules
 * dans la case suivante.
 *
 *   - le dernier vide rempli vérifie le mot : juste, il reste et aide ses voisins ; sinon, seules les
 *     lettres mal placées repartent ;
 *   - toucher une lettre posée la reprend, sans rien coûter (T93) ;
 *   - l'aide rend d'abord les lettres mal placées, puis montre la bonne, puis la pose.
 */
import type { Alea } from '../alea.js';
import type { Bilan, GrilleEnCours, GrilleMots, MotPose } from './types.js';

export interface TuileLettre { readonly lettre: string; /** Le rang, dans le mot, de la case où elle est posée. */ readonly posee: number | null }
export type RetourGrille =
  | { readonly type: 'juste'; readonly mot: string }
  | { readonly type: 'refus'; readonly raison: 'accent' | 'debut' | 'suite'; /** Le début du mot, déjà bon. */ readonly bon: string; readonly marque: number }
  | { readonly type: 'reprise' };

export interface PartieGrille extends Bilan {
  readonly grille: GrilleMots;
  /** Pour chaque mot, toutes ses lettres et celles en trop, mélangées une fois pour toutes. */
  readonly plateaux: readonly (readonly string[])[];
  readonly trouves: readonly string[];
  readonly actif: number;
  readonly tuiles: readonly TuileLettre[];
  /** La tuile que l'aide entoure. */
  readonly montree: number | null;
  /** Les rangs mal remplis du mot, le temps que l'enfant les voie. */
  readonly refusees: readonly number[];
  readonly retour: RetourGrille | null;
  readonly terminee: boolean;
}
export type ActionGrille =
  | { readonly type: 'mot'; readonly rang: number }
  | { readonly type: 'case'; readonly l: number; readonly c: number }
  | { readonly type: 'lettre'; readonly tuile: number }
  | { readonly type: 'clavier'; readonly lettre: string }
  | { readonly type: 'effacer' } | { readonly type: 'aide' } | { readonly type: 'corriger' };

export const cleCase = (l: number, c: number): string => `${String(l)},${String(c)}`;
export const casesDuMot = ({ mot, l, c, h }: MotPose): readonly string[] => [...mot].map((_, i) => cleCase(l + (h ? 0 : i), c + (h ? i : 0)));
export const sansAccent = (texte: string): string => texte.normalize('NFD').replace(/\p{M}/gu, '');

/** Les lettres qu'un enfant de CE1 prend l'une pour l'autre, à l'oreille ou à l'œil. */
const PROCHES: Readonly<Record<string, string>> = {
  a: 'eo', à: 'aâ', â: 'aà', b: 'dp', c: 'ks', d: 'bt', e: 'éa', é: 'eè', è: 'éê', ê: 'èé', f: 'vt', g: 'jc', h: 'nk', i: 'ye', î: 'iy', j: 'gi', k: 'cq', l: 'ti', m: 'nw',
  n: 'mu', o: 'ua', p: 'bq', q: 'pg', r: 'ln', s: 'zc', t: 'df', u: 'on', v: 'fu', w: 'vm', x: 'sz', y: 'iv', z: 's',
};
function plateau(mot: string, enTrop: number, alea: Alea): readonly string[] {
  const lettres = [...mot], intrus: string[] = [];
  for (const lettre of alea.melanger(lettres)) {
    if (intrus.length === enTrop) break;
    const proche = [...PROCHES[lettre] ?? ''].find((p) => !lettres.includes(p) && !intrus.includes(p));
    if (proche !== undefined) intrus.push(proche);
  }
  let melange = alea.melanger([...lettres, ...intrus]);
  // Lu de gauche à droite, le plateau ne donne jamais le mot.
  while (melange.join('').includes(mot)) melange = [...melange.slice(1), melange[0]!];
  return melange;
}

/** Les cases déjà écrites pour de bon : celles des mots trouvés. */
export function casesSures({ grille, trouves }: Pick<PartieGrille, 'grille' | 'trouves'>): ReadonlySet<string> {
  return new Set(grille.mots.filter((m) => trouves.includes(m.mot)).flatMap(casesDuMot));
}
/** Un mot dont toutes les cases viennent des croisements est écrit, lui aussi. */
function completer(grille: GrilleMots, trouves: readonly string[]): readonly string[] {
  const sures = casesSures({ grille, trouves });
  return grille.mots.filter((m) => casesDuMot(m).every((k) => sures.has(k))).map((m) => m.mot);
}

/** Pose le doigt sur un mot : son plateau n'a plus que les lettres qui manquent, et celles en trop. */
function choisir(partie: PartieGrille, actif: number): PartieGrille {
  const mot = partie.grille.mots[actif]!, sures = casesSures(partie), lettres = [...partie.plateaux[actif]!];
  casesDuMot(mot).forEach((k, i) => { if (sures.has(k)) lettres.splice(lettres.indexOf(mot.mot[i]!), 1); });
  return { ...partie, actif, tuiles: lettres.map((lettre) => ({ lettre, posee: null })), montree: null, refusees: [], retour: null };
}

export function creerPartieGrille(grille: GrilleMots, { alea, enTrop, reprise }: { readonly alea: Alea; readonly enTrop: number; readonly reprise?: GrilleEnCours | undefined }): PartieGrille {
  const trouves = completer(grille, reprise?.trouves ?? []);
  const partie: PartieGrille = {
    grille, plateaux: grille.mots.map(({ mot }) => plateau(mot, enTrop, alea)), trouves, erreurs: reprise?.erreurs ?? 0, aideUtilisee: reprise?.aideUtilisee ?? false,
    actif: 0, tuiles: [], montree: null, refusees: [], retour: null, terminee: trouves.length === grille.mots.length,
  };
  return partie.terminee ? partie : choisir(partie, suivant(partie));
}
/** Le prochain dessin proposé croise un mot déjà écrit, quand il y en a un. */
function suivant(partie: Pick<PartieGrille, 'grille' | 'trouves'>): number {
  const sures = casesSures(partie), reste = partie.grille.mots.map((m, i) => ({ m, i })).filter(({ m }) => !partie.trouves.includes(m.mot));
  return (reste.find(({ m }) => casesDuMot(m).some((k) => sures.has(k))) ?? reste[0]!).i;
}

/** Ce qui se lit dans le mot en cours, case par case : `null` là où il manque une lettre. */
export function lettresDuMot(partie: PartieGrille): readonly (string | null)[] {
  const mot = partie.grille.mots[partie.actif]!, sures = casesSures(partie);
  return casesDuMot(mot).map((k, i) => (sures.has(k) ? mot.mot[i]! : partie.tuiles.find((t) => t.posee === i)?.lettre ?? null));
}
export const caseSuivante = (partie: PartieGrille): number | null => { const i = lettresDuMot(partie).indexOf(null); return i < 0 || partie.terminee ? null : i; };

const reprendre = (partie: PartieGrille, rangs: readonly number[]): PartieGrille =>
  ({ ...partie, tuiles: partie.tuiles.map((t) => (t.posee !== null && rangs.includes(t.posee) ? { ...t, posee: null } : t)), montree: null, refusees: [], retour: null });

function poser(partie: PartieGrille, tuile: number): PartieGrille {
  const rang = caseSuivante(partie);
  if (rang === null || partie.tuiles[tuile]?.posee !== null) return partie;
  const apres = { ...partie, tuiles: partie.tuiles.map((t, i) => (i === tuile ? { ...t, posee: rang } : t)), montree: null, retour: null };
  return caseSuivante(apres) === null ? verifier(apres) : apres;
}
function verifier(partie: PartieGrille): PartieGrille {
  const { mot } = partie.grille.mots[partie.actif]!, lettres = lettresDuMot(partie), refusees = [...mot].flatMap((x, i) => (lettres[i] === x ? [] : [i]));
  if (refusees.length > 0) {
    const i = refusees[0]!, erreurs = partie.erreurs + 1;
    const raison = sansAccent(lettres[i]!) === sansAccent(mot[i]!) ? 'accent' : i === 0 ? 'debut' : 'suite';
    return { ...partie, erreurs, refusees, retour: { type: 'refus', raison, bon: mot.slice(0, i), marque: erreurs } };
  }
  const trouves = completer(partie.grille, [...partie.trouves, mot]), apres = { ...partie, trouves }, retour = { type: 'juste', mot } as const;
  if (trouves.length === partie.grille.mots.length) return { ...apres, tuiles: [], retour, terminee: true };
  return { ...choisir(apres, suivant(apres)), retour };
}
function aider(partie: PartieGrille): PartieGrille {
  const { mot } = partie.grille.mots[partie.actif]!, avec = { ...partie, aideUtilisee: true };
  const mauvaises = partie.tuiles.flatMap((t) => (t.posee !== null && mot[t.posee] !== t.lettre ? [t.posee] : []));
  if (mauvaises.length > 0) return { ...reprendre(avec, mauvaises), retour: { type: 'reprise' } };
  const rang = caseSuivante(partie)!, tuile = partie.tuiles.findIndex((t) => t.posee === null && t.lettre === mot[rang]);
  return partie.montree === tuile ? poser(avec, tuile) : { ...avec, montree: tuile, retour: null };
}

export function jouerGrille(partie: PartieGrille, action: ActionGrille): PartieGrille {
  if (partie.terminee) return partie;
  if (action.type === 'corriger') {
    // La phrase reste : l'enfant la lit encore quand les lettres sont reparties.
    return partie.refusees.length === 0 ? partie : { ...reprendre(partie, partie.refusees), retour: partie.retour };
  }
  if (partie.refusees.length > 0) return jouerGrille(jouerGrille(partie, { type: 'corriger' }), action);
  switch (action.type) {
    case 'mot': return action.rang === partie.actif || partie.trouves.includes(partie.grille.mots[action.rang]?.mot ?? '') || partie.grille.mots[action.rang] === undefined ? partie : choisir(partie, action.rang);
    case 'case': return toucherCase(partie, cleCase(action.l, action.c));
    case 'lettre': return poser(partie, action.tuile);
    case 'clavier': {
      const libres = partie.tuiles.map((t, i) => ({ ...t, i })).filter((t) => t.posee === null);
      // « e » au clavier vaut « é » quand le plateau n'a que lui : l'enfant cherche la lettre, pas la touche.
      const tuile = libres.find((t) => t.lettre === action.lettre) ?? libres.find((t) => sansAccent(t.lettre) === action.lettre);
      return tuile === undefined ? partie : poser(partie, tuile.i);
    }
    case 'effacer': { const posees = partie.tuiles.flatMap((t) => (t.posee === null ? [] : [t.posee])); return posees.length === 0 ? partie : reprendre(partie, [Math.max(...posees)]); }
    case 'aide': return aider(partie);
  }
}
/** Une lettre posée se reprend ; une case d'un autre mot y emmène ; un croisement passe d'un mot à l'autre. */
function toucherCase(partie: PartieGrille, k: string): PartieGrille {
  const ici = casesDuMot(partie.grille.mots[partie.actif]!).indexOf(k);
  if (partie.tuiles.some((t) => t.posee === ici)) return reprendre(partie, [ici]);
  const mots = partie.grille.mots.flatMap((m, i) => (!partie.trouves.includes(m.mot) && i !== partie.actif && casesDuMot(m).includes(k) ? [i] : []));
  return mots[0] === undefined ? partie : choisir(partie, mots[0]);
}
export const bilanDe = ({ trouves, erreurs, aideUtilisee, terminee }: PartieGrille): GrilleEnCours & { readonly finie: boolean } => ({ trouves, erreurs, aideUtilisee, finie: terminee });
