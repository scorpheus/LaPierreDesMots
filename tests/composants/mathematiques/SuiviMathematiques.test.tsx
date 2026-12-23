import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IdProfil } from '@pierre/partage';
import { SuiviMathematiques } from '@client/parent/SuiviMathematiques';

const lireEtat = vi.hoisted(() => vi.fn());
const lireChemins = vi.hoisted(() => vi.fn());
vi.mock('@client/api/client', () => ({ apiMathematiques: { lireEtat, lireChemins } }));

const tentative = (id: string, famille: string, niveau: string, aide = 'aucune', erreursValidees = 0) => ({
  id, instanceId: `instance-${id}`, famille, niveau, projetId: null, erreursValidees, aide, etoiles: 3,
  solution: {}, notions: ['math.test'], contexte: {}, termineLe: '2026-09-26T10:00:00.000Z',
  definition: { modeleId: 'modele-test', versionModele: 1, versionGenerateur: 1, graine: 42 },
});
const etat = (tentatives: readonly ReturnType<typeof tentative>[]) =>
  ({ ok: true, valeur: { generationMaths: 1, recompenses: [], tentatives } });
const PANNE = { ok: false, erreur: { code: 'stockage', message: 'indisponible' } };

function monter(profil = 'profil-maths') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><SuiviMathematiques profil={profil as IdProfil} /></QueryClientProvider>);
}
const telechargement = (): HTMLButtonElement => screen.getByRole('button', { name: 'Télécharger le journal maths (JSON)' });

beforeEach(() => {
  lireEtat.mockReset().mockResolvedValue(etat([]));
  lireChemins.mockReset().mockResolvedValue({ ok: true, valeur: { generationMaths: 1, pierres: [] } });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('SuiviMathematiques', () => {
  it('montre les pierres finies de chaque chemin et leurs étoiles', async () => {
    lireChemins.mockResolvedValue({ ok: true, valeur: { generationMaths: 1, pierres: [
      { chemin: 'marche', rang: 1, etoiles: 2 }, { chemin: 'marche', rang: 0, etoiles: 3 }] } });
    monter();
    await screen.findByText('Les six chemins de la Vallée');
    const ligne = (chemin: string) => document.querySelector(`tr[data-chemin="${chemin}"]`)?.textContent;
    expect(document.querySelectorAll('tr[data-chemin]')).toHaveLength(6);
    expect(ligne('marche')).toContain('2 sur 6');
    expect(ligne('marche')).toContain('3 ★, 2 ★');
    expect(ligne('horloge')).toContain('Pas encore commencé');
    await waitFor(() => expect(telechargement().disabled).toBe(false));
    expect(screen.queryByText('Réussites d’avant les six chemins')).toBeNull();
  });

  it('garde lisibles les réussites d’avant les six chemins, sans conclure à une maîtrise', async () => {
    lireEtat.mockResolvedValue(etat([
      tentative('ponts', 'MAT-PON-01', 'exploration', 'indice', 1), tentative('jardin', 'MAT-JAR-01', 'decouverte')]));
    monter();
    await screen.findByText('Réussites d’avant les six chemins');
    const ligne = document.querySelector('[data-ancienne-reussite="MAT-PON-01"]')?.textContent;
    for (const mot of ['Ponts', 'Planches à mesurer', 'Exploration', 'Indice de Gobi']) expect(ligne).toContain(mot);
    expect(screen.getByText('Bottes de graines')).toBeTruthy();
    expect(screen.queryByText(/maîtrise acquise/u)).toBeNull();
  });

  it('n’autorise le JSON qu’après les deux lectures, avec les pierres et le journal d’avant', async () => {
    let resoudre: (valeur: unknown) => void = () => undefined;
    lireEtat.mockReturnValue(new Promise((r) => { resoudre = r; }));
    lireChemins.mockResolvedValue({ ok: true, valeur: { generationMaths: 1, pierres: [{ chemin: 'jardin', rang: 0, etoiles: 3 }] } });
    const creerUrl = vi.fn(() => 'blob:maths'), revoquerUrl = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: creerUrl, revokeObjectURL: revoquerUrl });
    let contenu = '';
    vi.stubGlobal('Blob', class { constructor(parties: readonly string[]) { contenu = parties.join(''); } });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    monter('profil-isole');
    await screen.findByText('Les six chemins de la Vallée');
    expect(telechargement().disabled).toBe(true);
    resoudre(etat([tentative('ponts', 'MAT-PON-01', 'exploration')]));
    await waitFor(() => expect(telechargement().disabled).toBe(false));
    fireEvent.click(telechargement());
    expect(clic).toHaveBeenCalledOnce();
    expect(revoquerUrl).toHaveBeenCalledWith('blob:maths');
    expect(JSON.parse(contenu)).toMatchObject({ profilId: 'profil-isole', pierres: [{ chemin: 'jardin', rang: 0, etoiles: 3 }],
      tentatives: [{ id: 'ponts', definition: { modeleId: 'modele-test', versionModele: 1, versionGenerateur: 1, graine: 42 } }] });
    expect(lireChemins).toHaveBeenCalledWith('profil-isole');
    expect(lireEtat).toHaveBeenCalledWith('profil-isole');
  });

  it.each([['les chemins', lireChemins], ['le journal d’avant', lireEtat]])(
    'dit que %s ne se lisent pas, bloque l’export, puis relit', async (_, lecture) => {
      lecture.mockResolvedValueOnce(PANNE);
      monter();
      const reessayer = await screen.findByRole('button', { name: 'Réessayer' });
      expect(telechargement().disabled).toBe(true);
      fireEvent.click(reessayer);
      await waitFor(() => expect(telechargement().disabled).toBe(false));
      expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    });
});
