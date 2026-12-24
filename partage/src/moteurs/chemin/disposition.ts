/**
 * Le plateau de `chemin`, redessiné à chaque partie — T77.
 *
 * Mesuré sur les sept plateaux livrés : la bonne suite allait toujours tout droit (cinq fois vers la
 * droite, une étape par rangée ; deux fois vers le bas, une étape par colonne), à la même place à
 * chaque partie. « Toujours la case d'à côté » gagnait sans lire. Depuis T88 l'enfant ne voit plus cette
 * grille : `choixParSaut`, en bas, décide de la place des mots à l'écran.
 *
 * Le DESSIN du plateau (positions, traits) reste celui du contenu ; ce sont les MOTS qui changent de
 * case, de sorte que chaque étape reste un chemin de cases voisines. Peu de dessins conviennent
 * (mesuré plateau par plateau) : on les énumère et l'on en tire UN, au lieu de reprendre
 * un tirage comme le fait `../commun/melange.ts`, qui échouerait une fois sur deux ici.
 *
 * T88 — un dessin ne convient que si, à chaque pas, la case de l'enfant touche au moins un leurre et UN SEUL
 * mot du parcours. Avant, un mot juste mais prévu plus tard pouvait toucher sa case : il lisait bien, et le
 * jeu comptait une erreur. Il reste de 8 à 40 dessins par plateau livré (mesuré le 24 déc. 2026).
 */
import { creerAlea } from '../../alea.js';
import type { Alea } from '../../alea.js';
import { melangerChoix } from '../commun/melange.js';
import { preparerPlateauChemin } from './plateau.js';
import type { CaseChemin, ContenuChemin, EtatChemin, IdCase } from './types.js';

/**
 * Bornes de la recherche. Les plateaux livrés demandent au plus 3 216 dessins complets ; un contenu
 * plus grand s'arrête là et tire parmi ce qui est déjà trouvé.
 */
const POSES_MAX = 40_000;

/** Un dessin : pour chaque place du plateau, le mot qui l'occupe. */
type Dessin = readonly IdCase[];

/**
 * Les dessins possibles d'un plateau ne dépendent que de son contenu : on les énumère une fois
 * (jusqu'à 23 ms, bien plus sur la tablette), puis chaque partie en tire un.
 */
const DESSINS_CONNUS = new WeakMap<ContenuChemin, readonly Dessin[]>();

export function redessinerPlateau(contenu: ContenuChemin, alea: Alea): readonly CaseChemin[] {
  let possibles = DESSINS_CONNUS.get(contenu);
  if (possibles === undefined) {
    possibles = enumererDessins(contenu);
    DESSINS_CONNUS.set(contenu, possibles);
  }
  const places = contenu.cases;
  if (possibles.length === 0) return places;
  const choisi = alea.choisir(possibles);
  const rangDe = new Map(places.map((c, rang) => [c.id, rang] as const));
  const parId = new Map(places.map((c) => [c.id, c] as const));
  return places.map((place, rang) => ({
    ...(parId.get(choisi[rang] ?? place.id) ?? place),
    position: place.position,
    voisines: place.voisines.flatMap((id) => rangDe.get(id) ?? []).flatMap((voisin) => choisi[voisin] ?? []),
  }));
}

