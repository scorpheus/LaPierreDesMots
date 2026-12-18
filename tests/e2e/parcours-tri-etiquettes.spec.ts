/**
 * RETOUR PARENT T25 / E25 (18 déc. 2026, banc de revue, formats tablette) : « les textes dans les
 * cases comme "les mots avec la lettre f", il faut revoir leur positionnement, c'est pas simple a
 * lire ». Règle du parent n° 3 (`Docs/regles-du-parent-exercices.md`) : les étiquettes se lisent du
 * premier coup d'œil.
 *
 * Mesuré avant correction (sonde, 11 tri × 800×1100 et 1100×700, réglages réels Andika 27 px,
 * interligne 2 — `bac-a-sable/chantier-fr/tri/sonde-etiquettes.jsonl`) : rien ne recouvre le critère
 * et rien ne le rogne (contraste 12,8), mais il est calé À GAUCHE, collé au bord de son cadre (2 px,
 * la bordure seule), avec jusqu'à 98 px de vide à droite ; et la lettre qui fait la différence part
 * seule à la ligne (« les mots avec la lettre / v »).
 *
 * Trois exigences, chacune mécanique, sur chaque critère de chaque panier :
 *   1. CENTRÉ — sur chaque ligne, le vide à gauche et le vide à droite diffèrent de 6 px au plus ;
 *   2. RESPIRE — le texte reste à 6 px au moins des bords de son cadre ;
 *   3. PAS D'ORPHELIN — un critère sur plusieurs lignes n'a aucune ligne d'un seul mot (la
 *      ponctuation « » ne compte pas comme un mot), sauf le mot d'exemple entier dans ses
 *      guillemets (« le même son / que dans / « coq » ») : c'est lui qu'on cherche ;
 *   4. GUILLEMETS — aucun guillemet n'est séparé de son mot par une fin de ligne (mesuré avant :
 *      « dans « / montagne » », volcan-10, trois paniers de 238 px).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud, preparerSansProfil } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

const NOEUDS = [
  'clairiere-03', 'clairiere-12', 'galeries-04', 'galeries-13', 'foret-muette-03', 'foret-muette-11',
  'marais-jumeau-03', 'marais-jumeau-11', 'volcan-02', 'volcan-10', 'cite-des-histoires-08',
] as const;
const FORMATS = [
  { width: 800, height: 1100 },
  { width: 1100, height: 700 },
] as const;

interface LigneDuCritere {
  readonly mots: readonly string[];
  readonly videGauche: number;
  readonly videDroite: number;
}
interface Critere {
  readonly texte: string;
  readonly lignes: readonly LigneDuCritere[];
}

async function lireCriteres(page: Page): Promise<readonly Critere[]> {
  return page.locator('[data-moteur="tri"]').evaluate((racine) =>
    [...racine.querySelectorAll('.tri-panneau .zone-lecture')].map((zone) => {
      const boite = zone.getBoundingClientRect();
      const style = getComputedStyle(zone);
      const gauche = boite.left + Number.parseFloat(style.borderLeftWidth);
      const droite = boite.right - Number.parseFloat(style.borderRightWidth);
      const mots = [...zone.querySelectorAll<HTMLElement>('.mot-lecture')].map((mot) => {
        const r = mot.getBoundingClientRect();
        return { mot: mot.getAttribute('data-mot') ?? '', haut: Math.round(r.top), gauche: r.left, droite: r.right };
      });
      const hauts = [...new Set(mots.map((m) => m.haut))].sort((a, b) => a - b);
      return {
        texte: mots.map((m) => m.mot).join(' '),
        lignes: hauts.map((haut) => {
          const ligne = mots.filter((m) => Math.abs(m.haut - haut) <= 2);
          return {
            mots: ligne.map((m) => m.mot),
            videGauche: Math.round(Math.min(...ligne.map((m) => m.gauche)) - gauche),
            videDroite: Math.round(droite - Math.max(...ligne.map((m) => m.droite))),
          };
        }),
      };
    }),
  );
}

for (const format of FORMATS) {
  const nomFormat = `${String(format.width)}×${String(format.height)}`;
  test(`tri ${nomFormat} — l'étiquette de chaque panier se lit du premier coup d'œil (T25)`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(format);
    await appliquerReglagesLectureReels(page);
    const ecarts: string[] = [];
    for (const noeud of NOEUDS) {
      await preparerSansProfil(page);
      await entrerDansLeNoeud(page, noeud, 'Responsive');
      await expect(page.locator('[data-moteur="tri"]')).toBeVisible();
      await attendreGeometrieStable(page);
      await page.evaluate(async () => { await document.fonts.ready; });
      // Un ÉTAT, pas une durée : deux lectures successives identiques.
      let precedent = '';
      await expect.poll(async () => {
        const courant = JSON.stringify(await lireCriteres(page));
        const stable = courant === precedent;
        precedent = courant;
        return stable;
      }).toBe(true);
      const criteres = JSON.parse(precedent) as Critere[];
      expect(criteres.length, `${noeud} : aucun critère lu`).toBeGreaterThan(1);
      for (const critere of criteres) {
        const vrais = (mots: readonly string[]): number => mots.filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
        for (const ligne of critere.lignes) {
          if (Math.abs(ligne.videGauche - ligne.videDroite) > 6) {
            ecarts.push(`${noeud} « ${critere.texte} » : ligne « ${ligne.mots.join(' ')} » non centrée (${String(ligne.videGauche)} / ${String(ligne.videDroite)} px)`);
          }
          if (Math.min(ligne.videGauche, ligne.videDroite) < 6) {
            ecarts.push(`${noeud} « ${critere.texte} » : ligne « ${ligne.mots.join(' ')} » collée au bord (${String(ligne.videGauche)} / ${String(ligne.videDroite)} px)`);
          }
          if (ligne.mots.at(-1) === '«' || ligne.mots[0] === '»') {
            ecarts.push(`${noeud} « ${critere.texte} » : guillemet séparé de son mot « ${ligne.mots.join(' ')} »`);
          }
          const exempleEntier = ligne.mots.length === 3 && ligne.mots[0] === '«' && ligne.mots[2] === '»';
          if (critere.lignes.length > 1 && vrais(ligne.mots) < 2 && !exempleEntier) {
            ecarts.push(`${noeud} « ${critere.texte} » : mot orphelin « ${ligne.mots.join(' ')} »`);
          }
        }
      }
    }
    expect(ecarts, ecarts.join('\n')).toEqual([]);
  });
}
