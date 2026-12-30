/**
 * REJOUER UNE PIERRE AVEC D'AUTRES NOMBRES — parent, 23 déc. 2026 : « il faudrait que ce soit
 * rejouable a certains endroit pour refaire des mathematiques ».
 *
 * La première fois, l'enfant joue les calculs validés (`contenu.ts`). Une pierre déjà finie se
 * rejoue avec quatre calculs tirés. Chaque calcul validé sert de MODÈLE : sa sorte, son objet et sa
 * difficulté restent, seuls les nombres changent. Les bornes viennent de là, et de ce que les dessins
 * savent montrer. Contrôle : tests/unitaires/mathematiques/tirage.test.ts, par un oracle à part.
 */
import type { Alea } from '../../alea.js';
import { COLONNES_PLAN, ORDRES_MAX, RANGEES_PLAN, casesDuMiroir, estDeLaForme, plusCourtProgramme } from './figures.js';
import { resultatHistoire } from './histoires.js';
import { bienMelangee } from './melange.js';
import { cheminDe } from './partie.js';
import type { CodeChemin, ExerciceChemin, ExerciceDe, FigurePlane, PierreChemin, SolideAPeindre } from './types.js';

type Point = readonly [number, number];
type Fraction = readonly [number, number];

/** Un multiple de `pas` entre `min` et `max`, bornes comprises. */
const entre = (alea: Alea, min: number, max: number, pas = 1): number => min + pas * alea.entier(0, Math.floor((max - min) / pas) + 1);
/** Tire jusqu'à ce que la condition tienne. Les bornes la rendent fréquente ; la garde dit un défaut de bornes. */
function tirer<T>(essai: () => T, convient: (valeur: T) => boolean): T {
  for (let i = 0; i < 2000; i += 1) { const valeur = essai(); if (convient(valeur)) return valeur; }
  throw new Error('Aucun calcul ne convient à ces bornes.');
}
const differents = (valeurs: readonly number[]): boolean => new Set(valeurs).size === valeurs.length;
/** Trois réponses voisines, mélangées. La bonne n'est pas toujours celle du milieu : elle serait trouvée sans calculer. */
const autour = (alea: Alea, juste: number, pas: number, max = Infinity): readonly number[] =>
  alea.melanger(alea.choisir([[-1, 0, 1], [0, 1, 2], [-2, -1, 0]].map((l) => l.map((n) => juste + n * pas)).filter((l) => Math.min(...l) >= 2 && Math.max(...l) <= max)));

// ── La rivière ─────────────────────────────────────────────────────────────────────────────
function egalite(alea: Alea, e: ExerciceDe<'pierres' | 'pierre-vide'>): Pick<typeof e, 'a' | 'b'> {
  // La suite : ajouter 9, 19 ou 29 de tête, puis ce qui manque jusqu'à 100.
  if (e.trou === 1) { const a = e.a % 10 === 0 ? entre(alea, 30, 90, 10) : e.a % 5 === 0 ? entre(alea, 25, 95, 10) : tirer(() => entre(alea, 35, 89), (n) => n % 5 > 0); return { a, b: 100 - a }; }
  if (e.type === 'pierre-vide' && e.a > 10 && e.b % 10 === 9) return { a: tirer(() => entre(alea, 21, 69), (n) => n % 10 > 1), b: e.b };
  if (e.type === 'pierres') {
    return e.signe === '+' ? tirer(() => ({ a: entre(alea, 6, 9), b: entre(alea, 4, 9) }), ({ a, b }) => a + b >= 10)
      : tirer(() => ({ a: entre(alea, 11, 18), b: entre(alea, 3, 9) }), ({ a, b }) => a - b >= 3 && a - b <= 9);
  }
  if (e.signe === '-') return tirer(() => ({ a: entre(alea, 41, 99), b: entre(alea, 20, 60, 10) }), ({ a, b }) => a % 10 !== 0 && a - b > 10);
  if (e.a === 10) return { a: 10, b: entre(alea, 2, 9) };
  if (e.a < 10) return tirer(() => ({ a: entre(alea, 7, 9), b: entre(alea, 4, 9) }), ({ a, b }) => a + b > 10);
  return tirer(() => ({ a: entre(alea, 21, 69), b: entre(alea, 10, 30, 10) }), ({ a, b }) => a % 10 !== 0 && a + b < 100);
}
function pont(alea: Alea, e: ExerciceDe<'pont'>): ExerciceDe<'pont'> {
  // Dans l'ordre des calculs validés : petits nombres, jusqu'à 100, de 15 en 15, dizaines entières.
  const [a, reste, pas] = e.a < 10 ? [entre(alea, 6, 9), entre(alea, 4, 6), 1]
    : e.a + e.reste === 100 ? ((reste) => [100 - reste, reste, 10])(entre(alea, 30, 70, 10))
    : e.a % 10 === 5 ? [entre(alea, 25, 55, 10), entre(alea, 15, 25, 10), 5]
    : [entre(alea, 20, 50, 10), entre(alea, 20, 30, 10), 5];
  return { type: 'pont', a: a!, reste: reste!, choix: autour(alea, reste!, pas!, Math.floor((a! + reste!) * 1.17) - a!) };
}
function pose(alea: Alea, e: ExerciceDe<'pose'>): ExerciceDe<'pose'> {
  const retenue = ({ a, b }: { readonly a: number; readonly b: number }): boolean => a % 10 + b % 10 >= 10;
  if (e.a >= 100) {
    const dizaine = ({ a, b }: { readonly a: number; readonly b: number }): boolean => a % 100 + b % 100 >= 100;
    return { type: 'pose', ...tirer(() => ({ a: entre(alea, 121, 589), b: entre(alea, 112, 389) }),
      (n) => n.a + n.b < 1000 && n.a % 10 > 0 && n.b % 10 > 0 && retenue(n) === retenue(e) && dizaine(n) === dizaine(e)) };
  }
  return { type: 'pose', ...tirer(() => ({ a: entre(alea, 21, 69), b: entre(alea, 12, 49) }),
    (n) => n.a + n.b < 100 && n.a % 10 > 0 && n.b % 10 > 0 && retenue(n) === retenue(e)) };
}

