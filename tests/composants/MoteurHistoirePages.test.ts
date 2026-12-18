/**
 * Le découpage du récit long en pages — lot histoire-longue (18 déc. 2026).
 *
 * La mesure des pages se fait dans le navigateur (tests/e2e/parcours-histoire-longue.spec.ts) ;
 * ici, ce qui ne dépend pas de la mise en page : les mots sont ceux que `ZoneDeLecture` affiche,
 * une page finit sur une fin de phrase, jamais entre une phrase et son guillemet fermant, et le
 * texte d'une page garde les espaces d'origine (l'espace insécable avant « » » ne se perd pas).
 */
import { describe, expect, it } from 'vitest';

import { coupuresPermises, motsDuRecit, texteDePage } from '@client/moteurs/histoire/pages-recit';

describe('pages du récit', () => {
  it('découpe les mots comme ZoneDeLecture : sur tout blanc, espace insécable compris', () => {
    const texte = 'Il dit : «\u00a0Bonjour.\u00a0» Puis il part.';
    expect(motsDuRecit(texte).map((m) => m.mot)).toEqual(['Il', 'dit', ':', '«', 'Bonjour.', '»', 'Puis', 'il', 'part.']);
  });

  it('une page ne finit qu’en fin de phrase, et jamais avant le guillemet qui la ferme', () => {
    const mots = motsDuRecit('Il dit : «\u00a0Bonjour.\u00a0» Puis il part. Fin !');
    const fins = coupuresPermises(mots)
      .map((permise, i) => (permise ? mots[i]!.mot : null))
      .filter((m) => m !== null);
    expect(fins).toEqual(['»', 'part.', '!']);
  });

  it('le texte d’une page va du premier au dernier mot, espaces d’origine gardés', () => {
    const texte = 'Le soir tombe. Gobi dit : «\u00a0Viens.\u00a0» Plume vient.';
    const mots = motsDuRecit(texte);
    expect(texteDePage(texte, mots, 0, 3)).toBe('Le soir tombe.');
    expect(texteDePage(texte, mots, 3, 9)).toBe('Gobi dit : «\u00a0Viens.\u00a0»');
    expect(texteDePage(texte, mots, 9, mots.length)).toBe('Plume vient.');
    // Toutes les pages mises bout à bout redonnent tous les mots, une fois chacun.
    const pages = [[0, 3], [3, 9], [9, mots.length]] as const;
    expect(pages.flatMap(([a, b]) => motsDuRecit(texteDePage(texte, mots, a, b)).map((m) => m.mot)))
      .toEqual(mots.map((m) => m.mot));
  });
});
