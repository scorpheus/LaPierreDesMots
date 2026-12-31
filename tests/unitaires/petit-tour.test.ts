/** Le petit tour de Gobi (1er janv. 2027) : quels exercices, et dans quel ordre. */
import { describe, expect, it } from 'vitest';
import type { EtatRegion, ProgressionNoeud } from '@pierre/partage';
import type { ItemLeitner } from '@pierre/partage/pedagogie';
import { choisirLePetitTour, estLePetitTour } from '@client/monde/carte/petit-tour.js';

const region = (code: string, ouverte = true): EtatRegion => ({
  region: code, ordre: 1, ouverte, pourcentageColorie: 1, eclatObtenuLe: null, compagnon: null, noeuds: [1, 2, 3].map((n) => `${code}-0${String(n)}`),
}) as unknown as EtatRegion;
const PAYS = [region('clairiere'), region('galeries'), region('volcan')];
const fait = (noeud: string, etoiles: number, jour: string): ProgressionNoeud => ({ noeud, etoiles, nbTentatives: 1, dernierLe: `${jour}T10:00:00.000Z` }) as unknown as ProgressionNoeud;
const due = (item: string, boite: number): ItemLeitner => ({ item, boite, derniereRevueLe: '', echeanceLe: '', nbRevues: 1 }) as unknown as ItemLeitner;
const MAINTENANT = '2027-01-10T09:00:00.000Z';
const noms = (progression: readonly ProgressionNoeud[], dues: readonly ItemLeitner[] = [], pays = PAYS): readonly string[] =>
  choisirLePetitTour(pays, progression, dues, MAINTENANT).map(({ noeud }) => String(noeud));

describe('le petit tour de Gobi', () => {
  it('prend d’abord les exercices où il manque des étoiles, une étoile avant deux', () => {
    expect(noms([fait('clairiere-01', 3, '2026-01-01'), fait('clairiere-02', 2, '2026-12-01'), fait('galeries-01', 1, '2026-12-20'), fait('volcan-01', 3, '2026-02-01')]))
      .toEqual(['galeries-01', 'clairiere-02', 'volcan-01']);
  });
  it('puis l’exercice d’une question ratée, avant un exercice plus ancien ; une question réussie n’y suffit pas', () => {
    const tout = [fait('clairiere-01', 3, '2026-01-01'), fait('galeries-02', 3, '2026-12-01'), fait('volcan-01', 3, '2026-11-01'), fait('volcan-02', 3, '2026-01-02')];
    expect(noms(tout, [due('galeries-02/c1', 1), due('volcan-01/c1', 4)])).toEqual(['galeries-02', 'clairiere-01', 'volcan-02']);
  });
  it('puis les plus anciens, en changeant de lieu', () => {
    expect(noms([fait('clairiere-01', 3, '2026-01-01'), fait('clairiere-02', 3, '2026-01-02'), fait('galeries-01', 3, '2026-05-01'), fait('volcan-01', 3, '2026-06-01')]))
      .toEqual(['clairiere-01', 'galeries-01', 'volcan-01']);
  });
  it('un exercice joué aujourd’hui laisse passer les autres, et revient s’il n’y a plus qu’eux', () => {
    const tout = [fait('clairiere-01', 1, '2027-01-10'), fait('galeries-01', 3, '2026-12-01'), fait('galeries-02', 3, '2026-12-02'), fait('galeries-03', 3, '2026-12-03')];
    expect(noms(tout)).toEqual(['galeries-01', 'galeries-02', 'galeries-03']);
    expect(noms(tout.slice(0, 2))).toEqual(['galeries-01', 'clairiere-01']);
  });
  it('ne propose ni un exercice jamais réussi, ni un lieu fermé', () => {
    expect(noms([fait('clairiere-01', 0, '2026-01-01'), fait('volcan-01', 2, '2026-01-01')], [], [region('clairiere'), region('volcan', false)])).toEqual([]);
  });
  it('se reconnaît à ses rôles : une sortie ordinaire n’a jamais que des révisions', () => {
    const plan = (roles: readonly string[]) => ({ etapes: roles.map((role) => ({ role })) }) as never;
    expect(estLePetitTour(plan(['revision', 'revision', 'revision']))).toBe(true);
    expect(estLePetitTour(plan(['echauffement', 'revision', 'synthese']))).toBe(false);
    expect(estLePetitTour(null)).toBe(false);
  });
});
