/**
 * CE QUE LES FORMES ET LE VILLAGE SAVENT, sans écran : quelles figures conviennent, les faces d'un
 * solide, le reflet d'un dessin, le trajet de Gobi. Les scènes dessinent, ce fichier décide.
 */
import type { CibleForme, ExerciceDe, FigurePlane, Indice, ObjetPortrait, Solide, SolideAPeindre } from './types.js';

type Point = readonly [number, number];
type Point3 = readonly [number, number, number];

// ── Les figures planes, centrées sur 0,0 ────────────────────────────────────────────────────
export const SOMMETS: Readonly<Record<Exclude<FigurePlane, 'disque'>, readonly Point[]>> = {
  carre: [[-52, -52], [52, -52], [52, 52], [-52, 52]],
  // Presque un carré : l'œil hésite, la règle tranche.
  presque: [[-62, -44], [62, -44], [62, 44], [-62, 44]],
  rect: [[-74, -38], [74, -38], [74, 38], [-74, 38]],
  losange: [[0, -72], [46, 0], [0, 72], [-46, 0]],
  tri: [[0, -66], [60, 46], [-60, 46]],
  trid: [[-56, -58], [-56, 54], [70, 54]],
  para: [[-38, -40], [76, -40], [38, 40], [-76, 40]],
  trapeze: [[-36, -44], [36, -44], [72, 44], [-72, 44]],
  penta: [[0, -66], [63, -20], [39, 53], [-39, 53], [-63, -20]],
};
export const sommetsDe = (f: FigurePlane): readonly Point[] => (f === 'disque' ? [] : SOMMETS[f]);

/** Les sommets où l'angle est droit : mesurés, jamais déclarés. */
export function anglesDroits(f: FigurePlane): readonly number[] {
  const P = sommetsDe(f);
  return P.flatMap((b, i) => {
    const a = P[(i + P.length - 1) % P.length]!, c = P[(i + 1) % P.length]!;
    return Math.abs((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) < 1 ? [i] : [];
  });
}
export function cotesPareils(f: FigurePlane): boolean {
  const P = sommetsDe(f), l = P.map((p, i) => { const q = P[(i + 1) % P.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]); });
  return l.length > 0 && Math.max(...l) - Math.min(...l) < 1;
}
export function estDeLaForme(f: FigurePlane, cible: CibleForme): boolean {
  const cotes = sommetsDe(f).length, droits = anglesDroits(f).length;
  switch (cible) {
    case 'carre': return droits === 4 && cotesPareils(f);
    // Un carré est aussi un rectangle : les deux ne se mélangent jamais dans le même exercice.
    case 'rectangle': return droits === 4;
    case 'triangle-droit': return cotes === 3 && droits === 1;
    case 'quatre-cotes': return cotes === 4;
  }
}
export const ensembleDesFormes = (e: ExerciceDe<'formes'>): readonly number[] =>
  e.figures.flatMap(([f], i) => (estDeLaForme(f, e.cible) ? [i] : []));

// ── Les solides ─────────────────────────────────────────────────────────────────────────────
interface Volume { readonly sommets: readonly Point3[]; readonly faces: readonly (readonly number[])[] }
const boite = (x: number, y: number, z: number): Volume => ({
  sommets: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]],
  faces: [[4, 5, 6, 7], [5, 1, 2, 6], [1, 0, 3, 2], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]],
});
export const VOLUMES: Readonly<Record<SolideAPeindre, Volume>> = {
  cube: boite(1, 1, 1),
  pave: boite(1.35, 0.8, 0.8),
  pyramide: { sommets: [[-1, -0.8, -1], [1, -0.8, -1], [1, -0.8, 1], [-1, -0.8, 1], [0, 1.1, 0]], faces: [[0, 1, 2, 3], [3, 2, 4], [2, 1, 4], [1, 0, 4], [0, 3, 4]] },
  prisme: { sommets: [[-1.2, -0.8, 0.85], [-1.2, -0.8, -0.85], [-1.2, 0.95, 0], [1.2, -0.8, 0.85], [1.2, -0.8, -0.85], [1.2, 0.95, 0]],
    faces: [[0, 1, 2], [3, 4, 5], [0, 3, 5, 2], [1, 4, 5, 2], [0, 3, 4, 1]] },
};
export const facesDe = (solide: SolideAPeindre): readonly (readonly number[])[] => VOLUMES[solide].faces;