function casser(alea: Alea, e: ExerciceDe<'casser'>): ExerciceDe<'casser'> {
  return { type: 'casser', ...tirer(() => ({ a: e.a % 10 === 0 ? entre(alea, 40, 90, 10) : entre(alea, 41, 98), b: entre(alea, 12, 69) }),
    ({ a, b }) => a - b >= 10 && b % 10 > 0 && (e.a % 10 === 0 || a % 10 > 0) && (a % 10 < b % 10) === (e.a % 10 < e.b % 10)) };
}

// ── Le marché : le prix reste dans la même tranche que celui du modèle ─────────────────────
function payer(alea: Alea, e: ExerciceDe<'payer'>): ExerciceDe<'payer'> {
  // La suite : des euros et des centimes ensemble, payables avec les pièces montrées.
  if (e.pieces.includes(1000) && e.pieces.includes(20)) {
    const dizaine = Math.floor(e.prix / 1000) * 1000;
    return { ...e, prix: tirer(() => entre(alea, dizaine + 220, dizaine + 990, 10), (prix) => prix % 100 > 0 && [0, 20, 40, 50, 70, 90].includes(prix % 100)) };
  }
  if (e.prix < 100) return { ...e, prix: tirer(() => entre(alea, 30, 90, 10), (prix) => prix !== 50) };
  if (e.prix < 500) { const euros = Math.floor(e.prix / 100) * 100; return { ...e, prix: entre(alea, euros + 10, euros + 90, 10) }; }
  if (e.prix < 1000) return { ...e, prix: entre(alea, 600, 900, 100) };
  const dizaine = Math.floor(e.prix / 1000) * 1000;
  return { ...e, prix: entre(alea, dizaine + 100, dizaine + 900, 100) };
}
/** L'écart à rendre. Sur 50 €, une pièce de 1 € serait trop fine à voir : ces écarts n'en demandent pas. */
function rendre(alea: Alea, e: ExerciceDe<'rendre'>): ExerciceDe<'rendre'> {
  if ((e.donne - e.prix) % 100 !== 0) {
    const ecarts = e.donne === 200 ? [50, 60, 70, 80, 90] : !e.pieces.includes(20) ? (e.donne === 500 ? [150, 250, 350] : [250, 350, 450, 550, 650]) : e.donne === 500 ? [170, 220, 270, 290, 320, 340] : [220, 270, 320, 340, 370, 420, 440, 470];
    return { ...e, prix: e.donne - alea.choisir(ecarts) };
  }
  const ecart = (e.donne - e.prix) / 100;
  const ecarts = e.donne === 5000 ? (ecart > 20 ? [17, 19, 20, 22, 24] : [12, 14, 15, 17, 19])
    : e.donne === 1000 ? (ecart > 6 ? [5, 6, 7] : [3, 4, 6, 7]) : ecart > 10 ? [11, 12, 13, 14] : [3, 4, 6, 7, 8, 9];
  return { ...e, prix: e.donne - 100 * alea.choisir(ecarts) };
}
/** Une seule paire fait la somme. L'objet le plus cher du modèle le reste. */
function panier(alea: Alea, e: ExerciceDe<'panier'>): ExerciceDe<'panier'> {
  const pas = e.budget % 5 === 0 && e.budget >= 50 ? 5 : 1;
  const budget = e.budget === 100 ? 100 : pas === 5 ? entre(alea, e.budget - 5, Math.min(95, e.budget + 15), 5) : entre(alea, e.budget - 3, e.budget + 4);
  const un = (): number => entre(alea, pas === 5 ? 10 : 3, budget - (pas === 5 ? 10 : 3), pas);
  const prix = tirer(() => { const p = un(); return [p, budget - p, un(), un()]; }, (l) =>
    differents(l) && l.flatMap((p, i) => l.slice(i + 1).map((q) => p + q)).filter((s) => s === budget).length === 1).sort((a, b) => a - b);
  const rangs = e.articles.map(([, p]) => p).sort((a, b) => a - b);
  return { ...e, budget, articles: e.articles.map(([objet, p]) => [objet, prix[rangs.indexOf(p)]!]) };
}

