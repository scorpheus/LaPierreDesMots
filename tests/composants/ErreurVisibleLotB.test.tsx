/**
 * T81 — l'erreur se VOIT, et Gobi dit quoi regarder. Moteurs `tri`, `eclair`, `chrono`, `chemin`, `grave`.
 *
 * Demande du parent (23 déc. 2026) : « Le mot va vraiment dans le panier choisi, la lettre qui compte
 * s'allume, Gobi le dit, puis le mot revient. Rien n'est perdu. » Chaque moteur est monté sur un
 * exercice LIVRÉ, avec son vrai réducteur, sous le vrai porte-voix de l'écran.
 */
import { useCallback, useState } from 'react';
import type { ComponentType, ReactElement } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Exercice, Habillage } from '@pierre/partage';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import { MoteurTri } from '@client/moteurs/tri/MoteurTri';
import { MoteurEclair } from '@client/moteurs/eclair/MoteurEclair';
import { MoteurChrono } from '@client/moteurs/chrono/MoteurChrono';
import { MoteurChemin } from '@client/moteurs/chemin/MoteurChemin';
import { MoteurGrave } from '@client/moteurs/grave/MoteurGrave';
import type { ProprietesMoteur, ServicesJeu } from '@client/moteurs/types';
import { moteurTri } from '@partage/moteurs/tri/moteur';
import { moteurEclair } from '@partage/moteurs/eclair/moteur';
import { moteurChrono } from '@partage/moteurs/chrono/moteur';
import { moteurChemin } from '@partage/moteurs/chemin/moteur';
import { moteurGrave } from '@partage/moteurs/grave/moteur';
import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const refuses = vi.fn();
const services: ServicesJeu = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {},
    async depotRefuse(): Promise<void> { refuses(); },
    async palierFranchi(): Promise<void> {},
    reinitialiserSerie(): void {},
    animationsDesactivees: true,
  },
};

/* eslint-disable @typescript-eslint/no-explicit-any -- un seul harnais pour cinq moteurs aux types disjoints */
interface Montage { readonly moteur: any; readonly Composant: ComponentType<ProprietesMoteur<any, any, any>> }
const MOTEURS: Readonly<Record<string, Montage>> = {
  tri: { moteur: moteurTri, Composant: MoteurTri },
  eclair: { moteur: moteurEclair, Composant: MoteurEclair },
  chrono: { moteur: moteurChrono, Composant: MoteurChrono },
  chemin: { moteur: moteurChemin, Composant: MoteurChemin },
  grave: { moteur: moteurGrave, Composant: MoteurGrave },
};

const contexte = { alea: aleaDeTest(), horloge: horlogeDeTest() };

