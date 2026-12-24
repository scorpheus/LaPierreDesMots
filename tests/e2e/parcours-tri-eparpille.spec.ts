/**
 * RETOURS DU PARENT, 12 oct. 2026, réécrits le 24 déc. 2026 (T88, « Nourrir les grenouilles »).
 *
 *   E16 / E25 — « les mots sont dans l'ordre, alignés et pas mélangés ». Les mots n'attendent plus en
 *     tas sur le décor : ils arrivent UN PAR UN, dans l'ordre tiré, toujours au même endroit. Il n'y a
 *     donc plus de rangée possible, et rien ne trahit la réponse. Le même comportement partout.
 *   T22 — « j'aime bien les paniers en haut, avec les mots en dessous […] c'est plus lisible par
 *     rapport à ce qui est demandé. » Pour TOUS les tri, chaque receveur est au-dessus du mot.
 *   Prendre ou donner un mot ne déplace rien : un mot ou un panier qui saute vole le toucher.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud, noeudsLivres, preparer } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';
import { jalonDom, jouerProchainGesteDom, lireEtatDom, toucherPrise } from './gestes-dom.js';

const FORMATS = [
  { width: 800, height: 1100 },
  { width: 1100, height: 700 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1920, height: 940 },
] as const;

/** Un témoin par décor. */
const TEMOINS = ['clairiere-03', 'galeries-04', 'marais-jumeau-03', 'foret-muette-03', 'volcan-02', 'cite-des-histoires-08'] as const;
const TOUS_LES_TRI = noeudsLivres().filter((n) => n.moteur === 'tri').map((n) => n.id).sort();

/** Le haut et le milieu du mot, le bas et le milieu de chaque règle, relatifs au cadre du jeu : un défilement n'est pas un déplacement. */
async function places(page: Page): Promise<Record<string, string>> {
  return page.locator('.tri-cadre').evaluate((cadre) => {
    const o = cadre.getBoundingClientRect();
    const lire = (e: Element, bord: 'top' | 'bottom'): string => {
      const r = e.getBoundingClientRect();
      return `${String(Math.round(r.left + r.width / 2 - o.left))},${String(Math.round(r[bord] - o.top))}`;
    };
    return Object.fromEntries([
      ...[...cadre.querySelectorAll('[data-element]')].map((mot, rang) => [`mot ${String(rang + 1)}`, lire(mot, 'top')]),
      ...[...cadre.querySelectorAll('.tri-panneau')].map((panneau) => [
        panneau.querySelector('[data-receptacle]')?.getAttribute('data-receptacle') ?? '?', lire(panneau, 'bottom')]),
    ]) as Record<string, string>;
  });
}

for (const format of FORMATS) {
  test(`tri ${String(format.width)}×${String(format.height)} — un mot à la fois, dans l’ordre tiré, au même endroit`, async ({ page }) => {
    const ecarts: string[] = [];
    for (const noeud of TEMOINS) {
      await page.setViewportSize(format);
      await preparer(page);
      await entrerDansLeNoeud(page, noeud);
      const moteur = page.locator('[data-moteur="tri"]');
      const ordre = ((await lireEtatDom(page)).elements ?? []).map((element) => element.id);
      await attendreGeometrieStable(page);
      const avant = await places(page);
      if (Object.keys(avant).filter((cle) => cle.startsWith('mot')).length !== 1) ecarts.push(`${noeud} : ${JSON.stringify(avant)}`);
      const venus: string[] = [];
      for (let depot = 0; depot < 4; depot += 1) {
        venus.push((await moteur.locator('[data-element]').getAttribute('data-element')) ?? '?');
        const jalon = jalonDom(await lireEtatDom(page));
        await jouerProchainGesteDom(page, 'tri', depot);
        await expect.poll(async () => jalonDom(await lireEtatDom(page))).not.toBe(jalon);
        await expect(moteur.locator('[data-element]')).toHaveCount(1);
        await attendreGeometrieStable(page);
        const apres = await places(page);
        if (JSON.stringify(apres) !== JSON.stringify(avant)) ecarts.push(`${noeud}, dépôt ${String(depot + 1)} : ${JSON.stringify(avant)} → ${JSON.stringify(apres)}`);
      }
      if (JSON.stringify(venus) !== JSON.stringify(ordre.slice(0, 4))) ecarts.push(`${noeud} : venus ${venus.join(' ')}, tirés ${ordre.slice(0, 4).join(' ')}`);
    }
    expect(ecarts).toEqual([]);
  });
}

for (const format of [{ width: 800, height: 1100 }, { width: 1280, height: 720 }, { width: 1920, height: 940 }] as const) {
  test(`tri ${String(format.width)}×${String(format.height)} — les paniers en haut, le mot en dessous`, async ({ page }) => {
    const ecarts: string[] = [];
    for (const noeud of TOUS_LES_TRI) {
      await page.setViewportSize(format);
      await preparer(page);
      await entrerDansLeNoeud(page, noeud);
      await attendreGeometrieStable(page);
      const r = await page.locator('[data-moteur="tri"]').evaluate((racine) => {
        const bas = Math.max(...[...racine.querySelectorAll('.tri-panneau')].map((p) => p.getBoundingClientRect().bottom));
        const haut = Math.min(...[...racine.querySelectorAll('.tri-mots [data-element]')].map((m) => m.getBoundingClientRect().top));
        return { bas: Math.round(bas), haut: Math.round(haut) };
      });
      if (!(r.bas <= r.haut)) ecarts.push(`${noeud} : bas des paniers ${String(r.bas)} > haut du mot ${String(r.haut)}`);
    }
    expect(ecarts).toEqual([]);
  });
}

/** Avec la grande police (27 px, interligne 2), là où la place manque le plus. */
for (const format of [{ width: 800, height: 1100 }, { width: 1100, height: 700 }, { width: 640, height: 360 }] as const) {
  test(`tri ${String(format.width)}×${String(format.height)} — prendre un mot ne déplace ni le mot ni les paniers`, async ({ page }) => {
    const sauts: string[] = [];
    for (const noeud of TOUS_LES_TRI) {
      await page.setViewportSize(format);
      const prenom = `Prise-${noeud}`;
      await appliquerReglagesLectureReels(page, prenom);
      await entrerDansLeNoeud(page, noeud, prenom);
      const mot = page.locator('[data-moteur="tri"] [data-element]');
      await attendreGeometrieStable(page);
      const avant = await places(page);
      await toucherPrise(mot);
      await expect(mot).toHaveAttribute('data-saisi', 'oui');
      await attendreGeometrieStable(page);
      const apres = await places(page);
      if (JSON.stringify(apres) !== JSON.stringify(avant)) sauts.push(`${noeud} : ${JSON.stringify(avant)} → ${JSON.stringify(apres)}`);
    }
    expect(sauts).toEqual([]);
  });
}
