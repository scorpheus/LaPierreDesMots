/** Les écrans chargés à part : présents, ils ne se font plus attendre ; manqués, ils se redemandent. */
import { render, screen } from '@testing-library/react';
import { Suspense, act } from 'react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { REPRISE_MS, ecranDiffere } from '@client/ecrans/ecrans-differes';

const Bonjour = ({ nom }: { readonly nom: string }): ReactElement => <p>Bonjour {nom}</p>;

describe('un écran chargé à part', () => {
  it('n’attend plus rien une fois reçu, et ne se demande qu’une fois', async () => {
    const importer = vi.fn(async () => Bonjour);
    const Ecran = ecranDiffere(importer);
    await Ecran.preload();
    expect(Ecran.preload()).toBeUndefined();
    render(<Suspense fallback={<p>attente</p>}><Ecran nom="Alma" /></Suspense>);
    expect(screen.getByText('Bonjour Alma')).toBeTruthy();
    expect(importer).toHaveBeenCalledTimes(1);
  });

  it('montre l’attente quand on y entre avant lui', async () => {
    const Ecran = ecranDiffere(async () => Bonjour);
    await act(async () => { render(<Suspense fallback={<p>attente</p>}><Ecran nom="Lila" /></Suspense>); });
    expect(screen.getByText('Bonjour Lila')).toBeTruthy();
  });

  it('insiste derrière l’attente quand le réseau coupe à l’entrée, et reprend une page neuve dès qu’il revient', async () => {
    vi.useFakeTimers();
    const recharger = vi.spyOn(globalThis.location, 'reload').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(async () => new Response()).mockRejectedValueOnce(new TypeError('hors ligne')));
    try {
      const coupure = new TypeError('hors ligne');
      const importer = vi.fn(async () => Bonjour).mockRejectedValueOnce(coupure).mockRejectedValueOnce(coupure);
      const Ecran = ecranDiffere(importer);
      await act(async () => { render(<Suspense fallback={<p>attente</p>}><Ecran nom="Noé" /></Suspense>); });
      expect(screen.getByText('attente')).toBeTruthy();
      await act(async () => { await vi.advanceTimersByTimeAsync(REPRISE_MS); });
      expect(recharger).not.toHaveBeenCalled();
      await act(async () => { await vi.advanceTimersByTimeAsync(REPRISE_MS); });
      expect(recharger).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Bonjour Noé')).toBeTruthy();
      expect(importer).toHaveBeenCalledTimes(3);
    } finally {
      vi.unstubAllGlobals();
      recharger.mockRestore();
      vi.useRealTimers();
    }
  });

  it('se redemande après une coupure du réseau', async () => {
    const importer = vi.fn(async () => Bonjour).mockRejectedValueOnce(new TypeError('hors ligne'));
    const Ecran = ecranDiffere(importer);
    await Ecran.preload();
    await Ecran.preload();
    expect(importer).toHaveBeenCalledTimes(2);
    expect(Ecran.preload()).toBeUndefined();
  });
});
