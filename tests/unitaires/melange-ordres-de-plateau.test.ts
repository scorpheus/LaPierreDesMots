/** T77 — les deux plateaux dont l'ordre ne vit pas dans `creerEtat` : place et colorie. */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { nuancierDansLOrdreCommun } from '@client/moteurs/colorie/nuancier';
import { creerAlea } from '@partage/alea';
import type { ContenuColorie } from '@partage/moteurs/colorie/types';
import { tirerReserve } from '@partage/moteurs/place/ordre';
import type { ContenuPlace } from '@partage/moteurs/place/types';

import { lireJson, RACINE_DEPOT } from '../configuration/preparation.js';

import type { Exercice } from '@pierre/partage';

function contenus<C>(code: string): [string, C][] {
  return readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices')).flatMap((region) =>
    readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices', region))
      .filter((fichier) => fichier.endsWith('.json'))
      .map((fichier) => lireJson<Exercice>(`contenu/exercices/${region}/${fichier}`))
      .filter((e) => e.jeu.moteur === code)
      .map((e): [string, C] => [e.id, e.jeu.contenu as unknown as C]));
}

describe('place', () => {
  it.each(contenus<ContenuPlace>('place'))('%s : les dessins ne sont pas rangés dans l’ordre des consignes', (_id, contenu) => {
    const demandes = contenu.consignes.flatMap((c) => c.depots.map((d) => d.element));
    const ordres = new Set<string>();
    for (let graine = 1; graine <= 300; graine += 1) {
      const reserve = tirerReserve(creerAlea(graine), contenu).map((e) => e.id);
      expect([...reserve].sort()).toEqual(contenu.reserve.map((e) => e.id).sort());
      expect(reserve.filter((id) => demandes.includes(id)), `graine ${String(graine)}`).not.toEqual(demandes);
      ordres.add(reserve.join(' '));
    }
    expect(ordres.size).toBeGreaterThan(60);
  });
});

describe('colorie', () => {
  it.each(contenus<ContenuColorie>('colorie'))('%s : les pots ne suivent pas l’ordre des consignes', (_id, contenu) => {
    const demandes = [...new Set(contenu.consignes.flatMap((c) => c.cibles.map((cible) => cible.couleur)))];
    const pots = nuancierDansLOrdreCommun(contenu.nuancierAutorise);
    expect([...pots].sort()).toEqual([...contenu.nuancierAutorise].sort());
    expect(pots.filter((couleur) => demandes.includes(couleur))).not.toEqual(demandes);
  });

  it('les pots sont rangés pareil dans tous les coloriages', () => {
    expect(nuancierDansLOrdreCommun(['noir', 'vert', 'rouge', 'brun', 'jaune'])).toEqual(['rouge', 'jaune', 'vert', 'brun', 'noir']);
  });
});
