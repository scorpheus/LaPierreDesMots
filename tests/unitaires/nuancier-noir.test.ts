/**
 * T26 et E46 — « la couleur dans la bulle a selectionné est bleu foncer et pas noir, a mettre en
 * noir » (parent, Docs/tableau-retours.md). Règle 8 de Docs/regles-du-parent-exercices.md :
 * « Les couleurs demandées sont les vraies couleurs ».
 *
 * Le noir du nuancier valait le bleu nuit des traits (#1b2440). Le trait, lui, ne change pas :
 * c'est la couleur de tout le dessin du jeu.
 */
import { describe, expect, test } from 'vitest';

import { NUANCIER } from '@pierre/partage';

import { lireTexte } from '../configuration/preparation.js';

const css = lireTexte('client/src/styles/global.css');

function variable(nom: string): string {
  const trouve = new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6})\\s*;`, 'u').exec(css);
  if (trouve?.[1] === undefined) throw new Error(`--${nom} introuvable dans global.css`);
  return trouve[1].toLowerCase();
}

function canaux(hex: string): readonly [number, number, number] {
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as unknown as [number, number, number];
}

describe('T26 — le noir du nuancier est un vrai noir', () => {
  test('--nuancier-noir est neutre (aucune teinte) et très sombre', () => {
    const [r, g, b] = canaux(variable('nuancier-noir'));
    expect(Math.max(r, g, b) - Math.min(r, g, b), 'une teinte reste visible').toBe(0);
    expect(Math.max(r, g, b), 'trop clair pour un noir').toBeLessThanOrEqual(0x10);
  });

  test('NUANCIER.noir, qui colore le godet et la scène du coloriage, est le même vrai noir', () => {
    // Le godet (PaletteConsigne) et le remplissage (SceneSvg) lisent NUANCIER via hexDeCouleur,
    // pas la variable CSS : sans cette assertion, la bulle restait bleu nuit (rapport du lot).
    const [r, g, b] = canaux(NUANCIER.noir.toLowerCase());
    expect(Math.max(r, g, b) - Math.min(r, g, b), 'une teinte reste visible').toBe(0);
    expect(Math.max(r, g, b), 'trop clair pour un noir').toBeLessThanOrEqual(0x10);
  });

  test('le trait garde son bleu nuit : seul le nuancier change', () => {
    expect(variable('trait')).toBe('#1b2440');
  });
});
