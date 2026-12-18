// La tuile d'un compagnon porte ses tailles en CLASSES, jamais en style en ligne.
//
// Le style en ligne gagne sur toute feuille : la bande du campement devait le battre à coups de
// `!important` (`client/src/styles/campement.css`, bloc `.campement-compagnons-liste`). Une
// classe laisse chaque écran composer la tuile par la cascade ordinaire.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Compagnon as CompagnonDuMonde } from '@pierre/partage';
import { Compagnon } from '@client/composants/Compagnon';

const base: CompagnonDuMonde = {
  code: 'nenu',
  libelle: 'Nénu',
  valeur: 'L’écoute',
  domaine: 'Sons jumeaux',
  region: 'marais-jumeau',
  asset: 'assets/compagnons/nenu.png',
  rallieLe: '2026-12-01T08:00:00.000Z'
};

describe('tuile de compagnon', () => {
  it.each([
    ['ralliée', base, 'L’écoute'],
    ['non ralliée', { ...base, rallieLe: null }, 'On le rencontre dans le Marais.']
  ])('%s : aucune taille en style en ligne, des classes nommées', (_cas, compagnon, texte) => {
    const { container } = render(<Compagnon compagnon={compagnon} libelleRegion="Le Marais" />);
    const tuile = container.querySelector<HTMLElement>('[data-compagnon]')!;

    expect(tuile.getAttribute('style')).toBeNull();
    expect(tuile.classList.contains('compagnon-tuile')).toBe(true);
    expect(tuile.classList.contains('cible')).toBe(true);
    for (const enfant of tuile.querySelectorAll('*')) {
      // Le sprite peut porter un fond d'atlas ; aucune TAILLE ni police n'est en ligne.
      const style = (enfant as HTMLElement).style;
      expect(style.fontSize, enfant.className).toBe('');
      expect(style.padding, enfant.className).toBe('');
      expect(style.inlineSize, enfant.className).toBe('');
    }
    const nom = tuile.querySelector('.compagnon-tuile__nom');
    const valeur = tuile.querySelector('.compagnon-tuile__valeur');
    expect(nom?.textContent).toBe('Nénu');
    expect(nom?.classList.contains('titre')).toBe(true);
    expect(valeur?.textContent).toBe(texte);
  });
});
