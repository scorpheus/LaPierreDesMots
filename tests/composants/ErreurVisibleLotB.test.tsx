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
/** T88 : les mots arrivent un par un. La partie est jouée juste jusqu'à ce que « midi » arrive. */
const jusquaMidi: NonNullable<Parameters<typeof Jeu>[0]['depart']> = (neuf, reduire) => {
  let etat = neuf;
  while (etat.etapes[etat.indexEtape].restantes[0] !== 'mot-midi') {
    const element = etat.etapes[etat.indexEtape].restantes[0];
    etat = reduire(etat, { type: 'deposer', element, receptacle: etat.elements.find((e: { id: string }) => e.id === element).receptacleAttendu });
  }
  return etat;
};
const poserMal = (racine: HTMLElement): void => { fireEvent.click(un(racine, '[data-receptacle="panier-du-a"]')); };
const voyage = (racine: HTMLElement): string | undefined => un(racine, '[data-porte-element="mot-midi"] .tri-voyage').dataset['voyage'];

describe('T81 — tri : le mot va chez celui que l’enfant a choisi, puis revient', () => {
  it('le mot essayé se voit, ses lettres s’allument, et Gobi explique', () => {
    const racine = monter(TRI, { depart: jusquaMidi });
    poserMal(racine);
    const mot = un(racine, '[data-element="mot-midi"]');
    expect(mot.textContent).toBe('midi');
    expect(mot.dataset['motEssaye']).toBe('oui');
    expect([...mot.querySelectorAll('[data-lettre-allumee]')].map((n) => n.textContent)).toEqual(['i', 'i']);
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    expect(racine.querySelector('[data-message-tri="visible"]'), 'une seule voix').toBeNull();
    expect(refuses).toHaveBeenCalledTimes(1);
  });

  it('puis l’orange s’éteint tout seul, et la phrase reste jusqu’au geste suivant', () => {
    const racine = monter(TRI, { depart: jusquaMidi });
    poserMal(racine);
    avancer(4000);
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(un(racine, '[data-element="mot-midi"]').dataset['range']).toBe('non');
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    fireEvent.click(un(racine, '[data-element="mot-midi"]'));
    expect(ditGobi(racine)).toBe('');
  });

  it('l’enfant n’attend pas : il redonne le mot tout de suite', () => {
    const racine = monter(TRI, { depart: jusquaMidi, calme: false });
    poserMal(racine);
    fireEvent.click(un(racine, '[data-receptacle="panier-du-i"]'));
    expect(un(racine, '[data-mot-range="mot-midi"]').closest('.tri-panneau')?.querySelector('[data-receptacle]')
      ?.getAttribute('data-receptacle')).toBe('panier-du-i');
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(ditGobi(racine)).toBe('');
  });

  it('la même erreur deux fois de suite se voit deux fois', () => {
    const racine = monter(TRI, { depart: jusquaMidi, calme: false });
    poserMal(racine);
    const premier = voyage(racine);
    avancer(4000);
    expect(voyage(racine), 'au repos').toBe('non');
    poserMal(racine);
    expect(un(racine, '[data-mot-essaye]').textContent).toBe('midi');
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    // Deux noms d'animation : le navigateur la rejoue même si le second refus suit le premier de près.
    expect([premier, voyage(racine)]).toEqual(['aller-retour-impaire', 'aller-retour-paire']);
  });

  it('au toucher, le mot fait l’aller et retour vers CE receveur, qui refuse ; animations éteintes, rien ne bouge', () => {
    const vive = monter(TRI, { depart: jusquaMidi, calme: false });
    const refuse = (racine: HTMLElement): (string | undefined)[] =>
      [...racine.querySelectorAll<HTMLElement>('.tri-receveur')].map((n) => n.dataset['non']);
    expect([voyage(vive), refuse(vive)]).toEqual(['non', ['non', 'non']]);
    poserMal(vive);
    expect([voyage(vive), refuse(vive)]).toEqual(['aller-retour-impaire', ['impaire', 'non']]);
    // Le panier du a est à gauche : le mot part vers la gauche et vers le haut.
    const trajet = un(vive, '[data-porte-element="mot-midi"] .tri-voyage').style;
    expect(Number.parseFloat(trajet.getPropertyValue('--tri-dx'))).toBeLessThan(0);
    expect(Number.parseFloat(trajet.getPropertyValue('--tri-dy'))).toBeLessThan(0);
    avancer(600);
    expect([voyage(vive), refuse(vive)]).toEqual(['non', ['non', 'non']]);
    cleanup();
    const calme = monter(TRI, { depart: jusquaMidi, calme: true });
    poserMal(calme);
    expect(calme.querySelector('[data-mot-essaye]')).not.toBeNull();
    expect([voyage(calme), refuse(calme)]).toEqual(['non', ['non', 'non']]);
    avancer(600);
    expect(calme.querySelector('[data-mot-essaye]')).toBeNull();
  });

  it('glissé au doigt, le mot ne refait pas l’aller : il revient d’où l’enfant l’a lâché', () => {
    // Le panier est à droite de x = 300, le mot à gauche : dnd-kit cherche lequel est sous le mot.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('tri-panneau')) {
        return new DOMRect(this.querySelector('[data-receptacle="panier-du-a"]') === null ? 2000 : 300, 0, 200, 200);
      }
      return new DOMRect(0, 0, 100, 64);
    });
    const racine = monter(TRI, { depart: jusquaMidi, calme: false });
    const mot = un(racine, '[data-element="mot-midi"]');
    fireEvent.pointerDown(mot, { pointerId: 1, isPrimary: true, button: 0, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(document, { pointerId: 1, isPrimary: true, clientX: 60, clientY: 30 });
    avancer(20);
    fireEvent.pointerMove(document, { pointerId: 1, isPrimary: true, clientX: 370, clientY: 60 });
    avancer(20);
    fireEvent.pointerUp(document, { pointerId: 1, isPrimary: true, clientX: 370, clientY: 60 });
    avancer(1);
    expect(ditGobi(racine)).toBe(PHRASE_MIDI);
    expect(voyage(racine)).toBe('retour-impaire');
    expect(un(racine, '[data-mot-essaye]').textContent).toBe('midi');
    // dnd-kit avale les clics jusqu'à 50 ms après un glisser : le cas suivant repart sans lui.
    avancer(60);
  });

  it('une partie reprise après une erreur ne rejoue rien', () => {
    const racine = monter(TRI, {
      calme: false,
      depart: (etat, reduire) => reduire(jusquaMidi(etat, reduire), { type: 'deposer', element: 'mot-midi', receptacle: 'panier-du-a' }),
    });
    expect(racine.querySelector('[data-mot-essaye]')).toBeNull();
    expect(voyage(racine)).toBe('non');
    expect(ditGobi(racine)).toBe('');
  });

  it('monté seul, le moteur écrit la phrase lui-même', () => {
    const racine = monter(TRI, { gobi: false, depart: jusquaMidi });
    poserMal(racine);
    expect(un(racine, '[data-message-tri="visible"]').textContent).toBe(PHRASE_MIDI);
  });
});

