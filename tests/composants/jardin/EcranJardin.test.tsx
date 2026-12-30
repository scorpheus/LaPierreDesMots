/**
 * Le jardin à l'écran (T48) : une partie entière au doigt, zéro graine, une panne, les animations coupées.
 * Les règles sont celles de `partage/src/jardin/regles.ts` ; ici, ce que l'enfant voit et touche.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Horloge, Profil } from '@pierre/partage';
import { CODES_ESPECES, DUREE_STADE_MIN, NOMBRE_PARCELLES, etatDuJardin, type CodeEspece, type EtatJardin, type GesteJardin, type PortApiJardin, type PoserGesteJardin } from '@pierre/partage/jardin';
import { EcranJardin } from '@client/jardin/EcranJardin';
import { CONSIGNES_JARDIN, NOMS_ESPECES, TEXTES_JARDIN, consigneJardin } from '@client/jardin/textes';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { profilDeTest } from '../donnees-ecrans.js';
import { horlogeDeTest, servicesDeTest } from '../../configuration/preparation.js';

const profil = profilDeTest('profil-jardin', 'Alma') as Profil;

/** Le port tient le journal et applique les vraies règles. */
function portDeTest(horloge: Horloge, gagnees: number, depart: readonly GesteJardin[] = []) {
  const gestes = [...depart];
  const recues: PoserGesteJardin[] = [];
  const etat = (): EtatJardin => etatDuJardin(gestes, gagnees, String(horloge.maintenant()));
  const port = {
    lireJardin: vi.fn(async () => etat()),
    poserGesteJardin: vi.fn(async (commande: PoserGesteJardin) => {
      recues.push(commande);
      gestes.push({ ...commande, faitLe: String(horloge.maintenant()) });
      return etat();
    }),
  } satisfies PortApiJardin;
  return { port, recues, etat };
}

let horloge: Horloge;
let retour: { depotCorrect: ReturnType<typeof vi.fn>; depotRefuse: ReturnType<typeof vi.fn>; palierFranchi: ReturnType<typeof vi.fn>; reinitialiserSerie: ReturnType<typeof vi.fn>; animationsDesactivees: boolean };

async function monter(api: PortApiJardin, { calmes = false } = {}) {
  const services = { ...servicesDeTest(), horloge, haptique: { vibrer(): void {}, disponible: false }, retour } as never;
  const magasin = creerMagasin(services);
  magasin.setState({ animationsDesactivees: calmes });
  const surRetour = vi.fn(), surJouer = vi.fn(), surCuisiner = vi.fn();
  render(<FournisseurJeu valeur={{ services, magasin }}><EcranJardin profil={profil} api={api} surRetour={surRetour} surJouer={surJouer} surCuisiner={surCuisiner} /></FournisseurJeu>);
  await laisser();
  return { surRetour, surJouer, surCuisiner };
}
const laisser = async (ms = 0): Promise<void> => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const parcelle = (rang: number): HTMLElement => document.querySelector<HTMLElement>(`[data-parcelle="${String(rang)}"]`)!;
const toucher = async (element: Element): Promise<void> => { fireEvent.click(element); await laisser(); };
const attend = (rang: number): string | undefined => parcelle(rang).dataset['attend'];
const consigne = (): string => document.querySelector('.activite-consigne-texte')?.textContent?.replaceAll('\u00A0', ' ') ?? '';
const passer = async (minutes: number): Promise<void> => { horloge.avancer({ minutes }); await laisser(61_000); };
/** Le journal d'une plante menée jusqu'au bout, une minute par stade de plus que nécessaire. */
function planteMure(rang: number, espece: CodeEspece, recoltee = false): GesteJardin[] {
  const h = horlogeDeTest('2026-08-01T08:00:00Z');
  const fait = (geste: GesteJardin['geste'], n: number): GesteJardin => ({ cleGeste: `${geste}-${String(rang)}-${espece}-${String(n)}`, parcelle: rang, geste, espece: geste === 'planter' ? espece : null, faitLe: String(h.maintenant()) });
  const gestes = [fait('becher', 0), fait('planter', 0)];
  for (let i = 0; i < 3; i += 1) { gestes.push(fait('arroser', i)); h.avancer({ minutes: DUREE_STADE_MIN[espece] + 1 }); }
  return recoltee ? [...gestes, fait('recolter', 0)] : gestes;
}

