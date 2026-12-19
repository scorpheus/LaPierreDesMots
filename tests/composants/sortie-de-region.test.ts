/** T45 (19 déc. 2026) — tant qu'il reste un exercice neuf dans la région, la sortie y reste. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ composer: vi.fn(), paquet: vi.fn() }));
vi.mock('@client/api/client', () => ({ composerSortie: api.composer, lirePaquetNoeud: api.paquet }));

import { composerDansLaRegion } from '@client/monde/sortie-de-region';

const plan = (region: string, ...noeuds: string[]) => ({
  profil: 'p', region, compagnon: 'roc', composeeLe: 't',
  etapes: noeuds.map((noeud, i) => ({ rang: i + 1, role: 'synthese', noeud, habillage: 'h', competences: [], revisions: [] })),
});
const composer = async (...reste: string[]): Promise<{ compagnon: unknown; region: unknown; noeuds: string[] }> => {
  const p = await composerDansLaRegion('p' as never, 'marais-jumeau' as never, 'roc' as never, reste as never, 't' as never);
  return { compagnon: p.compagnon, region: p.region, noeuds: p.etapes.map((e) => String(e.noeud)) };
};

beforeEach(() => {
  api.composer.mockReset();
  api.paquet.mockReset();
  api.paquet.mockImplementation((id: string) => Promise.resolve({ noeud: { id }, habillage: { id: 'h' }, exercice: { competences: [] } }));
});

describe('la sortie reste dans la région choisie', () => {
  it('garde le plan du sélecteur quand il ne porte que des exercices neufs de la région', async () => {
    api.composer.mockResolvedValue(plan('marais-jumeau', 'marais-jumeau-03', 'marais-jumeau-01'));
    expect((await composer('marais-jumeau-01', 'marais-jumeau-03')).noeuds).toEqual(['marais-jumeau-03', 'marais-jumeau-01']);
  });

  it.each([
    ['un entraînement dans une autre région', plan('clairiere', 'clairiere-01', 'clairiere-02')],
    ['un exercice déjà fait pour compléter', plan('marais-jumeau', 'marais-jumeau-01', 'marais-jumeau-16')],
  ])('écarte %s et joue ce qui reste, avec le même compagnon', async (_, propose) => {
    api.composer.mockResolvedValue(propose);
    expect(await composer('marais-jumeau-16')).toEqual({ compagnon: 'roc', region: 'marais-jumeau', noeuds: ['marais-jumeau-16'] });
  });

  it('un refus du sélecteur ne bloque pas les derniers exercices', async () => {
    api.composer.mockRejectedValue(new Error('409'));
    expect((await composer('marais-jumeau-15', 'marais-jumeau-16')).noeuds).toEqual(['marais-jumeau-15', 'marais-jumeau-16']);
  });
});
