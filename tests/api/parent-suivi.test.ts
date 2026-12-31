/** `GET /api/parent/:profil/suivi` (T108) : la page des parents lit de vraies parties, jouées par les vraies routes. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ENTETE_JETON_PARENT } from '@partage/parent/types';

import { suiviDuProfil } from '@partage/base/services/suivi';
import { chargerReferentielMonde } from '@serveur/referentiels/monde';

import { INSTANT_DE_REFERENCE, monterApplication } from '../configuration/preparation.js';

import type { Exercice } from '@pierre/partage';
import type { SuiviParent } from '@pierre/partage/parent';
import type { ApplicationDeTest } from '../configuration/preparation.js';

const JOUR = INSTANT_DE_REFERENCE.slice(0, 10);
let contexte: ApplicationDeTest;
let entetes: Record<string, string>;
let profil: string;

const poster = async (url: string, payload: Record<string, unknown>) => {
  const reponse = await contexte.application.inject({ method: 'POST', url, payload });
  expect(reponse.statusCode, reponse.body).toBeLessThan(300);
  return reponse.json<{ id: string; jeton: string }>();
};
const demander = (id: string, avec = entetes) => contexte.application.inject({ method: 'GET', url: `/api/parent/${id}/suivi`, headers: avec });
const suivre = async (): Promise<SuiviParent> => (await demander(profil)).json<SuiviParent>();

beforeEach(async () => {
  contexte = await monterApplication();
  profil = (await poster('/api/profils', { prenom: 'Alma' })).id;
  entetes = { [ENTETE_JETON_PARENT]: (await poster('/api/parent/definir', { code: '4271' })).jeton };
});
afterEach(async () => { await contexte.fermer(); });

/** Une partie de l'école, dont la première étape est ratée. */
async function jouerEcole(cle: string, termineLe: string, erreurs = 2): Promise<void> {
  await poster('/api/tentatives', {
    cleIdempotence: cle, profil, noeud: 'clairiere-01', exercice: 'clairiere-ecole-01', moteur: 'colorie', habillage: 'clairiere.ecole',
    graine: 1, demarreLe: INSTANT_DE_REFERENCE, termineLe,
    resume: { reussi: true, nbErreurs: erreurs, aideUtilisee: 'aucune', dureeMs: 120_000, etapes: ['c1', 'c2', 'c3', 'c4'].map((identifiant, i) => ({
      identifiant, nbErreurs: i === 0 ? erreurs : 0, aideUtilisee: 'aucune', nbEcoutes: 0, dureeMs: 30_000, modeReponse: 'colorie',
      latenceMs: 3000, nbElements: null, confusion: null })) },
  });
}

describe('GET /api/parent/:profil/suivi', () => {
  it('refuse sans jeton, et répond 404 sur un profil inconnu', async () => {
    expect((await demander(profil, {})).statusCode).toBe(401);
    expect((await demander('prf-inexistant')).statusCode).toBe(404);
  });

  it('un profil neuf donne une page vide et honnête, avec ses six lieux', async () => {
    const suivi = await suivre();
    expect(suivi).toMatchObject({ avance: [], aRevoir: null, mathsARevoir: null, sons: [], vitesse: [], motsARevoir: [], chemins: [], mathsSansDuree: false });
    expect(suivi.jours).toHaveLength(7);
    expect(suivi.jours.some((j) => j.joue)).toBe(false);
    expect(suivi.lieux.map((l) => l.region)).toEqual(['clairiere', 'galeries', 'marais-jumeau', 'foret-muette', 'volcan', 'cite-des-histoires']);
    expect(suivi.lieux.every((l) => l.termines === 0 && l.total > 0)).toBe(true);
  });

  it('une partie jouée se retrouve : le temps, le son, le lieu', async () => {
    await jouerEcole('a', INSTANT_DE_REFERENCE);
    const suivi = await suivre();
    expect(suivi.jours.at(-1)).toEqual({ jour: JOUR, francaisMs: 120_000, mathsMs: 0, joue: true });
    expect(suivi.sons).toContainEqual({ competence: 'lex.couleur', etat: 'presque', noeud: 'clairiere-01' });
    expect(suivi.lieux[0]!.termines).toBe(1);
  });

  it('le mot raté vient du contenu, et sort de la liste une fois réussi', async () => {
    const exercice = { id: 'clairiere-ecole-01', jeu: { contenu: { consignes: [{ id: 'c1', mot: 'rouge' }, { id: 'c2', mot: 'bleu' }] } } };
    const lire = async () => (await suiviDuProfil(contexte.baseAsync, profil, {
      contenu: { listerExercices: async () => [exercice as unknown as Exercice] },
      referentiel: chargerReferentielMonde(), seuilAcquis: 0.9, maintenant: INSTANT_DE_REFERENCE }))!.motsARevoir;
    await jouerEcole('a', '2026-09-01T07:00:00Z');
    expect(await lire()).toEqual(['rouge']);
    await jouerEcole('b', '2026-09-01T07:30:00Z', 0);
    expect(await lire()).toEqual([]);
  });

  it('le temps des maths se compte quand il est envoyé, et son absence se dit', async () => {
    const pierre = { profilId: profil, generationMaths: 0, chemin: 'riviere', erreurs: 0, aideUtilisee: false };
    await poster('/api/mathematiques/chemins', { ...pierre, cleGeste: 'a', rang: 0, dureeMs: 90_000 });
    expect(await suivre()).toMatchObject({ mathsSansDuree: false, chemins: [{ chemin: 'riviere', finies: 1, etoiles: 3 }] });
    expect((await suivre()).jours.at(-1)!.mathsMs).toBe(90_000);
    await poster('/api/mathematiques/chemins', { ...pierre, cleGeste: 'b', rang: 1 });
    expect((await suivre()).mathsSansDuree).toBe(true);
    const refus = await contexte.application.inject({ method: 'POST', url: '/api/mathematiques/chemins',
      payload: { ...pierre, cleGeste: 'c', rang: 1, dureeMs: -1 } });
    expect(refus.statusCode).toBe(400);
  });
});