beforeEach(() => {
  vi.useFakeTimers();
  horloge = horlogeDeTest();
  retour = { depotCorrect: vi.fn(async () => undefined), depotRefuse: vi.fn(async () => undefined), palierFranchi: vi.fn(async () => undefined), reinitialiserSerie: vi.fn(), animationsDesactivees: false };
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('une partie de jardin', () => {
  it('se joue en touchant la parcelle, de l’herbe à la récolte', async () => {
    const { port, recues, etat } = portDeTest(horloge, 3);
    await monter(port);
    expect(document.querySelectorAll('[data-parcelle]')).toHaveLength(NOMBRE_PARCELLES);
    expect(attend(1)).toBe('becher');
    expect(consigne()).toBe(CONSIGNES_JARDIN.becher);

    await toucher(parcelle(1));
    expect(parcelle(1).dataset['terre']).toBe('bechee');
    expect(consigne()).toBe(CONSIGNES_JARDIN.planter);

    await toucher(parcelle(1));
    const choix = screen.getByRole('dialog', { name: TEXTES_JARDIN.choix });
    expect([...choix.querySelectorAll('button[data-choix-espece]')].map((b) => b.getAttribute('data-choix-espece'))).toEqual(CODES_ESPECES.slice(0, 4));
    await toucher(within(choix).getByRole('button', { name: NOMS_ESPECES.radis }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(parcelle(1).dataset['espece']).toBe('radis');
    expect(document.querySelector('[data-graines]')?.getAttribute('data-graines')).toBe('2');

    for (const stade of ['1', '2', '3']) {
      expect(attend(1)).toBe('arroser');
      expect(consigne()).toBe(CONSIGNES_JARDIN.arroser);
      await toucher(parcelle(1));
      expect(attend(1)).toBe('');
      // Toucher une plante qui pousse ne fait rien perdre et n'envoie rien.
      const envois = port.poserGesteJardin.mock.calls.length;
      await toucher(parcelle(1));
      expect(port.poserGesteJardin).toHaveBeenCalledTimes(envois);
      // Elle grandit pendant que l'enfant regarde.
      await passer(DUREE_STADE_MIN.radis);
      expect(parcelle(1).dataset['stade']).toBe(stade);
      expect(parcelle(1).dataset['effet']).toBe('grandir');
    }

    expect(attend(1)).toBe('recolter');
    expect(consigne()).toBe(CONSIGNES_JARDIN.recolter);
    await toucher(parcelle(1));
    expect(parcelle(1).dataset['terre']).toBe('bechee');
    expect(parcelle(1).dataset['effet']).toBe('recolter');
    expect(etat().recoltes).toEqual({ radis: 1 });
    expect(new Set(recues.map((r) => r.cleGeste)).size).toBe(recues.length);
    expect(recues.map((r) => r.geste)).toEqual(['becher', 'planter', 'arroser', 'arroser', 'arroser', 'recolter']);
    expect(retour.depotRefuse).not.toHaveBeenCalled();

    await toucher(screen.getByRole('button', { name: /^Le panier/u }));
    const panier = screen.getByRole('dialog', { name: TEXTES_JARDIN.panier });
    expect(panier.querySelector('[data-recolte="radis"]')?.getAttribute('data-nombre')).toBe('1');
    expect(panier.querySelectorAll('[data-connue="non"]')).toHaveLength(CODES_ESPECES.length - 4);
    // Une silhouette ne donne pas son nom.
    expect(panier.textContent).not.toContain(NOMS_ESPECES.citrouille);
  });

  it('deux touchers de suite sur une parcelle ne posent qu’un geste', async () => {
    const { port } = portDeTest(horloge, 3);
    await monter(port);
    fireEvent.click(parcelle(0));
    fireEvent.click(parcelle(0));
    await laisser();
    expect(port.poserGesteJardin).toHaveBeenCalledTimes(1);
  });

  it('un outil montre les parcelles qui l’attendent, sans rien faire à leur place', async () => {
    const { port } = portDeTest(horloge, 3, planteMure(2, 'radis').slice(0, 2));
    await monter(port);
    await toucher(screen.getByRole('button', { name: /^La bêche/u }));
    expect(parcelle(0).dataset['appel']).toBe('oui');
    expect(parcelle(2).dataset['appel']).toBe('non');
    expect(consigne()).toBe(CONSIGNES_JARDIN.becher);
    await toucher(screen.getByRole('button', { name: /^L’arrosoir/u }));
    expect(parcelle(0).dataset['appel']).toBe('non');
    expect(parcelle(2).dataset['appel']).toBe('oui');
    expect(port.poserGesteJardin).not.toHaveBeenCalled();
  });

  it('fête une espèce de plus après la récolte qui l’ouvre', async () => {
    const { port } = portDeTest(horloge, 9, [...planteMure(0, 'radis', true), ...planteMure(1, 'tulipe')]);
    await monter(port);
    await toucher(parcelle(1));
    expect(document.querySelector('[data-nouvelle-espece="salade"]')).not.toBeNull();
    expect(retour.palierFranchi).toHaveBeenCalledWith('intermediaire');
    await toucher(parcelle(1));
    expect(document.querySelector('[data-nouvelle-espece]')).toBeNull();
    expect(document.querySelector('[data-choix-espece="salade"]')).not.toBeNull();
  });
});

describe('le panier', () => {
  it('mène au chaudron dès qu’il y a une récolte, pas avant', async () => {
    const vide = await monter(portDeTest(horloge, 3, []).port);
    await toucher(document.querySelector<HTMLElement>('[data-outil="panier"]')!);
    expect(document.querySelector('[data-vers="cuisine"]')).toBeNull();
    expect(vide.surCuisiner).not.toHaveBeenCalled();
    cleanup();
    const { surCuisiner } = await monter(portDeTest(horloge, 3, planteMure(0, 'radis', true)).port);
    await toucher(document.querySelector<HTMLElement>('[data-outil="panier"]')!);
    await toucher(document.querySelector<HTMLElement>('[data-vers="cuisine"]')!);
    expect(surCuisiner).toHaveBeenCalledOnce();
  });
});

describe('sans graine', () => {
  it('dit comment en gagner et mène à la carte', async () => {
    const { port } = portDeTest(horloge, 0, [{ cleGeste: 'b', parcelle: 0, geste: 'becher', espece: null, faitLe: '2026-08-01T08:00:00.000Z' }]);
    const { surJouer } = await monter(port);
    expect(consigne()).toBe(CONSIGNES_JARDIN.jouer);
    await toucher(parcelle(0));
    const carte = screen.getByRole('dialog', { name: CONSIGNES_JARDIN.jouer });
    expect(carte.querySelector('[data-choix-espece]')).toBeNull();
    await toucher(within(carte).getByRole('button', { name: /La carte/u }));
    expect(surJouer).toHaveBeenCalledOnce();
    expect(port.poserGesteJardin).not.toHaveBeenCalled();
  });
});

describe('quand la lecture ou la sauvegarde manque', () => {
  it('dit que le jardin ne s’ouvre pas, puis réessaie', async () => {
    const { port } = portDeTest(horloge, 3);
    port.lireJardin.mockRejectedValueOnce(new Error('réseau'));
    const { surRetour } = await monter(port);
    expect(screen.getByRole('alert').textContent).toContain(TEXTES_JARDIN.panneLecture);
    expect(document.querySelectorAll('[data-parcelle]')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: '← Le campement' }));
    expect(surRetour).toHaveBeenCalledOnce();
    await toucher(screen.getByRole('button', { name: 'Réessayer' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelectorAll('[data-parcelle]')).toHaveLength(NOMBRE_PARCELLES);
  });

  it('renvoie le même geste, avec la même clé', async () => {
    const { port } = portDeTest(horloge, 3);
    await monter(port);
    port.poserGesteJardin.mockRejectedValueOnce(new Error('réseau'));
    await toucher(parcelle(0));
    expect(screen.getByRole('alert').textContent).toContain(TEXTES_JARDIN.panneEcriture);
    expect(parcelle(0).dataset['terre']).toBe('herbe');
    await toucher(screen.getByRole('button', { name: 'Réessayer' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(parcelle(0).dataset['terre']).toBe('bechee');
    const [premier, second] = port.poserGesteJardin.mock.calls;
    expect(second).toEqual(premier);
  });

  it('une relecture en panne pendant l’attente ne dérange pas l’enfant', async () => {
    const { port } = portDeTest(horloge, 3, planteMure(0, 'radis').slice(0, 2));
    await monter(port);
    await toucher(parcelle(0));
    port.lireJardin.mockRejectedValueOnce(new Error('réseau'));
    await passer(DUREE_STADE_MIN.radis);
    expect(screen.queryByRole('alert')).toBeNull();
    await laisser(61_000);
    expect(parcelle(0).dataset['stade']).toBe('1');
  });
});

describe('animations coupées', () => {
  it('le jardin se joue pareil, sans aucun mouvement', async () => {
    const { port } = portDeTest(horloge, 3, planteMure(0, 'radis'));
    await monter(port, { calmes: true });
    expect(attend(0)).toBe('recolter');
    expect(document.querySelector('[data-ecran="jardin"]')?.getAttribute('data-animations')).toBe('calmes');
    await toucher(parcelle(0));
    expect(parcelle(0).dataset['terre']).toBe('bechee');
    expect(document.querySelector('.jardin-effet')).toBeNull();
    expect(document.querySelector('.jardin-papillon')).toBeNull();
    expect(retour.palierFranchi).toHaveBeenCalledWith('etoile');
  });
});

describe('les textes du jardin', () => {
  it('tiennent en 52 caractères, sans reproche', () => {
    for (const texte of [...Object.values(CONSIGNES_JARDIN), ...Object.values(TEXTES_JARDIN), ...Object.values(NOMS_ESPECES)]) {
      expect(texte.length, texte).toBeLessThanOrEqual(52);
      expect(texte).not.toMatch(/\b(faux|erreur|perdu|raté|mort|morte|oublié)\b/iu);
    }
  });
  it('la récolte passe avant l’eau, l’eau avant la graine', () => {
    const { etat } = portDeTest(horloge, 3, [...planteMure(0, 'radis'), ...planteMure(1, 'radis').slice(0, 2)]);
    expect(consigneJardin(etat())).toBe('recolter');
    const { etat: assoiffe } = portDeTest(horloge, 3, planteMure(1, 'radis').slice(0, 2));
    expect(consigneJardin(assoiffe())).toBe('arroser');
  });
});
