/**
 * T88 — les cordes tendues : deux rives, une corde par paire trouvée, une corde qui casse sur une erreur, et
 * la scène qui répond. Le vrai réducteur, un vrai exercice, un vrai habillage.
 */
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DUREE_ERREUR_MS } from '@client/moteurs/commun/refus-nouveau';
import { MoteurPaires } from '@client/moteurs/paires/MoteurPaires';
import { lieuPaires } from '@client/moteurs/paires/lieux';
import type { ServicesJeu } from '@client/moteurs/types';
import { moteurPaires } from '@partage/moteurs/paires/moteur';
import type { ActionPaires, ContenuPaires, EtatPaires } from '@partage/moteurs/paires/types';
import type { Habillage } from '@pierre/partage';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const contenu = lireJson<{ jeu: { contenu: ContenuPaires } }>('contenu/exercices/marais-jumeau/coquillages-paires-01.json').jeu.contenu;
const habillage = lireJson<Habillage>('contenu/habillages/marais-jumeau/coquillages.habillage.json');
const services = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {}, async palierFranchi(): Promise<void> {},
    reinitialiserSerie(): void {}, animationsDesactivees: false,
  },
} as ServicesJeu;

function Jeu({ calme = false }: { readonly calme?: boolean }): ReactElement {
  const [outils] = useState(() => ({ alea: aleaDeTest(), horloge: horlogeDeTest() }));
  const [etat, fixer] = useState<EtatPaires>(() => moteurPaires.creerEtat({ contenu, habillage, ...outils }));
  const emettre = useCallback((action: ActionPaires) => {
    fixer((avant) => { outils.horloge.avancer(10); return moteurPaires.reduire(avant, action, outils); });
  }, [outils]);
  return <MoteurPaires contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees={calme} />;
}

const toucher = (racine: HTMLElement, carte: string): void => { fireEvent.click(racine.querySelector(`[data-carte="${carte}"]`)!); };
const compter = (racine: HTMLElement, selecteur: string): number => racine.querySelectorAll(selecteur).length;
const paires = [...new Set(contenu.cartes.map((carte) => carte.paire))];
const relier = (racine: HTMLElement, paire: string): void => {
  for (const carte of contenu.cartes.filter((c) => c.paire === paire)) toucher(racine, carte.id);
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('paires — les cordes', () => {
  it('les mots sur une rive, les images sur l’autre, et la scène attend', () => {
    const { container } = render(<Jeu />);
    expect(compter(container, '[data-rive="gauche"][data-face="mot"]')).toBe(6);
    expect(compter(container, '[data-rive="droite"][data-face="image"]')).toBe(6);
    expect(compter(container, '[data-corde]')).toBe(0);
    expect(compter(container, '[data-reponse="coquillage"][data-ouverte="non"]')).toBe(6);
  });

  it('une bonne paire tend une corde qui reste, et un seul coquillage s’ouvre', () => {
    const { container } = render(<Jeu />);
    relier(container, 'paire-sapin');
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(container.querySelector('[data-corde="paire-sapin"]')?.getAttribute('data-etat-corde')).toBe('tendue');
    expect(compter(container, '[data-corde]')).toBe(1);
    expect(compter(container, '[data-ouverte="oui"]')).toBe(1);
  });

  it('une erreur casse la corde une demi-seconde, sans ouvrir de coquillage ; on rejoue tout de suite', () => {
    const { container } = render(<Jeu />);
    toucher(container, 'mot-sapin');
    toucher(container, contenu.cartes.find((c) => c.face === 'image' && c.paire !== 'paire-sapin')!.id);
    expect(compter(container, '[data-etat-corde="cassee"]')).toBe(1);
    expect(compter(container, '[data-refusee="oui"]')).toBe(2);
    expect(compter(container, '[data-ouverte="oui"]')).toBe(0);
    // Sans attendre la fin de l'erreur.
    relier(container, 'paire-sapin');
    expect(compter(container, '[data-etat-corde="tendue"]')).toBe(1);
    act(() => { vi.advanceTimersByTime(DUREE_ERREUR_MS + 50); });
    expect(compter(container, '[data-etat-corde="cassee"], [data-refusee="oui"]')).toBe(0);
    expect(compter(container, '[data-etat-corde="tendue"]')).toBe(1);
  });

  it('deux cartes de la même rive : on change de carte, sans corde cassée ni phrase d’erreur', () => {
    const { container } = render(<Jeu />);
    const [un, deux] = contenu.cartes.filter((c) => container.querySelector(`[data-rive="gauche"][data-carte="${c.id}"]`) !== null);
    toucher(container, un!.id);
    toucher(container, deux!.id);
    expect(compter(container, '[data-etat-corde="cassee"]')).toBe(0);
    relier(container, contenu.cartes.find((c) => c.paire !== deux!.paire && c.paire !== un!.paire)!.paire);
    expect(compter(container, '[data-etat-corde="tendue"]')).toBe(1);
  });

  it('tout relié : la scène a tout ouvert et retient la récompense le temps de sa réponse', () => {
    const { container } = render(<Jeu />);
    for (const paire of paires) relier(container, paire);
    const moteur = container.querySelector('[data-moteur="paires"]')!;
    expect(compter(container, '[data-ouverte="oui"]')).toBe(paires.length);
    expect(moteur.getAttribute('data-finale')).toBe('en-cours');
    act(() => { vi.advanceTimersByTime(3_000); });
    expect(moteur.getAttribute('data-finale')).toBe('vue');
  });

  it('animations coupées : l’état final tout de suite, rien ne retient la récompense', () => {
    const { container } = render(<Jeu calme />);
    for (const paire of paires) relier(container, paire);
    const moteur = container.querySelector('[data-moteur="paires"]')!;
    expect(moteur.hasAttribute('data-finale')).toBe(false);
    expect(moteur.getAttribute('data-animations')).toBe('calmes');
    expect(container.querySelector('.paires-jeu')?.getAttribute('data-secousse')).toBe('non');
    expect(compter(container, '[data-etat-corde="tendue"]')).toBe(paires.length);
  });

  it('chaque habillage de `paires` a son lieu, avec une place par paire ; un décor inconnu garde le pont', () => {
    for (const [id, nombre] of [['cite.cartes', 8], ['foret.bestiaire', 6], ['galeries.echos', 6], ['marais.coquillages', 6], ['volcan.geodes', 8]] as const) {
      const lieu = lieuPaires(id);
      expect(lieu.reponse, id).not.toBe('traversee');
      expect(lieu.places.length, id).toBeGreaterThanOrEqual(nombre);
      expect(lieu.places.flat().every((n) => n >= 0 && n <= 100), id).toBe(true);
    }
    expect(lieuPaires('lieu.inconnu').reponse).toBe('traversee');
  });
});
