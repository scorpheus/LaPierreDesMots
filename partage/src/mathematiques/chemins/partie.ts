/**
 * UNE PIERRE JOUÉE : quatre exercices, un geste à la fois, verdict immédiat.
 *
 * Six règles du jeu suffisent à toutes les sortes d'exercices :
 *   - `suite` : une ou plusieurs réponses attendues dans l'ordre (un chiffre, puis l'autre) ;
 *   - `somme` : des pièces ou des poids posés jusqu'à la cible, jamais au-delà ;
 *   - `paire` : deux objets dont les prix font la cible ;
 *   - `ensemble` : tout trouver, dans n'importe quel ordre, puis parfois une dernière réponse ;
 *   - `boucle` : un tour qui se fait dans un sens ou dans l'autre ;
 *   - `programme` : des ordres posés un à un, jugés seulement quand Gobi se met en route.
 *
 * Dans une somme ou une paire, l'enfant reprend ce qu'il a posé, une chose à la fois ou tout d'un coup (T93) :
 * c'est gratuit, et ce n'est pas une erreur.
 *
 * Un geste refusé ne retire rien de ce qui est acquis. Il coûte au plus une étoile, l'aide aussi,
 * et une pierre finie en garde toujours une : aucun écran d'échec.
 */
import { CHEMINS } from './contenu.js';
import { DEPART_PROGRAMME, EN_ROUTE, casesDuMiroir, ensembleDesFormes, enleves, plusGrandePart, programmeSuivant, suivreProgramme, ORDRES_MAX, facesDe, placeDeLaMaison } from './figures.js';
import { schemaDe, resultatHistoire } from './histoires.js';
import type { CodeChemin, ExerciceChemin, PierreChemin } from './types.js';

export type RegleExercice =
  /** `autre` : une seconde réponse juste, quand l'exercice n'attend qu'un geste. L'aide montre `attendus`. */
  | { readonly mode: 'suite'; readonly attendus: readonly number[]; readonly autre?: number }
  | { readonly mode: 'somme'; readonly cible: number; readonly valeurs: readonly number[] }
  | { readonly mode: 'paire'; readonly cible: number; readonly prix: readonly number[] }
  | { readonly mode: 'ensemble'; readonly attendus: readonly number[]; readonly places: number; readonly puis?: number }
  | { readonly mode: 'boucle'; readonly tours: readonly (readonly number[])[] }
  | { readonly mode: 'programme' };

export const chiffresDe = (nombre: number): readonly number[] => [...String(nombre)].map(Number);
export const resultatEgalite = (e: { readonly a: number; readonly signe: '+' | '-'; readonly b: number }): number =>
  e.signe === '+' ? e.a + e.b : e.a - e.b;
/** Les clous de la planche : 7 colonnes, 5 rangées, numérotés de gauche à droite puis vers le bas. */
export const COLONNES_CLOUS = 7;
export const RANGEES_CLOUS = 5;
/** Le dessin à refaire : 5 × 5 points, numérotés de gauche à droite puis vers le bas. */
export const COTE_POINTS = 5;
/** Le geste « casser une dizaine » : à côté des chiffres du pavé. */
export const CASSER = 50;
/** La réponse « combien de faces ? », après la peinture : à côté des numéros de faces. */
export const COMPTE_FACES = 20;
export const ilFautCasser = (e: { readonly a: number; readonly b: number }): boolean => e.a % 10 < e.b % 10;
/** La planche à scier finit au bout de la règle, à 10 cm. */
export const BOUT_PLANCHE = 10;

/** De combien les deux autres pierres se trompent : la bonne est tantôt au milieu, tantôt la plus petite ou la plus grande. */
const ECARTS = [[1, -2], [1, 2], [-1, -2]] as const;
/** Les trois pierres proposées ; leur ordre et leurs écarts dépendent du calcul, pas du hasard. */
export function pierresProposees(e: { readonly a: number; readonly signe: '+' | '-'; readonly b: number }): readonly number[] {
  const juste = resultatEgalite(e);
  const tour = e.b % 3, [un, deux] = ECARTS[(e.a + e.b) % 3]!;
  const valeurs = [juste, juste + un, juste + deux];
  return valeurs.map((_, rang) => valeurs[(rang + tour) % 3]!);
}

/** Les tartes proposées, par leur rang dans `choix`. La bonne y est écrite en premier : sa place à l'écran dépend de l'exercice. */
export function tartesProposees(e: Extract<ExerciceChemin, { type: 'parts' }>): readonly number[] {
  const [parts, total] = e.choix[0]!, tour = (total + Math.floor(parts / 2)) % e.choix.length;
  return e.choix.map((_, rang) => (rang + tour) % e.choix.length);
}

