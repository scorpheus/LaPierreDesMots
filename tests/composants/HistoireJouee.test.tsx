/**
 * T88 — « L'histoire se joue » : la bonne réponse se voit dans le lieu, puis la question suivante vient.
 * Chaque image citée existe ; sans image juste, le lieu répond quand même. Quatorze exercices livrés.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MoteurHistoire } from '@client/moteurs/histoire/MoteurHistoire';
import { REPONSES_DU_LIEU, reponseDuLieu } from '@client/moteurs/histoire/lieux';
import { creerAlea } from '@partage/alea';
import { moteurHistoire } from '@partage/moteurs/histoire/moteur';
import type { ActionHistoire, ContenuHistoire, EtatHistoire } from '@partage/moteurs/histoire/types';
import type { Habillage } from '@pierre/partage';

import { horlogeDeTest, lireJson, RACINE_DEPOT, servicesDeTest } from '../configuration/preparation.js';

interface Exercice { readonly id: string; readonly jeu: { readonly moteur: string; readonly habillage: string; readonly contenu: ContenuHistoire } }
const lireTous = <T,>(dossier: string): T[] => readdirSync(join(RACINE_DEPOT, 'contenu', dossier), { recursive: true }).map(String)
  .filter((f) => f.endsWith('.json')).map((f) => lireJson<T>(`contenu/${dossier}/${f.replaceAll('\\', '/')}`));
const exercices = lireTous<Exercice>('exercices').filter((e) => e.jeu.moteur === 'histoire');
const habillages = lireTous<Habillage>('habillages').filter((h) => (h.moteurs as readonly string[]).includes('histoire'));

const services = { ...servicesDeTest(), haptique: { vibrer(): void {}, disponible: false }, retour: {
  async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {},
  async palierFranchi(): Promise<void> {}, reinitialiserSerie(): void {}, animationsDesactivees: false,
} };

function monter(exercice: Exercice, calme: boolean, depart?: EtatHistoire): { readonly racine: HTMLElement; readonly etat: () => EtatHistoire } {
  const contexte = { alea: creerAlea(7), horloge: horlogeDeTest() };
  const { contenu } = exercice.jeu;
  const habillage = habillages.find((h) => String(h.id) === exercice.jeu.habillage) as Habillage;
  let courant: EtatHistoire = depart ?? moteurHistoire.creerEtat({ contenu, habillage, ...contexte });
  function Harnais(): ReactElement {
    const [etat, fixer] = useState(courant);
    courant = etat;
    return <MoteurHistoire contenu={contenu} habillage={habillage} etat={etat} services={services} animationsDesactivees={calme}
      emettre={(action: ActionHistoire) => { fixer((avant) => moteurHistoire.reduire(avant, action, contexte)); }} />;
  }
  return { racine: render(<Harnais />).container, etat: () => courant };
}
const un = (racine: HTMLElement, selecteur: string): HTMLElement => {
  const trouve = racine.querySelector<HTMLElement>(selecteur);
  if (trouve === null) throw new Error(`absent : ${selecteur}`);
  return trouve;
};
const attendre = (ms: number): void => { act(() => { vi.advanceTimersByTime(ms); }); };
/** Le texte montré colle « ? » et « » » au mot par une espace insécable : même texte, autre espace. */
const net = (texte: string | null | undefined): string => (texte ?? '').replace(/\s/gu, ' ');
const question = (racine: HTMLElement): string => net(un(racine, '[data-cible-histoire]').textContent);

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('ce que le lieu montre', () => {
  it('chaque habillage a sa réponse à lui', () => {
    expect(habillages.map((h) => String(h.id)).sort()).toEqual(Object.keys(REPONSES_DU_LIEU).sort());
    expect(reponseDuLieu('habillage.inconnu').genre).toBe('livre');
  });

  it('chaque image citée existe dans le dépôt, et tient dans l’illustration', () => {
    const dessins = exercices.flatMap((e) => e.jeu.contenu.questions.flatMap((q) => (q.dessin === undefined ? [] : [{ ou: `${e.id} ${q.id}`, ...q.dessin }])));
    expect(dessins.length).toBeGreaterThan(30);
    for (const { ou, asset, x, bas, largeur } of dessins) {
      expect(existsSync(join(RACINE_DEPOT, 'contenu', String(asset))), `${ou} : ${String(asset)}`).toBe(true);
      expect(x - largeur / 2, ou).toBeGreaterThanOrEqual(0);
      expect(x + largeur / 2, ou).toBeLessThanOrEqual(100);
      expect(bas, ou).toBeLessThanOrEqual(100);
    }
  });
});