describe('T88 — tri : le mot juste est mangé, puis le suivant arrive', () => {
  it('le mot part, le suivant n’arrive qu’après ; un appui pendant ce temps ne compte pour personne', () => {
    const racine = monter(TRI, { depart: jusquaMidi, calme: false });
    fireEvent.click(un(racine, '[data-receptacle="panier-du-i"]'));
    expect(racine.querySelector('[data-vol-du-mot="mot-midi"]')).not.toBeNull();
    expect(racine.querySelector('[data-element]'), 'pas encore de mot suivant').toBeNull();
    for (const panier of ['panier-du-a', 'panier-du-i']) fireEvent.click(un(racine, `[data-receptacle="${panier}"]`));
    expect(un(racine, '[data-erreurs]').textContent).toBe('0');
    avancer(430);
    expect(racine.querySelector('[data-vol-du-mot]')).toBeNull();
    expect(racine.querySelectorAll('[data-element]')).toHaveLength(1);
  });

  it('le dernier mot est acquis tout de suite, et on le voit quand même mangé ; animations éteintes, rien ne vole', () => {
    const dernier: typeof jusquaMidi = (neuf, reduire) => {
      let etat = neuf;
      while (Object.keys(etat.acquis).length < etat.elements.length - 1) {
        const element = etat.etapes[etat.indexEtape].restantes[0];
        etat = reduire(etat, { type: 'deposer', element, receptacle: etat.elements.find((e: { id: string }) => e.id === element).receptacleAttendu });
      }
      return etat;
    };
    const contenuTri = lireJson<Exercice>(`contenu/exercices/${TRI}.json`).jeu.contenu as { elements: { id: string; receptacleAttendu: string }[] };
    const donner = (racine: HTMLElement): void => {
      const id = un(racine, '[data-element]').dataset['element'];
      fireEvent.click(un(racine, `[data-receptacle="${contenuTri.elements.find((e) => e.id === id)?.receptacleAttendu ?? ''}"]`));
    };
    const vive = monter(TRI, { depart: dernier, calme: false });
    donner(vive);
    expect(un(vive, '.tri-dessins').dataset['fin']).toBe('joie');
    expect(un(vive, '[data-moteur="tri"]').dataset['termine'], 'quitter maintenant ne perd rien').toBe('oui');
    expect(vive.querySelectorAll('[data-vol-du-mot]')).toHaveLength(1);
    avancer(1000);
    expect(vive.querySelectorAll('[data-vol-du-mot]')).toHaveLength(0);
    cleanup();
    const calme = monter(TRI, { depart: dernier });
    donner(calme);
    expect(un(calme, '[data-moteur="tri"]').dataset['termine']).toBe('oui');
    expect(calme.querySelectorAll('[data-vol-du-mot]')).toHaveLength(0);
  });
});

