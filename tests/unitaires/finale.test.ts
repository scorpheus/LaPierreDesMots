// @vitest-environment happy-dom
/** T88 — la fin d'un exercice se regarde, et ne retient jamais l'enfant. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_FINALE_MS, FINALE_AU_PLUS_MS, GESTE_IGNORE_MS, laisserVoirLaFin } from '@client/etat/finale';

beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = ''; });
afterEach(() => { vi.useRealTimers(); });
const toucher = (): boolean => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));

describe('la fin d’un exercice', () => {
  it('reste visible un instant, puis la récompense vient une seule fois', () => {
    const suite = vi.fn(); laisserVoirLaFin(suite);
    vi.advanceTimersByTime(DUREE_FINALE_MS - 100); expect(suite).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100); expect(suite).toHaveBeenCalledTimes(1);
    toucher(); vi.advanceTimersByTime(FINALE_AU_PLUS_MS); expect(suite).toHaveBeenCalledTimes(1);
  });
  it('attend le film, et vient quand il finit', () => {
    document.body.innerHTML = '<i data-finale="en-cours"></i>';
    const suite = vi.fn(); laisserVoirLaFin(suite);
    vi.advanceTimersByTime(8000); expect(suite).not.toHaveBeenCalled();
    document.querySelector('i')!.setAttribute('data-finale', 'vue');
    vi.advanceTimersByTime(100); expect(suite).toHaveBeenCalledTimes(1);
  });
  it('un toucher passe à la suite, sauf celui du dernier geste', () => {
    document.body.innerHTML = '<i data-finale="en-cours"></i>';
    const suite = vi.fn(); laisserVoirLaFin(suite);
    toucher(); expect(suite).not.toHaveBeenCalled();
    vi.advanceTimersByTime(GESTE_IGNORE_MS + 50); toucher(); expect(suite).toHaveBeenCalledTimes(1);
  });
  it('un film qui ne finirait jamais ne retient personne, et une fin annulée ne mène nulle part', () => {
    document.body.innerHTML = '<i data-finale="en-cours"></i>';
    const suite = vi.fn(); laisserVoirLaFin(suite);
    vi.advanceTimersByTime(FINALE_AU_PLUS_MS); expect(suite).toHaveBeenCalledTimes(1);
    const autre = vi.fn(); laisserVoirLaFin(autre)(); vi.advanceTimersByTime(FINALE_AU_PLUS_MS); expect(autre).not.toHaveBeenCalled();
  });
});
