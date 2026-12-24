/**
 * CE QUI RÉPOND AU DOIGT SUR LE DESSIN DU CAMPEMENT — R11, R14, R18.
 *
 * Depuis la refonte T70 (23 déc. 2026), les trente objets du dessin ne sont plus trente boutons
 * invisibles : le dessin entier se touche, et c'est l'objet sous le doigt qui répond. Ce fichier garde
 * les trois chiffres de R11 — 25 objets, 10 mouvements distincts, 6 répliques — en TOUCHANT le dessin là
 * où le fichier de contenu place chaque objet, jamais en comptant des attributs.
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { campementDuDocument } from '@pierre/partage/monde';
import type { EtatMonde, PointInteraction } from '@pierre/partage';
import { EcranCampement } from '@client/ecrans/EcranCampement';
import { creerMagasin } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import { animationDuPoint } from '@client/monde/animations-campement';
import { pointTouche } from '@client/monde/campement/toucher';

import { R11_ANIMATIONS_UNIQUES_MIN, R11_POINTS_MIN, R11_REPLIQUES_MIN } from '@partage/monde/campement.js';
import { lireJson, servicesDeTest } from '../configuration/preparation.js';

const CAMPEMENT = campementDuDocument(lireJson('contenu/monde/campement.json'));
const MONDE = {
  carte: { ouvertesEnParallele: 2, regions: [] },
  gobi: { stade: 'oeuf', formeActive: null, formes: [] },
  compagnons: [],
  campement: []
} as unknown as EtatMonde;

/** L'endroit où le doigt trouve CET objet, et pas un plus petit posé devant lui. */
function endroit(point: PointInteraction): readonly [number, number] | null {
  const [x, y, largeur, hauteur] = point.zone;
  for (let dy = 1; dy < 20; dy += 1) {
    for (let dx = 1; dx < 20; dx += 1) {
      const essai = [x + (largeur * dx) / 20, y + (hauteur * dy) / 20] as const;
      if (pointTouche(CAMPEMENT.points, ...essai)?.id === point.id) return essai;
    }
  }
  return null;
}

function monter(animationsDesactivees = false) {
  const base = servicesDeTest();
  const haptique = creerHaptiqueMuette();
  const jeu = { ...base, haptique, retour: creerRetourSensoriel({ audio: base.audio, haptique, animationsDesactivees: true, emettreParticules: () => undefined }) };
  const dire = vi.spyOn(jeu.voix, 'dire').mockResolvedValue(undefined);
  const effet = vi.spyOn(jeu.audio, 'jouerEffet').mockResolvedValue(undefined);
  const magasin = creerMagasin(jeu);
  // Le seul chemin du magasin vers « animations calmes » (D21), celui de `window.__test`.
  if (animationsDesactivees) magasin.getState().sauterAnimations();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FournisseurJeu valeur={{ services: jeu, magasin }}>
        <EcranCampement campement={CAMPEMENT} monde={MONDE} surAllerCarte={() => { throw new Error('le dessin a ouvert la carte'); }} />
      </FournisseurJeu>
    </QueryClientProvider>
  );
  const plan = document.querySelector<HTMLElement>('[data-interaction="libre"]')!;
  // happy-dom ne met pas en page : le dessin est posé à la moitié de sa taille, décalé comme debout.
  vi.spyOn(plan, 'getBoundingClientRect').mockReturnValue({ left: -40, top: -10, width: 793, height: 496 } as DOMRect);
  const toucher = (x: number, y: number): Element => {
    fireEvent.click(plan, { clientX: x / 2 - 40, clientY: y / 2 - 10 });
    return document.querySelector('[data-effet-campement]')!;
  };
  return { toucher, dire, effet };
}

beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }))); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('R11 — le dessin répond là où l’enfant touche', () => {
  it('chacun des objets du fichier se trouve au doigt, aucun n’est caché par un autre', () => {
    expect(CAMPEMENT.points.length).toBeGreaterThanOrEqual(R11_POINTS_MIN);
    expect(CAMPEMENT.points.filter((point) => endroit(point) === null).map((point) => point.id)).toEqual([]);
    const { toucher } = monter();
    for (const point of CAMPEMENT.points) {
      expect(toucher(...endroit(point)!).getAttribute('data-effet-campement')).toBe(point.id);
    }
  });

  it('rend au moins 10 mouvements distincts sur les objets qui en promettent un', () => {
    const { toucher } = monter();
    const prometteurs = CAMPEMENT.points.filter((point) => point.animationUnique);
    const mouvements = prometteurs.map((point) => {
      const effet = toucher(...endroit(point)!);
      expect(effet.className).toContain(`anim-campement-${animationDuPoint(point.id)}`);
      expect(effet.querySelectorAll('[data-etincelle]')).toHaveLength(6);
      return /anim-campement-[a-z]+/u.exec(effet.className)![0];
    });
    expect(new Set(mouvements).size).toBe(prometteurs.length);
    expect(prometteurs.length).toBeGreaterThanOrEqual(R11_ANIMATIONS_UNIQUES_MIN);
  });

  it('dit la réplique des objets qui en ont une, fait sonner les autres', () => {
    const { toucher, dire, effet } = monter();
    const parlants = CAMPEMENT.points.filter((point) => point.reaction === 'replique');
    expect(parlants.length).toBeGreaterThanOrEqual(R11_REPLIQUES_MIN);
    for (const point of CAMPEMENT.points) toucher(...endroit(point)!);
    expect(dire.mock.calls.map(([demande]) => demande.cle)).toEqual(parlants.map((point) => point.replique));
    expect(effet).toHaveBeenCalledTimes(CAMPEMENT.points.length - parlants.length);
  });
});

describe('toucher le dessin n’ouvre rien et ne rate rien (R14)', () => {
  it('l’herbe nue fait des étincelles, sous le doigt', () => {
    const { toucher } = monter();
    const [x, y] = [3, 3];
    expect(pointTouche(CAMPEMENT.points, x, y)).toBeNull();
    const effet = toucher(x, y) as HTMLElement;
    expect(effet.getAttribute('data-effet-campement')).toBe('herbe');
    expect(effet.querySelectorAll('[data-etincelle]')).toHaveLength(6);
    expect([effet.style.getPropertyValue('--x'), effet.style.getPropertyValue('--y')]).toEqual(['3', '3']);
  });

  it('les étincelles s’en vont, et le même objet répond encore', () => {
    const { toucher } = monter();
    const tente = endroit(CAMPEMENT.points.find((point) => point.id === 'tente')!)!;
    for (let fois = 0; fois < 3; fois += 1) {
      const etincelles = toucher(...tente).querySelectorAll('[data-etincelle]');
      fireEvent.animationEnd(etincelles[0]!);
      expect(document.querySelector('[data-effet-campement="tente"]')).not.toBeNull();
      fireEvent.animationEnd(etincelles[5]!);
      expect(document.querySelector('[data-effet-campement]')).toBeNull();
    }
    expect(document.querySelectorAll('[data-etat="echec"]')).toHaveLength(0);
  });

  it('toucher un nom ne fait pas d’étincelles : le nom ouvre son lieu', () => {
    monter();
    fireEvent.click(document.querySelector('[data-ouvrir-evolutions-gobi]')!);
    expect(document.querySelector('[data-effet-campement]')).toBeNull();
  });

  it('animations calmes (D21) : l’objet répond, sans aucun mouvement', () => {
    const { toucher } = monter(true);
    const effet = toucher(...endroit(CAMPEMENT.points.find((point) => point.id === 'tente')!)!);
    expect(effet.getAttribute('data-effet-campement')).toBe('tente');
    expect(effet.className).not.toContain('anim-campement-');
    expect(document.querySelector('.campement-ambiant--calme')).not.toBeNull();
  });

  it('le décor validé et ses deux objets animés restent en place', () => {
    monter();
    const dessin = document.querySelector('[data-decor-campement="peint"]')!.closest('picture')!.outerHTML;
    expect(dessin).toContain('assets/campement/campement-couche.webp');
    expect(dessin).toContain('assets/campement/campement-debout.webp');
    expect([...document.querySelectorAll('[data-sprite-campement]')].map((sprite) => sprite.getAttribute('data-sprite-campement'))).toEqual(['feu', 'papillon']);
  });
});
