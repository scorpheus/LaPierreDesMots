import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from './invariants.js';
import { entrerDansLeNoeud, preparer } from './qa-outils.js';

const DOSSIER = resolve(process.cwd(), 'bac-a-sable', 'captures-commandes-galeries');

test.describe('commandes lisibles des Galeries', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await preparer(page);
    mkdirSync(DOSSIER, { recursive: true });
  });

  test('éclair : la lampe se promène sans bouger le décor ni les mots, et le mot éclairé est au-dessus de rien', async ({ page }) => {
    await entrerDansLeNoeud(page, 'galeries-03');
    const racine = page.locator('[data-moteur="eclair"]');
    const decor = racine.locator('[data-decor-svg]');
    const mots = racine.locator('[data-option]');
    const boites = async (): Promise<unknown> => mots.evaluateAll((l) => l.map((e) => {
      const r = e.getBoundingClientRect();
      return [e.getAttribute('data-option'), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    }));
    const avant = [await decor.boundingBox(), await boites()];
    await expect(racine.locator('[data-eclairee="oui"]')).toHaveCount(0);
    for (const mot of await mots.all()) {
      await mot.hover();
      await expect(mot).toHaveAttribute('data-eclairee', 'oui');
      await expect(racine.locator('[data-eclairee="oui"]')).toHaveCount(1);
    }
    // Promener la lampe ne répond pas : la question est la même, rien n'est refusé.
    await expect(racine.locator('[data-refusee="oui"], [data-trouvee="oui"]')).toHaveCount(0);
    expect([await decor.boundingBox(), await boites()]).toEqual(avant);
    await page.screenshot({ path: resolve(DOSSIER, 'eclair-1920x1080.png'), scale: 'css' });
  });

  test('grave : le mot incomplet est grand, centré et séparé du clavier', async ({ page }) => {
    await entrerDansLeNoeud(page, 'galeries-05');
    const mot = page.locator('[data-mot-central="oui"]');
    await expect(mot).toBeVisible();
    await expect(mot).toHaveAttribute('data-corps-minimal', '48');
    await expect(page.locator('[data-plateau="mot"] [data-lecture="oui"]')).toHaveCount(0);
    const boite = await mot.boundingBox();
    expect(boite?.x ?? 0).toBeGreaterThan(400);
    expect(boite?.width ?? 0).toBeGreaterThanOrEqual(192);
    await page.screenshot({ path: resolve(DOSSIER, 'grave-1920x1080.png'), scale: 'css' });
  });
});