describe('T81 — éclair : les lettres qui changent s’allument dans les deux mots', () => {
  // T88 (24 déc. 2026) : la carte de comparaison couvrait le jeu. Le mot de la question et le mot touché,
  // toujours à l'écran, s'allument sur place.
  const ECLAIR = 'galeries/cristal-bp-eclair-01';
  const jouerFaux = (racine: HTMLElement): { mot: string; touche: string } => {
    const { consignes, options } = lireJson<Exercice>(`contenu/exercices/${ECLAIR}.json`).jeu.contenu as {
      consignes: { mot: string; reponse: string; options: string[] }[]; options: { id: string; libelle: string }[];
    };
    const consigne = consignes[0] as (typeof consignes)[number];
    const fausse = consigne.options.find((id) => id !== consigne.reponse) as string;
    fireEvent.click(un(racine, `[data-option="${fausse}"]`));
    expect(ditGobi(racine), 'le premier toucher éclaire : il ne juge pas').toBe('');
    fireEvent.click(un(racine, `[data-option="${fausse}"]`));
    return { mot: consigne.mot, touche: options.find((o) => o.id === fausse)?.libelle ?? '' };
  };

  it('allume le mot de la question et le mot touché, puis s’efface au geste suivant', () => {
    const racine = monter(ECLAIR);
    expect(racine.querySelector('[data-mot-compare]')).toBeNull();
    const { mot, touche } = jouerFaux(racine);
    expect(un(racine, '[data-regle-du-moment="eclair"] [data-mot-compare="lu"]').textContent).toBe(mot);
    expect(un(racine, '[data-option][data-refusee="oui"] [data-mot-compare="touche"]').textContent).toBe(touche);
    expect(racine.querySelector('[data-mot-compare] [data-lettre-allumee]')).not.toBeNull();
    expect(ditGobi(racine)).toContain(`Ce n’est pas « ${touche} ».`);
    fireEvent.pointerDown(un(racine, '.eclair-nuit'));
    expect(racine.querySelector('[data-mot-compare]'), 'l’enfant a repris la lumière').toBeNull();
    expect(racine.querySelector('[data-refusee="oui"]')).toBeNull();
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

/** T88 : une histoire en images est jugée par son film. Monte les cartes dans cet ordre, puis le lance. */
function projeter(racine: HTMLElement, ordre: readonly string[]): void {
  for (const id of ordre) fireEvent.click(un(racine, `[data-vignette="${id}"]`));
  fireEvent.click(un(racine, '[data-action="lance-film"]'));
}

describe('T81 — chrono : la carte mal rangée se voit, Gobi dit ce qui vient avant', () => {
  const ordreDe = (fichier: string): string[] => (lireJson<Exercice>(`contenu/exercices/${fichier}.json`).jeu.contenu as { consignes: { ordre: string[] }[] })
    .consignes[0]?.ordre as string[];
  const refusees = (racine: HTMLElement): (string | null)[] =>
    [...racine.querySelectorAll('[data-refusee="oui"]')].map((n) => n.getAttribute('data-vignette'));

  it('une image qui ne commence pas l’histoire', () => {
    const fichier = 'volcan/fresque-chrono-01';
    const [un1, deux, trois] = ordreDe(fichier) as [string, string, string];
    const racine = monter(fichier);
    projeter(racine, [trois, un1, deux]);
    expect(ditGobi(racine)).toBe('L’histoire ne commence pas là. Cherche le début.');
    expect(refusees(racine)).toEqual([trois]);
    fireEvent.click(un(racine, `[data-vignette="${un1}"]`));
    expect(refusees(racine), 'l’orange s’en va dès que l’enfant reprend').toEqual([]);
    expect(ditGobi(racine), 'la phrase reste écrite jusqu’au film suivant').not.toBe('');
    for (const id of [deux, trois]) fireEvent.click(un(racine, `[data-vignette="${id}"]`));
    fireEvent.click(un(racine, '[data-action="lance-film"]'));
    expect(ditGobi(racine)).toBe('');
  });

  it('une phrase qui ne commence pas l’histoire, jugée tout de suite', () => {
    const fichier = 'galeries/frise-soupe-chrono-lecture-01';
    const ordre = ordreDe(fichier);
    const racine = monter(fichier);
    fireEvent.click(un(racine, `[data-vignette="${ordre[2] ?? ''}"]`));
    expect(ditGobi(racine)).toBe('L’histoire ne commence pas là. Cherche le début.');
    expect(refusees(racine)).toEqual([ordre[2]]);
    fireEvent.click(un(racine, `[data-vignette="${ordre[0] ?? ''}"]`));
    expect(refusees(racine)).toEqual([]);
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
    expect(un(racine, '[data-cible-chemin]').textContent, 'la notice garde la position').toContain('Départ');
    expect(un(racine, '[data-retour-chemin]').textContent).toBe('');
    expect(racine.querySelector('[data-refusee="oui"]'), 'ce n’est pas une erreur').toBeNull();
    expect(un(racine, '.lieu-du-jeu__cadre').dataset['secousse']).toBe('non');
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
  const cas: readonly (readonly [string, (racine: HTMLElement) => void, Parameters<typeof Jeu>[0]['depart']?])[] = [
    [TRI, poserMal, jusquaMidi],
    ['volcan/fresque-chrono-01', (racine) => { projeter(racine, ['vignette-cochon-court', 'vignette-cochon-ruche', 'vignette-abeille-nez']); }],
    ['marais-jumeau/nenuphars-chemin-01', (racine) => { fireEvent.click(un(racine, '[data-statut-chemin="libre"]')); }],
  ];
  it.each(cas)('%s : quand Gobi la dit, le pied ne l’écrit pas une seconde fois', (fichier, geste, depart) => {
    const options = depart === undefined ? {} : { depart };
    const racine = monter(fichier, options);
    geste(racine);
    const phrase = ditGobi(racine);
    expect(phrase, 'Gobi parle').not.toBe('');
    const jeu = un(racine, '[data-moteur]');
    expect(jeu.textContent).not.toContain(phrase);
    expect(jeu.querySelector('[data-refus-texte="oui"]')).not.toBeNull();
    cleanup();
    const seul = monter(fichier, { gobi: false, ...options });
    geste(seul);
    expect(un(seul, '[data-moteur]').textContent).toContain(phrase);
  });
});
