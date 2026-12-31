/** Le livre au serveur : une fin trouvée le reste, le marque-page avance, et une remise à zéro vide les deux. */
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EtatLivre } from '@pierre/partage/livre';
import { reinitialiserProfil } from '@pierre/partage/base';
import { horlogeDeTest, monterApplication, type ApplicationDeTest } from '../configuration/preparation.js';

let contexte: ApplicationDeTest;
let app: FastifyInstance;
let profil: string;
beforeEach(async () => {
  contexte = await monterApplication();
  app = contexte.application;
  profil = (await app.inject({ method: 'POST', url: '/api/profils', payload: { prenom: 'Alma' } })).json<{ id: string }>().id;
});
afterEach(async () => { await contexte.fermer(); });
const lire = async (): Promise<EtatLivre> => (await app.inject({ method: 'GET', url: `/api/livre?profilId=${profil}` })).json();
const garder = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/api/livre', payload: { profilId: profil, histoire: 'marais-nuit', pas: [], fin: null, ...payload } });

describe('/api/livre', () => {
  it('le marque-page avance, puis laisse la place à la fin trouvée', async () => {
    expect(await lire()).toEqual({ fins: {}, marquePages: {} });
    expect((await garder({ pas: ['0', '1-lampe'] })).json()).toEqual({ fins: {}, marquePages: { 'marais-nuit': ['0', '1-lampe'] } });
    await garder({ pas: ['0', '1-lampe', 'e'] });
    const fini = (await garder({ pas: ['0', '1-lampe', 'e', '0'], fin: 'mer' })).json<EtatLivre>();
    expect(fini).toEqual({ fins: { 'marais-nuit': ['mer'] }, marquePages: {} });
    await garder({ pas: ['1'], fin: 'mer' });
    await garder({ pas: ['1'], fin: 'phare' });
    await garder({ histoire: 'cite-loup', pas: ['1'] });
    expect(await lire()).toEqual({ fins: { 'marais-nuit': ['mer', 'phare'] }, marquePages: { 'cite-loup': ['1'] } });
  });
  it('refuse les pages mal décrites et le profil inconnu', async () => {
    for (const plus of [{ histoire: '' }, { histoire: 3 }, { pas: 'e' }, { pas: ['x'] }, { pas: ['1 2'] }, { pas: Array.from({ length: 401 }, () => '0') }, { fin: '' }, { fin: 4 }, { profilId: 3 }]) {
      expect((await garder(plus)).statusCode, JSON.stringify(plus).slice(0, 60)).toBe(400);
    }
    expect((await garder({ profilId: 'personne' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/api/livre' })).statusCode).toBe(400);
    expect(await lire()).toEqual({ fins: {}, marquePages: {} });
  });
  it('se vide avec la lecture, jamais avec les maths', async () => {
    await garder({ pas: ['1'], fin: 'mer' });
    await garder({ pas: ['1'] });
    const avant = await lire();
    await reinitialiserProfil(contexte.baseAsync, profil, 'maths', horlogeDeTest());
    expect(await lire()).toEqual(avant);
    await reinitialiserProfil(contexte.baseAsync, profil, 'lecture', horlogeDeTest());
    expect(await lire()).toEqual({ fins: {}, marquePages: {} });
  });
});
