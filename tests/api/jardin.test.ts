import type { FastifyInstance } from 'fastify';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { creerAlea, creerHorlogeFigee, horloge, type Horloge } from '@pierre/partage';
import { appliquerMigrations, creerApiJardin, lireProfil, reinitialiserProfil, type Base } from '@pierre/partage/base';
import { DepotContenuMemoire } from '@pierre/partage/factices';
import type { CodeEspece, CodeGesteJardin, EtatJardin, PortApiJardin } from '@pierre/partage/jardin';
import { construireApplication } from '@serveur/application';
import { ouvrirBase } from '@serveur/base/connexion';
import { listerMigrations } from '@serveur/base/migrations';
import { creerBaseNodeSqlite } from '@serveur/base/adaptateur-node-sqlite';
import { DOSSIER_MIGRATIONS, INSTANT_DE_REFERENCE, horlogeDeTest, monterApplication, type ApplicationDeTest } from '../configuration/preparation.js';

/** La base de la tablette, sans plugin : le vrai port local, sur SQLite en mémoire. */
const tablette = vi.hoisted((): { base: unknown } => ({ base: null }));
vi.mock('@client/base/adaptateur-capacitor-sqlite', () => ({
  ouvrirBaseCapacitor: async () => null,
  creerBaseCapacitorSqlite: () => tablette.base,
}));
// Le contenu embarqué du jeu met dix secondes à charger, et le jardin n'en lit rien.
vi.mock('@client/base/depot-contenu-autonome', () => ({ chargerContenu: async () => ({}), creerDepotContenuAutonome: () => ({}), urlAssetAutonome: () => null }));
vi.mock('@client/base/catalogue-galerie-autonome', () => ({ construireCatalogueExercicesAutonome: () => null }));

const COLONNES_TENTATIVE = `(id, cle_idempotence, profil_id, noeud_id, exercice_id, moteur, habillage, graine,
  demarre_le, termine_le, duree_ms, reussi, nb_erreurs, aide_utilisee, etoiles, detail_json)`;
async function tentative(base: Base, profil: string, cle: string, reussi: 0 | 1 = 1): Promise<void> {
  await base.lancer(`INSERT INTO tentatives ${COLONNES_TENTATIVE}
    VALUES (?, ?, ?, 'clairiere-01', 'e', 'attrape', 'h', 1, ?, ?, 100, ?, 0, 'aucune', 3, '{}')`,
  [cle, cle, profil, INSTANT_DE_REFERENCE, INSTANT_DE_REFERENCE, reussi]);
}
async function pierre(base: Base, profil: string, cle: string): Promise<void> {
  await base.lancer(`INSERT INTO pierres_chemins_maths
    (profil_id, generation_maths, cle_geste, chemin, rang, erreurs, aide_utilisee, etoiles, termine_le)
    VALUES (?, 0, ?, 'riviere', 0, 0, 0, 3, ?)`, [profil, cle, INSTANT_DE_REFERENCE]);
}