// ── L'horloge : heures de 1 h à 11 h, minutes du modèle ────────────────────────────────────
const QUARTS = [0, 15, 30, 45] as const;
/** L'après-midi, de 13 h à 21 h : la même heure lue le matin est la confusion qu'on travaille. */
function lireHeureSuite(alea: Alea, e: ExerciceDe<'lire-heure'>): ExerciceDe<'lire-heure'> {
  const soir = e.instant >= 780, exact = e.instant % 5 > 0, minutes = exact ? tirer(() => entre(alea, 1, 59), (m) => m % 5 > 0) : e.instant % 15 === 0 ? e.instant % 60 : entre(alea, 5, 55, 5);
  const instant = entre(alea, soir ? 13 : 8, soir ? 21 : 11) * 60 + minutes;
  return { type: 'lire-heure', instant, choix: alea.melanger([instant, soir ? instant - 720 : instant - 60, minutes >= 30 ? instant - 10 : instant + 10]) };
}
function voyageLong(alea: Alea, e: ExerciceDe<'voyage'>): ExerciceDe<'voyage'> {
  const durees = [45, 60, 75, 90, 105, 120], duree = alea.choisir([75, 90, 105, 120]);
  return { type: 'voyage', instant: entre(alea, e.instant >= 780 ? 13 : 8, e.instant >= 780 ? 19 : 10) * 60 + entre(alea, 0, 45, 15), duree,
    choix: alea.melanger([duree, ...alea.melanger(durees.filter((d) => d !== duree)).slice(0, 2)]) };
}
function lireHeure(alea: Alea, e: ExerciceDe<'lire-heure'>): ExerciceDe<'lire-heure'> {
  const minutes = e.instant % 60, instant = entre(alea, 1, 11) * 60 + minutes;
  // Les autres réponses se trompent d'une heure, ou de minutes : les deux confusions qu'on travaille.
  const heure = instant > 660 ? instant - 60 : instant < 120 ? instant + 60 : instant + alea.choisir([-60, 60]);
  const autre = instant - minutes + alea.choisir(QUARTS.filter((m) => m !== minutes));
  return { type: 'lire-heure', instant, choix: alea.melanger([instant, heure, autre]) };
}
function voyage(alea: Alea, e: ExerciceDe<'voyage'>): ExerciceDe<'voyage'> {
  const durees = [15, 30, 45, 60], duree = alea.choisir(e.duree === 45 ? [30, 45] : [15, 30, 60]);
  return { type: 'voyage', instant: entre(alea, 1, 10) * 60 + e.instant % 60, duree,
    choix: alea.melanger([duree, ...alea.melanger(durees.filter((d) => d !== duree)).slice(0, 2)]) };
}

