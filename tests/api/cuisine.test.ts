/** La cuisine au serveur : elle prend au vrai jardin, et ne donne que ce qui est prêt. */
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EtatCuisine } from '@pierre/partage/cuisine';
import type { EtatJardin } from '@pierre/partage/jardin';
import { reinitialiserProfil } from '@pierre/partage/base';
import { INSTANT_DE_REFERENCE, horlogeDeTest, monterApplication, type ApplicationDeTest } from '../configuration/preparation.js';

let contexte: ApplicationDeTest;
let app: FastifyInstance;
let profil: string;
beforeEach(async () => {
  contexte = await monterApplication();
  app = contexte.application;
  profil = (await app.inject({ method: 'POST', url: '/api/profils', payload: { prenom: 'Alma' } })).json<{ id: string }>().id;
});
afterEach(async () => { await contexte.fermer(); });

/** Récolte des radis en écrivant le journal du jardin, une parcelle par radis. */
function recolter(nombre: number): void {
  const inserer = contexte.base.prepare(`INSERT INTO gestes_jardin (profil_id, cle_geste, rang, parcelle, geste, espece, fait_le) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  let rang = 0;
  for (let parcelle = 0; parcelle < nombre; parcelle += 1) {
    const gestes = [['becher', '07:00'], ['planter', '07:00'], ['arroser', '07:00'], ['arroser', '07:10'], ['arroser', '07:20'], ['recolter', '07:30']] as const;
    for (const [geste, heure] of gestes) {
      inserer.run(profil, `j${String(rang)}`, rang, parcelle, geste, geste === 'planter' ? 'radis' : null, INSTANT_DE_REFERENCE.replace('08:00', heure));
      rang += 1;
    }
  }
}
const lire = async (): Promise<EtatCuisine> => (await app.inject({ method: 'GET', url: `/api/cuisine?profilId=${profil}` })).json();
const poser = (payload: Record<string, unknown>) => app.inject({ method: 'POST', url: '/api/cuisine', payload: { profilId: profil, ...payload } });
const compter = (): number => Number((contexte.base.prepare('SELECT COUNT(*) AS n FROM gestes_cuisine').get() as { n: number }).n);

describe('/api/cuisine', () => {
  it('un profil neuf n’a rien à cuisiner, et rien ne s’inscrit', async () => {
    expect(await lire()).toEqual({ panier: {}, etagere: {}, connues: [], preferesTrouves: [], pouvoirs: [] });
    const reponse = await poser({ cleGeste: 'a', geste: 'cuisiner', premier: 'radis', second: 'radis' });
    expect(reponse.statusCode).toBe(200);
    expect(reponse.json()).toEqual(await lire());
    expect(compter()).toBe(0);
  });

  it('prend deux récoltes au jardin, puis donne le plat, une seule fois par clé', async () => {
    recolter(3);
    const plat = { cleGeste: 'a', geste: 'cuisiner', premier: 'radis', second: 'radis' };
    expect((await poser(plat)).json()).toMatchObject({ panier: { radis: 1 }, etagere: { 'radis-radis': 1 }, connues: ['radis-radis'] });
    expect((await poser(plat)).json()).toEqual(await lire());
    const jardin = (await app.inject({ method: 'GET', url: `/api/jardin?profilId=${profil}` })).json<EtatJardin>();
    expect(jardin).toMatchObject({ recoltes: { radis: 3 }, panier: { radis: 1 } });
    expect((await poser({ cleGeste: 'b', geste: 'donner', recette: 'radis-radis', convive: 'roc' })).json())
      .toMatchObject({ etagere: {}, preferesTrouves: ['roc'], pouvoirs: [] });
    expect((await poser({ cleGeste: 'c', geste: 'donner', recette: 'radis-radis', convive: 'roc' })).statusCode).toBe(200);
    expect(compter()).toBe(2);
    expect((await poser({ cleGeste: 'b', geste: 'donner', recette: 'radis-radis', convive: 'gobi' })).statusCode).toBe(409);
  });

  it('refuse les demandes mal formées et le profil inconnu', async () => {
    const bon = { cleGeste: 'x', geste: 'cuisiner', premier: 'radis', second: 'radis' };
    for (const plus of [{ geste: 'danser' }, { premier: 'rutabaga' }, { second: null }, { cleGeste: ' ' }, { profilId: 3 },
      { geste: 'donner' }, { geste: 'donner', recette: 'radis-radis', convive: 'loup' }, { geste: 'donner', recette: 'rien', convive: 'gobi' }]) {
      expect((await poser({ ...bon, ...plus })).statusCode, JSON.stringify(plus)).toBe(400);
    }
    expect((await poser({ ...bon, profilId: 'personne' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/api/cuisine' })).statusCode).toBe(400);
    expect(compter()).toBe(0);
  });

  it('une remise à zéro de la progression vide la cuisine avec le jardin', async () => {
    recolter(2);
    await poser({ cleGeste: 'a', geste: 'cuisiner', premier: 'radis', second: 'radis' });
    await reinitialiserProfil(contexte.baseAsync, profil, 'progression', horlogeDeTest());
    expect(await lire()).toEqual({ panier: {}, etagere: {}, connues: [], preferesTrouves: [], pouvoirs: [] });
  });
});
