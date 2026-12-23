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
    case 'regler': return [Math.floor(e.instant / 60), e.instant % 60 === 0 ? 12 : (e.instant % 60) / 5];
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
  if ('choix' in e && e.type !== 'parts') {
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

/** Les grands nombres que l'enfant lit ou écrit, hors centimes et grammes : 1 000 au plus au CE1. */
export function grandsNombres(e: ExerciceChemin): readonly number[] {
  return e.type === 'graines' ? [e.centaines * 100 + e.dizaines * 10 + e.unites]
    : e.type === 'pancartes' ? [e.debut, e.cible] : e.type === 'pose' ? [e.a + e.b]
    : e.type === 'recoltes' ? e.valeurs.map(([, n]) => n) : [];
}
