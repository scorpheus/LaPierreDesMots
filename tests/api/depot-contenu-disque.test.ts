/**
 * LE CONTENU NE SE RANGE QU'UNE FOIS — 30 décembre 2026.
 *
 * Mesuré dans les traces d'une campagne : cinq `POST /sortie` arrivés ensemble sur un serveur neuf ont chacun
 * relu les 340 fichiers de `contenu/`, un par un, et répondu en dix secondes. Pendant ce temps, l'enfant qui
 * touche « Départ » ne voit rien venir.
 */
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { creerDepotContenuDisque } from '@serveur/services/depot-contenu-disque';

import { RACINE_DEPOT } from '../configuration/preparation.js';

const depot = () => creerDepotContenuDisque(path.join(RACINE_DEPOT, 'contenu'));

describe('le dépôt de contenu sur disque', () => {
  it('des demandes simultanées partagent le même rangement', async () => {
    const d = depot();
    const [a, b, liste] = await Promise.all([d.chargerNoeud('clairiere-01'), d.chargerNoeud('clairiere-01'), d.listerNoeuds()]);
    expect(a).not.toBeNull();
    // Le même objet, et non deux copies lues deux fois sur le disque.
    expect(b).toBe(a);
    expect(liste).toContain(a);
  });

  it('garde un ordre stable d’une lecture à l’autre', async () => {
    const ordre = async () => (await depot().listerExercices()).map((e) => e.id);
    const premier = await ordre();
    expect(premier.length).toBeGreaterThan(100);
    expect(await ordre()).toEqual(premier);
  });
});