describe('/api/jardin', () => {
  let contexte: ApplicationDeTest;
  let app: FastifyInstance;
  let profil: string;
  let autre: string;
  beforeEach(async () => {
    contexte = await monterApplication();
    app = contexte.application;
    const creer = async (prenom: string): Promise<string> =>
      (await app.inject({ method: 'POST', url: '/api/profils', payload: { prenom } })).json<{ id: string }>().id;
    profil = await creer('Alma');
    autre = await creer('Lila');
  });
  afterEach(async () => { await contexte.fermer(); });

  const lire = async (id: string): Promise<EtatJardin> => (await app.inject({ method: 'GET', url: `/api/jardin?profilId=${id}` })).json();
  const poser = (cleGeste: string, geste: CodeGesteJardin, espece: CodeEspece | null = null, plus: Record<string, unknown> = {}) =>
    app.inject({ method: 'POST', url: '/api/jardin', payload: { profilId: profil, cleGeste, parcelle: 0, geste, espece, ...plus } });
  const compter = (): number => Number((contexte.base.prepare('SELECT COUNT(*) AS n FROM gestes_jardin').get() as { n: number }).n);

  it('un profil neuf a six parcelles d’herbe et trois graines', async () => {
    const etat = await lire(profil);
    expect(etat.parcelles.map((p) => p.terre)).toEqual(Array(6).fill('herbe'));
    expect(etat).toMatchObject({ graines: 3, recoltes: {} });
  });

  it('bêche, plante et arrose, pour ce profil seulement', async () => {
    await poser('a', 'becher');
    await poser('b', 'planter', 'radis');
    const reponse = await poser('c', 'arroser');
    expect(reponse.statusCode).toBe(200);
    expect(reponse.json<EtatJardin>()).toMatchObject({ graines: 2, parcelles: [{ terre: 'plantee', espece: 'radis', soif: false, prochainStadeLe: '2026-09-01T08:05:00.000Z' }, {}, {}, {}, {}, {}] });
    expect(await lire(profil)).toEqual(reponse.json());
    expect((await lire(autre)).parcelles[0]!.terre).toBe('herbe');
  });

  it('la même clé n’inscrit qu’une fois, et ne peut pas désigner un autre geste', async () => {
    await poser('a', 'becher');
    const premier = await poser('b', 'planter', 'radis');
    const second = await poser('b', 'planter', 'radis');
    expect(second.statusCode).toBe(200);
    expect(second.json()).toEqual(premier.json());
    expect(compter()).toBe(2);
    expect((await poser('b', 'planter', 'tulipe')).statusCode).toBe(409);
    expect((await poser('b', 'planter', 'radis', { parcelle: 1 })).statusCode).toBe(409);
    expect(compter()).toBe(2);
  });

  it('deux envois en même temps de la même clé n’inscrivent qu’une ligne', async () => {
    const reponses = await Promise.all([poser('a', 'becher'), poser('a', 'becher'), poser('z', 'becher')]);
    expect(reponses.map((r) => r.statusCode)).toEqual([200, 200, 200]);
    expect(compter()).toBe(1);
  });

  it('un geste impossible rend l’état courant et n’inscrit rien', async () => {
    for (const reponse of [await poser('a', 'arroser'), await poser('b', 'planter', 'radis'), await poser('c', 'recolter')]) {
      expect(reponse.statusCode).toBe(200);
      expect(reponse.json()).toEqual(await lire(profil));
    }
    await poser('d', 'becher');
    await poser('e', 'planter', 'citrouille');
    expect(compter()).toBe(1);
  });

  it('gagne une graine par exercice de français réussi et par pierre de maths, reprises comprises', async () => {
    await tentative(contexte.baseAsync, profil, 't1');
    await tentative(contexte.baseAsync, profil, 't2');
    await tentative(contexte.baseAsync, profil, 't3', 0);
    await pierre(contexte.baseAsync, profil, 'p1');
    await pierre(contexte.baseAsync, profil, 'p2');
    await tentative(contexte.baseAsync, autre, 't4');
    expect((await lire(profil)).graines).toBe(7);
    expect((await lire(autre)).graines).toBe(4);
  });

  it('sans graine, ne plante plus : une graine gagnée ensuite ne fait pas pousser le refus d’avant', async () => {
    for (const parcelle of [0, 1, 2, 3]) {
      await poser(`b${String(parcelle)}`, 'becher', null, { parcelle });
      await poser(`p${String(parcelle)}`, 'planter', 'radis', { parcelle });
    }
    expect(await lire(profil)).toMatchObject({ graines: 0, parcelles: [{}, {}, { terre: 'plantee' }, { terre: 'bechee' }, {}, {}] });
    await tentative(contexte.baseAsync, profil, 't1');
    expect(await lire(profil)).toMatchObject({ graines: 1, parcelles: [{}, {}, {}, { terre: 'bechee' }, {}, {}] });
    expect((await poser('p3', 'planter', 'radis', { parcelle: 3 })).json<EtatJardin>()).toMatchObject({ graines: 0, parcelles: [{}, {}, {}, { terre: 'plantee' }, {}, {}] });
  });

  it('refuse les demandes mal formées et le profil inconnu', async () => {
    const malformees: Record<string, unknown>[] = [{ parcelle: 6 }, { parcelle: -1 }, { parcelle: 0.5 }, { parcelle: '0' }, { geste: 'danser' },
      { espece: 'radis' }, { geste: 'planter' }, { geste: 'planter', espece: 'rutabaga' }, { cleGeste: '' }, { cleGeste: ' ' }, { profilId: 3 }];
    for (const plus of malformees) {
      expect((await poser('x', 'becher', null, plus)).statusCode, JSON.stringify(plus)).toBe(400);
    }
    expect((await app.inject({ method: 'POST', url: '/api/jardin', payload: [] })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/api/jardin' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/api/jardin?profilId=a&profilId=b' })).statusCode).toBe(400);
    expect((await poser('x', 'becher', null, { profilId: 'personne' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/api/jardin?profilId=personne' })).statusCode).toBe(404);
    expect(compter()).toBe(0);
  });

  it('une remise à zéro d’un domaine reprend ses graines sans toucher aux plantes, « progression » vide le jardin', async () => {
    const base = contexte.baseAsync;
    await tentative(base, profil, 't1');
    await tentative(base, profil, 't2');
    await pierre(base, profil, 'p1');
    for (const parcelle of [0, 1, 2, 3, 4]) {
      await poser(`b${String(parcelle)}`, 'becher', null, { parcelle });
      await poser(`p${String(parcelle)}`, 'planter', 'radis', { parcelle });
    }
    const plantees = async (): Promise<number> => (await lire(profil)).parcelles.filter((p) => p.terre === 'plantee').length;
    expect((await lire(profil)).graines).toBe(1);
    await reinitialiserProfil(base, profil, 'maths', horlogeDeTest());
    expect((await lire(profil)).graines).toBe(0);
    await reinitialiserProfil(base, profil, 'lecture', horlogeDeTest());
    expect((await lire(profil)).graines).toBe(0);
    expect(await plantees()).toBe(5);
    await reinitialiserProfil(base, profil, 'progression', horlogeDeTest());
    expect(await lire(profil)).toEqual(await lire(autre));
  });

  it('le retrait du profil emporte ses gestes', async () => {
    await poser('a', 'becher');
    contexte.base.prepare('DELETE FROM profils WHERE id = ?').run(profil);
    expect(compter()).toBe(0);
  });
});

describe('une partie entière, au serveur et sur la tablette', () => {
  const PROFIL = 'prf-jardin';
  const fermetures: (() => void)[] = [];
  let http: PortApiJardin;
  let local: PortApiJardin;
  beforeAll(async () => {
    http = (await import('@client/api/port-http')).portHttp.jardin;
    local = (await import('@client/api/port-local')).portLocal.jardin;
  });
  afterEach(() => { vi.unstubAllGlobals(); while (fermetures.length > 0) fermetures.pop()!(); });

  async function baseNeuve(): Promise<Base> {
    const sqlite = ouvrirBase(':memory:');
    fermetures.push(() => sqlite.close());
    return creerBaseNodeSqlite(sqlite);
  }
  const semer = async (base: Base): Promise<void> => {
    await base.lancer(`INSERT INTO profils (id, prenom, avatar_json, palette_variante, cree_le, dernier_acces_le)
      VALUES (?, 'Alma', '{}', 'clairiere', '2026-09-01', '2026-09-01')`, [PROFIL]);
    await tentative(base, PROFIL, 't1');
    await pierre(base, PROFIL, 'p1');
  };

  it('donne le même état des deux côtés, à chaque geste, et les mêmes refus', async () => {
    const baseServeur = await baseNeuve();
    const fichiers = listerMigrations(DOSSIER_MIGRATIONS);
    await appliquerMigrations(baseServeur, fichiers, INSTANT_DE_REFERENCE);
    const baseTablette = await baseNeuve();
    tablette.base = baseTablette;

    const app = construireApplication({ base: baseServeur, contenu: new DepotContenuMemoire(), horloge, alea: creerAlea(1), racineClient: null });
    fermetures.push(() => { void app.close(); });
    vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
      const reponse = await app.inject({ method: options?.method === 'POST' ? 'POST' : 'GET', url,
        ...(options?.body === undefined ? {} : { payload: String(options.body), headers: { 'content-type': 'application/json' } }) });
      return new Response(reponse.body, { status: reponse.statusCode });
    });
    // Le port local migre sa base au premier appel : le profil s'y pose ensuite.
    await expect(local.lireJardin(PROFIL)).rejects.toMatchObject({ statut: 404 });
    await expect(http.lireJardin(PROFIL)).rejects.toMatchObject({ statut: 404 });
    await semer(baseServeur);
    await semer(baseTablette);

    let numero = 0;
    const jouer = async (geste: CodeGesteJardin, espece: CodeEspece | null = null): Promise<EtatJardin> => {
      const commande = { profilId: PROFIL, cleGeste: `g${String(numero++)}`, parcelle: 2, geste, espece };
      const [a, b] = [await http.poserGesteJardin(commande), await local.poserGesteJardin(commande)];
      expect(b, commande.cleGeste).toEqual(a);
      expect(await local.lireJardin(PROFIL)).toEqual(await http.lireJardin(PROFIL));
      return a;
    };
    expect((await jouer('becher')).graines).toBe(5);
    expect((await jouer('planter', 'carotte')).graines).toBe(4);
    for (const stade of [0, 1, 2]) {
      expect((await jouer('arroser')).parcelles[2]).toMatchObject({ stade, soif: false });
      expect((await jouer('arroser')).parcelles[2]).toMatchObject({ stade, soif: false });
      horloge.avancer({ minutes: 10 });
    }
    expect((await http.lireJardin(PROFIL)).parcelles[2]).toMatchObject({ stade: 3, soif: false });
    expect(await jouer('recolter')).toMatchObject({ recoltes: { carotte: 1 }, graines: 4, parcelles: [{}, {}, { terre: 'bechee' }, {}, {}, {}] });

    const autreGeste = { profilId: PROFIL, cleGeste: 'g0', parcelle: 3, geste: 'becher' as const, espece: null };
    for (const port of [http, local]) {
      await expect(port.poserGesteJardin(autreGeste)).rejects.toMatchObject({ statut: 409 });
      await expect(port.poserGesteJardin({ ...autreGeste, cleGeste: 'n', parcelle: 9 })).rejects.toMatchObject({ statut: 400 });
    }
  });

  it('une base v16 passe à v17 sans perdre une ligne, et ses réussites valent déjà des graines', async () => {
    const base = await baseNeuve();
    const fichiers = listerMigrations(DOSSIER_MIGRATIONS);
    await appliquerMigrations(base, fichiers.filter((f) => f.version <= 16), INSTANT_DE_REFERENCE);
    await semer(base);
    const photo = async () => ({
      profil: await lireProfil(base, PROFIL),
      tentatives: await base.lignes('SELECT * FROM tentatives'),
      pierres: await base.lignes('SELECT * FROM pierres_chemins_maths'),
    });
    const avant = await photo();
    expect((await appliquerMigrations(base, fichiers, INSTANT_DE_REFERENCE)).appliquees).toContain(17);
    // La migration 020 ajoute la durée des pierres, inconnue pour celles d'avant.
    expect(await photo()).toEqual({ ...avant, pierres: avant.pierres.map((pierre) => ({ ...(pierre as object), duree_ms: null })) });
    const temps: Horloge = creerHorlogeFigee(INSTANT_DE_REFERENCE);
    expect((await creerApiJardin(async () => base, temps).lireJardin(PROFIL)).graines).toBe(5);
  });
});