function Jeu({ fichier, gobi, calme, depart }: {
  readonly fichier: string; readonly gobi: boolean; readonly calme: boolean; readonly depart?: (etat: any, reduire: any) => any;
}): ReactElement {
  const exercice = lireJson<Exercice>(`contenu/exercices/${fichier}.json`);
  const nom = String(exercice.jeu.moteur);
  const { moteur, Composant } = MOTEURS[nom] as Montage;
  // Le dossier d'un habillage est la région de l'exercice, son fichier la fin de son identifiant.
  const habillage = lireJson<Habillage>(
    `contenu/habillages/${fichier.split('/')[0] ?? ''}/${String(exercice.jeu.habillage).split('.')[1] ?? ''}.habillage.json`,
  );
  const [etat, fixerEtat] = useState(() => {
    const neuf = moteur.creerEtat({ contenu: exercice.jeu.contenu, habillage, ...contexte });
    return depart === undefined ? neuf : depart(neuf, (e: any, action: any) => moteur.reduire(e, action, contexte));
  });
  const [dit, fixerDit] = useState<string | null>(null);
  const emettre = useCallback((action: any) => {
    fixerEtat((precedent: any) => moteur.reduire(precedent, action, contexte));
  }, [moteur]);
  const jeu = (
    <Composant contenu={exercice.jeu.contenu} habillage={habillage} etat={etat} emettre={emettre}
      services={services} animationsDesactivees={calme} />
  );
  return (
    <>
      <p data-gobi-dit="oui">{dit ?? ''}</p>
      <output data-erreurs="oui">{String(moteur.resume(etat).nbErreurs)}</output>
      {gobi ? <FournisseurExplicationRefus recevoir={fixerDit}>{jeu}</FournisseurExplicationRefus> : jeu}
    </>
  );
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const monter = (fichier: string, options: { gobi?: boolean; calme?: boolean; depart?: Parameters<typeof Jeu>[0]['depart'] } = {}): HTMLElement =>
  render(<Jeu fichier={fichier} gobi={options.gobi ?? true} calme={options.calme ?? true}
    {...(options.depart === undefined ? {} : { depart: options.depart })} />).container;
const un = (racine: HTMLElement, selecteur: string): HTMLElement => {
  const noeud = racine.querySelector<HTMLElement>(selecteur);
  if (noeud === null) throw new Error(`absent : ${selecteur}`);
  return noeud;
};
const ditGobi = (racine: HTMLElement): string => un(racine, '[data-gobi-dit]').textContent ?? '';
const avancer = (ms: number): void => { act(() => { vi.advanceTimersByTime(ms); }); };

beforeEach(() => { vi.useFakeTimers(); refuses.mockClear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const TRI = 'clairiere/paniers-voyelles-01';
const PHRASE_MIDI = 'Dans « midi », je lis un i. Il n’y a pas de a.';
const poserMal = (racine: HTMLElement): void => {
  fireEvent.click(un(racine, '[data-element="mot-midi"]'));
  fireEvent.click(un(racine, '[data-receptacle="panier-du-a"]'));
};

describe('T81 — tri : le mot va dans le panier choisi, puis revient', () => {
  it('le mot est dans le panier de l’enfant, ses lettres allumées, sa place vide, et Gobi explique', () => {
    const racine = monter(TRI);
    poserMal(racine);
    const pose = un(racine, '[data-mot-essaye]');
    expect(pose.textContent).toBe('midi');
    expect(pose.closest('.tri-panneau')?.querySelector('[data-receptacle]')?.getAttribute('data-receptacle')).toBe('panier-du-a');
    expect([...pose.querySelectorAll('[data-lettre-allumee]')].map((n) => n.textContent)).toEqual(['i', 'i']);
    expect(un(racine, '[data-porte-element="mot-midi"]').dataset['parti']).toBe('oui');
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    expect(racine.querySelector('[data-message-tri="visible"]'), 'une seule voix').toBeNull();
    expect(refuses).toHaveBeenCalledTimes(1);
  });

  it('puis le mot revient tout seul à sa place, et la phrase reste jusqu’au geste suivant', () => {
    const racine = monter(TRI);
    poserMal(racine);
    avancer(4000);
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(un(racine, '[data-porte-element="mot-midi"]').dataset['parti']).toBe('non');
    expect(un(racine, '[data-element="mot-midi"]').dataset['range']).toBe('non');
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    fireEvent.click(un(racine, '[data-element="mot-midi"]'));
    expect(ditGobi(racine)).toBe('');
  });

  it('l’enfant n’attend pas : reprendre un mot termine le voyage tout de suite', () => {
    const racine = monter(TRI);
    poserMal(racine);
    fireEvent.click(un(racine, '[data-element="mot-midi"]'));
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(un(racine, '[data-element="mot-midi"]').dataset['saisi']).toBe('oui');
    fireEvent.click(un(racine, '[data-receptacle="panier-du-i"]'));
    expect(un(racine, '[data-element="mot-midi"]').dataset['range']).toBe('oui');
  });

  it('la même erreur deux fois de suite se voit deux fois', () => {
    const racine = monter(TRI);
    poserMal(racine);
    avancer(4000);
    poserMal(racine);
    expect(un(racine, '[data-mot-essaye]').textContent).toBe('midi');
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
  });

  it('au toucher, le mot voyage à l’aller et au retour ; animations éteintes, il ne voyage pas', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(10, 20, 100, 64));
    const vive = monter(TRI, { calme: false });
    poserMal(vive);
    expect(vive.querySelector('[data-vol-du-mot="mot-midi"]'), 'aller').not.toBeNull();
    expect(vive.querySelector('[data-mot-essaye]'), 'pas encore arrivé').toBeNull();
    avancer(330);
    expect(vive.querySelector('[data-vol-du-mot]')).toBeNull();
    expect(vive.querySelector('[data-mot-essaye]')).not.toBeNull();
    avancer(2450);
    expect(vive.querySelector('[data-vol-du-mot="mot-midi"]'), 'retour').not.toBeNull();
    expect(un(vive, '[data-porte-element="mot-midi"]').dataset['parti'], 'la place reste vide pendant le retour').toBe('oui');
    avancer(330);
    expect(vive.querySelector('[data-vol-du-mot]')).toBeNull();
    expect(un(vive, '[data-porte-element="mot-midi"]').dataset['parti']).toBe('non');
    cleanup();
    const calme = monter(TRI, { calme: true });
    poserMal(calme);
    expect(calme.querySelector('[data-vol-du-mot]')).toBeNull();
    expect(calme.querySelector('[data-mot-essaye]')).not.toBeNull();
    avancer(2450);
    expect(calme.querySelector('[data-vol-du-mot]')).toBeNull();
    expect(calme.querySelector('[data-mot-essaye]')).toBeNull();
  });

  it('glissé au doigt, le mot reste où l’enfant l’a lâché : il est dans le panier sans second voyage', () => {
    // Le panier est à droite de x = 300, les mots à gauche : dnd-kit cherche lequel est sous le mot.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('tri-panneau')) {
        return new DOMRect(this.querySelector('[data-receptacle="panier-du-a"]') === null ? 2000 : 300, 0, 200, 200);
      }
      return new DOMRect(0, 0, 100, 64);
    });
    const racine = monter(TRI, { calme: false });
    const mot = un(racine, '[data-element="mot-midi"]');
    fireEvent.pointerDown(mot, { pointerId: 1, isPrimary: true, button: 0, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(document, { pointerId: 1, isPrimary: true, clientX: 60, clientY: 30 });
    avancer(20);
    fireEvent.pointerMove(document, { pointerId: 1, isPrimary: true, clientX: 370, clientY: 60 });
    avancer(20);
    fireEvent.pointerUp(document, { pointerId: 1, isPrimary: true, clientX: 370, clientY: 60 });
    avancer(1);
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    expect(racine.querySelector('[data-vol-du-mot]'), 'le doigt a déjà montré le trajet').toBeNull();
    expect(un(racine, '[data-mot-essaye]').textContent).toBe('midi');
    // dnd-kit avale les clics jusqu'à 50 ms après un glisser : le cas suivant repart sans lui.
    avancer(60);
  });

  it('une partie reprise après une erreur ne rejoue rien', () => {
    const racine = monter(TRI, {
      depart: (etat, reduire) => reduire(etat, { type: 'deposer', element: 'mot-midi', receptacle: 'panier-du-a' }),
    });
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(ditGobi(racine)).toBe('');
  });

  it('monté seul, le moteur écrit la phrase lui-même', () => {
    const racine = monter(TRI, { gobi: false });
    poserMal(racine);
    expect(un(racine, '[data-message-tri="visible"]').textContent).toBe(PHRASE_MIDI);
  });
});

