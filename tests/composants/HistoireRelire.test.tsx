/** T82 : après une erreur, la phrase du récit s'allume et Gobi y renvoie. Exercice livré E09. */
import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Habillage } from '@pierre/partage';
import { moteurHistoire } from '@partage/moteurs/histoire/moteur';
import type { ActionHistoire, ContenuHistoire, EtatHistoire } from '@partage/moteurs/histoire/types';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import { MoteurHistoire } from '@client/moteurs/histoire/MoteurHistoire';
import type { ServicesJeu } from '@client/moteurs/types';
import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const lire = (f: string): ContenuHistoire => lireJson<{ jeu: { contenu: ContenuHistoire } }>(`contenu/exercices/${f}.json`).jeu.contenu;
const cabane = lire('clairiere/veillee-histoire-01');
const habillage = lireJson<Habillage>('contenu/habillages/clairiere/veillee.habillage.json');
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

function Jeu({ contenu, avecGobi }: { contenu: ContenuHistoire; avecGobi: boolean }): ReactElement {
  const [etat, fixer] = useState<EtatHistoire>(() => moteurHistoire.creerEtat({ contenu, habillage, alea, horloge }));
  const [dit, fixerDit] = useState<string | null>(null);
  const emettre = useCallback((action: ActionHistoire) => {
    horloge.avancer({ secondes: 1 });
    fixer((avant) => moteurHistoire.reduire(avant, action, { alea, horloge }));
  }, []);
  const jeu = <MoteurHistoire contenu={contenu} habillage={habillage} etat={etat} emettre={emettre} services={services} animationsDesactivees />;
  return (
    <div>
      <button type="button" data-aide-test="oui" onClick={() => { emettre({ type: 'demanderAide' }); }} />
      <p data-gobi-test="oui">{dit}</p>
      {avecGobi ? <FournisseurExplicationRefus recevoir={fixerDit}>{jeu}</FournisseurExplicationRefus> : jeu}
    </div>
  );
}

