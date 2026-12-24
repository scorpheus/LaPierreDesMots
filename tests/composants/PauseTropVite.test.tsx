/**
 * T50 — « Trop vite ! Lis, puis touche. » : le panneau dans le vrai écran, moteur `histoire` réel.
 * Parent, 19 déc. 2026 : « Oui, mets en place le trop vite. »
 *
 * L'horloge est vivante mais menée par le test : une horloge FIGÉE ne mesure aucune durée, et le
 * magasin ne juge alors personne (dernier cas).
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EtatHistoire, Exercice, Habillage, Horloge, Noeud, Profil } from '@pierre/partage';
import { EcranNoeud } from '@client/ecrans/EcranNoeud';
import { creerMagasin } from '@client/etat/magasin';
import type { MagasinJeu } from '@client/etat/magasin';
import { FournisseurJeu } from '@client/etat/services';
import { creerHaptiqueMuette } from '@client/gamefeel/haptique-navigateur';
import { creerRetourSensoriel } from '@client/gamefeel/retour';
import { lireJson, servicesDeTest } from '../configuration/preparation.js';

const EXERCICE = lireJson<Exercice>('contenu/exercices/galeries/echo-conte-histoire-01.json');
const NOEUD = lireJson<Noeud>('contenu/noeuds/galeries-10.json');
const DEPART = Date.parse('2026-12-19T10:00:00Z');

let instant = DEPART;
let figee = false;
const passer = (secondes: number): void => { instant += secondes * 1000; };

function monter(): MagasinJeu {
  const base = servicesDeTest();
  const horloge: Horloge = {
    get figee() { return figee; },
    maintenant: () => base.horloge.maintenant(),
    maintenantMs: () => instant,
    figer: () => undefined, avancer: () => undefined, liberer: () => undefined,
  };
  const haptique = creerHaptiqueMuette();
  const jeu = { ...base, horloge, haptique, retour: creerRetourSensoriel({
    audio: base.audio, haptique, animationsDesactivees: true, emettreParticules: () => undefined }) };
  const magasin = creerMagasin(jeu, 1, null, () => undefined);
  // Sans mouvement, la question suivante vient tout de suite (T88 : sinon sa scène se joue d'abord 0,9 s).
  magasin.setState({ animationsDesactivees: true });
  magasin.getState().choisirProfil({ id: 'profil-vite', prenom: 'Alma', generationProgression: 0 } as Profil);
  magasin.getState().demarrerNoeud({ noeud: NOEUD, exercice: EXERCICE,
    habillage: lireJson<Habillage>(CHEMIN_HABILLAGE) } as never);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FournisseurJeu valeur={{ services: jeu, magasin }}><EcranNoeud /></FournisseurJeu>
    </QueryClientProvider>
  );
  return magasin;
}

const CHEMIN_HABILLAGE = 'contenu/habillages/galeries/echo-conte.habillage.json';
const contenu = EXERCICE.jeu.contenu as { questions: ReadonlyArray<{ reponse: string }> };
const etat = (m: MagasinJeu): EtatHistoire => m.getState().etatMoteur as EtatHistoire;
const bonne = (m: MagasinJeu): string => contenu.questions[etat(m).indexEtape]!.reponse;

/** `rang` choisit parmi les mauvaises réponses : deux erreurs de suite ne sont pas la même. */
function repondre(m: MagasinJeu, juste: boolean, rang = 0): void {
  const option = [...document.querySelectorAll<HTMLElement>('[data-option]')]
    .filter((o) => (o.dataset['option'] === bonne(m)) === juste)[rang]!;
  act(() => { fireEvent.click(option); });
}
/** Une première question juste, puis deux mauvaises réponses différentes en deux secondes. */
function deviner(m: MagasinJeu): void {
  passer(5); repondre(m, true);
  passer(1); repondre(m, false);
  passer(1); repondre(m, false, 1);
}
const battre = (m: MagasinJeu): void => { act(() => { m.getState().emettre({ type: 'battementHorloge' }); }); };
const panneau = (): HTMLElement | null => document.querySelector('[data-pause]');

