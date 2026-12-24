/**
 * Le moteur `chrono` monté isolément — annexe T § T1 : « un test par moteur pour : bonne
 * réponse, mauvaise réponse, aide de Gobi, double-tap rapide ».
 *
 * Le composant de L2-E est **contrôlé** (contrat v1 § 4.4) : il reçoit `etat` et `emettre`.
 * Le harnais ci-dessous referme la boucle avec le VRAI réducteur `moteurChrono.reduire`, de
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

import { moteurChrono } from '@partage/moteurs/chrono/moteur';
import { alignerEmplacementsChrono, MoteurChrono } from '@client/moteurs/chrono/MoteurChrono';
import type {
  ActionChrono,
  ContenuChrono,
  EtatChrono,
} from '@partage/moteurs/chrono/types';
import type { Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const CHEMIN_HABILLAGE = 'contenu/habillages/cite-des-histoires/pellicule.habillage.json';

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

import { contenuChrono } from '../fixtures/moteurs/chrono.js';

const contenu = contenuChrono;

/**
 * Le harnais expose le résumé et la progression en `data-*`. C'est volontaire : les
 * assertions portent alors sur ce que le composant DONNE À VOIR et sur ce que le moteur
 * CALCULE, jamais sur un état interne qu'aucun écran ne montrerait.
 */
function Harnais({ contenu = contenuChrono }: { readonly contenu?: ContenuChrono }): ReactElement {
  const [etat, setEtat] = useState<EtatChrono>(() =>
    moteurChrono.creerEtat({ contenu, habillage, alea, horloge }),
  );
  const emettre = useCallback((action: ActionChrono) => {
    setEtat((precedent) => moteurChrono.reduire(precedent, action, { alea, horloge }));
  }, []);

  const resume = moteurChrono.resume(etat);
  const progression = moteurChrono.progression(etat);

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
          emettre({ type: 'ecouterConsigne' } as never);
        }}
      />
      <button
        type="button"
        data-harnais-action="aide"
        onClick={() => {
          emettre({ type: 'demanderAide' } as never);
        }}
      />
      <MoteurChrono
        contenu={contenu}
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

function harnais(racine: HTMLElement): HTMLElement {
  const noeud = racine.querySelector<HTMLElement>('[data-harnais="oui"]');
  expect(noeud).not.toBeNull();
  return noeud as HTMLElement;
}

afterEach(() => {
  cleanup();
});

