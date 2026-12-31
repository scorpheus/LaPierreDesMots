/**
 * Changer d'écran AVANT que le module de l'écran demandé soit arrivé.
 *
 * `EcranNoeud` et ses 14 moteurs sont chargés à part (`client/src/routeur.tsx`). Tant que le
 * module manque, le routeur garde l'écran précédent. Le départ passait par le campement : un tap
 * sur « partir en sortie » laissait donc l'enfant au campement, sans rien qui dise d'attendre.
 * C'est ce que `exploration-modele.test.tsx` relevait par intermittence sur une machine chargée
 * (« profils → noeud, obtenu campement »). Les écrans parent avaient le même défaut :
 * l'ancien écran restait affiché. Ici le module est RETENU : le cas est certain.
 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { Application } from '@client/Application';
import { fermerZoneParent } from '@client/api/client';
import { creerMagasin } from '@client/etat/magasin';
import type { MagasinJeu } from '@client/etat/magasin';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import type { ServicesJeu } from '@client/moteurs/types';

import { servicesDeTest } from '../configuration/preparation.js';
import { creerDoubleDeReseau } from '../modele/serveur-double.js';

const modules = vi.hoisted(() => {
  const retenir = (): { arrivee: Promise<void>; liberer: () => void } => {
    let liberer: () => void = () => undefined;
    const arrivee = new Promise<void>((resoudre) => { liberer = resoudre; });
    return { arrivee, liberer: () => { liberer(); } };
  };
  return { noeud: retenir(), visite: retenir() };
});
vi.mock('@client/ecrans/EcranNoeud', async (original) => { await modules.noeud.arrivee; return original(); });
vi.mock('@client/parent/VisiteDesEcrans', async (original) => { await modules.visite.arrivee; return original(); });

const fetchDOrigine = globalThis.fetch;
let magasin: MagasinJeu;
let file: QueryClient;

const ecranAffiche = (): string | null | undefined =>
  [...document.querySelectorAll('[data-ecran]')].at(-1)?.getAttribute('data-ecran');
const pastille = (): HTMLElement => {
  const trouvee = document.querySelector<HTMLElement>('[data-ecran="profils"] [data-pastille-sortie]');
  if (trouvee === null) throw new Error('La pastille de sortie n’est pas sur l’écran des joueurs.');
  return trouvee;
};

/** Attend une commande, puis la tape. */
async function taper(selecteur: string, libelle?: string): Promise<void> {
  const trouver = (): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>(selecteur)]
    .find((element) => libelle === undefined || element.textContent?.trim() === libelle);
  await waitFor(() => { expect(trouver(), `${selecteur} ${libelle ?? ''}`).toBeDefined(); });
  fireEvent.click(trouver()!);
}

beforeEach(() => {
  globalThis.localStorage?.clear();
  globalThis.sessionStorage?.clear();
  fermerZoneParent();
  globalThis.history?.replaceState(null, '', '/');
  const double = creerDoubleDeReseau();
  globalThis.fetch = ((entree: RequestInfo, options?: RequestInit) => double.fetch(entree, options)) as typeof fetch;
  const base = servicesDeTest();
  const haptique = creerHaptiqueMuette();
  const services = { ...base, haptique, retour: creerRetourSensoriel({
    audio: base.audio, haptique, animationsDesactivees: true, emettreParticules: () => undefined
  }) } as ServicesJeu;
  magasin = creerMagasin(services);
  file = new QueryClient({ defaultOptions: {
    queries: { retry: false, networkMode: 'always', staleTime: 0, gcTime: 0 },
    mutations: { retry: 0, networkMode: 'always' }
  } });
  render(<Application magasin={magasin} services={services} fileDAttente={file} />);
});

afterEach(() => {
  cleanup();
  file.clear();
  globalThis.fetch = fetchDOrigine;
});

it('la pastille attend l’exercice sur place, puis l’ouvre sans laisser l’enfant au campement', async () => {
  await waitFor(() => { expect(pastille().getAttribute('data-sortie-prete')).toBe('oui'); });

  const ecransVus = new Set<string>();
  const noter = (): void => { const ecran = ecranAffiche(); if (ecran != null) ecransVus.add(ecran); };
  const observateur = new MutationObserver(noter);
  observateur.observe(document.body, { childList: true, subtree: true, attributes: true });

  fireEvent.click(pastille());
  await waitFor(() => { expect(pastille().getAttribute('aria-busy')).toBe('true'); });
  // Toutes les requêtes du départ sont retombées : seul le module manque encore.
  await act(async () => { for (let tour = 0; tour < 30; tour += 1) await new Promise((suite) => { setTimeout(suite, 0); }); });
  noter();
  expect([...ecransVus], 'l’enfant a été déposé ailleurs pendant le chargement').toEqual(['profils']);
  expect(pastille().getAttribute('aria-busy')).toBe('true');

  modules.noeud.liberer();
  await waitFor(() => { expect(ecranAffiche()).toBe('noeud'); }, { timeout: 60_000 });
  expect(magasin.getState().paquet).not.toBeNull();
  observateur.disconnect();
}, 90_000);

it('un écran parent montre l’écran d’attente dès le tap, jamais l’ancien écran', async () => {
  await taper('[data-acces-parent="oui"]');
  await waitFor(() => { expect(document.body.textContent).toContain('Choisis le code du foyer'); });
  for (const touche of ['1', '2', '3', '4']) await taper(`[data-touche="${touche}"]`);
  await taper('[data-valider="code-parent"]');
  await taper('[data-suivre-profil]');
  await waitFor(() => { expect(ecranAffiche()).toBe('dashboard'); }, { timeout: 60_000 });
  await taper('[data-onglet-parent="essayer"]');
  await taper('[data-vers="visite-parent"]');
  await waitFor(() => { expect(ecranAffiche()).toBe('chargement'); });
  modules.visite.liberer();
  await waitFor(() => { expect(ecranAffiche()).toBe('visite-parent'); }, { timeout: 60_000 });
}, 90_000);