function enumererDessins(contenu: ContenuChemin): readonly Dessin[] {
  const places = contenu.cases;
  const rangDe = new Map(places.map((c, rang) => [c.id, rang] as const));
  const voisins = places.map((c) => c.voisines.flatMap((id) => rangDe.get(id) ?? []));
  const suites = contenu.consignes.map((c) => [c.depart, ...c.parcours]);
  // Quels mots se montrent à chaque étape ne dépend que des mots, pas de leur place.
  const montres = suites.map((_, etape) => new Set(preparerPlateauChemin(contenu, etape).cases.map((c) => c.id)));

  const voisinsMontres = (dessin: Dessin, id: IdCase, etape: number): readonly IdCase[] =>
    (voisins[dessin.indexOf(id)] ?? [])
      .map((rang) => dessin[rang] ?? '')
      .filter((voisin) => montres[etape]?.has(voisin) === true);
  /** À chaque pas : un leurre au moins, et du parcours, la case d'avant et celle d'après seulement. */
  const unSeulBonChoix = (dessin: Dessin, etape: number): boolean => {
    const suite = suites[etape] ?? [];
    return suite.every((id, pas) => {
      const rangs = voisinsMontres(dessin, id, etape).map((voisin) => suite.indexOf(voisin));
      return rangs.every((rang) => rang < 0 || Math.abs(rang - pas) === 1) &&
        (pas === suite.length - 1 || rangs.includes(-1));
    });
  };
  /**
   * Le nombre de branches que `modeReponseChemin` note au journal. La PREMIÈRE étape garde celui du
   * contenu : l'exercice commence aussi simplement qu'il a été écrit. L'exiger de toutes ne laissait
   * que deux dessins à `galeries-passage-chemin-01` ; les suivantes notent leur vrai nombre.
   */
  const branchement = (dessin: Dessin, etape: number): number =>
    Math.max(0, ...dessin.filter((id) => montres[etape]?.has(id) === true).map((id) => voisinsMontres(dessin, id, etape).length));

  const origine: Dessin = places.map((c) => c.id);
  const branchementEcrit = Math.min(4, branchement(origine, 0));
  const convient = (dessin: Dessin): boolean =>
    Math.min(4, branchement(dessin, 0)) === branchementEcrit && suites.every((_, etape) => unSeulBonChoix(dessin, etape));

  // ------------------------------------------------------------------ l'énumération
  const dessin: (IdCase | null)[] = places.map(() => null);
  const departs = contenu.consignes.map((c) => c.depart);
  // Un départ commun à plusieurs étapes est la racine du dessin : il reste en place.
  const racines = new Set(departs.filter((id, i) => departs.indexOf(id) !== i));
  for (const id of racines) dessin[rangDe.get(id) ?? 0] = id;
  const aPoser = suites.flatMap((suite) => suite.map((id, i) => ({ id, apres: suite[i - 1] ?? null })))
    .filter((mot, i, tous) => !racines.has(mot.id) && tous.findIndex((autre) => autre.id === mot.id) === i);
  const surUneEtape = new Set(suites.flat());
  const horsEtapes = origine.filter((id) => !surUneEtape.has(id));

  const trouves: Dessin[] = [];
  let poses = 0;
  const avancer = (n: number): void => {
    const mot = aPoser[n];
    if (mot === undefined) {
      const reste = [...horsEtapes];
      const complet = dessin.map((id) => id ?? reste.shift() ?? '');
      if (convient(complet)) trouves.push(complet);
      return;
    }
    const candidates = mot.apres === null ? places.map((_, rang) => rang) : (voisins[dessin.indexOf(mot.apres)] ?? []);
    for (const rang of candidates) {
      if (dessin[rang] !== null || poses >= POSES_MAX) continue;
      poses += 1;
      dessin[rang] = mot.id;
      avancer(n + 1);
      dessin[rang] = null;
    }
  };
  avancer(0);

  return trouves;
}

/**
 * Les mots proposés à chaque saut d'une étape, dans l'ordre où ils se posent à l'écran (T88).
 *
 * La vue montre une colonne de mots par saut : c'est là, et non sur le plateau, que la place pourrait
 * trahir la réponse. L'ordre suit donc la règle commune des choix (T77). Il se déduit de l'état seul :
 * reprendre une partie retrouve les mêmes colonnes. Une partie d'avant T88 n'a pas de `graineColonnes` :
 * son plateau suffit.
 */
export function choixParSaut(
  contenu: Pick<ContenuChemin, 'consignes' | 'competence'>,
  etat: Pick<EtatChemin, 'cases' | 'graineColonnes' | 'indexEtape'>,
): readonly (readonly IdCase[])[] {
  const consigne = contenu.consignes[etat.indexEtape];
  if (consigne === undefined) return [];
  const partie = { ...contenu, cases: etat.cases };
  const voisines = new Map(preparerPlateauChemin(partie, etat.indexEtape).cases.map((c) => [c.id, c.voisines] as const));
  const suite = [consigne.depart, ...consigne.parcours];
  const questions = consigne.parcours.map((reponse, saut) => ({
    options: (voisines.get(suite[saut] ?? '') ?? []).filter((id) => !suite.slice(0, saut + 1).includes(id)),
    reponse,
  }));
  return melangerChoix(creerAlea(graineDesColonnes(etat)), questions);
}

/** Ce que `creerEtat` tire pour l'ordre des colonnes. */
export function tirerGraineColonnes(alea: Alea): number {
  return alea.entier(0, 0x7fffffff);
}

/** FNV-1a : deux parties, ou deux étapes, donnent deux ordres sans rapport. */
function graineDesColonnes(etat: Pick<EtatChemin, 'cases' | 'graineColonnes' | 'indexEtape'>): number {
  let graine = 0x811c9dc5;
  for (const lettre of [etat.indexEtape, etat.graineColonnes ?? 0, ...etat.cases.map((c) => c.id)].join('|')) {
    graine = Math.imul(graine ^ lettre.charCodeAt(0), 0x01000193) >>> 0;
  }
  return graine;
}
