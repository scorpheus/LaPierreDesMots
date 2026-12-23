import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from './invariants.js';
import { entrerDansLeNoeud, preparer } from './qa-outils.js';

const DOSSIER = resolve(process.cwd(), 'bac-a-sable', 'captures-retours-parent');

test.describe('retours parent — chemin de la Clairière', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await preparer(page);
    mkdirSync(DOSSIER, { recursive: true });
  });

  test('sépare un prolongement jouable d’une ancienne case', async ({ page }) => {
    await entrerDansLeNoeud(page, 'clairiere-08');

    await expect(page.locator('[data-case="depart-arbre"]')).toHaveAttribute('data-pion', 'oui');
    await page.locator('[data-case="case-chat"]').click();

    await expect(page.locator('[data-case="depart-arbre"]')).toBeDisabled();
    await expect(page.locator('[data-case="depart-arbre"]')).toHaveAttribute('data-atteignable', 'non');
    await expect(page.locator('[data-case="case-papa"]')).toHaveAttribute('data-atteignable', 'oui');
    // T77 (parent, 23 déc. 2026) : les mots changent de case à chaque partie, le nombre de choix autour
    // de « chat » aussi. Restent vrais : au moins deux choix, un trait allumé par case ouverte, et le
    // retour vers « l’arbre » n'est plus présenté comme une possibilité.
    const ouvertes = await page.locator('[data-case][data-atteignable="oui"]').count();
    expect(ouvertes).toBeGreaterThanOrEqual(2);
    await expect(page.locator('[data-trait-actif="oui"]')).toHaveCount(ouvertes);
    await expect(page.locator('[data-message-chemin="oui"]')).toContainText(
      'Suis le chemin des mots avec la lettre a.'
    );

    await page.locator('[data-action="aide"]').click();
    await expect(page.locator('[data-case="case-papa"]')).toHaveAttribute('data-aide-cible', 'oui');
    await expect(page.locator('[data-message-chemin="oui"]')).toContainText(
      'Indice : une case possible brille en bleu.',
    );

    await page.screenshot({
      path: resolve(DOSSIER, 'chemin-lisible-1920x1080.png'),
      scale: 'css'
    });
  });
});