export function regleDe(e: ExerciceChemin): RegleExercice {
  const suite = (...attendus: readonly number[]): RegleExercice => ({ mode: 'suite', attendus });
  switch (e.type) {
    case 'pierres': return suite(resultatEgalite(e));
    case 'pierre-vide': return suite(...chiffresDe(e.trou === 1 ? e.b : resultatEgalite(e)));
    case 'pose': return suite(...[...chiffresDe(e.a + e.b)].reverse());
    case 'pont': return suite(e.reste);
    case 'porte': return suite(...chiffresDe(e.a + e.b));
    case 'payer': return { mode: 'somme', cible: e.prix, valeurs: e.pieces };
    case 'rendre': return { mode: 'somme', cible: e.donne - e.prix, valeurs: e.pieces };
    case 'panier': return { mode: 'paire', cible: e.budget, prix: e.articles.map(([, prix]) => prix) };
    case 'lire-heure': return suite(e.instant);
    case 'regler': return suite(Math.floor(e.instant / 60) % 12 || 12, (e.instant % 60) / 5 || 12);
    case 'voyage': return suite(e.duree);
    case 'graines': return suite(...chiffresDe(e.centaines * 100 + e.dizaines * 10 + e.unites));
    case 'pancartes': return suite((e.cible - e.debut) / e.pas);
    case 'recoltes': return suite(...e.valeurs.map(([, n]) => n / e.pas));
    case 'charrettes': return suite(...chiffresDe(e.charrettes * e.sacs));
    case 'partage': return suite(e.total / e.charrettes);
    case 'parts': {
      const [premiere] = e.choix;
      const [parts, total] = premiere!;
      const attendu = e.somme === undefined ? parts : e.somme[0] + e.somme[1];
      return suite(e.choix.findIndex(([p, t]) => p === attendu && t === total));
    }
    case 'scie': {
      // T76 : le morceau de droite mesure aussi la bonne longueur quand on coupe en comptant depuis l'autre bout.
      const autre = BOUT_PLANCHE - e.longueur;
      return { mode: 'suite', attendus: [e.debut + e.longueur], ...(autre > e.debut ? { autre } : {}) };
    }
    case 'clous': return suite(e.cible[1] * COLONNES_CLOUS + e.cible[0]);
    case 'balance': return { mode: 'somme', cible: e.cible, valeurs: e.poids };
    case 'formes': return { mode: 'ensemble', attendus: ensembleDesFormes(e), places: e.figures.length };
    case 'equerre': return suite(e.angles.findIndex(([, ouverture]) => ouverture === 90));
    case 'points': {
      const [depart, ...reste] = e.points.map(([x, y]) => y * COTE_POINTS + x) as [number, ...number[]];
      return { mode: 'boucle', tours: [[...reste, depart], [...reste.reverse(), depart]] };
    }
    case 'peindre': { const n = facesDe(e.solide).length; return { mode: 'ensemble', attendus: Array.from({ length: n }, (_, i) => i), places: n, puis: COMPTE_FACES + n }; }
    case 'portrait': return suite(...enleves(e));
    case 'miroir': return { mode: 'ensemble', attendus: casesDuMiroir(e.motif), places: e.motif.length * 8 };
    case 'maison': return suite(placeDeLaMaison(e));
    case 'guider': return { mode: 'programme' };
    case 'croiser': return suite(e.ligne * 2 + e.colonne);
    case 'empiler': return suite(...chiffresDe(e.tours.flat().reduce((s, n) => s + n, 0)));
    case 'lire-barres': {
      const n = e.valeurs.map(([, v]) => v), [i, j] = e.de;
      if (e.question === 'plus') return suite(n.indexOf(Math.max(...n)));
      if (e.question === 'moins') return suite(n.indexOf(Math.min(...n)));
      return suite(...chiffresDe(e.question === 'combien' ? n[i]! : n[i]! - n[j]!));
    }
    case 'histoire': return suite(schemaDe(e.modele), ...chiffresDe(resultatHistoire(e)));
    case 'casser': return suite(...(ilFautCasser(e) ? [CASSER] : []), ...[...chiffresDe(e.a - e.b)].reverse());
    case 'ranger': return suite(...[...e.nombres].sort((x, y) => x - y));
    case 'pairs': return { mode: 'ensemble', attendus: e.nombres.flatMap((n, i) => (n % 2 === (e.cible === 'pair' ? 0 : 1) ? [i] : [])), places: e.nombres.length };
    case 'lettres': return suite(...chiffresDe(e.nombre));
    case 'boites': return suite(...chiffresDe(Math.ceil(e.total / e.par)));
    case 'comparer': return suite(plusGrandePart(e.choix));
    case 'metres': return suite(...chiffresDe(e.metres * 100 + e.cm));
    case 'milieu': return suite(e.debut + e.longueur / 2);
    case 'perimetre': return suite(...chiffresDe(2 * (e.longueur + e.largeur)));
  }
}