/** Un solide vu de côté : chaque face à plat, et si l'enfant la voit. Angles en degrés. */
export interface FaceVue { readonly contour: readonly Point[]; readonly centre: Point; readonly vue: boolean }
export function regarder(solide: SolideAPeindre, lacet: number, tangage: number): readonly FaceVue[] {
  const { sommets, faces } = VOLUMES[solide], a = lacet * Math.PI / 180, b = tangage * Math.PI / 180;
  const P = sommets.map(([x, y, z]): Point3 => {
    const X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a);
    return [X, -(y * Math.cos(b) - Z * Math.sin(b)), y * Math.sin(b) + Z * Math.cos(b)];
  });
  const moins = (p: Point3, q: Point3): Point3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  return faces.map((f) => {
    const L = f.map((i) => P[i]!), m = [0, 1, 2].map((k) => L.reduce((s, p) => s + p[k as 0 | 1 | 2], 0) / L.length) as unknown as Point3;
    const u = moins(L[1]!, L[0]!), w = moins(L[2]!, L[0]!);
    let n: Point3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = [-n[0], -n[1], -n[2]];
    return { contour: L.map((p): Point => [p[0], p[1]]), centre: [m[0], m[1]], vue: n[2] / Math.hypot(...n) > 0.12 };
  });
}

// ── « Qui suis-je ? » ───────────────────────────────────────────────────────────────────────
const SOLIDES: Readonly<Record<Solide, { readonly plates: number; readonly carrees: boolean; readonly roule: boolean; readonly pointe: boolean }>> = {
  cube: { plates: 6, carrees: true, roule: false, pointe: false },
  pave: { plates: 6, carrees: false, roule: false, pointe: false },
  pyramide: { plates: 5, carrees: false, roule: false, pointe: true },
  boule: { plates: 0, carrees: false, roule: true, pointe: false },
  cylindre: { plates: 2, carrees: false, roule: true, pointe: false },
  cone: { plates: 1, carrees: false, roule: true, pointe: true },
};
export const estUnSolide = (objet: ObjetPortrait): objet is Solide => objet in SOLIDES;
export function repond(objet: ObjetPortrait, indice: Indice): boolean {
  if (estUnSolide(objet)) {
    const s = SOLIDES[objet];
    switch (indice) {
      case 'plate': return s.plates > 0;
      case 'roule-pas': return !s.roule;
      case 'six': return s.plates === 6;
      case 'carres': return s.carrees;
      case 'pointe': return s.pointe;
      case 'sans-pointe': return !s.pointe;
      default: return false;
    }
  }
  const cotes = sommetsDe(objet).length, droits = anglesDroits(objet).length;
  switch (indice) {
    case 'cotes': return cotes > 0;
    case 'quatre': return cotes === 4;
    case 'pareils': return cotesPareils(objet);
    case 'pas-pareils': return !cotesPareils(objet);
    case 'droits': return droits === 4;
    case 'sans-droit': return droits === 0;
    default: return false;
  }
}
/** L'objet que chaque indice enlève, dans l'ordre. Un indice qui n'en enlève pas exactement un est un défaut de contenu. */
export function enleves(e: Pick<ExerciceDe<'portrait'>, 'objets' | 'indices'>): readonly number[] {
  const sortis: number[] = [];
  for (const indice of e.indices) {
    const dehors = e.objets.flatMap((o, i) => (!sortis.includes(i) && !repond(o, indice) ? [i] : []));
    if (dehors.length !== 1) throw new Error(`L’indice « ${indice} » enlève ${String(dehors.length)} objets.`);
    sortis.push(dehors[0]!);
  }
  return sortis;
}

// ── Le miroir : huit cases par ligne, le trait au milieu ────────────────────────────────────
/** Les cases à peindre, à droite. La colonne qui touche le trait est déjà donnée des deux côtés. */
export const casesDuMiroir = (motif: readonly string[]): readonly number[] =>
  motif.flatMap((ligne, y) => [2, 1, 0].flatMap((x) => (ligne[x] === '.' ? [] : [y * 8 + 7 - x])));

// ── Le plan du village : trois places par rang ──────────────────────────────────────────────
export function placeDeLaMaison(e: ExerciceDe<'maison'>): number {
  const [place] = e.lieux[e.de]!;
  switch (e.relation) {
    case 'gauche': return place - 1;
    case 'droite': return place + 1;
    case 'dessus': return place - 3;
    case 'dessous': return place + 3;
    case 'entre': return (e.lieux[0]![0] + e.lieux[1]![0]) / 2;
  }
}

