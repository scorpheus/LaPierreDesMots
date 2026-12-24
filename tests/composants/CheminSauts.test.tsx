/**
 * T88 — « On saute jusqu'à la maison ». Le parent, sur la première maquette : « il n'y a pas de lien. Au
 * début, j'avais même pas vu la grenouille ». Le sauteur, les fils, le départ et la maison sont donc là
 * dès l'ouverture, dans les sept exercices, et chaque image citée existe.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MoteurChemin } from '@client/moteurs/chemin/MoteurChemin';
import { LIEUX_DU_CHEMIN, lieuDuChemin, placesDuSaut } from '@client/moteurs/chemin/lieux';
import { creerAlea } from '@partage/alea';
import { moteurChemin } from '@partage/moteurs/chemin/moteur';
import type { ActionChemin, ContenuChemin, EtatChemin } from '@partage/moteurs/chemin/types';
import type { Habillage } from '@pierre/partage';

import { horlogeDeTest, lireJson, RACINE_DEPOT, servicesDeTest } from '../configuration/preparation.js';

interface Exercice { readonly id: string; readonly jeu: { readonly moteur: string; readonly habillage: string; readonly contenu: ContenuChemin } }
const lireTous = <T,>(dossier: string): T[] => readdirSync(join(RACINE_DEPOT, 'contenu', dossier), { recursive: true }).map(String)
  .filter((f) => f.endsWith('.json')).map((f) => lireJson<T>(`contenu/${dossier}/${f.replaceAll('\\', '/')}`));
const exercices = lireTous<Exercice>('exercices').filter((e) => e.jeu.moteur === 'chemin');
const habillages = lireTous<Habillage>('habillages').filter((h) => (h.moteurs as readonly string[]).includes('chemin'));

let refuses = 0;
const services = { ...servicesDeTest(), haptique: { vibrer(): void {}, disponible: false }, retour: {
  async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> { refuses += 1; },
  async palierFranchi(): Promise<void> {}, reinitialiserSerie(): void {}, animationsDesactivees: false,
} };

function monter(exercice: Exercice, calme: boolean, depart?: (etat: EtatChemin) => EtatChemin): HTMLElement {
  const contexte = { alea: creerAlea(7), horloge: horlogeDeTest() };
  const { contenu } = exercice.jeu;
  const habillage = habillages.find((h) => String(h.id) === exercice.jeu.habillage) as Habillage;
  function Harnais(): ReactElement {
    const [etat, fixer] = useState(() => {
      const neuf = moteurChemin.creerEtat({ contenu, habillage, ...contexte });
      return depart === undefined ? neuf : depart(neuf);
    });
    return <MoteurChemin contenu={contenu} habillage={habillage} etat={etat} services={services} animationsDesactivees={calme}
      emettre={(action: ActionChemin) => { fixer((avant) => moteurChemin.reduire(avant, action, contexte)); }} />;
  }
  return render(<Harnais />).container;
}
const un = (racine: HTMLElement, selecteur: string): HTMLElement => {
  const trouve = racine.querySelector<HTMLElement>(selecteur);
  if (trouve === null) throw new Error(`absent : ${selecteur}`);
  return trouve;
};

beforeEach(() => { refuses = 0; vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('les lieux du chemin', () => {
  it('chaque habillage a son entrée, et chaque sauteur son image', () => {
    expect(habillages.map((h) => String(h.id)).sort()).toEqual(Object.keys(LIEUX_DU_CHEMIN).sort());
    for (const id of [...Object.keys(LIEUX_DU_CHEMIN), 'habillage.inconnu']) {
      expect(existsSync(join(RACINE_DEPOT, 'contenu', lieuDuChemin(id).sauteur.image)), id).toBe(true);
    }
  });

  it('les mots d’une colonne ne se touchent jamais, et restent dans le dessin', () => {
    for (const lieu of Object.values(LIEUX_DU_CHEMIN)) for (const saut of [0, 1, 2]) for (const nb of [1, 2, 3, 4]) {
      if (lieu.appui === 'livre') continue; // les phrases sont sur la place, pas en colonne
      const places = placesDuSaut(lieu, saut, 3, nb);
      expect(places).toHaveLength(nb);
      places.forEach(([x, y], rang) => {
        expect(x).toBeGreaterThan(20); expect(x).toBeLessThan(80);
        expect(y).toBeGreaterThanOrEqual(12.5); expect(y).toBeLessThanOrEqual(88.5);
        // 64 px de prise sur un téléphone (illustration de 380 px de large, 253 de haut) : un quart de la hauteur.
        if (rang > 0) expect(y - (places[rang - 1]?.[1] ?? 0)).toBeGreaterThanOrEqual(25.3);
      });
    }
  });
});

describe('les sept exercices, joués jusqu’au bout', () => {
  it.each(exercices.map((e) => [e.id, e] as const))('%s', (_id, exercice) => {
    const racine = monter(exercice, true);
    for (const consigne of exercice.jeu.contenu.consignes) {
      expect(un(racine, '[data-depart="oui"]').textContent).toBe('Départ');
      expect(un(racine, '.chemin__maison').textContent).toBe('Maison');
      for (const id of consigne.parcours) {
        expect(racine.querySelectorAll('[data-pion-marqueur="oui"] img'), 'un sauteur, un seul').toHaveLength(1);
        const choix = [...racine.querySelectorAll<HTMLButtonElement>('[data-atteignable="oui"]')];
        expect(choix.length).toBeGreaterThanOrEqual(2);
        expect(racine.querySelectorAll('[data-trait-actif="oui"]'), 'un fil par mot où l’on peut sauter').toHaveLength(choix.length);
        const ids = [...racine.querySelectorAll('[data-case]')].map((n) => n.getAttribute('data-case'));
        expect(new Set(ids).size, 'un mot ne se touche qu’à un seul endroit').toBe(ids.length);
        const faux = choix.find((c) => c.dataset['case'] !== id) as HTMLButtonElement;
        fireEvent.click(faux);
        expect(un(racine, '[data-refusee="oui"]').dataset['case']).toBe(faux.dataset['case']);
        expect(un(racine, '[data-refusee="oui"]').dataset['atteignable'], 'il rejoue aussitôt').toBe('oui');
        fireEvent.click(un(racine, `[data-case="${id}"]`));
      }
    }
    expect(un(racine, '[data-moteur="chemin"]').dataset['termine']).toBe('oui');
    expect(un(racine, '[data-finale]').dataset['finale'], 'sans animation, la fin est là tout de suite').toBe('vue');
  });
});

describe('le retour', () => {
  const nenuphars = exercices.find((e) => e.id === 'marais-jumeau-nenuphars-chemin-01') as Exercice;
  const finir = (racine: HTMLElement, etape: number): void => {
    for (const id of nenuphars.jeu.contenu.consignes[etape]?.parcours ?? []) fireEvent.click(un(racine, `[data-case="${id}"]`));
  };

  it('une erreur secoue le lieu une demi-seconde, et le mot reste touchable', () => {
    const racine = monter(nenuphars, false);
    const bon = nenuphars.jeu.contenu.consignes[0]?.parcours[0];
    fireEvent.click(un(racine, `[data-atteignable="oui"]:not([data-case="${bon ?? ''}"])`));
    expect(refuses).toBe(1);
    expect(un(racine, '.lieu-du-jeu__cadre').dataset['secousse']).toBe('impaire');
    expect(un(racine, '[data-refusee="oui"]').dataset['coule']).toBe('oui');
    act(() => { vi.advanceTimersByTime(500); });
    expect(un(racine, '[data-refusee="oui"]').dataset['coule']).toBe('non');
  });

  it('à la dernière case, le sauteur rentre à la maison, puis le chemin suivant s’ouvre en moins d’une seconde', () => {
    const racine = monter(nenuphars, false);
    finir(racine, 0);
    expect(un(racine, '[data-moteur="chemin"]').dataset['etape']).toBe('c2');
    expect(racine.querySelector('[data-case]'), 'l’étape finie ne se touche plus').toBeNull();
    expect(un(racine, '[data-regle-courte]').textContent).toMatch(/trou/u);
    act(() => { vi.advanceTimersByTime(450); });
    expect(un(racine, '.chemin__anneau').dataset['arrivee']).toBe('oui');
    act(() => { vi.advanceTimersByTime(450); });
    expect(un(racine, '[data-regle-courte]').textContent).toMatch(/noir/u);
    expect(un(racine, '[data-pion="oui"]').dataset['case']).toBe(nenuphars.jeu.contenu.consignes[1]?.depart);
  });

  it('la fin de l’exercice se dit en cours, puis vue', () => {
    const racine = monter(nenuphars, false);
    for (const etape of [0, 1, 2]) { finir(racine, etape); if (etape < 2) act(() => { vi.advanceTimersByTime(950); }); }
    expect(un(racine, '[data-finale]').dataset['finale']).toBe('en-cours');
    act(() => { vi.advanceTimersByTime(450); });
    expect(un(racine, '[data-finale]').dataset['finale']).toBe('vue');
  });

  it('une partie d’avant T88, sans graine de colonnes, se reprend et se finit', () => {
    const racine = monter(nenuphars, true, (etat) => {
      const { graineColonnes: _ignoree, ...ancien } = etat;
      return ancien;
    });
    for (const etape of [0, 1, 2]) finir(racine, etape);
    expect(un(racine, '[data-moteur="chemin"]').dataset['termine']).toBe('oui');
  });
});
