import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type EtatMaths, type PortApiMaths } from '@pierre/partage/mathematiques';
import { CollectionMaths } from '@client/mathematiques/CollectionMaths';

const etat = (cadeauId: string[] = []): EtatMaths => ({
  generationMaths: 0,
  tentatives: [],
  recompenses: cadeauId.map((id) => ({
    cadeauId: id, projetId: id.includes('objet') ? 'MAT-PON-P03' : id.includes('fete') ? 'MAT-FET-P01' : 'MAT-PON-P01',
    categorie: id.includes('objet') ? 'objet' : id.includes('fete') ? 'fete' : 'souvenir',
    attribueLe: '2026-09-26T00:00:00.000Z',
  })),
});

function monter(options: {
  readonly cadeaux?: string[];
  readonly emplacement?: 'coffre' | 'campement';
  readonly api?: Pick<PortApiMaths, 'lireEtat'>;
} = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const api = options.api ?? { lireEtat: vi.fn(async () => ({ ok: true, valeur: etat(options.cadeaux) })) };
  render(<QueryClientProvider client={client}><CollectionMaths profilId="profil-collection" api={api}
    emplacement={options.emplacement ?? 'coffre'} /></QueryClientProvider>);
  return { api, client };
}

afterEach(() => cleanup());

describe('CollectionMaths — gains conservés, jamais inventés', () => {
  it('montre au coffre toutes les trouvailles gagnées, et seulement celles-là', async () => {
    monter({ cadeaux: ['maths-souvenir-ponts', 'maths-objet-ponts', 'maths-souvenir-fete'] });
    expect(await screen.findByText('Galet mesureur')).toBeTruthy();
    expect([...document.querySelectorAll('[data-collection-maths-piece]')].map((p) => p.getAttribute('data-collection-maths-piece')))
      .toEqual(['maths-souvenir-ponts', 'maths-objet-ponts', 'maths-souvenir-fete']);
  });

  it('ne montre rien à qui n’a rien gagné : ces trouvailles ne se gagnent plus', async () => {
    const { client } = monter();
    await waitFor(() => expect(client.getQueryState(['mathematiques', 'profil-collection'])?.status).toBe('success'));
    expect(document.querySelector('.collection-maths')).toBeNull();
  });

  it('garde les objets maths dans la petite étagère, sans mélanger les souvenirs', async () => {
    monter({ emplacement: 'campement', cadeaux: ['maths-souvenir-ponts', 'maths-objet-ponts'] });
    expect(await screen.findByText('Planchette à repères')).toBeTruthy();
    expect(screen.queryByText('Galet mesureur')).toBeNull();
    expect(document.querySelectorAll('[data-collection-maths-piece]')).toHaveLength(1);
  });

  it('conserve le dernier gain affiché si une actualisation échoue', async () => {
    const lireEtat = vi.fn()
      .mockResolvedValueOnce({ ok: true, valeur: etat(['maths-souvenir-ponts']) })
      .mockRejectedValueOnce(new Error('hors ligne'));
    const { client } = monter({ api: { lireEtat } });
    await screen.findByText('Galet mesureur');
    await client.invalidateQueries({ queryKey: ['mathematiques', 'profil-collection'] });
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('reste visible'));
    expect(screen.getByText('Galet mesureur')).toBeTruthy();
  });

  it('ne montre jamais les gains du profil précédent si le nouveau carnet échoue', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const api: Pick<PortApiMaths, 'lireEtat'> = { lireEtat: vi.fn(async (profilId) => {
      if (profilId === 'alice') return { ok: true, valeur: etat(['maths-objet-ponts']) };
      throw new Error('stockage indisponible');
    }) };
    const vue = (profilId: string) => <QueryClientProvider client={client}>
      <CollectionMaths profilId={profilId} emplacement="campement" api={api} />
    </QueryClientProvider>;
    const rendu = render(vue('alice'));
    await screen.findByText('Planchette à repères');
    rendu.rerender(vue('bob'));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('collection attend'));
    expect(screen.queryByText('Planchette à repères')).toBeNull();
    expect(document.querySelectorAll('[data-collection-maths-piece]')).toHaveLength(0);
    client.clear();
  });
});
