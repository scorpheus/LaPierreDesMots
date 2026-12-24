/**
 * Le moteur `eclair` monté isolément — annexe T § T1 : « un test par moteur pour : bonne
 * réponse, mauvaise réponse, aide de Gobi, double-tap rapide ».
 *
 * Le composant de L2-E est **contrôlé** (contrat v1 § 4.4) : il reçoit `etat` et `emettre`.
 * Le harnais ci-dessous referme la boucle avec le VRAI réducteur `moteurEclair.reduire`, de
 * sorte que ce fichier teste l'assemblage réel logique + rendu, pas une maquette.
 *
 * PREMIER CAS, ET IL N'EST PAS DÉCORATIF : la fixture est validée par le schéma que le moteur
 * publie lui-même. Sans lui, un test pourrait passer sur un contenu qu'aucun exercice réel ne
 * pourra jamais avoir — c'est-à-dire ne rien prouver du tout.
 *
 * L'habillage n'est PAS fabriqué : il est lu sur disque, parmi les trois écrits pour ce
 * moteur. Un test qui invente son décor ne dit rien de celui qui atteint l'enfant.
 */
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';

import { moteurEclair } from '@partage/moteurs/eclair/moteur';
import { MoteurEclair } from '@client/moteurs/eclair/MoteurEclair';
import type {
  ActionEclair,
  EtatEclair,
} from '@partage/moteurs/eclair/types';
import type { Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const CHEMIN_HABILLAGE = 'contenu/habillages/clairiere/luciole.habillage.json';

const habillage: Habillage = lireJson<Habillage>(CHEMIN_HABILLAGE);
const horloge = horlogeDeTest();
const alea = aleaDeTest();

/**
 * `ServicesJeu` gagne `haptique` et `retour` par L2-A, que `preparation.ts` (lot L-G, NON
 * réattribué par cette campagne) ne sait pas encore construire. On complète ici, et on passe
 * par une variable intermédiaire : assigner un littéral déclencherait le contrôle des
 * propriétés en trop tant que L2-A n'a pas rendu, et ce fichier ne compilerait ni avant, ni
 * après. Écart signalé dans le rapport de lot.
 */
function servicesJeuDeTest(): ServicesJeu {
  const assemble = {
    ...servicesDeTest(),
    haptique: { vibrer(): void {}, disponible: false },
    retour: {
      async depotCorrect(): Promise<void> {},
      async depotRefuse(): Promise<void> {},
      async palierFranchi(): Promise<void> {},
      reinitialiserSerie(): void {},
      animationsDesactivees: true,
    },
  };
  return assemble;
}

const services = servicesJeuDeTest();

import { contenuEclair as contenu, contenuEclairDeuxEtapes } from '../fixtures/moteurs/eclair.js';

/**
 * Le harnais expose le résumé et la progression en `data-*`. C'est volontaire : les
 * assertions portent alors sur ce que le composant DONNE À VOIR et sur ce que le moteur
 * CALCULE, jamais sur un état interne qu'aucun écran ne montrerait.
 */
function Harnais({
  animationsDesactivees = true,
  contenuTest = contenu,
}: {
  readonly animationsDesactivees?: boolean;
  readonly contenuTest?: typeof contenu;
} = {}): ReactElement {
  const [etat, setEtat] = useState<EtatEclair>(() =>
    moteurEclair.creerEtat({ contenu: contenuTest, habillage, alea, horloge }),
  );
  const emettre = useCallback((action: ActionEclair) => {
    setEtat((precedent) => moteurEclair.reduire(precedent, action, { alea, horloge }));
  }, []);

  const resume = moteurEclair.resume(etat);
  const progression = moteurEclair.progression(etat);

  return (
    <div
      data-harnais="oui"
      data-erreurs={String(resume.nbErreurs)}
      data-reussi={String(resume.reussi)}
      data-aide-resume={resume.aideUtilisee}
      data-etapes-finies={String(
        etat.etapes.filter((e) => e.finMs !== null).length,
      )}
      data-avancement={progression.avancement.toFixed(3)}
      data-confusion={
        etat.etapes
          .map((e) => (e.confusion === null ? '' : `${e.confusion.attendu}>${e.confusion.rendu}`))
          .filter((c) => c !== '')
          .join(',')
      }
    >
      {/* PRISES DU HARNAIS — R10. « Écouter » et « Gobi » ont quitté les moteurs : ils
          appartiennent à l'écran, qui monte les VRAIS (BoutonEcouter joue le clip et disparaît
          sans clip, D42 ; <Gobi> porte la même prise data-action="aide"). Les onze boutons que
          les moteurs rendaient étaient muets — leur onClick n'appelait jamais le service de
          voix. Ces deux prises-ci gardent les propriétés du RÉDUCTEUR, qui n'ont pas changé :
          réécouter ne coûte ni erreur ni palier (R15), l'aide s'escalade sans sauter. Elles
          sont nommées data-harnais-action pour qu'on ne les confonde jamais avec un contrôle
          du produit. */}
      <button
        type="button"
        data-harnais-action="ecouter"
        onClick={() => {
          emettre({ type: 'ecouterConsigne' } as ActionEclair);
        }}
      />
      <button
        type="button"
        data-harnais-action="aide"
        onClick={() => {
          emettre({ type: 'demanderAide' } as ActionEclair);
        }}
      />
      <MoteurEclair
        contenu={contenuTest}
        habillage={habillage}
        etat={etat}
        emettre={emettre}
        services={services}
        animationsDesactivees={animationsDesactivees}
      />
    </div>
  );
}

/**
 * Le MÊME harnais, sur un contenu à DEUX étapes.
 *
 * Il existe parce que la fixture principale n'en porte qu'une : répondre y termine l'exercice,
 * et le passage d'une consigne à la suivante — l'état où vivait le défaut trouvé en jouant —
 * n'était traversé par aucun test du dépôt.
 */
function HarnaisDeuxEtapes(): ReactElement {
  const [etat, setEtat] = useState<EtatEclair>(() =>
    moteurEclair.creerEtat({ contenu: contenuEclairDeuxEtapes, habillage, alea, horloge }),
  );
  const emettre = useCallback((action: ActionEclair) => {
    setEtat((precedent) => moteurEclair.reduire(precedent, action, { alea, horloge }));
  }, []);
  return (
    <div data-harnais="oui" data-etapes-finies={String(etat.etapes.filter((e) => e.finMs !== null).length)}>
      <MoteurEclair
        contenu={contenuEclairDeuxEtapes}
        habillage={habillage}
        etat={etat}
        emettre={emettre}
        services={services}
        animationsDesactivees
      />
    </div>
  );
}

/**
 * Tape sur les cibles, dans l'ordre. `fireEvent` et non `element.click()` : Testing Library
 * enveloppe l'événement dans `act()`, sans quoi React 19 ne vide pas sa file de rendu et le
 * DOM lu juste après serait celui d'AVANT le geste. Onze suites l'ont appris d'un coup.
 */
function taper(racine: HTMLElement, selecteurs: readonly string[]): void {
  for (const selecteur of selecteurs) {
    const cible = racine.querySelector<HTMLElement>(selecteur);
    expect(cible, `cible introuvable : ${selecteur}`).not.toBeNull();
    if (cible !== null) fireEvent.click(cible);
  }
}

/** Le geste de la lampe : un premier toucher éclaire le mot, le second le choisit. */
function choisir(racine: HTMLElement, option: string): void {
  taper(racine, [`[data-option="${option}"]`, `[data-option="${option}"]`]);
}

function harnais(racine: HTMLElement): HTMLElement {
  const noeud = racine.querySelector<HTMLElement>('[data-harnais="oui"]');
  expect(noeud).not.toBeNull();
  return noeud as HTMLElement;
}

afterEach(() => {
  cleanup();
});

describe('moteur eclair', () => {
  it('le contenu de ce test est conforme au schéma que le moteur publie', () => {
    const ajv = new (Ajv2020 as unknown as {
      new (options?: Record<string, unknown>): { compile(s: unknown): (d: unknown) => boolean };
    })({ allErrors: true, strict: false });
    const valider = ajv.compile(moteurEclair.schemaContenu);
    expect(valider(contenu)).toBe(true);
  });

  it('l’habillage lu sur disque déclare bien ce moteur', () => {
    expect(habillage.moteurs).toContain('eclair');
  });

  it('bonne réponse : l’étape avance, aucune erreur, aucun écran d’échec', () => {
    const { container } = render(<Harnais />);
    choisir(container, 'opt-roue');
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-etapes-finies')).toBe('1');
    // R14, traduite mécaniquement : ce sélecteur ne doit JAMAIS rien trouver.
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
  });

  it('mauvaise réponse : une erreur comptée, rien de rouge, la tentative reste réussie', () => {
    const { container } = render(<Harnais />);
    choisir(container, 'opt-rue');
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('1');
    expect(h.getAttribute('data-reussi')).toBe('true');
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
    // D23 : un refus de lecture journalise l'étiquette attendue et celle qui a été lue.
    // Sans ce champ, le top 10 du dashboard serait vide et personne ne s'en apercevrait.
    expect(h.getAttribute('data-confusion')).toBe('roue>rue');
  });

  it('aide de Gobi : exactement le palier `indice`, jamais davantage', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="eclair"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
    // Deuxième appel : l'escalade est monotone, elle ne saute pas au palier suivant.
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="eclair"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
  });

  it('double-tap : le second appui ne compte aucune erreur', () => {
    const { container } = render(<Harnais />);
    choisir(container, 'opt-roue');
    choisir(container, 'opt-roue');
    expect(harnais(container).getAttribute('data-erreurs')).toBe('0');
  });

  it('réécouter est gratuit : aucune erreur, aucun palier d’aide', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="ecouter"]', '[data-harnais-action="ecouter"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-aide-resume')).toBe('aucune');
  });

  // ------------------------------------------------------------------ T88 : la lampe dans la nuit

  const option = (racine: HTMLElement, id: string): HTMLElement =>
    racine.querySelector<HTMLElement>(`[data-option="${id}"]`) as HTMLElement;

  it('le premier toucher éclaire le mot sans le juger, le second le choisit', () => {
    const { container } = render(<Harnais />);
    expect(container.querySelector('[data-eclairee="oui"]'), 'au départ, aucun mot n’est éclairé').toBeNull();
    fireEvent.pointerDown(option(container, 'opt-rue'));
    fireEvent.click(option(container, 'opt-rue'));
    expect(option(container, 'opt-rue').getAttribute('data-eclairee')).toBe('oui');
    expect(harnais(container).getAttribute('data-erreurs')).toBe('0');

    // Passer à l'autre mot l'éclaire à son tour : rien n'est choisi par ricochet.
    fireEvent.pointerDown(option(container, 'opt-roue'));
    fireEvent.click(option(container, 'opt-roue'));
    expect(option(container, 'opt-roue').getAttribute('data-eclairee')).toBe('oui');
    expect(option(container, 'opt-rue').getAttribute('data-eclairee')).toBe('non');
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('0');

    fireEvent.pointerDown(option(container, 'opt-roue'));
    fireEvent.click(option(container, 'opt-roue'));
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('1');
  });

  it('la souris éclaire en passant : un clic suffit alors', () => {
    const { container } = render(<Harnais />);
    fireEvent.pointerMove(option(container, 'opt-roue'));
    expect(option(container, 'opt-roue').getAttribute('data-eclairee')).toBe('oui');
    fireEvent.pointerDown(option(container, 'opt-roue'));
    fireEvent.click(option(container, 'opt-roue'));
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('1');
  });

  it('au clavier, le mot qui reçoit le focus s’éclaire et Entrée le choisit', () => {
    const { container } = render(<Harnais />);
    fireEvent.keyDown(option(container, 'opt-roue'), { key: 'Tab' });
    fireEvent.focus(option(container, 'opt-roue'));
    expect(option(container, 'opt-roue').getAttribute('data-eclairee')).toBe('oui');
    // Entrée sur un bouton : le navigateur émet un clic, sans pointeur.
    fireEvent.click(option(container, 'opt-roue'));
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('1');
  });

  it('la règle montre le mot à trouver, et change avec l’étape ; le repère ne le dit jamais', () => {
    const { container } = render(<HarnaisDeuxEtapes />);
    const etape = (): HTMLElement | null => container.querySelector('[data-repere-etape="eclair"]');
    const demande = (): string | null | undefined =>
      container.querySelector('[data-regle-du-moment="eclair"] [data-mot-demande]')?.textContent;
    expect(demande()).toBe('roue');
    expect(etape()?.textContent).toContain('Étape 1 sur 2');
    expect(etape()?.textContent).not.toContain('roue');

    choisir(container, 'opt-roue');
    expect(demande()).toBe('boule');
    expect(container.querySelector('[data-regle-du-moment="eclair"]')?.getAttribute('data-nouvelle-etape')).toBe('oui');
    expect(etape()?.textContent).toContain('Étape 2 sur 2');
    // T10 — le changement d'étape est signalé par le cadre du repère.
    expect(etape()?.getAttribute('data-nouvelle-etape')).toBe('oui');
    expect(etape()?.textContent).not.toContain('boule');
  });

  it('LE PASSAGE D’ÉTAPE — la lumière repart : aucun mot n’est déjà éclairé, un seul toucher ne choisit rien', () => {
    const { container } = render(<HarnaisDeuxEtapes />);
    choisir(container, 'opt-roue');
    expect(container.querySelector('[data-eclairee="oui"]')).toBeNull();
    taper(container, ['[data-option="opt-boule"]']);
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('1');
    taper(container, ['[data-option="opt-boule"]']);
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('2');
  });

  it('le noir se remplit avec les mots des autres questions, et un tel mot est refusé comme un autre', () => {
    const { container } = render(<HarnaisDeuxEtapes />);
    const ids = [...container.querySelectorAll('[data-option]')].map((o) => o.getAttribute('data-option'));
    expect(ids.slice().sort()).toEqual(['opt-boule', 'opt-poule', 'opt-roue', 'opt-rue']);
    choisir(container, 'opt-poule');
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('0');
    expect(option(container, 'opt-poule').getAttribute('data-refusee')).toBe('oui');
    expect(container.querySelector('[data-refus-texte="oui"]')?.textContent).toContain('« poule »');
  });

  it('quand la nuit se lève, le mot trouvé reste là un instant et plus rien ne se touche', () => {
    const { container } = render(<Harnais animationsDesactivees={false} />);
    choisir(container, 'opt-roue');
    expect(container.querySelector('.eclair-nuit')?.getAttribute('data-jour')).toBe('oui');
    expect(option(container, 'opt-roue').getAttribute('data-trouvee')).toBe('oui');
    choisir(container, 'opt-rue');
    expect(harnais(container).getAttribute('data-erreurs')).toBe('0');
  });

  it('un son se cherche dans le mot écrit : aucune pastille du noir ne donne un autre son du mot', () => {
    const contenuVoyelles = {
      ...contenu,
      consignes: contenu.consignes.map((consigne) => ({
        ...consigne, texte: 'Quel son entends-tu dans ce mot ?', mot: 'papa', options: ['opt-a', 'opt-i'], reponse: 'opt-a',
      })),
      options: [
        { id: 'opt-a', libelle: 'a', bonne: true, confusionAvec: null },
        { id: 'opt-i', libelle: 'i', bonne: false, confusionAvec: 'a' },
      ],
    };
    const { container } = render(<Harnais contenuTest={contenuVoyelles} />);
    expect(container.querySelector('[data-regle-du-moment="eclair"]')?.textContent).toMatch(/^Quel son entends-tu dans «\s?papa\s?»\s?\?$/u);
    choisir(container, 'opt-i');
    expect(harnais(container).getAttribute('data-erreurs')).toBe('1');
    choisir(container, 'opt-a');
    expect(harnais(container).getAttribute('data-etapes-finies')).toBe('1');
  });
});
