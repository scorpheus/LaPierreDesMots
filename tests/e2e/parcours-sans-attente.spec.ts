/**
 * D'un lieu à l'autre, « La Pierre s'allume… » ne revient jamais : elle ne sert qu'au tout premier départ.
 * Parent, 31 déc. 2026 : « à chaque fois qu'on clique sur un truc […] la pierre s'allume ».
 * React garde un écran d'attente au moins 300 ms dès qu'il l'a montré : le module était là en 10.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './invariants.js';
import { choisirLeProfil, preparer } from './qa-outils.js';

type Fenetre = Window & { attentesVues?: number };

/** Relève chaque apparition de l'écran d'attente, même le temps d'une image. */
async function guetter(page: Page): Promise<void> {
  await page.evaluate(() => {
    const f = window as Fenetre;
    f.attentesVues = 0;
    new MutationObserver((lots) => {
      for (const noeud of lots.flatMap((lot) => [...lot.addedNodes])) {
        if (noeud instanceof Element && (noeud.matches('[data-ecran="chargement"]') || noeud.querySelector('[data-ecran="chargement"]') !== null)) f.attentesVues = (f.attentesVues ?? 0) + 1;
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
}
const ATTENTES = async (page: Page): Promise<number | undefined> => page.evaluate(() => (window as Fenetre).attentesVues);

test('du campement à chaque lieu et retour, l’écran d’attente ne se montre pas', async ({ page }) => {
  await preparer(page, 'Pressée');
  await choisirLeProfil(page, 'Pressée');
  if (await page.locator('[data-ecran="campement"]').count() === 0) {
    await page.locator('[data-ecran="carte"]').getByRole('button', { name: /campement/iu }).first().click();
  }
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  await guetter(page);
  const campement = page.locator('[data-ecran="campement"]');
  for (const [ecran, porte] of [['jardin', '[data-vers="jardin"]'], ['cuisine', '[data-chaudron] button'], ['chevalet', '[data-chevalet-entree]']] as const) {
    await campement.locator(porte).first().click();
    await expect(page.locator(`[data-ecran="${ecran}"]`)).toBeVisible();
    await page.locator(`[data-ecran="${ecran}"]`).getByRole('button', { name: /campement/iu }).first().click();
    await expect(campement).toBeVisible();
    expect(await ATTENTES(page), ecran).toBe(0);
  }
  await campement.locator('[data-vers="mathematiques"]').click();
  await expect(page.locator('[data-ecran="mathematiques"]')).toBeVisible();
  await page.getByRole('button', { name: 'Revenir à la carte' }).click();
  await expect(page.locator('[data-ecran="carte"]')).toBeVisible();
  await page.locator('[data-destination="livre"] button').click();
  await expect(page.locator('[data-ecran="livre"]')).toBeVisible();
  expect(await ATTENTES(page), 'maths et livre').toBe(0);
});