describe('les quatorze exercices, joués jusqu’au bout', () => {
  it('il y en a quatorze', () => { expect(exercices).toHaveLength(14); });

  it.each(exercices.map((e) => [e.id, e] as const))('%s : une erreur par question, et chaque réponse juste change le lieu', (_, exercice) => {
    const { racine, etat } = monter(exercice, false);
    const { questions } = exercice.jeu.contenu;
    const scene = (): HTMLElement => un(racine, '[data-reponse-du-lieu]');
    expect(scene().dataset['reponseDuLieu']).toBe(REPONSES_DU_LIEU[exercice.jeu.habillage]?.genre);
    questions.forEach((q, i) => {
      expect(question(racine)).toBe(net(q.texte));
      const avant = scene().outerHTML;
      const faux = [...racine.querySelectorAll<HTMLElement>('[data-option]')].find((o) => o.dataset['option'] !== q.reponse)!;
      fireEvent.click(faux);
      expect(faux.isConnected || racine.querySelector(`[data-option="${faux.dataset['option'] ?? ''}"]`) !== null).toBe(true);
      expect(un(racine, '[data-refusee="oui"]').textContent).toBe(faux.textContent);
      expect(racine.querySelectorAll('[data-a-relire="oui"]').length, 'la phrase à relire est jaune').toBeGreaterThan(0);
      expect(scene().outerHTML, 'une erreur ne montre rien dans le lieu').toBe(avant);

      // L'erreur ne fait pas attendre : la bonne réponse se touche aussitôt.
      fireEvent.click(un(racine, `[data-option="${q.reponse}"]`));
      expect(scene().dataset['trouvees']).toBe(String(i + 1));
      expect(scene().innerHTML, 'le lieu répond, avec ou sans image').not.toBe(avant);
      expect(net(un(racine, '[data-juste="oui"]').textContent)).toBe(net(exercice.jeu.contenu.options.find((o) => o.id === q.reponse)?.libelle));
      expect(question(racine), 'la question reste le temps de la scène').toBe(net(q.texte));
      expect(racine.querySelectorAll('[data-a-relire="oui"]')).toHaveLength(0);
      if (q.dessin !== undefined) {
        expect(un(racine, '[data-vient="oui"]').dataset['dessinHistoire']).toBe(String(q.dessin.asset));
      } else expect(racine.querySelector('[data-vient="oui"]')).toBeNull();
      if (i < questions.length - 1) attendre(950);
    });
    expect(etat().termineMs).not.toBeNull();
    expect(etat().etapes.map((e) => e.nbErreurs)).toEqual(questions.map(() => 1));
    expect(un(racine, '[data-finale]').dataset['finale']).toBe('en-cours');
    attendre(2100);
    expect(un(racine, '[data-finale]').dataset['finale']).toBe('vue');
  }, 20_000);
});

describe('le rythme', () => {
  const exercice = exercices.find((e) => e.jeu.habillage === 'clairiere.veillee')!;
  const { questions } = exercice.jeu.contenu;

  it('la question suivante vient en moins d’une seconde', () => {
    const { racine } = monter(exercice, false);
    fireEvent.click(un(racine, `[data-option="${questions[0]!.reponse}"]`));
    expect(racine.querySelectorAll('[data-option]'), 'rien à toucher pendant la scène').toHaveLength(0);
    attendre(950);
    expect(question(racine)).toBe(net(questions[1]!.texte));
    expect(racine.querySelectorAll('[data-option]:not([disabled])')).toHaveLength(questions[1]!.options.length);
  });

  it('l’option refusée est orange une demi-seconde, et la phrase reste jaune', () => {
    const { racine } = monter(exercice, false);
    const faux = questions[0]!.options.find((o) => o !== questions[0]!.reponse)!;
    fireEvent.click(un(racine, `[data-option="${faux}"]`));
    expect(racine.querySelectorAll('[data-refusee="oui"]')).toHaveLength(1);
    attendre(550);
    expect(racine.querySelectorAll('[data-refusee="oui"]')).toHaveLength(0);
    expect(racine.querySelectorAll('[data-a-relire="oui"]').length).toBeGreaterThan(0);
  });

  it('sans mouvement, tout est montré tout de suite', () => {
    const { racine } = monter(exercice, true);
    for (const q of questions) {
      expect(question(racine)).toBe(net(q.texte));
      fireEvent.click(un(racine, `[data-option="${q.reponse}"]`));
    }
    expect(un(racine, '[data-finale]').dataset['finale']).toBe('vue');
  });

  it('une partie reprise montre ce qui est déjà joué, sans rejouer la scène', () => {
    const premier = monter(exercice, true);
    fireEvent.click(un(premier.racine, `[data-option="${questions[0]!.reponse}"]`));
    fireEvent.click(un(premier.racine, `[data-option="${questions[1]!.reponse}"]`));
    const garde = premier.etat();
    cleanup();
    const { racine } = monter(exercice, false, garde);
    expect(question(racine)).toBe(net(questions[2]!.texte));
    expect(un(racine, '[data-reponse-du-lieu]').dataset['trouvees']).toBe('2');
    expect(racine.querySelectorAll('[data-option]:not([disabled])')).toHaveLength(questions[2]!.options.length);
  });
});
