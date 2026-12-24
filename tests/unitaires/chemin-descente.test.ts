/**
 * Les sauts sur téléphone — T88. Sur un petit écran on descend, une rangée de mots par saut
 * (`client/src/moteurs/chemin/lieux.ts`). Tout se compte en pixels : rien ne doit se chevaucher ni sortir.
 */
import { describe, expect, it } from 'vitest';
import { descente, largeurDuMot } from '@client/moteurs/chemin/lieux';

const REGLAGES = { corpsPx: 27, interlettrageEm: 0.06 };
const SAUTEURS = [98, 136];
const MOTS = [['agneau', 'bille', 'pile'], ['signe', 'quille', 'colle'], ['ligne', 'salle', 'famille']];

for (const largeur of [320, 360, 440]) {
  for (const sauteur of SAUTEURS) {
    describe(`descente — lieu de ${String(largeur)} px, sauteur de ${String(sauteur)} px`, () => {
      const d = descente(MOTS.map((mots) => mots.map((mot) => largeurDuMot(mot, REGLAGES))), largeur, sauteur);
      const boites = d.sauts.map((mots) => mots.map(({ point: [x, y], largeur: l }) => {
        const [cx, cy] = [(x * largeur) / 100, (y * d.hauteur) / 100];
        return { gauche: cx - l / 2, droite: cx + l / 2, haut: cy - 32, bas: cy + 32 };
      }));

      it('garde chaque mot dans le lieu, sans en recouvrir un autre', () => {
        const toutes = boites.flat();
        expect(toutes).toHaveLength(9);
        for (const [rang, a] of toutes.entries()) {
          expect(a.gauche).toBeGreaterThanOrEqual(0);
          expect(a.droite).toBeLessThanOrEqual(largeur);
          expect(a.bas).toBeLessThanOrEqual(d.hauteur);
          for (const b of toutes.slice(rang + 1)) {
            const recouvre = Math.min(a.droite, b.droite) > Math.max(a.gauche, b.gauche)
              && Math.min(a.bas, b.bas) > Math.max(a.haut, b.haut);
            expect(recouvre).toBe(false);
          }
        }
      });

      it('fait descendre : chaque saut est plus bas que le précédent, la maison en dernier', () => {
        const hauts = boites.map((mots) => Math.min(...mots.map((b) => b.haut)));
        expect([...hauts].sort((a, b) => a - b)).toEqual(hauts);
        expect(d.depart[1]).toBeLessThan(d.sauts[0]![0]!.point[1]);
        expect(d.maison[1]).toBeGreaterThan(d.sauts.at(-1)![0]!.point[1]);
      });

      it('laisse le sauteur entier dans le lieu, au départ, à côté des mots et à la maison', () => {
        for (const [x] of [d.depart, d.maison, ...d.aCote.flat()]) {
          expect((x * largeur) / 100 - sauteur / 2).toBeGreaterThanOrEqual(0);
          expect((x * largeur) / 100 + sauteur / 2).toBeLessThanOrEqual(largeur);
        }
      });
    });
  }
}

describe('largeurDuMot', () => {
  it('ne descend jamais sous la cible du doigt, et grandit avec le corps de lecture', () => {
    expect(largeurDuMot('il', REGLAGES)).toBe(64);
    expect(largeurDuMot('famille', { ...REGLAGES, corpsPx: 32 })).toBeGreaterThan(largeurDuMot('famille', REGLAGES));
  });
});