export type NiveauAideChemin = 0 | 1 | 2;
export type RetourChemin =
  | { readonly type: 'juste' | 'exercice-reussi' | 'pierre-finie'; readonly valeur: number; readonly marque: number }
  /** `essai` : ce qui était posé avec le geste refusé, pour le montrer avant de le retirer. */
  | { readonly type: 'refus'; readonly valeur: number; readonly essai: readonly number[]; readonly marque: number };

export interface PartieChemin {
  readonly chemin: CodeChemin;
  readonly rang: number;
  readonly pierre: PierreChemin;
  readonly index: number;
  /** Les gestes acceptés de l'exercice courant, dans l'ordre. */
  readonly poses: readonly number[];
  /** L'exercice courant est réussi : la scène le fête, puis `suivant`. */
  readonly reussi: boolean;
  readonly aide: NiveauAideChemin;
  readonly aideUtilisee: boolean;
  readonly erreurs: number;
  readonly retour: RetourChemin | null;
  readonly terminee: boolean;
}
export type ActionChemin =
  | { readonly type: 'toucher'; readonly valeur: number }
  /** Reprendre ce qui est posé à cette place, ou tout ce qui est posé. */
  | { readonly type: 'enlever'; readonly rang: number }
  | { readonly type: 'tout-enlever' }
  | { readonly type: 'aide' }
  | { readonly type: 'suivant' };

export function cheminDe(code: CodeChemin): (typeof CHEMINS)[number] {
  return CHEMINS.find((c) => c.code === code)!;
}

/** `pierre` : les calculs à jouer ; sans elle, ceux du chemin (la première fois). */
export function creerPartieChemin(chemin: CodeChemin, rang: number, pierre: PierreChemin | undefined = cheminDe(chemin).pierres[rang]): PartieChemin {
  if (pierre === undefined) throw new Error(`Le chemin ${chemin} n’a pas de pierre ${String(rang + 1)}.`);
  return { chemin, rang, pierre, index: 0, poses: [], reussi: false, aide: 0, aideUtilisee: false, erreurs: 0, retour: null, terminee: false };
}

export const exerciceCourant = (partie: PartieChemin): ExerciceChemin => partie.pierre.exercices[partie.index]!;

/** Là où l'on pose des choses, on peut les reprendre ; un chiffre juste, lui, reste écrit. */
export const seReprend = (e: ExerciceChemin): boolean => ['somme', 'paire', 'programme'].includes(regleDe(e).mode);

const total = (valeurs: readonly number[]): number => valeurs.reduce((somme, v) => somme + v, 0);

/** Le geste juste suivant : ce que l'aide entoure de bleu au deuxième appui. */
export function prochainGeste(e: ExerciceChemin, poses: readonly number[]): number | null {
  const regle = regleDe(e);
  if (regle.mode === 'suite') return regle.attendus[poses.length] ?? null;
  if (regle.mode === 'ensemble') return regle.attendus.find((v) => !poses.includes(v)) ?? (poses.length === regle.attendus.length ? regle.puis ?? null : null);
  if (regle.mode === 'boucle') return regle.tours.find((tour) => poses.every((v, i) => v === tour[i]))?.[poses.length] ?? null;
  if (regle.mode === 'programme') return e.type === 'guider' && poses.at(-1) !== EN_ROUTE ? programmeSuivant(e, poses) : null;
  if (regle.mode === 'somme') {
    const reste = regle.cible - total(poses);
    return [...regle.valeurs].sort((x, y) => y - x).find((v) => v <= reste) ?? null;
  }
  for (let i = 0; i < regle.prix.length; i += 1) for (let j = i + 1; j < regle.prix.length; j += 1) {
    if (regle.prix[i]! + regle.prix[j]! !== regle.cible) continue;
    if (poses.length === 0) return i;
    if (poses[0] === i) return j;
    if (poses[0] === j) return i;
  }
  // Un premier objet qui ne mène à rien : le reprendre le repose.
  return poses[0] ?? null;
}

