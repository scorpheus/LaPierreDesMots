/**
 * Retour du parent du 12 oct. 2026 (tableau, E16, galeries-04) : « les mots sont dans l'ordre et
 * pas mélangés », alors que le même exercice ailleurs (E12) les mélange. Même moteur : le réducteur
 * mélange bien `etat.elements` (Alea), mais l'écran rendait `contenu.elements`, l'ordre du fichier —
 * tous les « b » puis tous les « d ». Invisible sur le décor (positions dérivées), flagrant dès que
 * le repli en grille range les mots en flux : l'ordre du fichier donne la réponse.
 *
 * T88 (24 déc. 2026) : les mots arrivent un par un. L'ordre se lit donc en jouant la partie entière.
 */
import { useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { moteurTri } from '@partage/moteurs/tri/moteur';
import { MoteurTri } from '@client/moteurs/tri/MoteurTri';
import type { ContenuTri, EtatTri } from '@partage/moteurs/tri/types';
import type { Exercice, Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const habillage = lireJson<Habillage>('contenu/habillages/galeries/grottes.habillage.json');
const contenu = lireJson<Exercice>('contenu/exercices/galeries/grottes-bd-01.json').jeu.contenu as ContenuTri;

const services: ServicesJeu = {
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

afterEach(() => {
  cleanup();
});

const contexte = { alea: aleaDeTest(), horloge: horlogeDeTest() };

function Partie({ depart }: { readonly depart: EtatTri }): ReactElement {
  const [etat, fixerEtat] = useState(depart);
  return (
    <MoteurTri contenu={contenu} habillage={habillage} etat={etat} services={services} animationsDesactivees
      emettre={(action) => { fixerEtat((avant) => moteurTri.reduire(avant, action, contexte)); }} />
  );
}

describe('tri — les mots se présentent dans l’ordre mélangé du moteur (E16)', () => {
  it('l’ordre rendu est celui de l’état, pas celui du fichier', () => {
    const etat = moteurTri.creerEtat({ contenu, habillage, alea: aleaDeTest(), horloge: horlogeDeTest() });
    const ordreEtat = etat.elements.map((e) => e.id);
    const ordreFichier = contenu.elements.map((e) => e.id);
    // Garde de la mesure : si le mélange rendait l'ordre du fichier, ce test ne prouverait rien.
    expect(ordreEtat).not.toEqual(ordreFichier);

    const { container } = render(<Partie depart={etat} />);
    const ordreRendu: string[] = [];
    for (let rang = 0; rang < contenu.elements.length; rang += 1) {
      const mots = [...container.querySelectorAll('[data-element]')];
      expect(mots, 'un seul mot à la fois').toHaveLength(1);
      const id = mots[0]?.getAttribute('data-element') ?? '';
      ordreRendu.push(id);
      fireEvent.click(container.querySelector(`[data-receptacle="${contenu.elements.find((e) => e.id === id)?.receptacleAttendu ?? ''}"]`)!);
    }
    expect(ordreRendu).toEqual(ordreEtat);
  });
});

describe('tri — rien ne désigne la réponse avant l’essai (E25)', () => {
  // Retour du parent du 12 oct. (E25) : des cases de l'étape courante s'allumaient en jaune, « un reste
  // d'avant ». Il n'y a plus de cases : aucun receveur ne doit se distinguer tant que l'aide n'est pas demandée.
  it('le doigt ne laisse pas son liseré sur le dernier receveur touché ; le clavier garde le sien', () => {
    const etat = moteurTri.creerEtat({ contenu, habillage, ...contexte });
    const { container } = render(<Partie depart={etat} />);
    const receveur = container.querySelector<HTMLElement>('[data-receptacle]')!;
    receveur.focus();
    fireEvent.click(receveur, { detail: 0 });
    expect(document.activeElement).toBe(receveur);
    fireEvent.click(receveur, { detail: 1 });
    expect(document.activeElement).not.toBe(receveur);
  });

  it('aucun receveur n’est marqué ; l’aide demandée marque le mot et celui qui le mange', () => {
    const etat = moteurTri.creerEtat({ contenu, habillage, ...contexte });
    const { container, unmount } = render(<Partie depart={etat} />);
    expect(container.querySelectorAll('[data-receptacle]')).toHaveLength(contenu.receptacles.length);
    expect(container.querySelectorAll('.aide-cible')).toHaveLength(0);
    unmount();
    const aidee = moteurTri.reduire(etat, { type: 'demanderAide' }, contexte);
    const vue = render(<Partie depart={aidee} />).container;
    const mot = vue.querySelector('[data-element].aide-cible')?.getAttribute('data-element');
    const receveurs = [...vue.querySelectorAll('.tri-panneau.aide-cible [data-receptacle]')].map((r) => r.getAttribute('data-receptacle'));
    expect(receveurs).toEqual([contenu.elements.find((e) => e.id === mot)?.receptacleAttendu]);
  });
});
