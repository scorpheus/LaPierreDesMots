/**
 * « ON N'ARRIVE PAS À DÉPLACER » — R16, et ce n'était pas un défaut tactile.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * Le père, sur tablette : « Range dans la grotte de gauche les mots avec la lettre B. En fait
 * sur la tablette, ça marche pas, on n'arrive pas à déplacer, on n'arrive pas à bien les mettre. »
 *
 * Relevé du premier jour. `grep` sur `MoteurTri.tsx` — `onPointer`, `onTouch`, `onDrag`,
 * `draggable`, `dnd-kit` — ne rendait **aucune ligne**. Ce moteur n'a jamais été un glisser :
 * c'est un tap-puis-tap.
 *
 * Le défaut était donc d'AFFORDANCE, et il était double :
 *
 *   1. `data-saisi` existait dans le DOM et **rien ne le montrait**. L'enfant tapait un mot,
 *      l'écran ne bougeait pas, il concluait que le tap n'avait pas marché — et essayait de
 *      glisser ;
 *   2. rien ne disait le geste attendu, alors que le mot « range » de la consigne en promet un
 *      autre.
 *
 * ── CE QUE CE FICHIER GARDE, ET POURQUOI PAS UNE CAPTURE ──────────────────────────────────────
 * Une capture d'écran dirait « ça a changé », jamais « l'enfant sait quoi faire ». Les cas
 * ci-dessous vérifient la PROPRIÉTÉ : un seul toucher suffit, un mot en main se voit, la question
 * reste écrite, et ce qui est donné laisse une trace. Réécrits le 24 déc. 2026 (T88) : un mot arrive à
 * la fois, et l'enfant choisit qui le mange.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { moteurTri } from '@partage/moteurs/tri/moteur';
import { MoteurTri } from '@client/moteurs/tri/MoteurTri';
import type { ActionTri, EtatTri } from '@partage/moteurs/tri/types';
import type { Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { contenuTri as contenu } from '../fixtures/moteurs/tri.js';
import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const habillage: Habillage = lireJson<Habillage>(
  'contenu/habillages/galeries/grottes.habillage.json'
);
const horloge = horlogeDeTest();
const alea = aleaDeTest();

function servicesJeuDeTest(): ServicesJeu {
  return {
    ...servicesDeTest(),
    haptique: { vibrer(): void {}, disponible: false },
    retour: {
      async depotCorrect(): Promise<void> {},
      async depotRefuse(): Promise<void> {},
      async palierFranchi(): Promise<void> {},
      reinitialiserSerie(): void {},
      animationsDesactivees: true
    }
  };
}
const services = servicesJeuDeTest();

function Harnais(): ReactElement {
  const [etat, fixerEtat] = useState<EtatTri>(() =>
    moteurTri.creerEtat({ contenu, habillage, alea, horloge })
  );
  const emettre = useCallback((action: ActionTri) => {
    fixerEtat((precedent) => moteurTri.reduire(precedent, action, { alea, horloge }));
  }, []);
  return (
    <MoteurTri
      contenu={contenu}
      habillage={habillage}
      etat={etat}
      emettre={emettre}
      services={services}
      animationsDesactivees
    />
  );
}

afterEach(() => {
  cleanup();
});

/** Les déclarations de la règle de `tri.css` dont le sélecteur est exactement `selecteur`. */
const declarationsCss = (selecteur: string): string => {
  const css = readFileSync(resolve(process.cwd(), 'client/src/moteurs/tri/tri.css'), 'utf8');
  const debut = css.indexOf(`${selecteur} {`);
  if (debut < 0) return '';
  return css.slice(css.indexOf('{', debut), css.indexOf('}', debut));
};

const premierElement = (racine: HTMLElement): HTMLElement =>
  racine.querySelector<HTMLElement>('[data-element]') as HTMLElement;

