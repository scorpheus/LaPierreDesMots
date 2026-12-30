import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reinitialiserProfil } from '@pierre/partage/base';
import { horlogeDeTest, monterApplication, type ApplicationDeTest } from '../../configuration/preparation.js';

/** Le journal des pierres finies (migration 016). Tout se recalcule depuis lui. */
describe('les chemins de la vallée', () => {
  let contexte: ApplicationDeTest;
  let profil: string;
  let autre: string;

  beforeEach(async () => {
    contexte = await monterApplication();
    const creer = async (prenom: string): Promise<string> =>
      (await contexte.application.inject({ method: 'POST', url: '/api/profils', payload: { prenom } })).json<{ id: string }>().id;
    profil = await creer('Alma');
    autre = await creer('Lila');
  });
  afterEach(async () => { await contexte.fermer(); });

  const lire = async (id: string) =>
    (await contexte.application.inject({ method: 'GET', url: `/api/mathematiques/chemins?profilId=${id}` })).json();
  const finir = async (cleGeste: string, plus: Record<string, unknown> = {}) => contexte.application.inject({
    method: 'POST', url: '/api/mathematiques/chemins',
    payload: { profilId: profil, generationMaths: 0, cleGeste, chemin: 'riviere', rang: 0, erreurs: 0, aideUtilisee: false, ...plus },
  });
  const compter = (): unknown => contexte.base.prepare('SELECT COUNT(*) AS n FROM pierres_chemins_maths').get();

  it('un profil neuf n’a fini aucune pierre', async () => {
    expect(await lire(profil)).toEqual({ ok: true, valeur: { generationMaths: 0, pierres: [] } });
  });

  it('inscrit une pierre finie et calcule ses étoiles, pour ce profil seulement', async () => {
    const reponse = await finir('a', { erreurs: 2 });
    expect(reponse.statusCode).toBe(200);
    expect(reponse.json()).toEqual({ ok: true, valeur: { generationMaths: 0, pierres: [{ chemin: 'riviere', rang: 0, etoiles: 2 }] } });
    expect(await lire(profil)).toEqual(reponse.json());
    expect(await lire(autre)).toMatchObject({ valeur: { pierres: [] } });
  });

  it('garde le meilleur résultat : rejouer moins bien ne reprend rien', async () => {
    await finir('a');
    await finir('b', { erreurs: 5, aideUtilisee: true });
    expect(await lire(profil)).toMatchObject({ valeur: { pierres: [{ chemin: 'riviere', rang: 0, etoiles: 3 }] } });
    expect(compter()).toEqual({ n: 2 });
  });

  it('la même clé n’inscrit qu’une fois, et ne peut pas désigner une autre pierre', async () => {
    await finir('a');
    expect((await finir('a')).statusCode).toBe(200);
    expect(compter()).toEqual({ n: 1 });
    expect((await finir('a', { chemin: 'marche' })).statusCode).toBe(409);
  });

  it('refuse une pierre encore fermée, puis l’accepte dans l’ordre', async () => {
    expect((await finir('a', { rang: 1 })).statusCode).toBe(400);
    expect(compter()).toEqual({ n: 0 });
    await finir('b');
    expect((await finir('c', { rang: 1 })).statusCode).toBe(200);
    expect((await finir('d', { chemin: 'marche', rang: 1 })).statusCode).toBe(400);
  });

  it('la suite d’un lieu s’ouvre quand ses six premières pierres sont finies ; les nouveaux lieux sont ouverts', async () => {
    expect((await finir('s', { chemin: 'riviere-suite' })).statusCode).toBe(400);
    for (let rang = 0; rang < 6; rang += 1) expect((await finir(`r${String(rang)}`, { rang })).statusCode).toBe(200);
    expect((await finir('s', { chemin: 'riviere-suite' })).statusCode).toBe(200);
    for (const chemin of ['formes', 'village', 'histoires']) expect((await finir(chemin, { chemin })).statusCode, chemin).toBe(200);
    expect((await finir('m', { chemin: 'marche-suite' })).statusCode).toBe(400);
  });

  it('refuse les demandes mal formées, le profil inconnu et une génération périmée', async () => {
    for (const plus of [{ chemin: 'lune' }, { rang: 6 }, { rang: -1 }, { erreurs: -1 }, { erreurs: 1.5 }, { aideUtilisee: 'oui' }, { cleGeste: '' }]) {
      expect((await finir('x', plus)).statusCode, JSON.stringify(plus)).toBe(400);
    }
    expect((await finir('x', { profilId: 'personne' })).statusCode).toBe(404);
    expect((await finir('x', { generationMaths: 4 })).statusCode).toBe(409);
    expect(compter()).toEqual({ n: 0 });
  });

  it('suit la remise à zéro des maths, et survit à celle de la lecture', async () => {
    await finir('a');
    await finir('b', { profilId: autre });
    await reinitialiserProfil(contexte.baseAsync, profil, 'lecture', horlogeDeTest());
    expect(await lire(profil)).toMatchObject({ valeur: { pierres: [{ rang: 0 }] } });
    await reinitialiserProfil(contexte.baseAsync, profil, 'maths', horlogeDeTest());
    expect(await lire(profil)).toEqual({ ok: true, valeur: { generationMaths: 1, pierres: [] } });
    expect(await lire(autre)).toMatchObject({ valeur: { pierres: [{ rang: 0 }] } });
  });
});
