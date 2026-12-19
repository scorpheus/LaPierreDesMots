import { describe, expect, it } from 'vitest';

import { regionDansLaPhrase, regionRallumee } from '../../client/src/monde/nom-region.js';
import document from '../../contenu/monde/regions.json' with { type: 'json' };

describe('T40 — le nom des régions s’accorde dans les phrases', () => {
  it('accorde les six régions du jeu', () => {
    expect(document.regions.map((region) => regionRallumee(region.libelle))).toEqual([
      'La Clairière est rallumée !',
      'Les Galeries sont rallumées !',
      'Le Marais Jumeau est rallumé !',
      'La Forêt Muette est rallumée !',
      'Le Volcan est rallumé !',
      'La Cité des Histoires est rallumée !',
    ]);
  });

  it('met l’article en minuscule au milieu d’une phrase, sans toucher au reste', () => {
    expect(regionDansLaPhrase('Les Galeries')).toBe('les Galeries');
    expect(regionDansLaPhrase('Le Marais Jumeau')).toBe('le Marais Jumeau');
    expect(regionDansLaPhrase('Lemuria')).toBe('Lemuria');
  });
});
