/**
 * Le livre dont l'enfant est le héros, lu au doigt : de la carte à une fin, la page gardée, le sac plein, et
 * l'essai du parent qui n'écrit rien. À chaque écran, rien de ce qu'on touche ne sort de l'image.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { EtatMonde } from '../../partage/src/index.js';
import { cheminsVersPages, type HistoireLivre } from '../../partage/src/livre/index.js';
import { expect, test } from './invariants.js';
import { choisirLeProfil, ouvrirLaZoneParent, preparer, type FenetreTest } from './qa-outils.js';

const VUES = process.env['PIERRE_VUES'];
const histoire = (code: string): HistoireLivre => JSON.parse(readFileSync(`contenu/livre/${code}.json`, 'utf8')) as HistoireLivre;
/** L'image est posée : une couverture qui s'ouvre est plus petite pendant qu'elle bouge. */
const pose = async (page: Page): Promise<void> => {
  await page.evaluate(async () => { await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))); });
};
const vue = async (page: Page, nom: string): Promise<void> => {
  if (VUES === undefined) return;
  await pose(page);
  await page.screenshot({ path: `${VUES}/livre-${nom}.png` });
};
/** Tous les lieux finis : les six histoires sont ouvertes. */
async function toutFini(page: Page): Promise<void> {
  await page.route(/\/monde(?:\?.*)?$/u, async (route) => {
    if (route.request().method() !== 'GET') { await route.continue(); return; }
    const reponse = await route.fetch(), monde = await reponse.json() as EtatMonde;
    await route.fulfill({ response: reponse, json: { ...monde, carte: { ...monde.carte, regions: monde.carte.regions.map((r) => ({ ...r, ouverte: true, eclatObtenuLe: r.eclatObtenuLe ?? '2026-01-01T08:00:00.000Z' })) } } });
  });
  // La préparation lève les interceptions : le monde se relit donc après elle, et le joueur retrouve son campement, animations coupées comme elle.
  await page.reload();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  await page.evaluate(() => { (window as unknown as FenetreTest).__test.sauterAnimations(); });
  await page.locator('[data-ecran="campement"] [data-vers="carte"]').click();
  await expect(page.locator('[data-ecran="carte"]')).toBeVisible();
}
async function ouvrirLeLivre(page: Page): Promise<void> {
  await page.locator('[data-destination="livre"] button').click();
  await expect(page.locator('[data-ecran="livre"] .livre-couverture').first()).toBeVisible();
}
/** Suit des pas connus, en touchant ce que l'enfant touche. */
async function suivre(page: Page, pas: readonly string[]): Promise<void> {
  for (const un of pas) {
    const [geste, ...laisse] = un.split('-');
    const avant = await page.locator('[data-page]').getAttribute('data-page');
    await page.locator(geste === 'e' ? '[data-reponse="bonne"]' : `[data-choix="${geste!}"]`).click();
    if (laisse.length > 0) await page.locator(`[data-laisser="${laisse.join('-')}"]`).click();
    await expect(page.locator(`[data-page]:not([data-page="${avant!}"])`)).toBeVisible();
  }
}
async function rienNeSort(page: Page): Promise<void> {
  await pose(page);
  const dehors = await page.evaluate(() => {
    const large = document.documentElement.clientWidth;
    return [...document.querySelectorAll<HTMLElement>('[data-ecran="livre"] button')].filter((b) => b.checkVisibility({ visibilityProperty: true }))
      .map((b) => ({ dit: b.innerText || b.getAttribute('aria-label'), r: b.getBoundingClientRect() }))
      .filter(({ r }) => r.left < -1 || r.right > large + 1 || r.width < 63 || r.height < 63).map(({ dit, r }) => `${String(dit)} ${JSON.stringify(r)}`);
  });
  expect(dehors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(1);
}

test('une histoire se lit jusqu’à une fin, et la page se garde', async ({ page }) => {
  const h = histoire('marais-nuit');
  const chemin = [...cheminsVersPages(h)].filter(([code]) => h.pages.find((p) => p.code === code)?.fin !== undefined).sort(([, a], [, b]) => a.length - b.length)[0]!;
  await preparer(page);
  await toutFini(page);
  await ouvrirLeLivre(page);
  await page.locator('.livre-couverture[data-histoire="marais-nuit"]').click();
  await page.locator('[data-commencer]').click();
  await suivre(page, chemin[1].slice(0, 2));
  const gardee = await page.locator('[data-page]').getAttribute('data-page');
  await page.locator('[data-fermer-histoire]').click();
  await page.locator('[data-vers="carte"]').click();
  await ouvrirLeLivre(page);
  await page.locator('.livre-couverture[data-histoire="marais-nuit"]').click();
  await page.locator('[data-continuer]').click();
  await expect(page.locator(`[data-page="${gardee!}"]`)).toBeVisible();
  await suivre(page, chemin[1].slice(2));
  await expect(page.locator(`[data-fin-atteinte="${chemin[0]}"]`)).toBeVisible();
  await expect(page.locator('.livre-fins [data-trouvee="oui"]')).toHaveCount(1);
  await page.locator('[data-changer-choix]').click();
  await page.locator('[data-fermer-histoire]').click();
  await page.locator('.livre-couverture[data-histoire="marais-nuit"]').click();
  await expect(page.locator(`.livre-fins [data-fin="${chemin[0]}"]`)).toHaveAttribute('data-trouvee', 'oui');
});

test('sans lieu fini, le livre dit comment l’ouvrir', async ({ page }) => {
  await preparer(page);
  await choisirLeProfil(page);
  await ouvrirLeLivre(page);
  await expect(page.locator('.livre-couverture[data-ouverte="oui"]')).toHaveCount(0);
  await expect(page.locator('.livre-entete')).toContainText('Finis un lieu de la carte');
  await page.locator('[data-vers="carte"]').click();
  await expect(page.locator('[data-ecran="carte"]')).toBeVisible();
});

for (const [largeur, hauteur] of [[1200, 752], [752, 1200], [390, 800], [800, 390]] as const) {
  test(`le livre tient sur ${String(largeur)} × ${String(hauteur)}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: largeur, height: hauteur });
    await preparer(page);
    await toutFini(page);
    await vue(page, `${String(largeur)}-carte`);
    await ouvrirLeLivre(page);
    await rienNeSort(page);
    await vue(page, `${String(largeur)}-rayon`);
    for (const code of ['foret-lettre', 'boum-boum']) {
      const h = histoire(code), chemins = cheminsVersPages(h);
      const enigme = h.pages.find((p) => p.enigme !== undefined && p.enigme.si === undefined && chemins.has(p.code)) ?? h.pages.find((p) => p.enigme !== undefined)!;
      await page.locator(`.livre-couverture[data-histoire="${code}"]`).click();
      await rienNeSort(page);
      await vue(page, `${String(largeur)}-${code}-couverture`);
      await page.locator('[data-commencer]').click();
      await rienNeSort(page);
      await vue(page, `${String(largeur)}-${code}-debut`);
      await suivre(page, chemins.get(enigme.code)!);
      await rienNeSort(page);
      await vue(page, `${String(largeur)}-${code}-enigme`);
      await page.locator('[data-fermer-histoire]').click();
    }
  });
}

test('une page plus longue que l’écran montre qu’elle continue, jusqu’à ses choix', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 752 });
  await preparer(page, 'Essai');
  await ouvrirLaZoneParent(page);
  await page.locator('[data-onglet-parent="essayer"]').click();
  await page.locator('[data-essayer="livre"]').click();
  await page.locator('.livre-couverture[data-histoire="boum-boum"]').click();
  await page.locator('[data-toutes-les-pages]').click();
  await page.locator('[data-lire-ici="images"]').click();
  const fleche = page.locator('[data-plus-bas]'), dernier = page.locator('[data-choix]').last();
  await expect(fleche).toBeVisible();
  await expect(dernier).not.toBeInViewport();
  await vue(page, 'plus-bas');
  await expect(async () => { if (await fleche.isVisible()) await fleche.click({ timeout: 500 }); await expect(fleche).toBeHidden({ timeout: 500 }); }).toPass({ timeout: 8000 });
  await expect(dernier).toBeInViewport({ ratio: 1 });
  await vue(page, 'plus-bas-fin');
});

test('le parent lit tout, à n’importe quelle page, sans rien écrire', async ({ page }) => {
  const ecrits: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/livre')) ecrits.push(r.url()); });
  await preparer(page, 'Essai');
  await ouvrirLaZoneParent(page);
  await page.locator('[data-onglet-parent="essayer"]').click();
  await page.locator('[data-essayer="livre"]').click();
  await page.locator('.livre-couverture[data-histoire="boum-boum"]').click();
  await page.locator('[data-toutes-les-pages]').click();
  await expect(page.locator('[data-fiche]')).toHaveCount(histoire('boum-boum').pages.length);
  await vue(page, 'parent-pages');
  const loin = histoire('boum-boum').pages.at(-3)!.code;
  await page.locator(`[data-lire-ici="${loin}"]`).click();
  await expect(page.locator(`[data-page="${loin}"]`)).toBeVisible();
  expect(ecrits).toEqual([]);
});
