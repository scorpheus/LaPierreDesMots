/**
 * LA PHRASE PREND VIE (T88) — les données de la scène, contre le contenu livré.
 *
 * Une phrase sans mise en scène laisserait une image morte ; un morceau sans effet serait posé pour rien ; une
 * image absente laisserait un trou. Tout se vérifie ici, sur les vrais exercices.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Exercice } from '@pierre/partage';
import type { ContenuPhrase } from '@partage/moteurs/phrase/types';

import { DESSINS, MISES_EN_SCENE, miseEnSceneDe, tableauDe } from '@client/moteurs/phrase/mises-en-scene';
import type { Dessin, MiseEnScene } from '@client/moteurs/phrase/mises-en-scene';
import { RACINE_DEPOT, lireJson } from '../configuration/preparation.js';

interface PhraseLivree { readonly exercice: string; readonly phrase: string; readonly morceaux: readonly string[] }

const PHRASES: readonly PhraseLivree[] = readdirSync(join(RACINE_DEPOT, 'contenu/exercices'), { withFileTypes: true })
  .filter((dossier) => dossier.isDirectory())
  .flatMap((dossier) => readdirSync(join(RACINE_DEPOT, 'contenu/exercices', dossier.name)).map((f) => `contenu/exercices/${dossier.name}/${f}`))
  .filter((chemin) => chemin.endsWith('.json'))
  .flatMap((chemin) => {
    const exercice = lireJson<Exercice>(chemin);
    if (exercice.jeu.moteur !== 'phrase') return [];
    const contenu = exercice.jeu.contenu as ContenuPhrase;
    const mot = new Map(contenu.etiquettes.map((e) => [e.id, e.mot]));
    return contenu.consignes.map((c) => ({ exercice: String(exercice.id), phrase: c.phrase, morceaux: c.ordre.map((id) => mot.get(id) ?? '?') }));
  });

const scene = (phrase: string): MiseEnScene => {
  const mise = miseEnSceneDe(phrase);
  if (mise === null) throw new Error(`sans mise en scène : ${phrase}`);
  return mise;
};
const posees = (n: number): ReadonlySet<number> => new Set(Array.from({ length: n }, (_, i) => i));

describe('les mises en scène de `phrase`', () => {
  it('le contenu livré compte bien des phrases, et chacune a la sienne', () => {
    expect(PHRASES.length).toBeGreaterThanOrEqual(33);
    expect(PHRASES.filter(({ phrase }) => miseEnSceneDe(phrase) === null)).toEqual([]);
  });

  it('aucune mise en scène ne survit à sa phrase', () => {
    const livrees = new Set(PHRASES.map(({ phrase }) => phrase));
    expect(Object.keys(MISES_EN_SCENE).filter((phrase) => !livrees.has(phrase))).toEqual([]);
  });

  it.each(PHRASES.map((p) => [p.phrase, p] as const))('« %s » : chaque morceau, dans l’ordre, change l’image', (phrase, livree) => {
    const mise = scene(phrase);
    expect(mise.morceaux.map(([mots]) => mots)).toEqual(livree.morceaux);
    for (let n = 1; n <= mise.morceaux.length; n += 1) {
      const avant = tableauDe(mise, posees(n - 1));
      expect(tableauDe(mise, posees(n)), `« ${mise.morceaux[n - 1]?.[0] ?? ''} » ne change rien`).not.toEqual(avant);
    }
  });

  it.each(PHRASES.map((p) => [p.phrase] as const))('« %s » : seuls des acteurs déclarés jouent, et tous finissent par venir', (phrase) => {
    const mise = scene(phrase);
    const venus = new Set<string>();
    for (const [, ...effets] of mise.morceaux) {
      for (const effet of effets) {
        if ('fond' in effet) continue;
        const qui = 'qui' in effet ? effet.qui : effet[0];
        expect(Object.keys(mise.acteurs)).toContain(qui);
        if (!('qui' in effet) && effet.slice(1).includes('entre')) venus.add(qui);
      }
    }
    expect([...venus].sort()).toEqual(Object.keys(mise.acteurs).sort());
    // Phrase finie : plus personne n'est attendu.
    expect(tableauDe(mise, posees(mise.morceaux.length)).acteurs.filter((a) => a.etat === 'attendu')).toEqual([]);
  });

  it('chaque morceau posé seul, dans n’importe quel ordre, montre déjà quelque chose (T21)', () => {
    const muets = PHRASES.flatMap(({ phrase }) => {
      const mise = scene(phrase);
      return mise.morceaux.flatMap(([mots], rang) => {
        const { acteurs, fonds } = tableauDe(mise, new Set([rang]));
        return acteurs.length + fonds.length === 0 ? [`${phrase} → ${mots}`] : [];
      });
    });
    expect(muets).toEqual([]);
  });

  it('chaque image citée est dans le dépôt', () => {
    const images = Object.values(DESSINS as Readonly<Record<string, Dessin>>).flatMap((d) => ('image' in d ? [d.image] : []));
    expect(images.length).toBeGreaterThan(20);
    expect(images.filter((image) => !existsSync(join(RACINE_DEPOT, 'contenu', image)))).toEqual([]);
  });

  it('une question se pense sous un « ? », une affirmation non', () => {
    for (const { phrase } of PHRASES) {
      const montre = tableauDe(scene(phrase), posees(1)).acteurs.some((a) => a.dessin === 'interrogation');
      expect(montre, phrase).toBe(phrase.endsWith('?'));
    }
  });

  it('une couleur dite par la phrase n’est montrée qu’une fois dite', () => {
    const aspect = (phrase: string, n: number, id: string): string | undefined =>
      tableauDe(scene(phrase), posees(n)).acteurs.find((a) => a.id === id)?.aspect;
    expect([2, 3, 4].map((n) => aspect('Le chat est noir.', n, 'chat'))).toEqual(['gris', 'gris', 'noir']);
    expect([2, 3, 4].map((n) => aspect('Les fleurs sont roses.', n, 'a'))).toEqual(['gris', 'gris', 'couleur']);
    expect([3, 4].map((n) => aspect('Est-ce que l’enfant a un ballon rond et rouge ?', n, 'ballon'))).toEqual(['gris', 'couleur']);
  });

  it('« danse » posé avant « une luciole jaune » allume la lumière qui l’attend, puis la luciole danse', () => {
    const mise = scene('Le soir, une luciole jaune danse sur la branche de l’arbre.');
    expect(tableauDe(mise, new Set([2])).acteurs).toMatchObject([{ id: 'luciole', etat: 'attendu' }]);
    expect(tableauDe(mise, new Set([1, 2])).acteurs).toMatchObject([{ id: 'luciole', etat: 'la', geste: 'danse' }]);
  });
});