describe('R16 — l’enfant VOIT quoi faire, et le toucher suffit', () => {
  it('un seul toucher sur le receveur donne le mot : tirer est un plus, jamais une condition', () => {
    const { container } = render(<Harnais />);
    expect(container.querySelectorAll('[draggable="true"]')).toHaveLength(0);
    const mot = premierElement(container);
    expect(mot.tagName).toBe('BUTTON');
    const id = mot.getAttribute('data-element');
    const attendu = contenu.elements.find((e) => e.id === id)?.receptacleAttendu ?? '';
    fireEvent.click(container.querySelector(`[data-receptacle="${attendu}"]`) as Element);
    expect(container.querySelector(`[data-mot-range="${String(id)}"]`)).not.toBeNull();
  });

  it('LE DÉFAUT — un mot pris se voit', () => {
    const { container } = render(<Harnais />);
    const element = premierElement(container);
    expect(element.getAttribute('data-saisi')).toBe('non');

    fireEvent.click(element);
    expect(element.getAttribute('data-saisi')).toBe('oui');
    // La mise en évidence vit dans `tri.css`, sur `[data-saisi='oui']`.
    expect(
      declarationsCss("[data-moteur='tri'] .tri-mot[data-saisi='oui']"),
      'le mot est « en main » dans l’état et RIEN ne le montre : c’est le défaut exact que le ' +
        'père a rencontré — il a cru que son tap n’avait pas marché'
    ).toContain('outline');
  });

  it('un tap tactile (pointerdown, pointerup, puis son clic) prend le mot sans exiger un glisser', () => {
    const { container } = render(<Harnais />);
    const element = premierElement(container);
    fireEvent.pointerDown(element, { pointerId: 1, isPrimary: true, button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(element, { pointerId: 1, isPrimary: true, button: 0, clientX: 10, clientY: 10 });
    fireEvent.click(element, { detail: 1 });
    expect(element.getAttribute('data-saisi')).toBe('oui');
  });

  it('la question reste écrite, mot en main ou non : elle est la phrase exacte du contenu', () => {
    // T88 : la petite phrase de geste (« Touche un mot ») a quitté l'écran ; la question la remplace.
    const { container } = render(<Harnais />);
    const question = (): string => container.querySelector('[data-regle-du-moment="tri"]')?.textContent ?? '';
    const texte = contenu.consignes[0]?.texte ?? '';
    expect(texte).not.toBe('');
    expect(question()).toContain(texte);
    fireEvent.click(premierElement(container));
    expect(question()).toContain(texte);
  });

  it('les réceptacles s’annoncent quand ils attendent quelque chose, et pas avant', () => {
    const { container } = render(<Harnais />);
    const receptacle = (): Element =>
      container.querySelector('[data-receptacle]') as Element;

    expect(receptacle().getAttribute('data-attend')).toBe('non');
    fireEvent.click(premierElement(container));
    expect(receptacle().getAttribute('data-attend')).toBe('oui');
  });

  it('le mot qui arrive et ce que chacun reçoit sont dits aux lecteurs d’écran', () => {
    const { container } = render(<Harnais />);
    expect(premierElement(container).closest('[aria-live="polite"]')).not.toBeNull();
    const noms = [...container.querySelectorAll('[data-receptacle]')].map((r) => r.getAttribute('aria-label') ?? '');
    expect(noms).toHaveLength(contenu.receptacles.length);
    contenu.receptacles.forEach((r, rang) => { expect(noms[rang]).toContain(r.critere); });
  });

  it('un mot donné laisse une trace qui ne se reprend jamais (R14)', () => {
    const { container } = render(<Harnais />);
    const id = premierElement(container).getAttribute('data-element') ?? '';
    const attendu = contenu.elements.find((e) => e.id === id)?.receptacleAttendu ?? '';
    const rang = contenu.receptacles.findIndex((r) => r.id === attendu);
    const dessin = (): HTMLElement => container.querySelectorAll<HTMLElement>('.tri-receveur')[rang] as HTMLElement;
    const largeur = (): number => Number.parseFloat((dessin().querySelector('.tri-dessin') as HTMLElement).style.inlineSize);
    const avant = largeur();
    fireEvent.click(container.querySelector(`[data-receptacle="${attendu}"]`) as Element);
    expect(dessin().getAttribute('data-recus')).toBe('1');
    expect(largeur(), 'la bête a grossi').toBeGreaterThan(avant);
    expect(container.querySelector(`[data-mot-range="${id}"]`)?.textContent).toContain(contenu.elements.find((e) => e.id === id)?.libelle);
  });
});
