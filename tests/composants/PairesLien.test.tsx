/** T85 : la fin commune s'allume et reste écrite ; deux mots qui ne vont pas ensemble disent pourquoi. */
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Habillage } from '@pierre/partage';
import { moteurPaires } from '@partage/moteurs/paires/moteur';
import type { ActionPaires, ContenuPaires, EtatPaires } from '@partage/moteurs/paires/types';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import { MoteurPaires } from '@client/moteurs/paires/MoteurPaires';
import type { ServicesJeu } from '@client/moteurs/types';
import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const lire = (f: string): ContenuPaires => lireJson<{ jeu: { contenu: ContenuPaires } }>(`contenu/exercices/${f}.json`).jeu.contenu;
const habillage = lireJson<Habillage>('contenu/habillages/marais-jumeau/coquillages.habillage.json');
const horloge = horlogeDeTest();
const alea = aleaDeTest();
const services = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {},
    async palierFranchi(): Promise<void> {}, reinitialiserSerie(): void {}, animationsDesactivees: true,
  },
} as ServicesJeu;

function Jeu({ contenu, avecGobi }: { contenu: ContenuPaires; avecGobi: boolean }): ReactElement {
  const [etat, fixer] = useState<EtatPaires>(() => moteurPaires.creerEtat({ contenu, habillage, alea, horloge }));
  const [dit, fixerDit] = useState<string | null>(null);
  const emettre = useCallback((action: ActionPaires) => {
    horloge.avancer({ secondes: 1 });
    fixer((avant) => moteurPaires.reduire(avant, action, { alea, horloge }));
  }, []);
  const jeu = <MoteurPaires contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees />;
  return (
    <div>
      <p data-gobi-test="oui">{dit}</p>
      {avecGobi ? <FournisseurExplicationRefus recevoir={fixerDit}>{jeu}</FournisseurExplicationRefus> : jeu}
    </div>
  );
}

function monter(contenu: ContenuPaires, avecGobi = true): {
  toucher: (...mots: string[]) => void; allumees: () => string[]; ordre: () => string[]; gobi: () => string; pied: () => string;
} {
  const { container } = render(<Jeu contenu={contenu} avecGobi={avecGobi} />);
  return {
    toucher: (...mots) => {
      for (const mot of mots) fireEvent.click(container.querySelector<HTMLElement>(`[data-carte="${contenu.cartes.find((c) => c.libelle === mot)!.id}"]`)!);
    },
    allumees: () => [...container.querySelectorAll('[data-partie-allumee]')]
      .map((p) => `${p.closest('[data-carte]')!.textContent!}:${p.textContent!}`).sort(),
    ordre: () => [...container.querySelectorAll('[data-carte]')].map((c) => `${c.getAttribute('data-carte')!}=${c.textContent!}`),
    gobi: () => container.querySelector('[data-gobi-test]')!.textContent ?? '',
    pied: () => container.querySelector('[data-refus-texte] .message-stable__texte')!.textContent ?? '',
  };
}

afterEach(cleanup);
const rimes = lire('galeries/echos-rimes-paires-01');

describe('paires : pourquoi deux mots vont ensemble', () => {
  it('une paire trouvée allume sa fin, l’écrit dessous, et la garde', () => {
    const j = monter(rimes);
    const avant = j.ordre();
    j.toucher('lapin', 'sapin');
    expect(j.allumees()).toEqual(['lapin:in', 'sapin:in']);
    expect(j.pied()).toBe('lapin, sapin : la même fin, in.');
    j.toucher('lune', 'prune');
    expect(j.allumees()).toEqual(['lapin:in', 'lune:une', 'prune:une', 'sapin:in']);
    expect(j.pied()).toBe('lune, prune : la même fin, une.');
    expect(j.ordre(), 'mêmes cartes, mêmes mots, même ordre').toEqual(avant);
  });

  it('deux mots qui ne vont pas ensemble montrent leurs deux fins, le temps de les comparer', () => {
    const j = monter(rimes);
    j.toucher('lapin', 'bouton');
    expect(j.gobi()).toBe('« lapin » finit par in. « bouton » finit par on.');
    expect(j.allumees()).toEqual(['bouton:on', 'lapin:in']);
    expect(j.pied(), 'Gobi le dit, le pied ne le répète pas').toBe('');
    j.toucher('lapin');
    expect(j.gobi()).toBe('');
    expect(j.allumees()).toEqual([]);
  });

  it('Gobi parle des cartes dans l’ordre où l’enfant les touche', () => {
    const j = monter(rimes);
    j.toucher('bouton', 'lapin');
    expect(j.gobi()).toBe('« bouton » finit par on. « lapin » finit par in.');
  });

  it('un refus ne retire pas le lien des paires trouvées ; il se relit ensuite', () => {
    const j = monter(rimes);
    j.toucher('lapin', 'sapin', 'lune', 'bouton');
    expect(j.allumees()).toEqual(['bouton:on', 'lapin:in', 'lune:une', 'sapin:in']);
    j.toucher('lune');
    expect(j.allumees()).toEqual(['lapin:in', 'sapin:in']);
    expect(j.pied()).toBe('lapin, sapin : la même fin, in.');
  });

  it('contraires : une phrase vraie, rien à allumer', () => {
    const j = monter(lire('marais-jumeau/coquillages-contraires-paires-01'));
    j.toucher('chaud', 'bas');
    expect(j.gobi()).toBe('« chaud » et « bas » ne sont pas des contraires.');
    j.toucher('chaud', 'froid');
    expect(j.pied()).toBe('Le feu est chaud, la neige est froide.');
    expect(j.allumees()).toEqual([]);
  });

  it('monté seul, le moteur écrit la phrase dans son pied', () => {
    const j = monter(rimes, false);
    j.toucher('lapin', 'bouton');
    expect(j.pied()).toBe('« lapin » finit par in. « bouton » finit par on.');
  });
});
