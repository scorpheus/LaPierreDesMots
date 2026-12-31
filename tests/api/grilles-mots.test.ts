/** Les mots croisés au serveur : une étoile gagnée reste, une grille commencée se retrouve, et la remise à zéro vide tout. */
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EtatGrilles } from '@pierre/partage/mots-croises';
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
const lire = async (): Promise<EtatGrilles> => (await app.inject({ method: 'GET', url: `/api/grilles-mots?profilId=${profil}` })).json();
const garder = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/api/grilles-mots', payload: { profilId: profil, grille: 'petite-01', trouves: [], erreurs: 0, aideUtilisee: false, finie: false, ...payload } });

describe('/api/grilles-mots', () => {
  it('garde la partie en cours, puis les étoiles, et la meilleure note reste', async () => {
    expect(await lire()).toEqual({ finies: [], enCours: {} });
    await garder({ trouves: ['vélo', 'lune'], erreurs: 1 });
    expect(await lire()).toEqual({ finies: [], enCours: { 'petite-01': { trouves: ['vélo', 'lune'], erreurs: 1, aideUtilisee: false } } });
    expect((await garder({ trouves: ['vélo'], finie: true })).json()).toEqual({ finies: [{ grille: 'petite-01', etoiles: 3 }], enCours: {} });
    await garder({ grille: 'anglais-foret', trouves: ['fox'], erreurs: 2, aideUtilisee: true, finie: true });
    await garder({ aideUtilisee: true });
    expect(await lire()).toEqual({ finies: [{ grille: 'petite-01', etoiles: 3 }, { grille: 'anglais-foret', etoiles: 1 }], enCours: { 'petite-01': { trouves: [], erreurs: 0, aideUtilisee: true } } });
    // Rejouée moins bien : sa note reste, et elle devient la plus récente.
    await garder({ aideUtilisee: true, finie: true });
    expect(await lire()).toEqual({ finies: [{ grille: 'anglais-foret', etoiles: 1 }, { grille: 'petite-01', etoiles: 3 }], enCours: {} });
  });
  it('refuse les grilles mal décrites et le profil inconnu', async () => {
    for (const plus of [{ grille: '' }, { grille: 3 }, { trouves: 'lune' }, { trouves: ['deux mots'] }, { trouves: Array.from({ length: 21 }, () => 'a') }, { erreurs: -1 }, { erreurs: 1.5 }, { aideUtilisee: 1 }, { finie: 'oui' }, { profilId: 3 }]) {
      expect((await garder(plus)).statusCode, JSON.stringify(plus).slice(0, 60)).toBe(400);
    }
    expect((await garder({ profilId: 'personne' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/api/grilles-mots' })).statusCode).toBe(400);
    expect(await lire()).toEqual({ finies: [], enCours: {} });
  });
  it('se vide avec la lecture, jamais avec les maths', async () => {
    await garder({ finie: true });
    const avant = await lire();
    await reinitialiserProfil(contexte.baseAsync, profil, 'maths', horlogeDeTest());
    expect(await lire()).toEqual(avant);
    await reinitialiserProfil(contexte.baseAsync, profil, 'lecture', horlogeDeTest());
    expect(await lire()).toEqual({ finies: [], enCours: {} });
  });
});