describe('T81 — éclair : les deux mots l’un sous l’autre', () => {
  const ECLAIR = 'galeries/cristal-bp-eclair-01';
  const jouerFaux = (racine: HTMLElement): { mot: string; touche: string } => {
    const { consignes, options } = lireJson<Exercice>(`contenu/exercices/${ECLAIR}.json`).jeu.contenu as {
      consignes: { mot: string; reponse: string; options: string[] }[]; options: { id: string; libelle: string }[];
    };
    const consigne = consignes[0] as (typeof consignes)[number];
    const fausse = consigne.options.find((id) => id !== consigne.reponse) as string;
    fireEvent.click(un(racine, `[data-option="${fausse}"]`));
    return { mot: consigne.mot, touche: options.find((o) => o.id === fausse)?.libelle ?? '' };
  };

  it('montre le mot lu et le mot touché, puis s’efface au geste suivant', () => {
    const racine = monter(ECLAIR);
    expect(racine.querySelector('[data-comparaison-eclair]')).toBeNull();
    const { mot, touche } = jouerFaux(racine);
    const lignes = [...un(racine, '[data-comparaison-eclair]').querySelectorAll('[data-mot-compare]')];
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([mot, touche]);
    expect(racine.querySelector('[data-comparaison-eclair] [data-lettre-allumee]')).not.toBeNull();
    expect(ditGobi(racine)).toContain(`Ce n’est pas « ${touche} ».`);
    fireEvent.click(un(racine, '[data-action="pret"], [data-action="revoir"]'));
    expect(racine.querySelector('[data-comparaison-eclair]'), 'le mot montré prend la place').toBeNull();
  });
});

describe('T81 — grave : la lettre se pose un instant dans le mot', () => {
  it('le mot obtenu se lit, puis le trou revient', () => {
    const fichier = 'galeries/pierre-bd-01';
    const contenu = lireJson<Exercice>(`contenu/exercices/${fichier}.json`).jeu.contenu as {
      clavier: string[]; consignes: { mot: string; trous: { position: number; attendu: string }[] }[];
    };
    const { mot, trous } = contenu.consignes[0] as (typeof contenu.consignes)[number];
    const trou = trous[0] as (typeof trous)[number];
    const fausse = contenu.clavier.find((l) => l !== trou.attendu) as string;
    const racine = monter(fichier);
    const central = (): HTMLElement => un(racine, '[data-mot-central]');
    const avant = central().textContent;
    fireEvent.click(un(racine, `[data-lettre="${fausse}"]`));
    const ecrit = mot.slice(0, trou.position) + fausse + mot.slice(trou.position + trou.attendu.length);
    expect(central().textContent).toContain(ecrit);
    expect(central().dataset['essai']).toBe('oui');
    expect(ditGobi(racine)).toContain(`Cela fait « ${ecrit} ».`);
    avancer(3000);
    expect(central().textContent).toBe(avant);
    expect(central().dataset['essai']).toBe('non');
    expect(ditGobi(racine)).toContain(`Cela fait « ${ecrit} ».`);
  });
});