function juger(e: ExerciceChemin, poses: readonly number[], valeur: number): 'refus' | 'repose' | 'juste' | 'reussi' {
  const regle = regleDe(e);
  if (regle.mode === 'suite') {
    if (valeur !== regle.attendus[poses.length] && valeur !== regle.autre) return 'refus';
    return poses.length + 1 === regle.attendus.length ? 'reussi' : 'juste';
  }
  if (regle.mode === 'ensemble') {
    const reste = regle.attendus.filter((v) => !poses.includes(v)).length;
    if (reste === 0) return valeur === regle.puis ? 'reussi' : 'refus';
    if (!regle.attendus.includes(valeur)) return 'refus';
    return reste === 1 && regle.puis === undefined ? 'reussi' : 'juste';
  }
  if (regle.mode === 'boucle') {
    const tours = regle.tours.filter((tour) => [...poses, valeur].every((v, i) => v === tour[i]));
    return tours.length === 0 ? 'refus' : poses.length + 1 === tours[0]!.length ? 'reussi' : 'juste';
  }
  if (regle.mode === 'programme') {
    // Toucher un ordre déjà posé le reprend ; seul « En route ! » se juge.
    if (valeur >= DEPART_PROGRAMME) return 'repose';
    if (valeur !== EN_ROUTE) return 'juste';
    return e.type === 'guider' && suivreProgramme(e, poses).issue === 'arrive' ? 'reussi' : 'refus';
  }
  if (regle.mode === 'somme') {
    const apres = total(poses) + valeur;
    return apres > regle.cible ? 'refus' : apres === regle.cible ? 'reussi' : 'juste';
  }
  if (poses.length === 0) return 'juste';
  if (poses[0] === valeur) return 'repose';
  return regle.prix[poses[0]!]! + regle.prix[valeur]! === regle.cible ? 'reussi' : 'refus';
}

/** Un geste impossible (valeur absente de l'écran) est ignoré : la partie revient telle quelle. */
function gestePossible(e: ExerciceChemin, poses: readonly number[], valeur: number): boolean {
  const regle = regleDe(e);
  if (!Number.isInteger(valeur) || valeur < 0) return false;
  if (regle.mode === 'somme') return regle.valeurs.includes(valeur);
  if (regle.mode === 'ensemble') {
    // Une forme déjà trouvée ne se touche plus ; la dernière réponse vient seulement quand tout est trouvé.
    return regle.attendus.every((v) => poses.includes(v)) ? valeur >= COMPTE_FACES : valeur < regle.places && !poses.includes(valeur);
  }
  if (regle.mode === 'boucle') return valeur < COTE_POINTS * COTE_POINTS;
  if (regle.mode === 'programme') {
    return valeur >= DEPART_PROGRAMME ? valeur - DEPART_PROGRAMME < poses.length : valeur === EN_ROUTE || (valeur < EN_ROUTE && poses.length < ORDRES_MAX);
  }
  return regle.mode === 'suite' || valeur < regle.prix.length;
}

export function jouerChemin(partie: PartieChemin, action: ActionChemin): PartieChemin {
  if (partie.terminee) return partie;
  if (action.type === 'suivant') {
    if (!partie.reussi) return partie;
    return { ...partie, index: partie.index + 1, poses: [], reussi: false, aide: 0, retour: null };
  }
  if (partie.reussi) return partie;
  if (action.type === 'aide') {
    return { ...partie, aide: partie.aide === 0 ? 1 : 2, aideUtilisee: true, retour: null };
  }
  const exercice = exerciceCourant(partie);
  if (action.type !== 'toucher') {
    const poses = action.type === 'tout-enlever' ? [] : partie.poses.filter((_, rang) => rang !== action.rang);
    return !seReprend(exercice) || poses.length === partie.poses.length ? partie : { ...partie, poses, retour: null };
  }
  if (!gestePossible(exercice, partie.poses, action.valeur)) return partie;
  const marque = (partie.retour?.marque ?? 0) + 1;
  const poses = [...partie.poses, action.valeur];
  switch (juger(exercice, partie.poses, action.valeur)) {
    case 'refus':
      return { ...partie, erreurs: partie.erreurs + 1,
        // Une paire refusée libère ses deux places ; ailleurs, ce qui était juste reste posé.
        poses: exercice.type === 'panier' ? [] : partie.poses,
        retour: { type: 'refus', valeur: action.valeur, essai: poses, marque } };
    case 'repose': return { ...partie, poses: exercice.type === 'guider' ? partie.poses.filter((_, i) => i !== action.valeur - DEPART_PROGRAMME) : [], retour: null };
    case 'juste': return { ...partie, poses, retour: { type: 'juste', valeur: action.valeur, marque } };
    case 'reussi': {
      const derniere = partie.index === partie.pierre.exercices.length - 1;
      return { ...partie, poses, reussi: true, terminee: derniere,
        retour: { type: derniere ? 'pierre-finie' : 'exercice-reussi', valeur: action.valeur, marque } };
    }
  }
}

/** Trois étoiles sans aide ni erreur ; l'aide en retire une, les erreurs une ; jamais moins d'une. */
export function etoilesChemin(partie: Pick<PartieChemin, 'aideUtilisee' | 'erreurs'>): 1 | 2 | 3 {
  return (3 - (partie.aideUtilisee ? 1 : 0) - (partie.erreurs > 0 ? 1 : 0)) as 1 | 2 | 3;
}
