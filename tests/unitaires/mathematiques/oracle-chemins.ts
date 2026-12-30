/** L'oracle des chemins : les gestes justes, recalculés sans `regleDe`. Il ne partage rien avec le jeu. */
import { expect } from 'vitest';
import { pierresProposees, type ExerciceChemin } from '../../../partage/src/mathematiques/index.js';

const chiffres = (n: number): number[] => String(n).split('').map(Number);
function rendu(cible: number, valeurs: readonly number[]): number[] {
  const gestes: number[] = [];
  let reste = cible;
  for (const v of [...valeurs].sort((a, b) => b - a)) while (reste >= v) { gestes.push(v); reste -= v; }
  expect(reste, `on ne peut pas faire ${String(cible)} avec ${valeurs.join(', ')}`).toBe(0);
  return gestes;
}
// ── Les vérités écrites à la main : rien ici ne vient de `figures.ts` ni de `histoires.ts` ──
const QUATRE_COTES = ['carre', 'presque', 'rect', 'losange', 'para', 'trapeze'];
const QUATRE_DROITS = ['carre', 'presque', 'rect'];
const FORMES_JUSTES = { carre: ['carre'], rectangle: QUATRE_DROITS, 'triangle-droit': ['trid'], 'quatre-cotes': QUATRE_COTES } as const;
const FACES = { cube: 6, pave: 6, pyramide: 5, prisme: 5 } as const;
/** Pour chaque indice, les objets qui RESTENT. */
const RESTENT: Readonly<Record<string, readonly string[]>> = {
  cotes: ['carre', 'presque', 'rect', 'losange', 'tri', 'trid', 'para', 'trapeze', 'penta'], quatre: QUATRE_COTES,
  pareils: ['carre', 'losange', 'penta'], 'pas-pareils': ['presque', 'rect', 'tri', 'trid', 'para', 'trapeze'], droits: QUATRE_DROITS, 'sans-droit': ['losange', 'tri', 'para', 'trapeze', 'penta'],
  plate: ['cube', 'pave', 'pyramide', 'cylindre', 'cone'], 'roule-pas': ['cube', 'pave', 'pyramide'], six: ['cube', 'pave'], carres: ['cube'], pointe: ['pyramide', 'cone'], 'sans-pointe': ['cube', 'pave', 'cylindre', 'boule'],
};
const DESSINS_HISTOIRES = ['ajoute', 'enleve', 'ecart', 'plus', 'paquets', 'partage', 'enleve-deux', 'ajoute-deux'];
type Calcul = (a: number, b: number, c: number) => number;
const HISTOIRES: Readonly<Record<string, readonly [dessin: string, calcul: Calcul]>> = {
  'billes-donne': ['ajoute', (a, b) => a + b], 'billes-enleve': ['enleve', (a, b) => a - b], 'bus-monte': ['ajoute', (a, b) => a + b], 'pommes-enleve': ['enleve', (a, b) => a - b],
  'images-ecart': ['ecart', (a, b) => a - b], 'perles-plus': ['plus', (a, b) => a + b], sacs: ['paquets', (a, b) => a * b], tables: ['paquets', (a, b) => a * b],
  boites: ['partage', (a, b) => a / b], places: ['partage', (a, b) => a / b], 'billes-deux': ['enleve-deux', (a, b, c) => a - b - c], 'fleurs-deux': ['ajoute-deux', (a, b, c) => a + b + c],
  achat: ['ajoute', (a, b) => a + b], rendu: ['enleve', (a, b) => a - b], 'achat-deux': ['enleve-deux', (a, b, c) => a - b - c],
};
/** Le plus court trajet de Gobi, cherché case par case : avance, tourne à gauche, tourne à droite. */
export function trajetJuste(e: Extract<ExerciceChemin, { type: 'guider' }>): number[] {
  const vus = new Set<string>(), file: { x: number; y: number; s: number; o: number[] }[] = [{ x: e.depart[0], y: e.depart[1], s: e.depart[2], o: [] }];
  for (let p = file.shift(); p !== undefined; p = file.shift()) {
    if (p.x === e.but[0] && p.y === e.but[1]) return [...p.o, 3];
    if (vus.has(`${String(p.x)},${String(p.y)},${String(p.s)}`)) continue;
    vus.add(`${String(p.x)},${String(p.y)},${String(p.s)}`);
    const x = p.x + (p.s === 0 ? 1 : p.s === 2 ? -1 : 0), y = p.y + (p.s === 1 ? 1 : p.s === 3 ? -1 : 0);
    if (e.murs[y]?.[x] === '.') file.push({ x, y, s: p.s, o: [...p.o, 0] });
    file.push({ x: p.x, y: p.y, s: (p.s + 3) % 4, o: [...p.o, 1] }, { x: p.x, y: p.y, s: (p.s + 1) % 4, o: [...p.o, 2] });
  }
  throw new Error('La maison ne s’atteint pas.');
}

