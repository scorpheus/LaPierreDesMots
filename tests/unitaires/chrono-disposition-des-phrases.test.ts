/**
 * Décision du parent du 30 oct. (Docs/contrat-socle-activite.md § 12, point 3) : une phrase de
 * récit garde des lignes d'au moins 15 caractères. La loi pure : quelle largeur une légende
 * demande, et quelle disposition de `chrono` la lui donne. Le rendu réel est jugé par
 * `tests/qualite/responsive-tous-ecrans.spec.ts` (`defautsDesLignesDeRecit`).
 */
import { describe, expect, it } from 'vitest';

import {
  CARACTERES_PAR_LIGNE,
  composerLignes,
  largeurMinimale,
  largeurSousPlafond,
  largeursDesColonnes,
  placerLeDecor,
} from '../../client/src/moteurs/chrono/disposition-des-phrases.js';

/** Police à chasse fixe : 10 px par caractère, blancs compris. */
const chasseFixe = (texte: string): number => texte.length * 10;

const PHRASES = [
  'Une grande flaque apparaît et un arc-en-ciel se forme.',
  'Gobi trouve un panier et un bol posés à côté.',
  'Il pose le bol dans le panier.',
  'La pluie tombe très fort.',
  'Le sable est dans le seau.',
];

/** Des lignes pleines (la dernière exceptée), aucune qui dépasse, aucun mot perdu. */
function attendreLisible(phrase: string, largeur: number): void {
  const lignes = composerLignes(phrase, largeur, chasseFixe);
  const message = `${phrase} à ${String(largeur)} → ${JSON.stringify(lignes)}`;
  for (const ligne of lignes) expect(chasseFixe(ligne), message).toBeLessThanOrEqual(largeur);
  for (const ligne of lignes.slice(0, -1)) expect(ligne.length, message).toBeGreaterThanOrEqual(CARACTERES_PAR_LIGNE);
  expect(lignes.join('').replaceAll(' ', ''), message).toBe(phrase.replaceAll(' ', ''));
}

describe('chrono — la largeur d’une phrase de récit', () => {
  it('compose les lignes comme le navigateur : mot à mot, et après un trait d’union', () => {
    expect(composerLignes('Une grande flaque apparaît et un arc-en-ciel se forme.', 190, chasseFixe))
      .toEqual(['Une grande flaque', 'apparaît et un arc-', 'en-ciel se forme.']);
  });

  it('à la largeur choisie, aucune ligne sauf la dernière ne tombe sous 15 caractères', () => {
    for (const phrase of PHRASES) for (const lignes of [1, 2, 3, Number.POSITIVE_INFINITY]) {
      const largeur = largeurMinimale(phrase, chasseFixe, lignes);
      attendreLisible(phrase, largeur);
      if (lignes > 1) attendreLisible(phrase, largeur - 2);
      expect(composerLignes(phrase, largeur, chasseFixe).length).toBeLessThanOrEqual(lignes);
    }
  });

  it('sous un plafond, la plus grande largeur lisible, ou rien', () => {
    for (const phrase of PHRASES) for (let plafond = 120; plafond <= 600; plafond += 7) {
      const largeur = largeurSousPlafond(phrase, plafond, chasseFixe);
      if (largeur === null) continue;
      expect(largeur).toBeLessThanOrEqual(plafond);
      attendreLisible(phrase, largeur);
    }
    expect(largeurSousPlafond(PHRASES[0]!, 140, chasseFixe)).toBeNull();
    expect(largeurSousPlafond(PHRASES[0]!, 600, chasseFixe)).toBe(600);
  });

  it('un 240 px au corps 27 (≈ 14 px par caractère) ne suffit pas : c’est le défaut mesuré le 30 oct.', () => {
    const corps27 = (texte: string): number => texte.length * 14;
    expect(largeurMinimale(PHRASES[0]!, corps27)).toBeGreaterThan(240 - 2 * 13);
    expect(largeurSousPlafond(PHRASES[0]!, 240 - 2 * 13, corps27)).toBeNull();
  });
});

describe('chrono — les cartes côte à côte', () => {
  const trois = PHRASES.slice(0, 3);
  const somme = (largeurs: readonly number[]): number => largeurs.reduce((a, b) => a + b, 0);

  it('chaque carte a la largeur de sa phrase, et l’ensemble tient dans la place', () => {
    const largeurs = largeursDesColonnes(trois, 700, chasseFixe)!;
    expect(somme(largeurs)).toBeLessThanOrEqual(700);
    for (const [rang, phrase] of trois.entries()) attendreLisible(phrase, largeurs[rang]!);
  });

  it('plus de place donne moins de lignes, donc des cartes plus basses', () => {
    const lignes = (disponible: number): number => {
      const largeurs = largeursDesColonnes(trois, disponible, chasseFixe)!;
      return Math.max(...trois.map((p, rang) => composerLignes(p, largeurs[rang]!, chasseFixe).length));
    };
    expect(lignes(1400)).toBeLessThan(lignes(700));
  });

  it('trop étroit : pas de colonnes, plutôt que des lignes courtes', () => {
    expect(largeursDesColonnes(trois, 450, chasseFixe)).toBeNull();
  });
});

describe('chrono — la place du dessin (T88)', () => {
  const utile = [27, 62] as const;

  it('le dessin prend toute la largeur quand ses cases tiennent au-dessus des cartes', () => {
    expect(placerLeDecor({ largeur: 900, libre: 500, utile, plafond: Infinity })).toEqual({ hauteur: 600, fenetre: 500, decalage: 0 });
  });

  it('sinon il rétrécit, et son haut sort de l’écran avant ses cases', () => {
    const place = placerLeDecor({ largeur: 900, libre: 140, utile, plafond: Infinity });
    expect(place.hauteur).toBe(400);
    // Les cases entières dans la fenêtre : rien d'utile au-dessus, rien d'utile au-dessous.
    expect(place.decalage).toBeLessThanOrEqual(place.hauteur * 0.27);
    expect(place.hauteur * 0.62 - place.decalage).toBeLessThanOrEqual(place.fenetre);
  });

  it('le dessin ne dépasse jamais son plafond, même quand la place abonde', () => {
    expect(placerLeDecor({ largeur: 900, libre: 900, utile, plafond: 350 })).toEqual({ hauteur: 350, fenetre: 350, decalage: 0 });
  });

  it('sur un téléphone, la fenêtre se resserre sur les cases au lieu de repousser les cartes', () => {
    const place = placerLeDecor({ largeur: 390, libre: 100, utile, plafond: 700 });
    expect(place.hauteur).toBe(260);
    expect(place.fenetre).toBe(100);
    expect(place.decalage).toBeLessThanOrEqual(260 * 0.27);
    expect(260 * 0.62 - place.decalage).toBeLessThanOrEqual(100);
  });
});