// ── Le jardin ──────────────────────────────────────────────────────────────────────────────
function graines(alea: Alea, e: ExerciceDe<'graines'>): ExerciceDe<'graines'> {
  const beaucoup = e.dizaines >= 10;
  return { type: 'graines', centaines: entre(alea, 1, beaucoup ? 3 : 4),
    dizaines: beaucoup ? entre(alea, 10, 14) : e.dizaines === 0 ? 0 : entre(alea, 1, 9), unites: e.unites === 0 ? 0 : entre(alea, 1, 9) };
}
function pancartes(alea: Alea, e: ExerciceDe<'pancartes'>): ExerciceDe<'pancartes'> {
  const debut = e.debut >= 1000 ? (e.pas === 1000 ? entre(alea, 1000, 4000, 1000) : entre(alea, 1000, 9000 - 6 * e.pas, e.pas))
    : e.pas === 1 ? (e.debut < 100 ? 0 : entre(alea, 100, 800, 100)) + entre(alea, 94, 98)
    : e.pas === 100 ? entre(alea, 100, 300, 100) : entre(alea, 100, 1000 - 6 * e.pas, e.pas);
  const place = alea.choisir([1, 2, 3, 4, 5, 6].filter((i) => !e.vues.includes(i)));
  return { ...e, debut, cible: debut + place * e.pas };
}
/** Cinq nombres qui se ressemblent : mêmes chiffres, places échangées. */
function ranger(alea: Alea, e: ExerciceDe<'ranger'>): ExerciceDe<'ranger'> {
  const petits = Math.max(...e.nombres) < 100;
  return { ...e, nombres: tirer(() => {
    const [a, b, c] = [entre(alea, 1, 9), entre(alea, 0, 9), entre(alea, 1, 9)];
    const tous = petits ? [a * 10 + b, c * 10 + a, a * 10 + c, c * 10 + b, entre(alea, 11, 99)] : [a * 100 + b * 10 + c, a * 100 + c * 10 + b, c * 100 + a * 10 + b, c * 100 + b * 10 + a, b * 10 + a];
    return alea.melanger(tous);
  }, (l) => differents(l) && Math.min(...l) >= 10) };
}
function pairs(alea: Alea, e: ExerciceDe<'pairs'>): ExerciceDe<'pairs'> {
  const [min, max] = Math.max(...e.nombres) < 100 ? [4, 69] : [90, 989];
  return { ...e, nombres: tirer(() => Array.from({ length: 8 }, () => entre(alea, min!, max!)), (l) => { const p = l.filter((n) => n % 2 === 0).length; return differents(l) && p >= 3 && p <= 5; }) };
}
const lettres = (alea: Alea, e: ExerciceDe<'lettres'>): ExerciceDe<'lettres'> =>
  ({ type: 'lettres', nombre: e.nombre < 100 ? entre(alea, 61, 99) : tirer(() => entre(alea, 101, 999), (n) => (n % 100 >= 60) === (e.nombre % 100 >= 60)) });
function recoltes(alea: Alea, e: ExerciceDe<'recoltes'>): ExerciceDe<'recoltes'> {
  const hauteurs = alea.melanger([1, 2, 3, 4, 5, 6]);
  return { ...e, valeurs: e.valeurs.map(([objet], i) => [objet, hauteurs[i]! * e.pas]) };
}

// ── Le moulin ──────────────────────────────────────────────────────────────────────────────
function charrettes(alea: Alea, e: ExerciceDe<'charrettes'>, facile: boolean): ExerciceDe<'charrettes'> {
  if (e.charrettes * e.sacs > 40) return { ...e, ...tirer(() => ({ charrettes: entre(alea, 5, 8), sacs: entre(alea, 6, 9) }), ({ charrettes: n, sacs }) => n * sacs > 40) };
  return { ...e, ...tirer(() => (facile ? { charrettes: entre(alea, 2, 5), sacs: entre(alea, 3, 8) } : { charrettes: entre(alea, 3, 6), sacs: entre(alea, 5, 9) }),
    ({ charrettes: n, sacs }) => (facile ? n * sacs >= 8 && n * sacs <= 20 : n * sacs > 20 && n * sacs <= 40)) };
}
function partage(alea: Alea, facile: boolean, grand: boolean): ExerciceDe<'partage'> {
  if (grand) { const n = entre(alea, 4, 6), sacs = entre(alea, 5, n === 4 ? 9 : n === 5 ? 8 : 7); return { type: 'partage', total: n * sacs, charrettes: n, choix: autour(alea, sacs, 1) }; }
  const n = entre(alea, 3, 4), sacs = facile ? entre(alea, 3, n === 3 ? 8 : 6) : entre(alea, 6, 9);
  return { type: 'partage', total: n * sacs, charrettes: n, choix: autour(alea, sacs, 1) };
}
function parts(alea: Alea, e: ExerciceDe<'parts'>): ExerciceDe<'parts'> {
  // Trois tartes qu'on distingue à l'œil : jamais deux fois la même part.
  const lisibles = (choix: readonly Fraction[]): boolean => {
    const v = choix.map(([p, t]) => p / t);
    return choix.every(([p, t]) => p >= 1 && p < t) && v.every((x, i) => v.every((y, j) => i === j || Math.abs(x - y) > 0.06));
  };
  if (e.somme === undefined) {
    return { type: 'parts', choix: tirer(() => {
      const t = alea.choisir([3, 4, 5, 6, 8]), p = entre(alea, 1, t - 1);
      return [[p, t], [entre(alea, 1, t - 1), t], [p, alea.choisir([2, 3, 4, 5, 6, 8])]] as const;
    }, lisibles) };
  }
  // Les deux erreurs qu'on travaille : ne garder qu'un morceau, ou couper en plus de parts.
  return tirer(() => {
    const t = alea.choisir([4, 5, 6, 8]), un = entre(alea, 1, t - 2), deux = entre(alea, 1, t - 1 - un), p = un + deux;
    return { type: 'parts' as const, choix: [[p, t], [Math.max(un, deux), t], [p, t <= 5 ? t * 2 : t + 2]] as const, somme: [un, deux] as const };
  }, ({ choix }) => lisibles(choix));
}

