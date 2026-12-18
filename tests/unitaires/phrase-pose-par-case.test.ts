/**
 * Le moteur `phrase` — pose PAR CASE, comme `assemble` (tableau T21, décision du parent du
 * 18 déc. 2026 : « phrase » se joue comme « assemble » ; toucher prend le mot, toucher une case
 * l'y pose, ordre libre ; « non » seulement à la pose). Modèle : Docs/assemble-pose-par-case-2026-10-12.md.
 */
import { describe, expect, it } from 'vitest';

import { moteurPhrase } from '@partage/moteurs/phrase/moteur';
import type { ActionPhrase, ContenuPhrase, EtatPhrase } from '@partage/moteurs/phrase/types';
import type { Habillage } from '@pierre/partage';

import { aleaDeTest, horlogeDeTest } from '../configuration/preparation.js';

const contenu: ContenuPhrase = {
  consignes: [
    {
      id: 'c1', texte: 'Range les mots.', forme: 'imperative', audio: null,
      phrase: 'Le chat est noir.', ordre: ['e-le', 'e-chat', 'e-est', 'e-noir'], motsCles: ['range'],
    },
    {
      // Deux « la » : l'un vaut l'autre, où qu'il soit posé.
      id: 'c2', texte: 'Range les mots.', forme: 'imperative', audio: null,
      phrase: 'La fille a la clé.', ordre: ['e-la1', 'e-fille', 'e-a', 'e-la2', 'e-cle'], motsCles: ['range'],
    },
  ],
  etiquettes: [
    { id: 'e-le', mot: 'Le', intrus: false },
    { id: 'e-chat', mot: 'chat', intrus: false },
    { id: 'e-est', mot: 'est', intrus: false },
    { id: 'e-noir', mot: 'noir.', intrus: false },
    { id: 'e-la1', mot: 'la', intrus: false },
    { id: 'e-fille', mot: 'fille', intrus: false },
    { id: 'e-a', mot: 'a', intrus: false },
    { id: 'e-la2', mot: 'la', intrus: false },
    { id: 'e-cle', mot: 'clé.', intrus: false },
    { id: 'e-rat', mot: 'rat', intrus: true },
  ],
  competence: 'mot.outil.frequent',
};

const horloge = horlogeDeTest();
const alea = aleaDeTest();

function neuf(): EtatPhrase {
  return moteurPhrase.creerEtat({ contenu, habillage: {} as Habillage, alea, horloge });
}

function jouer(etat: EtatPhrase, ...actions: ActionPhrase[]): EtatPhrase {
  return actions.reduce((e, a) => moteurPhrase.reduire(e, a, { alea, horloge }), etat);
}

const poser = (etiquette: string, rang: number): ActionPhrase => ({ type: 'placer', etiquette, case: rang });

describe('phrase — pose par case (T21)', () => {
  it('ordre libre : « noir. » en case 4 d’abord, puis le reste dans le désordre → étape finie, 0 erreur', () => {
    const e1 = jouer(neuf(), poser('e-noir', 3));
    expect(e1.dernierRefus).toBeNull();
    expect(e1.etapes[0]?.nbErreurs).toBe(0);
    expect(e1.acquis['e-noir']).toBe('4');
    expect(e1.etapes[0]?.restantes).toEqual(['e-le', 'e-chat', 'e-est']);
    const e2 = jouer(e1, poser('e-est', 2), poser('e-le', 0), poser('e-chat', 1));
    expect(e2.etapes[0]?.nbErreurs).toBe(0);
    expect(e2.etapes[0]?.finMs).not.toBeNull();
    expect(e2.indexEtape).toBe(1);
    expect(e2.acquis['e-le']).toBe('1');
  });

  it('mauvais mot dans une case libre : refus + 1 erreur, confusion au rang visé', () => {
    const e = jouer(neuf(), poser('e-chat', 0));
    expect(e.dernierRefus?.motif).toBe('etiquette-hors-ordre');
    expect(e.etapes[0]?.nbErreurs).toBe(1);
    expect(e.etapes[0]?.confusion?.attendu).toBe('Le');
    expect(e.etapes[0]?.confusion?.rendu).toBe('chat');
    expect(e.acquis['e-chat']).toBeUndefined();
  });

  it('intrus dans une case : refus etiquette-intruse + 1 erreur', () => {
    const e = jouer(neuf(), poser('e-rat', 1));
    expect(e.dernierRefus?.motif).toBe('etiquette-intruse');
    expect(e.etapes[0]?.nbErreurs).toBe(1);
  });

  it('case déjà remplie : refus case-occupee, sans erreur', () => {
    const e = jouer(neuf(), poser('e-le', 0), poser('e-chat', 0));
    expect(e.dernierRefus?.motif).toBe('case-occupee');
    expect(e.etapes[0]?.nbErreurs).toBe(0);
    expect(e.acquis['e-chat']).toBeUndefined();
  });

  it('restantes[0] reste le mot de la première case vide (ce que montre l’aide demandée)', () => {
    const e = jouer(neuf(), poser('e-le', 0));
    expect(e.etapes[0]?.restantes[0]).toBe('e-chat');
    const f = jouer(neuf(), poser('e-chat', 1));
    expect(f.etapes[0]?.restantes[0]).toBe('e-le');
  });

  it('deux mots identiques : le second « la » posé en case 1 est accepté, et l’autre « la » va en case 4', () => {
    const debut = jouer(neuf(), poser('e-le', 0), poser('e-chat', 1), poser('e-est', 2), poser('e-noir', 3));
    expect(debut.indexEtape).toBe(1);
    const e = jouer(debut, poser('e-la2', 0));
    expect(e.dernierRefus).toBeNull();
    expect(e.etapes[1]?.nbErreurs).toBe(0);
    expect(e.acquis['e-la2']).toBe('1');
    // La case 1 est prise : l'autre « la » ne peut plus y aller.
    const occupee = jouer(e, poser('e-la1', 0));
    expect(occupee.dernierRefus?.motif).toBe('case-occupee');
    const fin = jouer(e, poser('e-la1', 3), poser('e-fille', 1), poser('e-a', 2), poser('e-cle', 4));
    expect(fin.etapes[1]?.nbErreurs).toBe(0);
    expect(fin.termineMs).not.toBeNull();
    expect(fin.acquis['e-la1']).toBe('4');
  });

  it('placer sans case : comportement d’avant (le mot de la case suivante seulement)', () => {
    const refus = jouer(neuf(), { type: 'placer', etiquette: 'e-chat' });
    expect(refus.dernierRefus?.motif).toBe('etiquette-hors-ordre');
    expect(refus.etapes[0]?.nbErreurs).toBe(1);
    const ok = jouer(neuf(), { type: 'placer', etiquette: 'e-le' });
    expect(ok.dernierRefus).toBeNull();
    expect(ok.acquis['e-le']).toBe('4');
  });
});