// ── Guider Gobi : 0 avance, 1 tourne à gauche, 2 tourne à droite, 3 en route ────────────────
export const COLONNES_PLAN = 6;
export const RANGEES_PLAN = 5;
export const ORDRES_MAX = 16;
export const EN_ROUTE = 3;
/** Toucher l'ordre posé au rang i, pour le reprendre : le geste 10 + i. */
export const DEPART_PROGRAMME = 10;
type Position = readonly [x: number, y: number, sens: number];
type Plan = Pick<ExerciceDe<'guider'>, 'murs' | 'depart' | 'but'>;
const SENS: readonly Point[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export const estUnMur = (murs: readonly string[], x: number, y: number): boolean =>
  x < 0 || y < 0 || x >= COLONNES_PLAN || y >= RANGEES_PLAN || murs[y]![x] === '#';
const obeir = ([x, y, sens]: Position, ordre: number): Position => {
  if (ordre !== 0) return [x, y, (sens + (ordre === 1 ? 3 : 1)) % 4];
  const [dx, dy] = SENS[sens]!;
  return [x + dx, y + dy, sens];
};
const auBut = (e: Plan, [x, y]: Position): boolean => x === e.but[0] && y === e.but[1];

/** Ce que fait Gobi : ses positions, une par ordre suivi, et comment ça finit. `mur` : l'ordre qui le fait buter. */
export interface Trajet { readonly positions: readonly Position[]; readonly issue: 'arrive' | 'mur' | 'pas-arrive'; readonly ordres: number }
export function suivreProgramme(e: Plan, ordres: readonly number[]): Trajet {
  const positions: Position[] = [e.depart];
  for (const [i, ordre] of ordres.entries()) {
    if (ordre === EN_ROUTE) break;
    const suivante = obeir(positions.at(-1)!, ordre);
    if (estUnMur(e.murs, suivante[0], suivante[1])) return { positions, issue: 'mur', ordres: i };
    positions.push(suivante);
    if (auBut(e, suivante)) return { positions, issue: 'arrive', ordres: i + 1 };
  }
  return { positions, issue: 'pas-arrive', ordres: ordres.length };
}
/** Le plus court programme depuis une position ; `null` si la maison ne s'atteint pas. */
export function plusCourtProgramme(e: Plan, depuis: Position = e.depart): readonly number[] | null {
  const vus = new Set([depuis.join()]);
  let front: readonly { readonly p: Position; readonly ordres: readonly number[] }[] = [{ p: depuis, ordres: [] }];
  while (front.length > 0) {
    const arrive = front.find(({ p }) => auBut(e, p));
    if (arrive !== undefined) return arrive.ordres;
    front = front.flatMap(({ p, ordres }) => [0, 1, 2].flatMap((ordre) => {
      const suivante = obeir(p, ordre);
      if (estUnMur(e.murs, suivante[0], suivante[1]) || vus.has(suivante.join())) return [];
      vus.add(suivante.join());
      return [{ p: suivante, ordres: [...ordres, ordre] }];
    }));
  }
  return null;
}
/** L'aide : l'ordre suivant depuis ce que l'enfant a déjà posé, « En route ! », ou l'ordre à reprendre. */
export function programmeSuivant(e: Plan, poses: readonly number[]): number {
  const trajet = suivreProgramme(e, poses);
  if (trajet.issue === 'arrive') return EN_ROUTE;
  if (trajet.issue === 'mur') return DEPART_PROGRAMME + trajet.ordres;
  const suite = plusCourtProgramme(e, trajet.positions.at(-1)!);
  return suite === null || poses.length + suite.length > ORDRES_MAX ? DEPART_PROGRAMME + poses.length - 1 : suite[0]!;
}

// ── Les parts ───────────────────────────────────────────────────────────────────────────────
export const plusGrandePart = (choix: readonly (readonly [number, number])[]): number => {
  const parts = choix.map(([p, t]) => p / t);
  return parts.indexOf(Math.max(...parts));
};

// ── Les nombres en lettres, avec les traits d'union de l'école (orthographe de 1990) ─────────
const PETITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'] as const;
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'] as const;
function sousCent(n: number): string {
  if (n <= 16) return PETITS[n]!;
  if (n < 20) return `dix-${PETITS[n - 10]!}`;
  const d = Math.floor(n / 10), u = d === 7 || d === 9 ? n - d * 10 + 10 : n % 10;
  if (n === 80) return 'quatre-vingts';
  if (u === 0) return DIZAINES[d]!;
  return `${DIZAINES[d]!}${(u === 1 || u === 11) && d < 8 ? '-et-' : '-'}${u > 16 ? sousCent(u) : PETITS[u]!}`;
}
export function nombreEnLettres(n: number): string {
  if (n < 100) return sousCent(n);
  if (n === 1000) return 'mille';
  const c = Math.floor(n / 100), r = n % 100, cent = c === 1 ? 'cent' : `${PETITS[c]!}-cent${r === 0 ? 's' : ''}`;
  return r === 0 ? cent : `${cent}-${sousCent(r)}`;
}