function boites(alea: Alea, e: ExerciceDe<'boites'>): ExerciceDe<'boites'> {
  const pile = entre(alea, 2, e.par === 10 ? 4 : 6) * e.par;
  return { ...e, total: e.total % e.par === 0 ? pile : pile - entre(alea, 1, e.par - 1) };
}
/** Le même nombre de parts, ou la même part coupée plus ou moins fin : les deux façons de comparer du programme. */
function comparer(alea: Alea, e: ExerciceDe<'comparer'>): ExerciceDe<'comparer'> {
  const [un, deux] = e.choix as [Fraction, Fraction];
  return { type: 'comparer', choix: tirer(() => {
    if (un[1] === deux[1]) { const t = alea.choisir([4, 5, 6, 8]); return [1, 2, 3].map(() => [entre(alea, 1, t - 1), t] as const); }
    if (e.choix.every(([p]) => p === un[0])) return alea.melanger([2, 3, 4, 5, 6, 8]).slice(0, 3).map((t) => [1, t] as const);
    return [1, 2, 3].map(() => { const t = alea.choisir([2, 3, 4, 6, 8]); return [entre(alea, 1, t - 1), t] as const; });
  }, (choix) => { const v = choix.map(([p, t]) => p / t).sort((a, b) => a - b); return v[1]! - v[0]! > 0.03 && v[2]! - v[1]! > 0.06; }) };
}

// ── Le chantier ────────────────────────────────────────────────────────────────────────────
function scie(alea: Alea, e: ExerciceDe<'scie'>): ExerciceDe<'scie'> {
  return { type: 'scie', ...tirer(() => ({ debut: e.debut === 0 ? 0 : entre(alea, 1, 4), longueur: entre(alea, 3, 8) }), ({ debut, longueur }) => debut + longueur < 10) };
}
/** Tous les rectangles de la planche (7 × 5 clous), droits ou penchés, assez grands pour se voir. */
function rectangles(penches: boolean): readonly (readonly [Point, Point, Point, Point])[] {
  const trouves: (readonly [Point, Point, Point, Point])[] = [];
  const dedans = ([x, y]: Point): boolean => x >= 0 && x <= 6 && y >= 0 && y <= 4;
  for (let x = 0; x <= 6; x += 1) for (let y = 0; y <= 4; y += 1) for (let ux = 1; ux <= 6; ux += 1) for (let uy = penches ? 1 : 0; uy <= (penches ? 4 : 0); uy += 1) {
    for (let vx = penches ? -6 : 0; vx <= (penches ? -1 : 0); vx += 1) for (let vy = 1; vy <= 4; vy += 1) {
      if (ux * vx + uy * vy !== 0 || Math.abs(ux * vy - uy * vx) < 4) continue;
      const coins = [[x, y], [x + ux, y + uy], [x + ux + vx, y + uy + vy], [x + vx, y + vy]] as const;
      if (coins.every(dedans)) trouves.push(coins);
    }
  }
  return trouves;
}
function clous(alea: Alea, e: ExerciceDe<'clous'>): ExerciceDe<'clous'> {
  const [p, coin] = e.poses, coins = alea.choisir(rectangles(p[0] !== coin[0] && p[1] !== coin[1])), manque = alea.entier(0, 4);
  const [un, deux, trois] = [1, 2, 3].map((k) => coins[(manque + k) % 4]!) as [Point, Point, Point];
  return { type: 'clous', poses: [un, deux, trois], cible: coins[manque]! };
}
function balance(alea: Alea, e: ExerciceDe<'balance'>): ExerciceDe<'balance'> {
  if (e.cible > 1000 && e.cible % 100 === 50) return { ...e, cible: entre(alea, 1150, 2850, 100) };
  if (e.cible === 1700) return { ...e, cible: entre(alea, 1600, 2900, 100) };
  if (e.cible % 1000 === 0) return { ...e, cible: alea.choisir(e.poids.includes(1000) ? [2000, 3000] : [1000, 2000]) };
  if (e.cible > 1000) return { ...e, cible: entre(alea, 1100, 1900, 100) };
  if (e.cible % 100 !== 0) return { ...e, cible: entre(alea, 350, 950, 100) };
  return { ...e, cible: alea.choisir([300, 400, 600, 700, 800, 900]) };
}