/** L'oracle : les gestes d'un enfant qui sait. */
export function gestesJustes(e: ExerciceChemin): number[] {
  switch (e.type) {
    case 'pierres': return [e.signe === '+' ? e.a + e.b : e.a - e.b];
    case 'pierre-vide': return chiffres(e.trou === 1 ? e.b : e.signe === '+' ? e.a + e.b : e.a - e.b);
    case 'pose': return chiffres(e.a + e.b).reverse();
    case 'pont': return [e.reste];
    case 'porte': return chiffres(e.a + e.b);
    case 'payer': return rendu(e.prix, e.pieces);
    case 'rendre': return rendu(e.donne - e.prix, e.pieces);
    case 'balance': return rendu(e.cible, e.poids);
    case 'panier': {
      const paires = e.articles.flatMap(([, p], i) => e.articles.slice(i + 1).map(([, q], k) => ({ gestes: [i, i + 1 + k], prix: p + q })))
        .filter(({ prix }) => prix === e.budget);
      expect(paires.length, 'une paire doit faire la somme').toBeGreaterThan(0);
      return paires[0]!.gestes;
    }
    case 'lire-heure': return [e.instant];
    case 'regler': return [Math.floor(e.instant / 60) - (e.instant >= 780 ? 12 : 0), e.instant % 60 === 0 ? 12 : (e.instant % 60) / 5];
    case 'voyage': return [e.duree];
    case 'graines': return chiffres(e.centaines * 100 + e.dizaines * 10 + e.unites);
    case 'pancartes': return [(e.cible - e.debut) / e.pas];
    case 'recoltes': return e.valeurs.map(([, n]) => n / e.pas);
    case 'charrettes': return chiffres(e.charrettes * e.sacs);
    case 'partage': return [e.total / e.charrettes];
    case 'parts': return [0];
    case 'scie': return [e.debut + e.longueur];
    case 'clous': {
      const [p, coin, q] = e.poses;
      // L'angle du coin posé au milieu est droit : c'est lui qui rend le quatrième clou unique.
      expect((p[0] - coin[0]) * (q[0] - coin[0]) === (coin[1] - p[1]) * (q[1] - coin[1])).toBe(true);
      const x = p[0] + q[0] - coin[0], y = p[1] + q[1] - coin[1];
      expect([x, y]).toEqual([...e.cible]);
      expect(x >= 0 && x <= 6 && y >= 0 && y <= 4).toBe(true);
      return [y * 7 + x];
    }
    case 'formes': return e.figures.flatMap(([f], i) => ((FORMES_JUSTES[e.cible] as readonly string[]).includes(f) ? [i] : []));
    case 'equerre': return e.angles.flatMap(([, a], i) => (a === 90 ? [i] : []));
    case 'points': return [...e.points.slice(1), e.points[0]!].map(([x, y]) => 5 * y + x);
    case 'peindre': return [...[0, 1, 2, 3, 4, 5].slice(0, FACES[e.solide]), 20 + FACES[e.solide]];
    case 'portrait': {
      let restent = e.objets.map((o, i) => [o, i] as const);
      const gestes = e.indices.map((indice) => {
        const dehors = restent.filter(([o]) => !RESTENT[indice]!.includes(o));
        expect(dehors, `« ${indice} » enlève un seul objet : ${JSON.stringify(e)}`).toHaveLength(1);
        restent = restent.filter((o) => o !== dehors[0]);
        return dehors[0]![1];
      });
      expect(restent, 'un seul doit rester').toHaveLength(1);
      return gestes;
    }
    case 'miroir': return e.motif.flatMap((l, y) => [5, 6, 7].filter((x) => l[7 - x] !== '.').map((x) => 8 * y + x));
    case 'maison': {
      const [x, y] = [e.lieux[e.de]![0] % 3, Math.floor(e.lieux[e.de]![0] / 3)], [u, v] = [e.lieux[1]![0] % 3, Math.floor(e.lieux[1]![0] / 3)];
      const [a, b] = { gauche: [x - 1, y], droite: [x + 1, y], dessus: [x, y - 1], dessous: [x, y + 1], entre: [(x + u) / 2, (y + v) / 2] }[e.relation] as [number, number];
      expect([0, 1, 2].includes(a) && [0, 1, 2].includes(b), JSON.stringify(e)).toBe(true);
      return [3 * b + a];
    }
    case 'guider': return trajetJuste(e);
    case 'croiser': return [2 * e.ligne + e.colonne];
    case 'empiler': { let n = 0; for (const l of e.tours) for (const t of l) n += t; return chiffres(n); }
    case 'lire-barres': {
      const v = e.valeurs.map(([, n]) => n), rangs = [0, 1, 2].sort((i, j) => v[i]! - v[j]!);
      if (e.question === 'plus') return [rangs[2]!];
      if (e.question === 'moins') return [rangs[0]!];
      return chiffres(e.question === 'combien' ? v[e.de[0]]! : v[e.de[0]]! - v[e.de[1]]!);
    }
    case 'histoire': { const [dessin, calcul] = HISTOIRES[e.modele]!; return [20 + DESSINS_HISTOIRES.indexOf(dessin), ...chiffres(calcul(e.a, e.b, e.c ?? 0))]; }
    case 'casser': return [...(e.a % 10 >= e.b % 10 ? [] : [50]), ...chiffres(e.a - e.b).reverse()];
    case 'ranger': return [...e.nombres].sort((x, y) => x - y);
    case 'pairs': return e.nombres.flatMap((n, i) => (/[02468]$/u.test(String(n)) === (e.cible === 'pair') ? [i] : []));
    case 'lettres': return chiffres(e.nombre);
    case 'boites': { let n = 0; for (let reste = e.total; reste > 0; reste -= e.par) n += 1; return chiffres(n); }
    case 'comparer': return [[0, 1, 2].sort((i, j) => e.choix[j]![0] / e.choix[j]![1] - e.choix[i]![0] / e.choix[i]![1])[0]!];
    case 'metres': return chiffres(100 * e.metres + e.cm);
    case 'milieu': return [e.debut + e.longueur / 2];
    case 'perimetre': return chiffres(e.longueur + e.largeur + e.longueur + e.largeur);
  }
}

