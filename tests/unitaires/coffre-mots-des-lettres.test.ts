/**
 * Les trois mots de chaque lettre du coffre (T70) : une case par lettre du catalogue, la lettre s'y
 * voit, et chaque mot vient du matériau relu.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { MOTS_DES_LETTRES, morceauxDuMot } from '@client/monde/coffre/mots-des-lettres';
import { estAuLexique, motsDistincts } from '../../scripts/generer-phonologie.mjs';

import { RACINE_DEPOT, lireJson } from '../configuration/preparation.js';

const CATALOGUE = lireJson<{ formes: readonly { grapheme: string }[] }>('contenu/monde/gobi-stades.json').formes
  .map((forme) => forme.grapheme);

/** Mots des maquettes validées par le parent (23 déc. 2026), absents du matériau relu. */
const VALIDES_PAR_LE_PARENT = new Set(['ils jouent', 'ils mangent', 'ils parlent', 'vous jouez']);

const nu = (mot: string): string => mot.replace(/[[\]]/gu, '');

describe('trois mots à lire par lettre', () => {
  it('chaque lettre du catalogue a ses trois mots, et aucune n’est en trop', () => {
    expect(CATALOGUE).toHaveLength(25);
    expect(Object.keys(MOTS_DES_LETTRES).sort()).toEqual([...CATALOGUE].sort());
  });

  it('la lettre se voit dans chaque mot, partout où elle est marquée', () => {
    for (const [lettre, mots] of Object.entries(MOTS_DES_LETTRES)) {
      expect(new Set(mots).size, lettre).toBe(3);
      for (const mot of mots) {
        const marques = morceauxDuMot(mot).filter((morceau) => morceau.lettre).map((morceau) => morceau.texte.normalize('NFD').replace(/\p{M}/gu, ''));
        expect(marques.length, mot).toBeGreaterThan(0);
        expect(new Set(marques), mot).toEqual(new Set([lettre]));
        expect(morceauxDuMot(mot).map((morceau) => morceau.texte).join('')).toBe(nu(mot));
      }
    }
  });

  it('chaque mot vient du socle relu, du lexique CE1 ou d’un exercice livré', () => {
    const socle = new Set<string>(motsDistincts());
    const racine = join(RACINE_DEPOT, 'contenu', 'exercices');
    const livres = readdirSync(racine, { recursive: true }).map(String).filter((fichier) => fichier.endsWith('.json'))
      .map((fichier) => readFileSync(join(racine, fichier), 'utf8').toLowerCase()).join('\n');
    const connu = (mot: string): boolean => socle.has(mot) || estAuLexique(mot)
      || new RegExp(`(?<!\\p{L})${mot}(?!\\p{L})`, 'u').test(livres);
    const inconnus = Object.values(MOTS_DES_LETTRES).flat().map(nu)
      .filter((mot) => !VALIDES_PAR_LE_PARENT.has(mot) && !connu(mot));
    expect(inconnus).toEqual([]);
  });
});
