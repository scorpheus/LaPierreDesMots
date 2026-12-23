/**
 * T77 — ce que l'enfant VOIT est l'ordre tiré par le moteur, et il ne bouge pas pendant la partie.
 *
 * Les propriétés sur beaucoup de graines sont dans `tests/unitaires/melange-sans-motif.test.ts` ;
 * ici on monte les vrais exercices, on lit l'écran, on se trompe, on ferme et on reprend.
 */
import { useCallback, useState } from 'react';
import type { ComponentType, ReactElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { creerAlea, initialiserRegistreMoteurs, obtenirMoteur } from '@pierre/partage';
import type { Exercice, Habillage } from '@pierre/partage';
import { decoderEtatLecture, encoderEtatLecture } from '@pierre/partage/reprise-lecture';
import type { EtatAssemble } from '@partage/moteurs/assemble/types';
import type { ContenuChemin, EtatChemin } from '@partage/moteurs/chemin/types';
import type { EtatGrave } from '@partage/moteurs/grave/types';
import { MoteurAssemble } from '@client/moteurs/assemble/MoteurAssemble';
import { MoteurChemin } from '@client/moteurs/chemin/MoteurChemin';
import { MoteurGrave } from '@client/moteurs/grave/MoteurGrave';
import { horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

type Reduire = (etat: unknown, action: unknown, contexte: unknown) => unknown;
initialiserRegistreMoteurs();
const horloge = horlogeDeTest();
const services = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {}, async depotRefuse(): Promise<void> {},
    async palierFranchi(): Promise<void> {}, reinitialiserSerie(): void {}, animationsDesactivees: true,
  },
};

function monter<E>(composant: unknown, cheminExercice: string, cheminHabillage: string, graine: number, repris?: E) {
  const exercice = lireJson<Exercice>(`contenu/exercices/${cheminExercice}.json`);
  const habillage = lireJson<Habillage>(`contenu/habillages/${cheminHabillage}.habillage.json`);
  const contenu = exercice.jeu.contenu;
  const alea = creerAlea(graine);
  const moteur = obtenirMoteur(exercice.jeu.moteur) as unknown as { creerEtat(e: unknown): unknown; reduire: Reduire };
  const depart = repris ?? (moteur.creerEtat({ contenu, habillage, alea, horloge }) as E);
  const courant = { etat: depart };
  const Composant = composant as ComponentType<Record<string, unknown>>;
  function Harnais(): ReactElement {
    const [etat, fixer] = useState<E>(depart);
    const emettre = useCallback((action: unknown) => {
      fixer((ancien) => { courant.etat = moteur.reduire(ancien, action, { alea, horloge }) as E; return courant.etat; });
    }, []);
    return <Composant contenu={contenu} habillage={habillage} etat={etat} emettre={emettre}
      services={services} animationsDesactivees />;
  }
  return { contenu: contenu as unknown as ContenuChemin, courant, racine: render(<Harnais />).container };
}

const attributs = (racine: HTMLElement, nom: string): string[] =>
  [...racine.querySelectorAll<HTMLElement>(`[data-${nom}]`)].map((noeud) => noeud.dataset[nom] ?? '');

afterEach(cleanup);

describe('grave, le clavier', () => {
  const CAS = ['volcan/sable-grave-01', 'volcan/sable'] as const;
  it('montre les touches dans l’ordre tiré, qui change d’une partie à l’autre', () => {
    const ordres = new Set<string>();
    for (let graine = 1; graine <= 20; graine += 1) {
      const { courant, racine } = monter<EtatGrave>(MoteurGrave, ...CAS, graine);
      const touches = attributs(racine, 'lettre');
      expect(touches).toEqual(courant.etat.etapes[0]?.ordreClavier);
      ordres.add(touches.join());
      cleanup();
    }
    expect(ordres.size).toBeGreaterThan(1);
  });
});

describe('assemble, les blocs et leurs intrus', () => {
  const CAS = ['marais-jumeau/ponton-assemble-01', 'marais-jumeau/ponton'] as const;
  it('montre les blocs dans l’ordre tiré', () => {
    for (let graine = 1; graine <= 20; graine += 1) {
      const { courant, racine } = monter<EtatAssemble>(MoteurAssemble, ...CAS, graine);
      expect(attributs(racine, 'bloc')).toEqual(courant.etat.etapes[0]?.ordreAvecIntrus);
      cleanup();
    }
  });

  it('une partie enregistrée avant le mélange des intrus se rouvre', () => {
    const { courant } = monter<EtatAssemble>(MoteurAssemble, ...CAS, 3);
    const ancien = {
      ...courant.etat,
      etapes: courant.etat.etapes.map(({ ordreAvecIntrus: _retire, ...reste }) => reste),
    } as EtatAssemble;
    cleanup();
    const { racine } = monter<EtatAssemble>(MoteurAssemble, ...CAS, 99, ancien);
    expect(attributs(racine, 'bloc')).toEqual(ancien.etapes[0]?.ordreAffichage);
  });
});

describe('chemin, le plateau', () => {
  const CAS = ['foret-muette/pas-japonais-chemin-01', 'foret-muette/pas-japonais'] as const;
  it('ni une erreur ni une reprise ne redistribue les mots', () => {
    const premiere = monter<EtatChemin>(MoteurChemin, ...CAS, 5);
    const avant = attributs(premiere.racine, 'case');
    const plateau = premiere.courant.etat.cases;
    const erreurs = (): number => premiere.courant.etat.etapes[0]?.nbErreurs ?? 0;
    const { depart, parcours } = premiere.contenu.consignes[0] as ContenuChemin['consignes'][number];
    const leurre = plateau.find((c) => c.id === depart)?.voisines
      .find((id) => id !== parcours[0] && avant.includes(id));
    fireEvent.click(premiere.racine.querySelector(`[data-case="${leurre ?? ''}"]`) as HTMLElement);
    expect(erreurs()).toBe(1);
    expect(premiere.courant.etat.cases).toEqual(plateau);
    expect(premiere.courant.etat.indexEtape).toBe(0);
    expect(attributs(premiere.racine, 'case')).toEqual(avant);
    const relu = decoderEtatLecture(encoderEtatLecture(premiere.courant.etat)) as EtatChemin;
    cleanup();
    const seconde = monter<EtatChemin>(MoteurChemin, ...CAS, 77, relu);
    expect(attributs(seconde.racine, 'case')).toEqual(avant);
  });
});