/**
 * T76 : la planche va jusqu'à 10. Une coupe est bonne si l'un des deux morceaux a la longueur du trou.
 * L'oracle les essaie toutes, sans formule.
 */
export function coupesJustes(e: Extract<ExerciceChemin, { type: 'scie' }>): number[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((coupe) => coupe > e.debut && (coupe - e.debut === e.longueur || 10 - coupe === e.longueur));
}

/** La bonne réponse est à l'écran, une seule fois, parmi des réponses distinctes. */
export function verifierReponse(e: ExerciceChemin): void {
  const [premier] = gestesJustes(e);
  if (e.type === 'pierres') {
    const propositions = pierresProposees(e);
    expect(new Set(propositions).size).toBe(3);
    expect(propositions).toContain(premier);
    expect(Math.min(...propositions)).toBeGreaterThanOrEqual(0);
  }
  if ('choix' in e && e.type !== 'parts' && e.type !== 'comparer') {
    expect(new Set(e.choix).size).toBe(e.choix.length);
    expect(e.choix).toContain(premier);
  }
  if (e.type === 'parts') {
    const [juste, ...autres] = e.choix.map(([p, t]) => p / t);
    expect(autres).not.toContain(juste);
    if (e.somme !== undefined) expect(e.somme[0] + e.somme[1]).toBe(e.choix[0]![0]);
    expect(Math.max(juste!, ...autres)).toBeLessThanOrEqual(1);
  }
  if (e.type === 'pancartes') { expect(premier! >= 0 && premier! <= 6).toBe(true); expect(e.vues).not.toContain(premier); }
  if (e.type === 'recoltes') for (const g of gestesJustes(e)) expect(Number.isInteger(g) && g >= 1 && g <= 6).toBe(true);
  if (e.type === 'scie') {
    expect(e.debut + e.longueur).toBeLessThan(10);
    const coupes = coupesJustes(e);
    expect(coupes).toContain(premier);
    // Deux bouts, donc deux coupes, sauf quand on coupe la planche au milieu.
    expect(coupes).toHaveLength(e.debut + 2 * e.longueur === 10 ? 1 : 2);
  }
}

