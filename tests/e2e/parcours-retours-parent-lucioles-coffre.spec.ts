import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from './invariants.js';
import { choisirLeProfil, entrerDansLeNoeud, preparer } from './qa-outils.js';

const DOSSIER = resolve(process.cwd(), 'bac-a-sable', 'captures-retours-parent');

test.describe('retours parent — lucioles et coffre', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await preparer(page);
    mkdirSync(DOSSIER, { recursive: true });
  });

  test('les lucioles montrent le mot utile, grand et sans phrase parasite', async ({ page }) => {
    await entrerDansLeNoeud(page, 'clairiere-02');

    // T88 : les mots dorment dans le noir ; la luciole apporte la lumière.
    const mots = page.locator('[data-moteur="eclair"] [data-option]');
    await expect(mots).toHaveCount(6);
    const libelles = await mots.allTextContents();
    expect(libelles.map((texte) => texte.trim())).toEqual(
      expect.arrayContaining(['rouge', 'gris', 'bleu'])
    );
    expect(libelles.join(' ')).not.toMatch(/luciole qui porte|deuxième luciole/iu);
    await expect(page.locator('[data-consigne="c1"]')).toHaveText(
      'Guide la luciole dans la nuit.'
    );
    await expect(page.locator('[data-repere-etape="eclair"]')).not.toContainText('rouge');
    await expect(page.locator('[data-regle-du-moment="eclair"]')).toContainText('rouge');

    for (const mot of await mots.all()) {
      const boite = await mot.boundingBox();
      expect(boite?.width ?? 0).toBeGreaterThanOrEqual(80);
      expect(boite?.height ?? 0).toBeGreaterThanOrEqual(64);
      const corps = await mot.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
      expect(corps, 'le mot garde le corps de lecture').toBeGreaterThanOrEqual(24);
    }

    await page.screenshot({
      path: resolve(DOSSIER, 'lucioles-mots-1920x1080.png'),
      scale: 'css'
    });
  });

  test('le coffre rend ses collections lisibles et sa fiche centrée', async ({ page }) => {
    await choisirLeProfil(page);
    await page.locator('[data-vers="campement"]').click();
    await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
    await page.locator('[data-vers="coffre"]').click();
    await expect(page.locator('[data-ecran="coffre"]')).toBeVisible();

    // Chaque onglet dit combien est gagné, sur combien.
    await expect(page.locator('[data-onglet] small')).toHaveText([/sur 25/u, /sur 6/u, /sur 10/u]);
    const premiereCase = page.locator('[data-case-etagere]').first();
    const boiteCase = await premiereCase.boundingBox();
    expect(boiteCase?.width ?? 0).toBeGreaterThanOrEqual(120);
    expect(boiteCase?.height ?? 0).toBeGreaterThanOrEqual(120);
    await page.screenshot({
      path: resolve(DOSSIER, 'coffre-collections-1920x1080.png'),
      scale: 'css'
    });

    // Une lettre future reste visible, et ne montre ni son dessin en grand ni ses mots.
    await expect(premiereCase).toHaveAttribute('data-obtenue', 'non');
    await premiereCase.click();
    await expect(page.locator('[data-detail-lettre] :is(img, [data-mot-de-lettre])')).toHaveCount(0);

    // Un trésor se touche, et sa place dit quoi faire, sans fenêtre à refermer.
    await page.locator('[data-onglet="tresors"]').click();
    await page.locator('[data-etagere-region]').first().click();
    const detail = page.locator('[data-detail-tresor]');
    await expect(detail).toBeVisible();
    await expect(detail).toContainText('Encore');
    await page.screenshot({
      path: resolve(DOSSIER, 'coffre-fiche-1920x1080.png'),
      scale: 'css'
    });
  });
});
