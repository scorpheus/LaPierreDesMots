import { describe, expect, it } from 'vitest';
import { creerDoubleDeReseau } from '../modele/serveur-double.js';

describe('double de réseau de l’explorateur', () => {
  it('sert chaque motif déclaré et garde une pierre finie', async () => {
    const double = creerDoubleDeReseau();
    expect(double.motifsSansGestionnaire()).toEqual([]);
    const lire = async (chemin: string): Promise<unknown> => (await double.fetch(chemin)).json();
    expect(await lire('/api/mathematiques/etat?profilId=profil-1'))
      .toEqual({ ok: true, valeur: { generationMaths: 0, recompenses: [], tentatives: [] } });
    expect(await lire('/api/profils/profil-1/reprise-lecture')).toBeNull();
    await double.fetch('/api/mathematiques/chemins', { method: 'POST', body: JSON.stringify({
      profilId: 'profil-1', generationMaths: 0, cleGeste: 'a', chemin: 'riviere', rang: 0, erreurs: 0, aideUtilisee: false }) });
    expect(await lire('/api/mathematiques/chemins?profilId=profil-1'))
      .toMatchObject({ ok: true, valeur: { pierres: [{ chemin: 'riviere', rang: 0, etoiles: 3 }] } });
    expect(double.journal().appelsSansGestionnaire).toEqual([]);
  });
});
