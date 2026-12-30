/** Les images peintes de la cuisine et des amis (30 déc. 2026) : chaque recette, chaque geste a la sienne. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { BANDES, TAILLES } from '@client/composants/gestes/bandes.gen';
import { bandeDe, saitBouger, type Geste } from '@client/composants/gestes/Gestes';
import { imageQuiMange } from '@client/cuisine/Panneaux';
import { imageDuPlat } from '@client/cuisine/dessins';
import { CODES_CONVIVES, RECETTES } from '@pierre/partage/cuisine';

import { RACINE_DEPOT } from '../configuration/preparation.js';

const fichier = (asset: string): string => path.join(RACINE_DEPOT, 'contenu', asset);
/** Largeur et hauteur d'un WebP : en-tête étendu (VP8X), celui des images transparentes. */
function tailleWebp(asset: string): readonly [number, number] {
  const o = readFileSync(fichier(asset));
  expect(o.toString('latin1', 12, 16), asset).toBe('VP8X');
  return [o.readUIntLE(24, 3) + 1, o.readUIntLE(27, 3) + 1];
}
const GESTES: readonly Geste[] = ['attend', 'bravo', 'cherche', 'mange', 'miam', 'grimace'];

describe('les gestes peints', () => {
  it.each(Object.entries(BANDES))('%s : quatre poses égales par geste, aux proportions de sa place', (code, { pose }) => {
    if (!saitBouger(code)) throw new Error(code);
    for (const geste of GESTES) {
      const [largeur, hauteur] = tailleWebp(bandeDe(code, geste));
      expect(largeur % 4).toBe(0);
      expect(largeur / 4 / hauteur).toBeCloseTo(pose[2] / pose[3], 2);
    }
  });

  it('les six amis bougent', () => { expect(Object.keys(BANDES).sort()).toEqual(['braise', 'bulle', 'filou', 'nenu', 'plume', 'roc']); });

  it.each(Object.entries(TAILLES))('%s : la bande a la taille écrite', (nom, [largeur, hauteur]) => {
    const dossier = existsSync(fichier(`assets/effets/${nom}.webp`)) ? 'effets' : 'betes';
    expect(tailleWebp(`assets/${dossier}/${nom}.webp`)).toEqual([largeur * 4, hauteur]);
  });
});

describe('la cuisine peinte', () => {
  it('chaque plat a son image, et chaque convive la sienne quand il mange', () => {
    const attendues = [...RECETTES.filter(({ effet }) => effet === null).map(({ code }) => imageDuPlat(code)), imageDuPlat('bol-fini'), ...CODES_CONVIVES.map(imageQuiMange),
      ...['chaudron', 'cuillere', 'fiole', 'coin-couche', 'coin-debout'].map((nom) => `assets/cuisine/${nom}.webp`), 'assets/campement/chevalet.webp'];
    expect(attendues).toHaveLength(29);
    expect(attendues.filter((asset) => !existsSync(fichier(asset)))).toEqual([]);
  });
});