const metres = (alea: Alea, e: ExerciceDe<'metres'>): ExerciceDe<'metres'> =>
  ({ type: 'metres', metres: e.metres < 3 ? entre(alea, 1, 3) : entre(alea, 2, 9), cm: e.cm === 0 ? 0 : e.cm < 10 ? entre(alea, 2, 9) : entre(alea, 15, 95, 5) });
function milieu(alea: Alea, e: ExerciceDe<'milieu'>): ExerciceDe<'milieu'> {
  return { type: 'milieu', ...tirer(() => ({ debut: e.debut === 0 ? 0 : entre(alea, 1, 4), longueur: entre(alea, 4, 10, 2) }), ({ debut, longueur }) => debut + longueur <= 10) };
}
const perimetre = (alea: Alea): ExerciceDe<'perimetre'> => {
  const largeur = entre(alea, 2, 7);
  return { type: 'perimetre', largeur, longueur: entre(alea, largeur + 1, Math.min(15, largeur * 3)) };
};

// ── Les formes ─────────────────────────────────────────────────────────────────────────────
const FIGURES: readonly FigurePlane[] = ['carre', 'presque', 'rect', 'losange', 'tri', 'trid', 'para', 'trapeze', 'penta', 'disque'];
function formes(alea: Alea, e: ExerciceDe<'formes'>): ExerciceDe<'formes'> {
  // Un carré est aussi un rectangle : la question « les rectangles » n'en montre aucun.
  const permises = FIGURES.filter((f) => e.cible !== 'rectangle' || f !== 'carre');
  const bonnes = permises.filter((f) => estDeLaForme(f, e.cible)), autres = permises.filter((f) => !estDeLaForme(f, e.cible));
  const tirees = [...Array.from({ length: alea.choisir([4, 5]) }, () => alea.choisir(bonnes)), ...alea.melanger(autres)];
  while (tirees.length < 12) tirees.push(alea.choisir(autres));
  // Un losange presque droit et un carré sur sa pointe se confondraient : les angles restent francs.
  return { ...e, figures: alea.melanger(tirees.slice(0, 12)).map((f) => [f, entre(alea, 0, 345, 15)] as const) };
}
/** Un seul angle droit ; les autres s'en écartent d'au moins 14°, de quoi le voir sous l'équerre. */
function equerre(alea: Alea): ExerciceDe<'equerre'> {
  const faux = alea.melanger([48, 54, 60, 66, 72, 76, 104, 108, 114, 120, 126]).slice(0, 3);
  return { type: 'equerre', angles: alea.melanger([90, ...faux]).map((a) => [entre(alea, 0, 355, 5), a] as const) };
}
const DESSINS: readonly (readonly Point[])[] = [
  [[0, 0], [0, 4], [3, 4]], [[0, 2], [2, 0], [4, 2], [4, 4], [0, 4]], [[1, 0], [4, 1], [3, 4], [0, 3]], [[0, 0], [2, 0], [2, 2], [4, 2], [4, 4], [0, 4]],
  [[0, 1], [3, 1], [4, 3], [1, 3]], [[2, 0], [4, 2], [2, 4], [0, 2]], [[1, 0], [3, 0], [4, 3], [0, 3]], [[0, 0], [4, 0], [4, 2], [2, 4], [0, 2]],
  [[2, 0], [4, 1], [3, 4], [1, 4], [0, 1]], [[1, 0], [3, 0], [3, 2], [4, 4], [0, 4], [1, 2]],
];
/** Un dessin tourné d'un quart, ou retourné : la même difficulté, un autre dessin. */
function points(alea: Alea, e: ExerciceDe<'points'>): ExerciceDe<'points'> {
  const quarts = alea.entier(0, 4), retourne = alea.entier(0, 2) === 1;
  const bouger = ([x, y]: Point): Point => { let p: Point = retourne ? [4 - x, y] : [x, y]; for (let q = 0; q < quarts; q += 1) p = [4 - p[1], p[0]]; return p; };
  return { type: 'points', points: alea.choisir(DESSINS.filter((d) => Math.abs(d.length - e.points.length) <= 1)).map(bouger) };
}
const SOLIDES_A_PEINDRE: readonly SolideAPeindre[] = ['cube', 'pave', 'pyramide', 'prisme'];
/** Des motifs dont la moitié gauche a de cinq à dix cases à recopier. */
function miroir(alea: Alea, e: ExerciceDe<'miroir'>): ExerciceDe<'miroir'> {
  const couleurs = [...new Set(e.motif.join('').replaceAll('.', ''))];
  return { type: 'miroir', motif: tirer(() => {
    const haut = [0, 1, 2].map(() => { const debut = alea.entier(0, 4), c = alea.choisir(couleurs), bord = alea.choisir(couleurs); return [0, 1, 2, 3].map((x) => (x === 3 ? bord : x >= debut ? c : '.')).join(''); });
    return [haut[0]!, haut[1]!, haut[2]!, haut[1]!, haut[0]!];
  }, (motif) => { const n = casesDuMiroir(motif).length; return n >= 5 && n <= 10 && new Set(motif).size >= 3; }) };
}

