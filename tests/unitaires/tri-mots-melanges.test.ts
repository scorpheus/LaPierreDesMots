/**
 * T88 — au tri, il y a un vrai choix à faire.
 *
 * Avant : « Range les mots de couleur », puis « Range les autres mots ». L'étape ne montrait qu'une
 * sorte de mot, donc rien à choisir. Les mots arrivent maintenant un par un, mélangés d'une étape à
 * l'autre : la suite des étapes donne à l'enfant l'ordre tiré par `Alea`.
 *
 * Ce qui ne change pas : les étapes, leur nombre de mots, et tout ce que le journal en garde.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { creerAlea } from '@partage/alea';
import { moteurTri } from '@partage/moteurs/tri/moteur';
import type { ContenuTri, EtatTri } from '@partage/moteurs/tri/types';
import type { Exercice, Habillage } from '@pierre/partage';

import { horlogeDeTest, lireJson, RACINE_DEPOT } from '../configuration/preparation.js';

const TRIS = readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices')).flatMap((region) =>
  readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices', region)).filter((f) => f.endsWith('.json'))
    .map((f) => lireJson<Exercice>(`contenu/exercices/${region}/${f}`)))
  .filter((e) => e.jeu.moteur === 'tri')
  .map((e): [string, ContenuTri] => [e.id, e.jeu.contenu as ContenuTri]);

const PARTIES = 120;
const contexte = { alea: creerAlea(1), horloge: horlogeDeTest() };
const partie = (contenu: ContenuTri, graine: number): EtatTri =>
  moteurTri.creerEtat({ contenu, habillage: {} as Habillage, alea: creerAlea(graine), horloge: horlogeDeTest() });
const panierDe = (contenu: ContenuTri, id: string | undefined): string =>
  contenu.elements.find((e) => e.id === id)?.receptacleAttendu ?? '';

describe('tri — les mots arrivent mélangés, un par un', () => {
  it('les 23 exercices sont là', () => { expect(TRIS).toHaveLength(23); });

  it.each(TRIS)('%s : chaque étape garde son nombre de mots, et aucun mot ne se perd', (_id, contenu) => {
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const { etapes, elements } = partie(contenu, graine);
      expect(etapes.map((e) => [e.identifiant, e.restantes.length])).toEqual(contenu.consignes.map((c) => [c.id, c.aRanger.length]));
      // La suite des étapes EST l'ordre tiré, gardé sans motif par `melange-sans-motif.test.ts`.
      expect(etapes.flatMap((e) => e.restantes)).toEqual(elements.map((e) => e.id));
    }
  });

  it.each(TRIS)('%s : la première étape ne dit plus où vont ses mots', (_id, contenu) => {
    const vus = new Set<string>();
    let melangees = 0;
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const paniers = partie(contenu, graine).etapes.map((e) => e.restantes.map((id) => panierDe(contenu, id)));
      vus.add(paniers[0]?.[0] ?? '');
      if (paniers.some((p) => new Set(p).size > 1)) melangees += 1;
    }
    expect(vus, 'le premier mot peut aller partout').toEqual(new Set(contenu.receptacles.map((r) => r.id)));
    expect(melangees / PARTIES).toBeGreaterThan(0.9);
  });

  it.each(TRIS)('%s : l’aide montre le mot qui vient d’arriver, à chaque mot, jusqu’à la fin', (_id, contenu) => {
    let etat = partie(contenu, 7);
    for (const { id, receptacleAttendu } of etat.elements) {
      expect(etat.etapes[etat.indexEtape]?.restantes[0]).toBe(id);
      expect(moteurTri.reduire(etat, { type: 'demanderAide' }, contexte).aide?.cible).toBe(id);
      etat = moteurTri.reduire(etat, { type: 'deposer', element: id, receptacle: receptacleAttendu }, contexte);
      expect(etat.dernierRefus).toBeNull();
    }
    expect(etat.termineMs).not.toBeNull();
    const resume = moteurTri.resume(etat);
    expect([resume.reussi, resume.nbErreurs, resume.etapes.length]).toEqual([true, 0, contenu.consignes.length]);
  });

  it('un mot qu’aucune étape ne nomme n’entre dans aucune étape', () => {
    const [, contenu] = TRIS[0]!;
    const orphelin = { ...contenu.elements[0]!, id: 'mot-orphelin' };
    const { etapes } = partie({ ...contenu, elements: [...contenu.elements, orphelin] }, 3);
    expect(etapes.flatMap((e) => e.restantes)).not.toContain('mot-orphelin');
  });
});
