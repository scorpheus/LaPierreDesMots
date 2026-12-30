/**
 * T80 et T81 à l'écran — `assemble`, `attrape`, `colorie` : la règle jaune dit la phrase écrite, l'erreur
 * se voit là où l'enfant l'a faite puis s'en va, Gobi la commente, et rien n'est gagné ni perdu.
 *
 * Exercices livrés, vrai réducteur, vrai rendu. `horloge` avance à chaque geste : c'est l'instant du
 * refus qui distingue deux erreurs de suite.
 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Exercice, Habillage } from '@pierre/partage';
import { FournisseurExplicationRefus } from '@client/activite/ExplicationRefus';
import { MoteurAssemble } from '@client/moteurs/assemble/MoteurAssemble';
import { MoteurAttrape } from '@client/moteurs/attrape/MoteurAttrape';
import { MoteurColorie } from '@client/moteurs/colorie/MoteurColorie';
import { moteurAssemble } from '@partage/moteurs/assemble/moteur';
import { moteurAttrape } from '@partage/moteurs/attrape/moteur';
import { moteurColorie } from '@partage/moteurs/colorie/moteur';

import { DUREE_ERREUR_MS } from '../../client/src/moteurs/commun/refus-nouveau.js';
import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

/* eslint-disable @typescript-eslint/no-explicit-any -- trois moteurs, trois formes d'état */
const MOTEURS: Record<string, { readonly logique: any; readonly Composant: ComponentType<any> }> = {
  assemble: { logique: moteurAssemble, Composant: MoteurAssemble },
  attrape: { logique: moteurAttrape, Composant: MoteurAttrape },
  colorie: { logique: moteurColorie, Composant: MoteurColorie },
};
/* eslint-enable @typescript-eslint/no-explicit-any */

let dit: string | null = null;

function monter(exercice: string, habillage: string, { avecGobi = true, calme = true } = {}): HTMLElement {
  const { jeu } = lireJson<Exercice>(`contenu/exercices/${exercice}.json`);
  const { logique, Composant } = MOTEURS[String(jeu.moteur)] as (typeof MOTEURS)[string];
  const decor = lireJson<Habillage>(`contenu/habillages/${habillage}.habillage.json`);
  const horloge = horlogeDeTest(); const alea = aleaDeTest();
  const services = {
    ...servicesDeTest(),
    haptique: { vibrer(): void {}, disponible: false },
    retour: {
      async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {}, async palierFranchi(): Promise<void> {},
      reinitialiserSerie(): void {}, animationsDesactivees: calme,
    },
  };
  function Banc(): React.ReactElement {
    const [etat, fixer] = useState(() => logique.creerEtat({ contenu: jeu.contenu, habillage: decor, alea, horloge }));
    const moteur = (
      <Composant contenu={jeu.contenu} habillage={decor} etat={etat} services={services} animationsDesactivees={calme}
        emettre={(action: unknown) => {
          horloge.avancer({ millisecondes: 10 });
          fixer((avant: unknown) => logique.reduire(avant, action, { alea, horloge }));
        }} />
    );
    return <div data-acquis={Object.keys(etat.acquis ?? etat.remplissages).length}>
      {avecGobi ? <FournisseurExplicationRefus recevoir={recevoir}>{moteur}</FournisseurExplicationRefus> : moteur}
    </div>;
  }
  return render(<Banc />).container;
}
const recevoir = (texte: string | null): void => { dit = texte; };

const un = (racine: HTMLElement, selecteur: string): HTMLElement => {
  const noeud = racine.querySelector<HTMLElement>(selecteur);
  if (noeud === null) throw new Error(`introuvable : ${selecteur}`);
  return noeud;
};
const lu = (noeud: Element | null): string => (noeud?.textContent ?? '').replace(/\s+/gu, ' ').trim();
const regle = (racine: HTMLElement, moteur: string): string => lu(racine.querySelector(`[data-regle-du-moment="${moteur}"]`));
const attendre = (ms: number): void => { act(() => { vi.advanceTimersByTime(ms); }); };
const poser = (racine: HTMLElement, bloc: string, rang: number): void => {
  fireEvent.click(un(racine, `[data-bloc="${bloc}"]`)); fireEvent.click(un(racine, `[data-case="${String(rang)}"]`));
};
const acquis = (racine: HTMLElement): string | null => un(racine, '[data-acquis]').getAttribute('data-acquis');