// ── Le village ─────────────────────────────────────────────────────────────────────────────
function maison(alea: Alea, e: ExerciceDe<'maison'>): ExerciceDe<'maison'> {
  const places = tirer(() => alea.melanger([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, e.lieux.length), ([p, q, ...r]) => {
    const [x, y] = [p! % 3, Math.floor(p! / 3)];
    if (e.relation === 'gauche') return x > 0 && ![q, ...r].includes(p! - 1);
    if (e.relation === 'droite') return x < 2 && ![q, ...r].includes(p! + 1);
    if (e.relation === 'dessus') return y > 0 && ![q, ...r].includes(p! - 3);
    if (e.relation === 'dessous') return y < 2 && ![q, ...r].includes(p! + 3);
    const [a, b] = [Math.min(p!, q!), Math.max(p!, q!)];
    return ((b - a === 2 && a % 3 === 0) || b - a === 6) && !r.includes((a + b) / 2);
  });
  return { ...e, lieux: e.lieux.map(([, nom], i) => [places[i]!, nom]) };
}
/** Un plan au hasard dont le plus court trajet a la longueur voulue : ni trop court, ni au-delà des flèches à poser. */
function guider(alea: Alea, facile: boolean): ExerciceDe<'guider'> {
  return tirer(() => {
    const murs = Array.from({ length: RANGEES_PLAN }, () => Array.from({ length: COLONNES_PLAN }, () => (alea.entier(0, 100) < 34 ? '#' : '.')).join(''));
    const libre = (): Point => tirer(() => [alea.entier(0, COLONNES_PLAN), alea.entier(0, RANGEES_PLAN)] as const, ([x, y]) => murs[y]![x] === '.');
    return { type: 'guider' as const, murs, depart: [...libre(), alea.entier(0, 4)] as unknown as readonly [number, number, number], but: libre() };
  }, (e) => { const n = plusCourtProgramme(e)?.length ?? 0; return facile ? n >= 4 && n <= 7 : n >= 8 && n <= ORDRES_MAX - 4; });
}
function croiser(alea: Alea, e: ExerciceDe<'croiser'>): ExerciceDe<'croiser'> {
  const n = tirer(() => Array.from({ length: 6 }, () => entre(alea, 8, Math.max(...e.nombres.flat()))), differents);
  return { type: 'croiser', nombres: [[n[0]!, n[1]!], [n[2]!, n[3]!], [n[4]!, n[5]!]], ligne: alea.entier(0, 3), colonne: alea.entier(0, 2) };
}
/** Les tours descendent vers l'enfant : chaque sommet se voit, donc tout se compte. */
function empiler(alea: Alea, e: ExerciceDe<'empiler'>): ExerciceDe<'empiler'> {
  const cote = e.tours.length, but = e.tours.flat().reduce((s, n) => s + n, 0);
  return { type: 'empiler', tours: tirer(() => {
    const t: number[][] = [];
    for (let y = 0; y < cote; y += 1) { t.push([]); for (let x = 0; x < cote; x += 1) t[y]!.push(alea.entier(0, Math.min(3, t[y - 1]?.[x] ?? 3, t[y]![x - 1] ?? 3) + 1)); }
    return t;
  }, (t) => { const n = t.flat().reduce((s, v) => s + v, 0); return t[0]![0]! >= 2 && Math.abs(n - but) <= 2 && n > cote; }) };
}
function lireBarres(alea: Alea, e: ExerciceDe<'lire-barres'>): ExerciceDe<'lire-barres'> {
  const h = alea.melanger([1, 2, 3, 4, 5, 6]), valeurs = e.valeurs.map(([objet], i) => [objet, h[i]! * e.pas] as const);
  const [i, j] = alea.melanger([0, 1, 2]) as [number, number, number];
  return { ...e, valeurs, de: e.question === 'ecart' ? (h[i]! > h[j]! ? [i, j] : [j, i]) : [i, i] };
}

// ── Les histoires : la même histoire, d'autres nombres ─────────────────────────────────────
function histoire(alea: Alea, e: ExerciceDe<'histoire'>): ExerciceDe<'histoire'> {
  const [min, max] = [Math.max(2, Math.floor(e.a * 0.7)), Math.min(100, Math.ceil(e.a * 1.3))];
  if (['sacs', 'tables'].includes(e.modele)) return { ...e, ...tirer(() => ({ a: entre(alea, 3, 8), b: entre(alea, 3, 8) }), ({ a, b }) => a !== b && a * b <= 50) };
  if (['boites', 'places'].includes(e.modele)) { const b = e.modele === 'boites' ? 6 : entre(alea, 3, 6); return { ...e, b, a: b * entre(alea, 3, 8) }; }
  if (e.modele === 'rendu') return tirer(() => ({ ...e, a: alea.choisir([20, 50, 100]), b: entre(alea, 6, 88) }), ({ a, b }) => a - b >= 3 && a - b <= 60 && b > a / 5);
  return tirer(() => ({ ...e, a: e.a === 100 ? 100 : entre(alea, min, max), b: entre(alea, Math.max(2, Math.floor(e.b * 0.7)), Math.ceil(e.b * 1.3)),
    ...(e.c === undefined ? {} : { c: entre(alea, Math.max(2, Math.floor(e.c * 0.7)), Math.ceil(e.c * 1.3)) }) }),
  (h) => { const r = resultatHistoire(h); return r >= 3 && r <= 100 && h.a !== h.b && h.b !== h.c; });
}

/** Un calcul de la même sorte et du même niveau que le modèle. */
function varier(alea: Alea, e: ExerciceChemin, facile: boolean): ExerciceChemin {
  switch (e.type) {
    case 'pierres': case 'pierre-vide': return { ...e, ...egalite(alea, e) };
    case 'pont': return pont(alea, e);
    case 'pose': return pose(alea, e);
    case 'porte': return { type: 'porte', ...tirer(() => ({ a: entre(alea, 6, 9), b: entre(alea, 5, 9) }), ({ a, b }) => a + b > 10) };
    case 'payer': return payer(alea, e);
    case 'rendre': return rendre(alea, e);
    case 'panier': return panier(alea, e);
    case 'lire-heure': return e.instant >= 780 || e.instant % 15 > 0 ? lireHeureSuite(alea, e) : lireHeure(alea, e);
    case 'regler': return { type: 'regler', instant: e.instant >= 780 ? entre(alea, 13, 22) * 60 + (e.instant % 15 === 0 ? e.instant % 60 : entre(alea, 5, 55, 5)) : entre(alea, 1, 11) * 60 + e.instant % 60 };
    case 'voyage': return e.duree > 60 || e.instant >= 780 ? voyageLong(alea, e) : voyage(alea, e);
    case 'graines': return graines(alea, e);
    case 'pancartes': return pancartes(alea, e);
    case 'recoltes': return recoltes(alea, e);
    case 'charrettes': return charrettes(alea, e, facile);
    case 'partage': return partage(alea, facile, e.charrettes > 4 || e.total > 32);
    case 'parts': return parts(alea, e);
    case 'scie': return scie(alea, e);
    case 'clous': return clous(alea, e);
    case 'balance': return balance(alea, e);
    case 'formes': return formes(alea, e);
    case 'equerre': return equerre(alea);
    case 'points': return points(alea, e);
    case 'peindre': return { type: 'peindre', solide: alea.choisir(SOLIDES_A_PEINDRE), angle: entre(alea, 25, 55, 5) };
    // Les mêmes indices, d'autres places : l'enfant cherche encore.
    case 'portrait': return { ...e, objets: alea.melanger(e.objets) };
    case 'miroir': return miroir(alea, e);
    case 'maison': return maison(alea, e);
    case 'guider': return guider(alea, facile);
    case 'croiser': return croiser(alea, e);
    case 'empiler': return empiler(alea, e);
    case 'lire-barres': return lireBarres(alea, e);
    case 'histoire': return histoire(alea, e);
    case 'casser': return casser(alea, e);
    case 'ranger': return ranger(alea, e);
    case 'pairs': return pairs(alea, e);
    case 'lettres': return lettres(alea, e);
    case 'boites': return boites(alea, e);
    case 'comparer': return comparer(alea, e);
    case 'metres': return metres(alea, e);
    case 'milieu': return milieu(alea, e);
    case 'perimetre': return perimetre(alea);
  }
}

/** La même pierre, avec quatre autres calculs, tous différents entre eux. */
export function retirerPierre(chemin: CodeChemin, rang: number, alea: Alea): PierreChemin {
  const modele = cheminDe(chemin).pierres[rang];
  if (modele === undefined) throw new Error(`Le chemin ${chemin} n’a pas de pierre ${String(rang + 1)}.`);
  return { type: modele.type, exercices: tirer(() => {
    const vus = new Set<string>();
    return modele.exercices.map((e) => {
      const neuf = tirer(() => varier(alea, e, rang < 3), (candidat) => !vus.has(JSON.stringify(candidat)));
      vus.add(JSON.stringify(neuf));
      return neuf;
    });
  }, bienMelangee) };
}
