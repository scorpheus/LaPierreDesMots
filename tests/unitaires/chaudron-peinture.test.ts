/** T91 — la peinture du chaudron : des cases trouvées dans le trait, un pinceau qui ne dépasse pas. */
import { describe, expect, it } from 'vitest';
import {
  PAPIER, caseAuPoint, encreAPois, encreArcEnCiel, passerLePinceau, peindreEnCouleurs, remplir, traitDeLImage, trouverLesCases,
} from '@client/chaudron/peinture';

const L = 120;
const H = 60;
/** Une feuille coupée en deux par un trait de 3 points, ouvert sur `ouverture` points au milieu. */
function feuille(ouverture: number): Uint8Array {
  const trait = new Uint8Array(L * H);
  for (let y = 0; y < H; y += 1) {
    if (Math.abs(y - H / 2) < ouverture / 2) continue;
    for (let x = 58; x < 61; x += 1) trait[y * L + x] = 1;
  }
  return trait;
}
const rouge = (): number => 1;

describe('les cases du dessin', () => {
  it('deux côtés d’un trait fermé sont deux cases, et le trait appartient à l’une d’elles', () => {
    const cases = trouverLesCases(feuille(0), L, H);
    expect(cases.nombre).toBe(2);
    expect(caseAuPoint(cases, 10, 30)).not.toBe(caseAuPoint(cases, 110, 30));
    expect([...cases.numeros].every((numero) => numero > 0)).toBe(true);
  });

  it('une petite ouverture du trait ne réunit pas les deux côtés, une grande si', () => {
    const petite = trouverLesCases(feuille(8), L, H);
    expect(caseAuPoint(petite, 10, 30)).not.toBe(caseAuPoint(petite, 110, 30));
    const grande = trouverLesCases(feuille(40), L, H);
    expect(caseAuPoint(grande, 10, 30)).toBe(caseAuPoint(grande, 110, 30));
  });

  it('une case trop petite pour un doigt rejoint sa petite voisine, pas le grand fond', () => {
    // Un carré de 40, une « jambe » de 12 collée dessous, le reste est le fond.
    const [l, h] = [200, 200];
    const trait = new Uint8Array(l * h);
    const cadre = (x: number, y: number, cote: number, haut: number): void => {
      for (let i = 0; i <= cote; i += 1) { trait[y * l + x + i] = 1; trait[(y + haut) * l + x + i] = 1; }
      for (let i = 0; i <= haut; i += 1) { trait[(y + i) * l + x] = 1; trait[(y + i) * l + x + cote] = 1; }
    };
    cadre(60, 60, 40, 40);
    cadre(60, 100, 40, 12);
    const toutes = trouverLesCases(trait, l, h);
    expect(toutes.nombre).toBe(3);
    const reunies = trouverLesCases(trait, l, h, 900);
    expect(reunies.nombre).toBe(2);
    expect(caseAuPoint(reunies, 80, 106)).toBe(caseAuPoint(reunies, 80, 80));
    expect(caseAuPoint(reunies, 80, 106)).not.toBe(caseAuPoint(reunies, 10, 10));
    expect(Math.min(...reunies.numeros), 'aucun point sans case').toBe(1);
  });

  it('une feuille blanche est une seule case, et hors de la feuille il n’y en a pas', () => {
    const cases = trouverLesCases(new Uint8Array(L * H), L, H);
    expect(cases.nombre).toBe(1);
    expect(caseAuPoint(cases, -1, 5)).toBe(0);
    expect(caseAuPoint(cases, L, 5)).toBe(0);
  });

  it('le trait se lit à la clarté des points', () => {
    expect([...traitDeLImage(new Uint8ClampedArray([27, 36, 64, 255, 255, 255, 255, 255]))]).toEqual([1, 0]);
  });
});

describe('peindre', () => {
  const cases = trouverLesCases(feuille(0), L, H);

  it('remplir couvre toute la case, et elle seule', () => {
    const peinture = new Uint8Array(L * H);
    const gauche = caseAuPoint(cases, 10, 30);
    expect(remplir(peinture, cases, gauche, rouge)).toBe(true);
    cases.numeros.forEach((numero, i) => { expect(peinture[i]).toBe(numero === gauche ? 1 : PAPIER); });
    expect(remplir(peinture, cases, gauche, rouge)).toBe(false);
  });

  it('le pinceau suit le doigt sans trou, et ne dépasse pas de sa case', () => {
    const peinture = new Uint8Array(L * H);
    passerLePinceau(peinture, cases, caseAuPoint(cases, 10, 30), [10, 30], [110, 30], 6, rouge);
    expect(peinture[30 * L + 30]).toBe(1);
    expect(peinture[30 * L + 50]).toBe(1);
    expect(peinture[30 * L + 100]).toBe(PAPIER);
  });

  it('la gomme passe partout', () => {
    const peinture = new Uint8Array(L * H).fill(1);
    passerLePinceau(peinture, cases, 0, [10, 30], [110, 30], 6, () => PAPIER);
    expect(peinture[30 * L + 30]).toBe(PAPIER);
    expect(peinture[30 * L + 100]).toBe(PAPIER);
    expect(peinture[2]).toBe(1);
  });

  it('l’arc-en-ciel passe par toutes ses couleurs, les pois en posent deux', () => {
    const arc = encreArcEnCiel([1, 2, 3], 10);
    expect(new Set(Array.from({ length: 60 }, (_, x) => arc(x, 0)))).toEqual(new Set([1, 2, 3]));
    const pois = encreAPois(4, 9);
    expect(new Set(Array.from({ length: L * H }, (_, i) => pois(i % L, Math.floor(i / L))))).toEqual(new Set([4, 9]));
  });

  it('seule la zone demandée est redessinée', () => {
    const rgba = new Uint8ClampedArray(L * H * 4);
    peindreEnCouleurs(new Uint8Array(L * H).fill(1), L, { x: 2, y: 1, largeur: 1, hauteur: 1 }, [[255, 255, 255], [224, 49, 49]], rgba);
    expect([...rgba.slice((L + 2) * 4, (L + 3) * 4)]).toEqual([224, 49, 49, 255]);
    expect(rgba.reduce((somme, v) => somme + v, 0)).toBe(224 + 49 + 49 + 255);
  });
});
