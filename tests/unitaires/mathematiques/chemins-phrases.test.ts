/** Tout ce que l'enfant peut lire sur les chemins : des phrases entières, courtes, aux mots du CE1. */
import { describe, expect, it } from 'vitest';
import { creerAlea } from '../../../partage/src/alea.js';
import {
  AIDE_ENTOUREE, CHEMINS, lignesHistoire, nombreEnLettres, PHRASES_VALLEE, aideChemin, consigneChemin, phraseJouerPierre, phraseResteEtoiles, prochainGeste, refusChemin, regleDe, regleDuMomentChemin, retirerPierre, texteHeure, texteMontant, textePoids,
} from '../../../partage/src/mathematiques/index.js';
import { estAuLexique, estUnNomDuMonde } from '../../../scripts/generer-phonologie.mjs';

const textes = new Set<string>([AIDE_ENTOUREE, ...Object.values(PHRASES_VALLEE), 'Continuer', 'Encore une fois',
  ...Array.from({ length: 17 }, (_, i) => `${phraseResteEtoiles(i + 1)} Choisis une pierre.`), ...Array.from({ length: 12 }, (_, i) => phraseJouerPierre(i + 1)), ...CHEMINS.flatMap((c) => [c.nom, c.invitation])]);
// Les calculs du chemin, et ceux d'une pierre qui se rejoue avec d'autres nombres.
const alea = creerAlea(23);
const rejouees = CHEMINS.flatMap((c) => c.pierres.flatMap((_, rang) => Array.from({ length: 40 }, () => retirerPierre(c.code, rang, alea)).flatMap((p) => p.exercices)));
for (const e of [...CHEMINS.flatMap((c) => c.pierres.flatMap((p) => p.exercices)), ...rejouees]) {
  textes.add(consigneChemin(e.type));
  const regle = regleDe(e);
  const valeurs = regle.mode === 'suite' ? [0, 1, 2, 5, 12, ...('choix' in e && e.type !== 'parts' ? e.choix : [])].filter((v) => e.type !== 'parts' || v < e.choix.length)
    : regle.mode === 'somme' ? regle.valeurs : regle.mode === 'paire' ? regle.prix.map((_, i) => i)
    : regle.mode === 'ensemble' ? Array.from({ length: regle.places }, (_, i) => i) : regle.mode === 'programme' ? [3] : [0, 24];
  if (e.type === 'histoire') for (const ligne of lignesHistoire(e)) textes.add(ligne);
  if (e.type === 'lettres') textes.add(nombreEnLettres(e.nombre).replaceAll('-', ' '));
  const poses: number[] = [];
  for (let g = prochainGeste(e, poses); g !== null && poses.length < (regle.mode === 'paire' ? 2 : 20); g = prochainGeste(e, poses)) {
    textes.add(regleDuMomentChemin(e, poses));
    textes.add(aideChemin(e, poses));
    for (const v of valeurs) textes.add(refusChemin(e, [...poses, v], poses));
    poses.push(g);
  }
  textes.add(regleDuMomentChemin(e, poses.slice(0, -1)));
}

describe('les phrases des chemins', () => {
  it('sont complètes : ni trou, ni valeur technique', () => {
    expect(textes.size).toBeGreaterThan(150);
    for (const t of textes) {
      expect(t).not.toMatch(/undefined|NaN|null|\[object/u);
      expect(t.length, t).toBeLessThanOrEqual(52);
    }
  });
  it('n’emploient que des mots de la liste CE1, maths comprises', () => {
    const hors = new Map<string, string>();
    for (const t of textes) for (const mot of t.replace(/\b(\p{L}{1,2}|jusqu)’/giu, ' ').match(/\p{L}{2,}/gu) ?? []) {
      if (!['kg', 'cm'].includes(mot) && !estAuLexique(mot) && !estUnNomDuMonde(mot)) hors.set(mot.toLowerCase(), t);
    }
    expect([...hors.keys()].sort()).toEqual([]);
  });
  it('ne font jamais de reproche', () => {
    for (const t of textes) expect(t).not.toMatch(/\b(faux|fausse|erreur|mauvais|perdu|raté)\b/iu);
  });
  it('comptent les étoiles qui restent, au singulier comme au pluriel', () => {
    expect([1, 4].map(phraseResteEtoiles)).toEqual(['Il reste 1 étoile.', 'Il reste 4 étoiles.']);
  });
  it('écrivent les montants, les heures et les poids comme à l’école', () => {
    expect([1200, 380, 50, 105].map(texteMontant)).toEqual(['12 €', '3 € 80', '50 c', '1 € 05']);
    expect([420, 495, 725].map(texteHeure)).toEqual(['7 h', '8 h 15', '12 h 05']);
    expect([700, 2000].map(textePoids)).toEqual(['700 g', '2 kg']);
  });
});
