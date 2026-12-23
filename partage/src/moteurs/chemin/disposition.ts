/**
 * Le plateau de `chemin`, redessiné à chaque partie — T77.
 *
 * Mesuré sur les sept plateaux livrés : la bonne suite allait toujours tout droit (cinq fois vers la
 * droite, une étape par rangée ; deux fois vers le bas, une étape par colonne), à la même place à
 * chaque partie. « Toujours la case d'à côté » gagnait sans lire.
 *
 * Le DESSIN du plateau (positions, traits) reste celui du contenu ; ce sont les MOTS qui changent de
 * case, de sorte que chaque étape reste un chemin de cases voisines. Peu de dessins conviennent
 * (de 16 à 432 selon le plateau, mesuré) : on les énumère et l'on en tire UN, au lieu de reprendre
 * un tirage comme le fait `../commun/melange.ts`, qui échouerait une fois sur deux ici.
 */
import type { Alea } from '../../alea.js';
import { preparerPlateauChemin } from './plateau.js';
import type { CaseChemin, ContenuChemin, IdCase } from './types.js';

/** Au-delà, ce sont des phrases : le plateau découpé ne doit pas montrer plus de cases qu'avant. */
const LONGUEUR_PHRASE = 20;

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
  const enPhrases = places.some((c) => c.libelle.length > LONGUEUR_PHRASE);

  const voisinsMontres = (dessin: Dessin, id: IdCase, etape: number): readonly IdCase[] =>
    (voisins[dessin.indexOf(id)] ?? [])
      .map((rang) => dessin[rang] ?? '')
      .filter((voisin) => montres[etape]?.has(voisin) === true);
  /** Les choix encore vivants à chaque pas de l'étape : à un seul, l'enfant avance sans lire. */
  const choixParPas = (dessin: Dessin, etape: number): readonly number[] => {
    const vus = new Set<IdCase>();
    return (suites[etape] ?? []).slice(0, -1).map((id) => {
      vus.add(id);
      return voisinsMontres(dessin, id, etape).filter((voisin) => !vus.has(voisin)).length;
    });
  };
  /**
   * Le nombre de branches que `modeReponseChemin` note au journal. La PREMIÈRE étape garde celui du
   * contenu : l'exercice commence aussi simplement qu'il a été écrit. L'exiger de toutes ne laissait
   * que deux dessins à `galeries-passage-chemin-01` ; les suivantes notent leur vrai nombre.
   */
  const branchement = (dessin: Dessin, etape: number): number =>
    Math.max(0, ...dessin.filter((id) => montres[etape]?.has(id) === true).map((id) => voisinsMontres(dessin, id, etape).length));
  /** Les cases d'une étape et leurs voisines : ce qui reste à l'écran quand le plateau se découpe. */
  const etendue = (dessin: Dessin, etape: number): number =>
    new Set((suites[etape] ?? []).flatMap((id) => [dessin.indexOf(id), ...(voisins[dessin.indexOf(id)] ?? [])])).size;
  const vaToutDroit = (dessin: Dessin, etape: number): boolean => {
    const points = (suites[etape] ?? []).map((id) => places[dessin.indexOf(id)]?.position ?? [0, 0]);
    // Alignés : le produit en croix de deux pas successifs est nul.
    return points.every((p, i) => {
      const [a, b] = [points[i - 2], points[i - 1]];
      return a === undefined || b === undefined ||
        Math.abs((b[0] - a[0]) * (p[1] - b[1]) - (b[1] - a[1]) * (p[0] - b[0])) < 1;
    });
  };

  const origine: Dessin = places.map((c) => c.id);
  const exigences = suites.map((_, etape) => ({
    choix: choixParPas(origine, etape),
    branchement: Math.min(4, branchement(origine, etape)),
    etendue: etendue(origine, etape),
  }));
  const convient = (dessin: Dessin): boolean =>
    exigences.every((exigence, etape) =>
      choixParPas(dessin, etape).every((choix, pas) => choix >= Math.min(2, exigence.choix[pas] ?? 0)) &&
      (etape > 0 || Math.min(4, branchement(dessin, etape)) === exigence.branchement) &&
      (!enPhrases || etendue(dessin, etape) <= exigence.etendue));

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

  const sinueux = trouves.filter((essai) => !suites.every((_, etape) => vaToutDroit(essai, etape)));
  return sinueux.length > 0 ? sinueux : trouves;
}