beforeEach(() => {
  instant = DEPART;
  figee = false;
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('T50 — la pause « Trop vite ! »', () => {
  it('deux erreurs en rafale couvrent les réponses, quatre secondes rendent l’exercice au même point', () => {
    const m = monter();
    passer(5); repondre(m, true);
    passer(1); repondre(m, false);
    expect(panneau()).toBeNull();
    passer(1); repondre(m, false, 1);

    expect(panneau()).not.toBeNull();
    expect(document.querySelector('.pause-trop-vite__texte')!.textContent).toBe('Trop vite ! Lis, puis touche.');
    expect(document.querySelector('.histoire__options')!.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('[data-etat="echec"]'), 'R14 : pas un écran d’échec').toBeNull();

    // Pendant la pause, ni une réponse ni « Je lis » ne passent.
    const avant = etat(m);
    const bouton = document.querySelector<HTMLElement>('[data-action="reprendre-apres-pause"]')!;
    expect(bouton.textContent).toBe('Je lis');
    act(() => { m.getState().emettre({ type: 'repondre', option: bonne(m) }); });
    passer(3); battre(m);
    act(() => { fireEvent.click(bouton); });
    expect(panneau()).not.toBeNull();
    expect(etat(m)).toBe(avant);

    passer(1); battre(m);
    expect(bouton.textContent).toBe('Je joue');
    act(() => { fireEvent.click(bouton); });
    expect(panneau()).toBeNull();
    expect(document.querySelector('.histoire__options')!.hasAttribute('inert')).toBe(false);
    expect(etat(m).indexEtape).toBe(avant.indexEtape);
    expect(etat(m).acquis).toEqual(avant.acquis);
    expect(etat(m).etapes.map((e) => e.ordreAffichage)).toEqual(avant.etapes.map((e) => e.ordreAffichage));
  });

  it('la pause ne compte pas dans la durée de l’exercice', () => {
    const m = monter();
    deviner(m);
    const avant = m.getState().moteur!.resume(etat(m)).dureeMs;
    passer(60); battre(m);
    act(() => { fireEvent.click(document.querySelector('[data-action="reprendre-apres-pause"]')!); });
    passer(5); repondre(m, true);
    expect(m.getState().moteur!.resume(etat(m)).dureeMs).toBeLessThanOrEqual(avant + 5_000);
  });

  it('l’enfant qui répond juste à toute vitesse finit sans jamais la voir', () => {
    const m = monter();
    for (let i = 0; i < contenu.questions.length; i += 1) {
      passer(0.3); repondre(m, true);
      expect(panneau()).toBeNull();
    }
    expect(m.getState().resume?.reussi).toBe(true);
  });

  it('l’enfant qui prend le temps de lire ne la voit pas, même s’il se trompe toujours', () => {
    const m = monter();
    passer(5); repondre(m, true);
    for (let i = 0; i < 12; i += 1) {
      passer(5); repondre(m, false, i % 2);
      expect(panneau()).toBeNull();
    }
  });

  it('tapoter la même mauvaise réponse ne fait pas sortir le panneau', () => {
    const m = monter();
    passer(1);
    for (let i = 0; i < 4; i += 1) { passer(0.2); repondre(m, false); }
    expect(panneau()).toBeNull();
  });

  it('un appui sur « Aide-moi ! » pendant la pause ne dévoile rien', () => {
    const m = monter();
    deviner(m);
    act(() => { fireEvent.click(document.querySelector('.gobi [data-action="aide"]')!); });
    expect(m.getState().aide).toBeNull();
    expect(panneau()).not.toBeNull();
  });

  it('partir puis revenir ne raccourcit pas la pause', () => {
    const m = monter();
    deviner(m);
    act(() => { m.getState().naviguer('carte'); });
    passer(300);
    act(() => { m.getState().reprendreLecture(); });
    battre(m);
    expect(m.getState().pause?.ouverte).toBe(false);
    passer(4); battre(m);
    expect(m.getState().pause?.ouverte).toBe(true);
  });

  it('une horloge figée ne mesure rien : personne n’est jugé', () => {
    figee = true;
    const m = monter();
    repondre(m, true);
    for (let i = 0; i < 6; i += 1) repondre(m, false, i % 2);
    expect(panneau()).toBeNull();
  });
});