function monter(contenu: ContenuHistoire, avecGobi = true): {
  gobi: () => string; pied: () => string; allume: () => string; toucher: (s: string) => void; repondre: (juste: boolean, i: number) => void; racine: HTMLElement;
} {
  const { container } = render(<Jeu contenu={contenu} avecGobi={avecGobi} />);
  const toucher = (s: string): void => {
    const cible = container.querySelector<HTMLElement>(s);
    expect(cible, s).not.toBeNull();
    fireEvent.click(cible!);
  };
  return {
    racine: container,
    gobi: () => container.querySelector('[data-gobi-test]')!.textContent ?? '',
    pied: () => container.querySelector('[data-refus-texte] .message-stable__texte')!.textContent ?? '',
    allume: () => [...container.querySelectorAll('.mot-lecture[data-a-relire="oui"]')].map((m) => m.getAttribute('data-mot')).join(' '),
    toucher,
    repondre: (juste, i) => {
      const q = contenu.questions[i]!;
      toucher(`[data-option="${juste ? q.reponse : q.options.find((o) => o !== q.reponse)!}"]`);
    },
  };
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('histoire : la phrase à relire', () => {
  it('ne s’allume qu’après une erreur, et s’éteint à la bonne réponse', () => {
    const j = monter(cabane);
    expect(j.allume()).toBe('');
    j.repondre(false, 0);
    expect(j.allume()).toBe('Le soir, Gobi est dans la cabane.');
    expect(j.gobi()).toBe('Ce n’est pas « dans le lac ». Relis la phrase jaune.');
    expect(j.pied()).toBe('');
    j.repondre(true, 0);
    expect(j.allume()).toBe('');
    expect(j.gobi()).toBe('');
  });

  it('forme une bande : les espaces de la phrase s’allument, pas celle qui la suit', () => {
    const j = monter(cabane);
    j.repondre(false, 0);
    expect([...j.racine.querySelectorAll('[data-a-relire="oui"]')].map((e) => e.getAttribute('data-mot') ?? ' ').join(''))
      .toBe('Le soir, Gobi est dans la cabane.');
  });

  it('ne change pas un mot du récit', () => {
    const j = monter(cabane);
    const recit = (): string => j.racine.querySelector('[data-plateau="recit"]')!.textContent ?? '';
    const avant = recit();
    j.repondre(false, 0);
    expect(recit()).toBe(avant);
  });

  it('histoire cachée : Gobi dit de relire l’histoire, et la phrase est jaune quand elle revient', () => {
    const j = monter(cabane);
    j.toucher('[data-action="recit"]');
    j.repondre(false, 0);
    expect(j.gobi()).toBe('Ce n’est pas « dans le lac ». Relis l’histoire.');
    j.toucher('[data-action="recit"]');
    expect(j.allume()).toBe('Le soir, Gobi est dans la cabane.');
    expect(j.gobi()).toContain('Relis la phrase jaune.');
  });

  it('l’aide de Gobi allume aussi la phrase', () => {
    const j = monter(cabane);
    j.toucher('[data-aide-test]');
    expect(j.allume()).toBe('Le soir, Gobi est dans la cabane.');
  });

  it('deux phrases quand il en faut deux', () => {
    const contenu = lire('foret-muette/veillee-automne-histoire-01');
    const j = monter(contenu);
    j.repondre(true, 0);
    j.repondre(false, 1);
    expect(j.allume()).toBe('Dans la forêt, il y a un gros bruit. C’est un ours !');
    expect(j.gobi()).toContain('Relis les phrases jaunes.');
  });

  it('monté seul, le moteur écrit la phrase dans son pied', () => {
    const j = monter(cabane, false);
    j.repondre(false, 0);
    expect(j.pied()).toBe('Ce n’est pas « dans le lac ». Relis la phrase jaune.');
  });
});

describe('histoire : le dessin de la bonne réponse', () => {
  it('Gobi, puis le lapin à la porte, puis sur le tapis : jamais deux lapins ni deux Gobi', () => {
    const j = monter(cabane);
    const dessins = (): string[] => [...j.racine.querySelectorAll<HTMLElement>('[data-dessin-histoire]')]
      .map((d) => `${d.dataset['dessinHistoire']!.split('/').at(-1)!} ${d.style.left}`);
    expect(dessins(), 'rien avant de répondre').toEqual([]);
    j.repondre(true, 0);
    expect(dessins()).toEqual(['gobi-joie.webp 30%']);
    j.repondre(true, 1);
    j.repondre(false, 2);
    expect(dessins(), 'une erreur ne pose rien').toEqual(['gobi-joie.webp 30%']);
    j.repondre(true, 2);
    expect(dessins()).toEqual(['gobi-joie.webp 30%', 'lapin.webp 70%']);
    j.repondre(true, 3);
    expect(dessins()).toEqual(['gobi-joie.webp 30%', 'lapin.webp 71%']);
    j.repondre(true, 4);
    expect(dessins()).toEqual(['lapin.webp 71%', 'gobi-joie.webp 42%']);
  });
});

describe('histoire longue, en pages', () => {
  /** happy-dom ne mesure rien : dix pixels par mot visible, une page de deux cents pixels. */
  function simulerDesPages(): void {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const mots = [...this.querySelectorAll<HTMLElement>('.mot-lecture')].filter((m) => m.style.display !== 'none').length;
      return new DOMRect(0, 0, 600, mots * 10);
    });
  }

  it('l’erreur ouvre la page de la phrase jaune, et la laisse tourner', () => {
    simulerDesPages();
    const j = monter(lire('cite-des-histoires/veillee-histoire-lecture-01'));
    const page = (): string => j.racine.querySelector('[data-plateau="recit"]')!.getAttribute('data-page')!;
    expect(Number(j.racine.querySelector('[data-plateau="recit"]')!.getAttribute('data-pages'))).toBeGreaterThan(3);
    for (const i of [0, 1, 2, 3]) j.repondre(true, i);
    expect(page()).toBe('1');
    expect(j.allume()).toBe('');
    j.repondre(false, 4);
    expect(page()).not.toBe('1');
    expect(j.allume()).toContain('Gobi range le livre dans son sac.');
    const ouverte = page();
    j.toucher('[data-action="page-avant"]');
    expect(Number(page())).toBe(Number(ouverte) - 1);
    expect(j.allume(), 'la page d’avant n’a pas la phrase').toBe('');
    j.repondre(false, 4);
    expect(page(), 'une nouvelle erreur y ramène').toBe(ouverte);
  });
});
