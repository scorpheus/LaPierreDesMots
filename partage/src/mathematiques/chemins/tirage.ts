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
import { cheminDe } from './partie.js';
import type { CodeChemin, ExerciceChemin, ExerciceDe, PierreChemin } from './types.js';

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
const autour = (alea: Alea, juste: number, pas: number): readonly number[] => alea.melanger([juste - pas, juste, juste + pas]);

// ── La rivière ─────────────────────────────────────────────────────────────────────────────
function egalite(alea: Alea, e: ExerciceDe<'pierres' | 'pierre-vide'>): Pick<typeof e, 'a' | 'b'> {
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
  return { type: 'pont', a: a!, reste: reste!, choix: autour(alea, reste!, pas!) };
}
function pose(alea: Alea, e: ExerciceDe<'pose'>): ExerciceDe<'pose'> {
  const retenue = ({ a, b }: { readonly a: number; readonly b: number }): boolean => a % 10 + b % 10 >= 10;
  return { type: 'pose', ...tirer(() => ({ a: entre(alea, 21, 69), b: entre(alea, 12, 49) }),
    (n) => n.a + n.b < 100 && n.a % 10 > 0 && n.b % 10 > 0 && retenue(n) === retenue(e)) };
}

// ── Le marché : le prix reste dans la même tranche que celui du modèle ─────────────────────
function payer(alea: Alea, e: ExerciceDe<'payer'>): ExerciceDe<'payer'> {
  if (e.prix < 100) return { ...e, prix: tirer(() => entre(alea, 30, 90, 10), (prix) => prix !== 50) };
  if (e.prix < 500) { const euros = Math.floor(e.prix / 100) * 100; return { ...e, prix: entre(alea, euros + 10, euros + 90, 10) }; }
  if (e.prix < 1000) return { ...e, prix: entre(alea, 600, 900, 100) };
  const dizaine = Math.floor(e.prix / 1000) * 1000;
  return { ...e, prix: entre(alea, dizaine + 100, dizaine + 900, 100) };
}
/** L'écart à rendre. Sur 50 €, une pièce de 1 € serait trop fine à voir : ces écarts n'en demandent pas. */
function rendre(alea: Alea, e: ExerciceDe<'rendre'>): ExerciceDe<'rendre'> {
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
  const debut = e.pas === 1 ? (e.debut < 100 ? 0 : entre(alea, 100, 800, 100)) + entre(alea, 94, 98)
    : e.pas === 100 ? entre(alea, 100, 300, 100) : entre(alea, 100, 1000 - 6 * e.pas, e.pas);
  const place = alea.choisir([1, 2, 3, 4, 5, 6].filter((i) => !e.vues.includes(i)));
  return { ...e, debut, cible: debut + place * e.pas };
}
function recoltes(alea: Alea, e: ExerciceDe<'recoltes'>): ExerciceDe<'recoltes'> {
  const hauteurs = alea.melanger([1, 2, 3, 4, 5, 6]);
  return { ...e, valeurs: e.valeurs.map(([objet], i) => [objet, hauteurs[i]! * e.pas]) };
}

// ── Le moulin ──────────────────────────────────────────────────────────────────────────────
function charrettes(alea: Alea, e: ExerciceDe<'charrettes'>, facile: boolean): ExerciceDe<'charrettes'> {
  return { ...e, ...tirer(() => (facile ? { charrettes: entre(alea, 2, 5), sacs: entre(alea, 3, 8) } : { charrettes: entre(alea, 3, 6), sacs: entre(alea, 5, 9) }),
    ({ charrettes: n, sacs }) => (facile ? n * sacs >= 8 && n * sacs <= 20 : n * sacs > 20 && n * sacs <= 40)) };
}
function partage(alea: Alea, facile: boolean): ExerciceDe<'partage'> {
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
  if (e.cible % 1000 === 0) return { ...e, cible: alea.choisir(e.poids.includes(1000) ? [2000, 3000] : [1000, 2000]) };
  if (e.cible > 1000) return { ...e, cible: entre(alea, 1100, 1900, 100) };
  if (e.cible % 100 !== 0) return { ...e, cible: entre(alea, 350, 950, 100) };
  return { ...e, cible: alea.choisir([300, 400, 600, 700, 800, 900]) };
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
    case 'lire-heure': return lireHeure(alea, e);
    case 'regler': return { type: 'regler', instant: entre(alea, 1, 11) * 60 + e.instant % 60 };
    case 'voyage': return voyage(alea, e);
    case 'graines': return graines(alea, e);
    case 'pancartes': return pancartes(alea, e);
    case 'recoltes': return recoltes(alea, e);
    case 'charrettes': return charrettes(alea, e, facile);
    case 'partage': return partage(alea, facile);
    case 'parts': return parts(alea, e);
    case 'scie': return scie(alea, e);
    case 'clous': return clous(alea, e);
    case 'balance': return balance(alea, e);
  }
}

/** La même pierre, avec quatre autres calculs, tous différents entre eux. */
export function retirerPierre(chemin: CodeChemin, rang: number, alea: Alea): PierreChemin {
  const modele = cheminDe(chemin).pierres[rang];
  if (modele === undefined) throw new Error(`Le chemin ${chemin} n’a pas de pierre ${String(rang + 1)}.`);
  const vus = new Set<string>();
  return { type: modele.type, exercices: modele.exercices.map((e) => {
    const neuf = tirer(() => varier(alea, e, rang < 3), (candidat) => !vus.has(JSON.stringify(candidat)));
    vus.add(JSON.stringify(neuf));
    return neuf;
  }) };
}