beforeEach(() => {
  dit = null;
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('pas de décor ici'); }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('assemble', () => {
  const PONTON = ['marais-jumeau/ponton-assemble-01', 'marais-jumeau/ponton'] as const;

  it('la règle jaune porte la devinette, et suit l’étape', () => {
    const racine = monter(...PONTON);
    expect(regle(racine, 'assemble')).toBe('Il a de longues oreilles et une petite queue.');
    poser(racine, 'bloc-la', 0); poser(racine, 'bloc-pin', 1);
    expect(regle(racine, 'assemble')).toBe('C’est le début du jour, avant midi.');
  });

  it('le bloc refusé se voit dans sa case, Gobi en parle, puis il revient', () => {
    const racine = monter(...PONTON);
    poser(racine, 'bloc-la', 0); poser(racine, 'bloc-pon', 1);
    expect(lu(racine.querySelector('[data-case="1"] [data-bloc-essaye]'))).toBe('pon');
    // La case reste libre, le bloc reste à prendre, rien n'est gagné.
    expect(un(racine, '[data-case="1"] [data-fente]').getAttribute('data-placee')).toBe('non');
    expect(un(racine, '[data-bloc="bloc-pon"]').hidden).toBe(false);
    expect(acquis(racine)).toBe('1');
    expect(dit).toBe('Ici, tu lis « lapon ». Relis la phrase jaune.');
    expect(lu(racine.querySelector('[data-message-refus]')), 'une seule voix').toBe('');
    expect(racine.querySelector('[data-vol-du-mot]'), 'animations réduites').toBeNull();
    attendre(DUREE_ERREUR_MS);
    expect(racine.querySelector('[data-bloc-essaye]')).toBeNull();
    expect(dit, 'la phrase reste jusqu’au geste suivant').not.toBeNull();
    fireEvent.click(un(racine, '[data-bloc="bloc-pin"]'));
    expect(dit).toBeNull();
    fireEvent.click(un(racine, '[data-case="1"]'));
    expect(un(racine, '[data-moteur="assemble"]').getAttribute('data-etape')).toBe('c2');
  });

  it('reprendre un bloc pendant l’essai fait tout de suite place nette ; la même erreur se revoit', () => {
    const racine = monter(...PONTON);
    poser(racine, 'bloc-pin', 0);
    expect(dit).toBe('Le mot ne commence pas par « pin ». Relis la phrase jaune.');
    fireEvent.click(un(racine, '[data-bloc="bloc-pin"]'));
    expect(racine.querySelector('[data-bloc-essaye]')).toBeNull();
    fireEvent.click(un(racine, '[data-case="0"]'));
    expect(racine.querySelector('[data-case="0"] [data-bloc-essaye]')).not.toBeNull();
    expect(dit).toBe('Le mot ne commence pas par « pin ». Relis la phrase jaune.');
  });

  it('monté seul, le moteur écrit la phrase lui-même', () => {
    const racine = monter(...PONTON, { avecGobi: false });
    poser(racine, 'bloc-pin', 0);
    expect(lu(racine.querySelector('[data-message-refus]'))).toBe('Le mot ne commence pas par « pin ». Relis la phrase jaune.');
  });

  it('le train des pluriels : le début est écrit, une seule case, trois fins', () => {
    const racine = monter('volcan/train-pluriels-assemble-01', 'volcan/train');
    expect(regle(racine, 'assemble')).toBe('Un bateau, deux …');
    expect(lu(racine.querySelector('[data-debut-du-mot]'))).toBe('bateau');
    expect(racine.querySelectorAll('[data-case]')).toHaveLength(1);
    expect(racine.querySelectorAll('[data-bloc]')).toHaveLength(3);
    poser(racine, 'bloc-s-pour-x', 0);
    expect(dit).toBe('Ici, tu lis « bateaus ». Cherche une autre fin.');
    poser(racine, 'bloc-x', 0);
    // Le mot fini rallume sa fin et son début : le décor ne perd pas de couleurs.
    expect(un(racine, '[data-moteur="assemble"]').getAttribute('data-regions-allumees')).toBe('2');
    expect(lu(racine.querySelector('[data-debut-du-mot]'))).toBe('pomme');
  });
});

describe('attrape', () => {
  const VERBES = ['clairiere/lucioles-verbes-attrape-01', 'clairiere/lucioles'] as const;

  it('la règle jaune dit la consigne, jamais la liste des réponses', () => {
    const racine = monter(...VERBES);
    expect(regle(racine, 'attrape')).toBe('Attrape les verbes.');
    const cadre = un(racine, '[data-regle-du-moment]');
    // N'importe quel verbe se prend ; la règle ne change pas, son cadre ne se rallume donc pas.
    fireEvent.click(un(racine, '[data-cible="cible-ecrire"]')); fireEvent.click(un(racine, '[data-cible="cible-rire"]'));
    expect(acquis(racine)).toBe('2');
    expect(un(racine, '[data-moteur="attrape"]').getAttribute('data-etape')).toBe('c2');
    expect(cadre.getAttribute('data-nouvelle-etape')).toBe('non');
    expect(dit).toBeNull();
  });

  it('la cible refusée est marquée, Gobi dit quoi regarder, puis l’enfant reprend', () => {
    const racine = monter(...VERBES);
    fireEvent.click(un(racine, '[data-cible="cible-lapin"]'));
    expect(un(racine, '[data-cible="cible-lapin"]').getAttribute('data-refusee')).toBe('oui');
    expect(dit).toBe('« lapin » n’est pas un verbe. Cherche ce que tu fais.');
    expect(lu(racine.querySelector('.attrape-retour'))).toBe('');
    fireEvent.click(un(racine, '[data-cible="cible-lire"]'));
    expect(dit).toBeNull();
  });

  it('monté seul, le moteur écrit la phrase lui-même', () => {
    const racine = monter(...VERBES, { avecGobi: false });
    fireEvent.click(un(racine, '[data-cible="cible-soleil"]'));
    expect(lu(racine.querySelector('.attrape-retour'))).toBe('« soleil » n’est pas un verbe. Cherche ce que tu fais.');
  });
});

describe('colorie', () => {
  const ECOLE = ['clairiere/ecole-01', 'clairiere/ecole'] as const;
  const PULL = '[data-region-svg="pull-maitresse"]';

  it('la phrase écrite, dans la règle du moment, plus au-dessus des couleurs (T94)', () => {
    const racine = monter(...ECOLE);
    expect(racine.querySelectorAll('.disposition-moteur__regle > [data-cible-colorie]')).toHaveLength(1);
    expect(racine.querySelector('.pierre-palette [data-theme-role="question"]')).toBeNull();
    expect(lu(racine.querySelector('[data-cible-colorie]'))).toBe('Colorie le pull de la maîtresse en bleu.');
    // T88 : la couleur se lit, elle ne se montre pas à côté de la phrase.
    expect(racine.querySelector('.pierre-cible-colorie__couleur')).toBeNull();
  });

  it('la couleur refusée se voit un instant, Gobi en parle, et rien n’est peint', () => {
    const racine = monter(...ECOLE);
    const vide = un(racine, PULL).getAttribute('fill');
    fireEvent.click(un(racine, '[data-godet="rouge"]'));
    fireEvent.keyDown(un(racine, PULL), { key: 'Enter' });
    expect(un(racine, PULL).getAttribute('fill')).not.toBe(vide);
    expect(un(racine, PULL).getAttribute('data-peinte')).toBe('non');
    expect(acquis(racine)).toBe('0');
    expect(dit).toBe('Tu mets du rouge. Quelle est la couleur dans la phrase ?');
    expect(lu(racine.querySelector('[data-rappel]')), 'une seule voix').toBe('');
    attendre(DUREE_ERREUR_MS);
    expect(un(racine, PULL).getAttribute('fill')).toBe(vide);
    fireEvent.click(un(racine, '[data-godet="bleu"]'));
    fireEvent.keyDown(un(racine, PULL), { key: 'Enter' });
    expect(un(racine, PULL).getAttribute('data-peinte')).toBe('oui');
    expect(dit).toBeNull();
  });
});
