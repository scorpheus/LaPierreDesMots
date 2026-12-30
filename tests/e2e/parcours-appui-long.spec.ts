/**
 * « Quand on laisse appuyer, ça affiche de la tablette le copier-coller par-dessus et ça veut pas s'enlever »
 * (parent, 30 déc. 2026, « Trace la lettre avec ton doigt »). Un doigt posé longtemps ne sélectionne rien et n'ouvre
 * aucun menu, nulle part dans le jeu. Les champs où l'on écrit, eux, gardent les gestes de la tablette.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './invariants.js';
import { choisirLeProfil, entrerDansLeNoeud, moteursDeclares, noeudsLivres, preparer } from './qa-outils.js';

const UN_PAR_MOTEUR = moteursDeclares().flatMap((moteur) => noeudsLivres().filter((n) => n.moteur === moteur).slice(0, 1));

/**
 * Le navigateur des tests ne reconnaît pas l'appui long d'Android, même sur une page nue. On vérifie ce qui le décide :
 * un double toucher de souris, qui sélectionne un mot dès que c'est permis, et le menu qu'un doigt demande.
 */
async function insister(page: Page, cible: string): Promise<{ texte: string; menu: boolean }> {
  const b = (await page.locator(cible).first().boundingBox())!;
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
  return page.evaluate((c) => ({ texte: getSelection()?.toString() ?? '',
    menu: document.querySelector(c)!.dispatchEvent(new PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType: 'touch' })) }), cible);
}
/** Tout ce que l'écran montre et que la tablette saurait sélectionner. */
const selectionnables = async (page: Page): Promise<readonly string[]> => page.evaluate(() => [...document.querySelectorAll('body *')]
  .filter((e) => !e.matches('input, textarea') && getComputedStyle(e).userSelect !== 'none').map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`.slice(0, 60)).slice(0, 5));

test('tracer : un appui long sur une lettre, un dessin ou la consigne ne sélectionne rien', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await preparer(page);
  await entrerDansLeNoeud(page, UN_PAR_MOTEUR.find((n) => n.moteur === 'trace')!.id);
  for (const cible of ['.trace-reveil img', '.trace-reveil__lettre', '.activite-consigne-texte']) {
    expect(await insister(page, cible), cible).toEqual({ texte: '', menu: false });
  }
});

for (const { id, moteur } of UN_PAR_MOTEUR) {
  test(`${moteur} : rien à sélectionner dans ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await preparer(page);
    await entrerDansLeNoeud(page, id);
    expect(await selectionnables(page)).toEqual([]);
  });
}

test('carte, campement, maths, jardin, coffre, cuisine et chevalet : rien à sélectionner', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await preparer(page);
  await choisirLeProfil(page);
  expect(await selectionnables(page), 'carte').toEqual([]);
  await page.locator('[data-vers="campement"]').click();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  expect(await selectionnables(page), 'campement').toEqual([]);
  for (const ecran of ['[data-vers="mathematiques"]', '[data-vers="jardin"]', '[data-vers="coffre"]', '[data-chaudron-entree]', '[data-chevalet-entree="oui"]']) {
    await page.locator(ecran).click();
    await expect(page.locator('[data-ecran="campement"]')).toHaveCount(0);
    expect(await selectionnables(page), ecran).toEqual([]);
    await page.goBack();
    await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  }
});

test('un champ où l’on écrit garde la sélection', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.locator('button[aria-label="Créer un nouveau joueur"]').tap();
  const champ = page.locator('#prenom-nouveau');
  await expect(champ).toHaveCSS('user-select', 'text');
  expect(await champ.evaluate((c) => c.dispatchEvent(new PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType: 'touch' }))), 'le menu Coller').toBe(true);
});
