import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SpriteCompagnon } from '@client/composants/SpriteCompagnon';

describe('portrait canonique des compagnons', () => {
  it('ne masque jamais le portrait validé derrière un ancien atlas', () => {
    const { container } = render(<SpriteCompagnon code="filou" assetStatique="assets/compagnons/filou.png" />);
    const portrait = container.querySelector('.compagnon-sprite') as HTMLElement;

    expect(portrait.classList.contains('compagnon-sprite--atlas')).toBe(false);
    expect(portrait.style.backgroundImage).toBe('');
    expect(portrait.querySelector('img')?.getAttribute('src'))
      .toContain('assets/compagnons/filou.png');
    expect(getComputedStyle(portrait.querySelector('img')!).visibility).not.toBe('hidden');
  });
});
