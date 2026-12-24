/** Les replis compacts sont géométriques : les tester sans navigateur rend chaque collision lisible. */
import { describe, expect, it } from 'vitest';

import { composerRives } from '@client/moteurs/paires/composition.js';

describe('grilles compactes des moteurs posés', () => {
  it('paires — le mot sur une rive, son image sur l’autre, sans trier les paires', () => {
    const cartes = [
      { id: 'a', face: 'image', asset: 'a.png', paire: '1' },
      { id: 'b', face: 'mot', asset: null, paire: '2' },
      { id: 'c', face: 'mot', asset: null, paire: '1' },
      { id: 'd', face: 'image', asset: 'd.png', paire: '2' },
    ];
    const { gauche, droite } = composerRives(cartes, cartes);
    expect(gauche.map((carte) => carte.id)).toEqual(['b', 'c']);
    expect(droite.map((carte) => carte.id)).toEqual(['a', 'd']);
    expect(cartes.map((carte) => carte.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('paires — deux mots : le premier écrit à gauche, une image absente reste un texte, rien ne se perd', () => {
    const ecrites = [
      { id: 'petit', face: 'mot', asset: null, paire: '1' }, { id: 'petite', face: 'mot', asset: null, paire: '1' },
      { id: 'loup', face: 'mot', asset: null, paire: '2' }, { id: 'un-loup', face: 'image', asset: null, paire: '2' },
      { id: 'seule', face: 'mot', asset: null, paire: '3' },
    ];
    const { gauche, droite } = composerRives([...ecrites].reverse(), ecrites);
    expect(gauche.map((carte) => carte.id)).toEqual(['seule', 'loup', 'petit']);
    expect(droite.map((carte) => carte.id)).toEqual(['un-loup', 'petite']);
  });
});