describe('T81 — chrono : la carte touchée se voit, Gobi dit ce qui vient avant', () => {
  it('une carte qui ne commence pas l’histoire', () => {
    const fichier = 'volcan/fresque-chrono-01';
    const ordre = (lireJson<Exercice>(`contenu/exercices/${fichier}.json`).jeu.contenu as { consignes: { ordre: string[] }[] })
      .consignes[0]?.ordre as string[];
    const racine = monter(fichier);
    fireEvent.click(un(racine, `[data-vignette="${ordre[2] ?? ''}"]`));
    expect(ditGobi(racine)).toBe('L’histoire ne commence pas là. Cherche le début.');
    expect([...racine.querySelectorAll('[data-refusee="oui"]')].map((n) => n.getAttribute('data-vignette'))).toEqual([ordre[2]]);
    fireEvent.click(un(racine, `[data-vignette="${ordre[0] ?? ''}"]`));
    expect(racine.querySelector('[data-refusee="oui"]')).toBeNull();
    expect(ditGobi(racine)).toBe('');
  });
});

describe('T81 — chemin : Gobi répond à chaque case touchée', () => {
  it('une case trop loin : « Va d’abord sur une case jaune. », sans son, sans rien compter', () => {
    const racine = monter('marais-jumeau/nenuphars-chemin-01');
    fireEvent.click(un(racine, '[data-statut-chemin="libre"]'));
    expect(ditGobi(racine)).toBe('Va d’abord sur une case jaune.');
    expect(refuses).not.toHaveBeenCalled();
    expect(un(racine, '[data-erreurs]').textContent).toBe('0');
    expect(un(racine, '[data-ligne-etat]').dataset['ligneEtat'], 'la notice garde la position').toBe('position');
  });

  it('une case jaune qui ne suit pas la règle : Gobi dit ce que le mot porte', () => {
    const fichier = 'marais-jumeau/nenuphars-chemin-01';
    const parcours = (lireJson<Exercice>(`contenu/exercices/${fichier}.json`).jeu.contenu as { consignes: { parcours: string[] }[] })
      .consignes[0]?.parcours ?? [];
    const racine = monter(fichier);
    // Le plateau change à chaque partie : on suit le chemin jusqu'à rencontrer une case jaune hors de lui.
    const fausseVoisine = (): HTMLElement | undefined => [...racine.querySelectorAll<HTMLElement>('[data-atteignable="oui"]')]
      .find((n) => !parcours.includes(n.dataset['case'] ?? ''));
    for (const id of parcours.slice(0, -1)) {
      if (fausseVoisine() !== undefined) break;
      const suivante = racine.querySelector<HTMLElement>(`[data-case="${id}"]:not([disabled])`);
      if (suivante !== null) fireEvent.click(suivante);
    }
    const fausse = fausseVoisine();
    if (fausse === undefined) throw new Error('aucune case jaune hors du chemin');
    const id = fausse.dataset['case'] ?? '';
    fireEvent.click(fausse);
    expect(un(racine, `[data-case="${id}"]`).dataset['refusee']).toBe('oui');
    expect(ditGobi(racine)).toMatch(/son|Lis/u);
    expect(refuses).toHaveBeenCalledTimes(1);
  });
});

describe('T81 — une seule voix', () => {
  const cas: readonly (readonly [string, (racine: HTMLElement) => void])[] = [
    [TRI, poserMal],
    ['volcan/fresque-chrono-01', (racine) => { fireEvent.click(un(racine, '[data-vignette]:last-of-type')); }],
    ['marais-jumeau/nenuphars-chemin-01', (racine) => { fireEvent.click(un(racine, '[data-statut-chemin="libre"]')); }],
  ];
  it.each(cas)('%s : quand Gobi la dit, le pied ne l’écrit pas une seconde fois', (fichier, geste) => {
    const racine = monter(fichier);
    geste(racine);
    const phrase = ditGobi(racine);
    expect(phrase, 'Gobi parle').not.toBe('');
    const jeu = un(racine, '[data-moteur]');
    expect(jeu.textContent).not.toContain(phrase);
    expect(jeu.querySelector('[data-refus-texte="oui"]')).not.toBeNull();
    cleanup();
    const seul = monter(fichier, { gobi: false });
    geste(seul);
    expect(un(seul, '[data-moteur]').textContent).toContain(phrase);
  });
});