describe('moteur chrono', () => {
  it('centre les cartes avec le même haut et la même hauteur', () => {
    const emplacements = [
      { cle: 'a', x: 100, y: 80, boite: { largeur: 120, hauteur: 120 } },
      { cle: 'b', x: 300, y: 40, boite: { largeur: 120, hauteur: 160 } },
      { cle: 'c', x: 500, y: 100, boite: { largeur: 120, hauteur: 140 } },
    ] as const;
    const alignes = alignerEmplacementsChrono(emplacements, {
      xMin: 0,
      yMin: 0,
      xMax: 900,
      yMax: 400,
    });
    expect(alignes.map((e) => e.y - e.boite.hauteur / 2)).toEqual([0, 0, 0]);
    expect(alignes.map((e) => e.boite.hauteur)).toEqual([160, 160, 160]);
    expect(alignes.map((e) => e.x)).toEqual([306, 450, 594]);
    expect(alignes[1]?.x).toBe(450);
  });

  it("affiche l'image et la légende d'une vignette narrative", () => {
    const { container } = render(<Harnais />);
    const vignette = container.querySelector<HTMLElement>('[data-vignette="vig-reveil"]');
    const image = vignette?.querySelector<HTMLImageElement>('img[data-illustration-vignette="oui"]');

    expect(image).not.toBeNull();
    expect(image?.getAttribute('src')).toContain('assets/vignettes/reveil.png');
    expect(vignette?.textContent).toContain('il se réveille');
    // L'image précède la légende dans la carte ; la disposition en colonne vient de chrono.css.
    expect(vignette?.firstElementChild).toBe(image);
    expect(vignette?.lastElementChild?.tagName).toBe('SPAN');
  });

  it('la frise accueille une vignette glissée : elle est enregistrée comme cible de dépôt', () => {
    // Sans cible, `ZoneDeGlisser` ne reçoit jamais de dépôt : glisser une image ne faisait rien.
    const { container } = render(<Harnais />);
    const frise = container.querySelector('[data-fentes="histoire"]');
    expect(frise?.getAttribute('data-survolee')).toBe('non');
  });

  // T10 — refait pour le repère commun, SANS perdre l'exigence du 3 septembre (pas de numéro
  // d'étape ni de fraction : Docs/correctif-chronologies-2026-09-03.md). La règle du geste
  // (« Range les images dans le bon ordre ») est dans la barre de consigne de l'écran.
  it('affiche ce qui reste à ranger dans le repère commun, sans compteur d’étape', () => {
    const { container } = render(<Harnais />);
    const cartouche = container.querySelector('[data-repere-etape="chrono"]');
    expect(cartouche).not.toBeNull();
    expect(cartouche?.textContent).not.toMatch(/Étape|rangée|\d+\s*\/\s*\d+/i);
    expect(cartouche?.textContent).toContain('3 images');
  });

  it('donne une consigne courte et compréhensible sans compteur technique', () => {
    const { container } = render(<Harnais />);
    const cartouche = container.querySelector('[data-repere-etape="chrono"]');
    expect(cartouche?.textContent).toContain('3 images à ranger.');
    expect(cartouche?.textContent).not.toContain('0 / 3');
  });

  it('T87 — une histoire en phrases : chaque phrase rangée reste lisible, dans l’ordre, et l’aide montre la suite', () => {
    const { jeu } = lireJson<{ jeu: { contenu: ContenuChrono } }>('contenu/exercices/volcan/fresque-chrono-lecture-01.json');
    const { container } = render(<Harnais contenu={jeu.contenu} />);
    const ordre = jeu.contenu.consignes[0]?.ordre ?? [];
    const phrase = (id: string): string => jeu.contenu.vignettes.find((v) => v.id === id)?.libelle ?? '';
    expect(ordre.length).toBeGreaterThan(2);
    // La dernière phrase clôt l'histoire et ouvre la suivante : on s'arrête juste avant.
    for (const [rang, id] of ordre.slice(0, -1).entries()) {
      taper(container, ['[data-harnais-action="aide"]']);
      expect(container.querySelector('.aide-cible')?.getAttribute('data-vignette')).toBe(id);
      taper(container, [`[data-vignette="${id}"]`]);
      const lues = [...container.querySelectorAll('.chrono-fente__phrase')].map((n) => n.textContent);
      expect(lues).toEqual(ordre.slice(0, rang + 1).map(phrase));
    }
  });

  it('raconte le lancer de balle dans un ordre causal', () => {
    const exercice = lireJson<{
      jeu: { contenu: { consignes: Array<{ id: string; recit: string; ordre: string[] }> } };
    }>('contenu/exercices/galeries/frise-chrono-01.json');
    const consigne = exercice.jeu.contenu.consignes.find((c) => c.id === 'c2');
    expect(consigne).toBeDefined();
    expect(consigne?.recit).toBe(
      'Le chien regarde la balle dans la main de la dame. La dame lance la balle au loin. Le chien rapporte la balle à la dame.',
    );
    expect(consigne?.ordre).toEqual([
      'vignette-balle-tenue',
      'vignette-balle-lancee',
      'vignette-balle-rapportee',
    ]);
  });
  it('le contenu de ce test est conforme au schéma que le moteur publie', () => {
    const ajv = new (Ajv2020 as unknown as {
      new (options?: Record<string, unknown>): { compile(s: unknown): (d: unknown) => boolean };
    })({ allErrors: true, strict: false });
    const valider = ajv.compile(moteurChrono.schemaContenu);
    expect(valider(contenu)).toBe(true);
  });

  it('l’habillage lu sur disque déclare bien ce moteur', () => {
    expect(habillage.moteurs).toContain('chrono');
  });

  it('bonne réponse : l’étape avance, aucune erreur, aucun écran d’échec', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-vignette="vig-reveil"]', '[data-vignette="vig-sortie"]', '[data-vignette="vig-lune"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-etapes-finies')).toBe('1');
    // R14, traduite mécaniquement : ce sélecteur ne doit JAMAIS rien trouver.
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
  });

  it('mauvaise réponse : une erreur comptée, rien de rouge, la tentative reste réussie', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-vignette="vig-lune"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('1');
    expect(h.getAttribute('data-reussi')).toBe('true');
    expect(container.querySelector('[data-etat="echec"]')).toBeNull();
    // D23 : un refus de lecture journalise l'étiquette attendue et celle qui a été lue.
    // Sans ce champ, le top 10 du dashboard serait vide et personne ne s'en apercevrait.
    expect(h.getAttribute('data-confusion')).toBe('il se réveille>il regarde la lune');
  });

  it('aide de Gobi : exactement le palier `indice`, jamais davantage', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="chrono"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
    // Deuxième appel : l'escalade est monotone, elle ne saute pas au palier suivant.
    taper(container, ['[data-harnais-action="aide"]']);
    expect(container.querySelector('[data-moteur="chrono"]')?.getAttribute('data-aide')).toBe(
      'indice',
    );
  });

  it('double-tap : le second appui ne compte aucune erreur', () => {
    const { container } = render(<Harnais />);
    taper(container, [
      '[data-vignette="vig-reveil"]',
      '[data-vignette="vig-reveil"]',
      '[data-vignette="vig-sortie"]',
      '[data-vignette="vig-lune"]',
    ]);
    expect(harnais(container).getAttribute('data-erreurs')).toBe('0');
  });

  it('réécouter est gratuit : aucune erreur, aucun palier d’aide', () => {
    const { container } = render(<Harnais />);
    taper(container, ['[data-harnais-action="ecouter"]', '[data-harnais-action="ecouter"]']);
    const h = harnais(container);
    expect(h.getAttribute('data-erreurs')).toBe('0');
    expect(h.getAttribute('data-aide-resume')).toBe('aucune');
  });
});