/** Les exercices du 30 déc. 2026 : une seule bonne réponse, et des pièges qui en sont. */
export function verifierNouveau(e: ExerciceChemin): void {
  const dit = JSON.stringify(e), gestes = gestesJustes(e);
  expect(gestes.length, dit).toBeGreaterThan(0);
  for (const g of gestes) expect(Number.isInteger(g) && g >= 0, dit).toBe(true);
  switch (e.type) {
    case 'formes':
      expect(e.figures, dit).toHaveLength(12);
      expect(gestes.length, dit).toBeGreaterThanOrEqual(4);
      expect(gestes.length, dit).toBeLessThanOrEqual(8);
      // « Touche tous les rectangles » avec un carré à l'écran serait un piège faux : un carré en est un.
      if (e.cible === 'rectangle') expect(e.figures.map(([f]) => f), dit).not.toContain('carre');
      return;
    case 'equerre':
      expect(gestes, dit).toHaveLength(1);
      for (const [, a] of e.angles) expect(a === 90 || Math.abs(a - 90) >= 14, dit).toBe(true);
      return;
    case 'points': expect(new Set(gestes).size, dit).toBe(e.points.length); for (const g of gestes) expect(g, dit).toBeLessThan(25); return;
    case 'miroir': expect(gestes.length, dit).toBeGreaterThanOrEqual(5); expect(gestes.length, dit).toBeLessThanOrEqual(12); return;
    case 'maison': expect(e.lieux.map(([p]) => p), dit).not.toContain(gestes[0]); expect(new Set(e.lieux.map(([p]) => p)).size, dit).toBe(e.lieux.length); return;
    case 'guider': expect(gestes.length - 1, dit).toBeLessThanOrEqual(16); expect(e.murs.map((l) => l.length), dit).toEqual([6, 6, 6, 6, 6]); expect(e.murs[e.depart[1]]![e.depart[0]], dit).toBe('.'); return;
    case 'empiler':
      // Aucune tour ne cache le sommet d'une autre : elles descendent vers l'enfant.
      e.tours.forEach((l, y) => { l.forEach((n, x) => { expect(n, dit).toBeLessThanOrEqual(Math.min(e.tours[y - 1]?.[x] ?? 3, l[x - 1] ?? 3)); }); });
      return;
    case 'lire-barres':
      expect(new Set(e.valeurs.map(([, n]) => n)).size, dit).toBe(3);
      for (const [, n] of e.valeurs) expect(Number.isInteger(n / e.pas) && n / e.pas >= 1 && n / e.pas <= 6, dit).toBe(true);
      return;
    case 'casser': expect(e.a - e.b, dit).toBeGreaterThanOrEqual(10); expect(e.a, dit).toBeLessThan(100); return;
    case 'ranger': expect(new Set(e.nombres).size, dit).toBe(5); return;
    case 'pairs': expect(new Set(e.nombres).size, dit).toBe(8); expect(gestes.length, dit).toBeGreaterThanOrEqual(3); expect(gestes.length, dit).toBeLessThanOrEqual(5); return;
    case 'comparer': { const v = e.choix.map(([p, t]) => p / t).sort((a, b) => b - a); expect(v[0]! - v[1]!, dit).toBeGreaterThan(0.05); expect(v[0], dit).toBeLessThan(1); return; }
    case 'boites': expect(e.total, dit).toBeLessThanOrEqual(40); return;
    case 'milieu': expect(e.longueur % 2, dit).toBe(0); expect(e.debut + e.longueur, dit).toBeLessThanOrEqual(10); return;
    default:
  }
}

/** Les grands nombres que l'enfant lit ou écrit, hors centimes et grammes : 1 000 au plus au CE1. */
export function grandsNombres(e: ExerciceChemin): readonly number[] {
  return e.type === 'graines' ? [e.centaines * 100 + e.dizaines * 10 + e.unites]
    : e.type === 'pancartes' ? [e.debut, e.cible] : e.type === 'pose' ? [e.a + e.b]
    : e.type === 'recoltes' || e.type === 'lire-barres' ? e.valeurs.map(([, n]) => n)
    : e.type === 'ranger' && e.unite === undefined ? e.nombres : e.type === 'pairs' ? e.nombres : e.type === 'lettres' ? [e.nombre] : [];
}
