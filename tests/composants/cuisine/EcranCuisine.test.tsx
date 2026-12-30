/**
 * La cuisine à l'écran : deux récoltes, trois tours, un plat, un ami. Une panne ne perd ni la recette ni le geste.
 * Les règles sont celles de `partage/src/cuisine/regles.ts` ; ici, ce que l'enfant voit et touche.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EtatMonde, Profil } from '@pierre/partage';
import { CODES_CONVIVES, PLAT_PREFERE, RECETTES, etatDeLaCuisine, type GesteCuisine, type PortApiCuisine, type PoserGesteCuisine } from '@pierre/partage/cuisine';
import { CODES_ESPECES } from '@pierre/partage/jardin';
import { EcranCuisine } from '@client/cuisine/EcranCuisine';
import { TEINTES, TEXTES_CUISINE, UN_INGREDIENT, mineDe, phraseDeGout } from '@client/cuisine/textes';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { profilDeTest } from '../donnees-ecrans.js';
import { horlogeDeTest, servicesDeTest } from '../../configuration/preparation.js';

const profil = profilDeTest('profil-cuisine', 'Alma') as Profil;
const MONDE = { gobi: { stade: 'oeuf', formes: [] }, compagnons: [{ code: 'roc', libelle: 'Roc', asset: 'assets/compagnons/roc.png', rallieLe: '2026-08-01T08:00:00Z' }] } as unknown as EtatMonde;

function portDeTest(recoltes: Readonly<Record<string, number>>) {
  const horloge = horlogeDeTest(), gestes: GesteCuisine[] = [], recues: PoserGesteCuisine[] = [];
  const etat = () => etatDeLaCuisine(gestes, recoltes, String(horloge.maintenant()));
  return { recues, etat, port: {
    lireCuisine: vi.fn(async () => etat()),
    poserGesteCuisine: vi.fn(async (commande: PoserGesteCuisine) => {
      recues.push(commande);
      if (!gestes.some(({ cleGeste }) => cleGeste === commande.cleGeste)) gestes.push({ ...commande, faitLe: String(horloge.maintenant()) });
      return etat();
    }),
  } satisfies PortApiCuisine };
}
async function monter(api: PortApiCuisine) {
  const services = { ...servicesDeTest(), horloge: horlogeDeTest(), haptique: { vibrer(): void {}, disponible: false },
    retour: { depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined), palierFranchi: vi.fn(async () => undefined), reinitialiserSerie: vi.fn(), animationsDesactivees: true } } as never;
  const magasin = creerMagasin(services);
  // Animations calmes : l'ami a fini de manger tout de suite.
  magasin.setState({ animationsDesactivees: true });
  const surRetour = vi.fn(), surJardin = vi.fn();
  await act(async () => { render(<QueryClientProvider client={new QueryClient()}><FournisseurJeu valeur={{ services, magasin }}><EcranCuisine profil={profil} api={api} monde={MONDE} surRetour={surRetour} surJardin={surJardin} /></FournisseurJeu></QueryClientProvider>); });
  return { surRetour, surJardin };
}
const un = (selecteur: string): HTMLElement => { const e = document.querySelector<HTMLElement>(selecteur); if (e === null) throw new Error(`absent : ${selecteur}`); return e; };
const toucher = async (selecteur: string): Promise<void> => { await act(async () => { fireEvent.click(un(selecteur)); }); };
const cuisiner = async (premier: string, second: string): Promise<void> => {
  await toucher(`[data-recolte="${premier}"]`);
  await toucher(`[data-recolte="${second}"]`);
  for (let i = 0; i < 3; i += 1) await toucher('[data-cuillere]');
};
const consigne = (): string => un('.activite-consigne-texte').textContent.replaceAll('\u00A0', ' ');
afterEach(cleanup);

describe('la cuisine', () => {
  it('va du panier au plat, puis à l’ami qui le goûte', async () => {
    const { port, recues } = portDeTest({ tomate: 2 });
    await monter(port);
    expect(consigne()).toBe(TEXTES_CUISINE.choisir);
    await cuisiner('tomate', 'tomate');
    expect(recues).toHaveLength(1);
    expect(recues[0]).toMatchObject({ geste: 'cuisiner', premier: 'tomate', second: 'tomate' });
    expect(un('[data-panneau="servir"]').textContent).toContain('Nouvelle recette !');
    await toucher('[data-convive="roc"]');
    expect(recues[1]).toMatchObject({ geste: 'donner', recette: 'tomate-tomate', convive: 'roc' });
    expect(un('[data-humeur]').dataset['humeur']).not.toBe('mange');
  });

  it('reprend une récolte tant qu’on n’a pas remué, et n’écrit rien', async () => {
    const { port, recues } = portDeTest({ radis: 1, carotte: 1 });
    await monter(port);
    await toucher('[data-recolte="radis"]');
    expect(un('[data-recolte="radis"]').dataset['nombre']).toBe('0');
    await toucher('[data-flottant="radis"]');
    expect(un('[data-recolte="radis"]').dataset['nombre']).toBe('1');
    expect(recues).toHaveLength(0);
  });

  it('mène au jardin quand le panier est vide, ou qu’il manque une chose', async () => {
    const vide = await monter(portDeTest({}).port);
    expect(consigne()).toBe(TEXTES_CUISINE.vide);
    await toucher('[data-vers="jardin"]');
    expect(vide.surJardin).toHaveBeenCalledOnce();
    cleanup();
    await monter(portDeTest({ salade: 1 }).port);
    await toucher('[data-recolte="salade"]');
    expect(consigne()).toBe(TEXTES_CUISINE.manque);
    expect(document.querySelector('[data-vers="jardin"]')).not.toBeNull();
  });

  it('garde la recette pendant une panne, et la renvoie avec la même clé', async () => {
    const { port, recues } = portDeTest({ tulipe: 2 });
    const poser = port.poserGesteCuisine.getMockImplementation()!;
    const clefs: string[] = [];
    port.poserGesteCuisine.mockImplementationOnce(async ({ cleGeste }) => { clefs.push(cleGeste); throw new Error('hors ligne'); });
    port.poserGesteCuisine.mockImplementation(async (c) => { clefs.push(c.cleGeste); return poser(c); });
    await monter(port);
    await cuisiner('tulipe', 'tulipe');
    expect(un('[role="alert"]').textContent).toContain(TEXTES_CUISINE.panneEcriture);
    await act(async () => { fireEvent.click(un('[role="alert"] button')); });
    expect(un('[data-panneau="servir"]').textContent).toContain('La potion de fête');
    expect(clefs[0]).toBe(clefs[1]);
    expect(recues).toHaveLength(1);
  });

  it('une potion gardée se donne plus tard, et l’ami en porte le pouvoir', async () => {
    const { port, etat } = portDeTest({ marguerite: 2 });
    await monter(port);
    await cuisiner('marguerite', 'marguerite');
    await toucher('[data-garder]');
    await toucher('[data-ouvrir="etagere"]');
    await toucher('[data-pret="marguerite-marguerite"]');
    await toucher('[data-convive="gobi"]');
    expect(document.querySelector('[data-panneau="gouter"] [data-pouvoir="neige"]')).not.toBeNull();
    expect(etat().pouvoirs).toMatchObject([{ convive: 'gobi', effet: 'neige' }]);
    expect(etat().etagere['marguerite-marguerite'] ?? 0).toBe(0);
  });

  it('chaque recette a son nom, sa phrase pour chaque ami, et chaque récolte sa couleur', () => {
    const noms = RECETTES.map((r) => mineDe(r).nom);
    expect(new Set(noms).size).toBe(RECETTES.length);
    for (const recette of RECETTES) {
      expect(mineDe(recette).nom, recette.code).not.toBe(recette.code);
      for (const code of CODES_CONVIVES) expect(phraseDeGout(recette, 'Roc', PLAT_PREFERE[code] === recette.code)).toContain('Roc');
    }
    for (const espece of CODES_ESPECES) { expect(TEINTES[espece]).toMatch(/^#/u); expect(UN_INGREDIENT[espece]).toMatch(/^une? /u); }
  });
});
