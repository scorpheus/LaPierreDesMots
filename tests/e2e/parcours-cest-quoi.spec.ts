/**
 * « C'est quoi ? » : les techniques des maths expliquées à part des exercices. Le carnet s'ouvre depuis la Vallée,
 * chaque technique tient dans la largeur, et l'exercice en cours attend sans rien perdre.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil } from './qa-outils.js';

const FORMATS = [
  { nom: 'tablette-paysage', largeur: 1280, hauteur: 800 },
  { nom: 'tablette-portrait', largeur: 800, hauteur: 1100 },
  { nom: 'telephone', largeur: 390, hauteur: 800 },
] as const;
const DOSSIER = process.env['PIERRE_CAPTURES_CUISINE'];

/** Un panneau peut défiler vers le bas ; rien n'y sort sur le côté, et aucun texte ne quitte son dessin. */
async function mesurer(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const defauts: string[] = [], panneau = document.querySelector('.panneau');
    if (panneau === null) return ['aucun panneau'];
    const cadre = panneau.getBoundingClientRect(), contenu = panneau.querySelector('.panneau__contenu')!;
    if (cadre.top < -1 || cadre.bottom > innerHeight + 1 || cadre.left < -1 || cadre.right > innerWidth + 1) defauts.push('le panneau sort de l’écran');
    if (contenu.scrollWidth > contenu.clientWidth + 1) defauts.push('le panneau défile de côté');
    for (const svg of panneau.querySelectorAll('svg')) {
      const vue = svg.getBoundingClientRect();
      for (const t of svg.querySelectorAll('text')) {
        const r = t.getBoundingClientRect();
        if (r.left < vue.left - 1 || r.right > vue.right + 1 || r.top < vue.top - 1 || r.bottom > vue.bottom + 1) defauts.push(`texte coupé dans un dessin : ${t.textContent ?? ''}`);
      }
    }
    for (const b of panneau.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (Math.min(r.width, r.height) < 64) defauts.push(`petit : ${b.textContent ?? ''}`); }
    return defauts;
  });
}

for (const format of FORMATS) {
  test(`c’est quoi : le carnet et chaque technique, en ${format.nom}`, async ({ page }) => {
    const defauts: string[] = [];
    const etat = async (nom: string): Promise<void> => {
      await page.evaluate(async () => { await Promise.all([...document.querySelectorAll('.panneau')].flatMap((e) => e.getAnimations().map(async (a) => a.finished))); });
      for (const d of await mesurer(page)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/quoi-${format.nom}-${nom}.png` });
    };
    const prenom = `quoi ${format.nom}`.slice(0, 20);
    await page.setViewportSize({ width: format.largeur, height: format.hauteur });
    await appliquerReglagesLectureReels(page, prenom);
    await choisirLeProfil(page, prenom);
    await page.locator('[data-vers="campement"]').click();
    await page.locator('[data-vers="mathematiques"]').click();
    await expect(page.locator('.chemin-porte').first()).toBeEnabled();
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/quoi-${format.nom}-vallee.png` });
    await page.locator('[data-cest-quoi]').tap();
    await etat('carnet');
    const codes = await page.locator('[data-notion]').evaluateAll((l) => l.map((e) => e.getAttribute('data-notion')!));
    expect(codes).toHaveLength(18);
    for (const code of codes) {
      await page.locator(`[data-notion="${code}"]`).tap();
      await expect(page.locator(`[data-panneau="notion-${code}"]`)).toBeVisible();
      await etat(code);
      await page.locator('[data-toutes]').tap();
    }
    await page.locator('.panneau__fermer').tap();

    // Dans un exercice, la technique du moment s'ouvre tout droit, et le calcul attend.
    await page.locator('.chemin-porte[data-chemin="riviere"]').tap();
    await page.locator('.chemin-pierre[data-rang="0"]').tap();
    const pierre = page.locator('[data-vue-maths="pierre"]');
    await expect(pierre).toBeVisible();
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/quoi-${format.nom}-exercice.png` });
    await pierre.locator('[data-cest-quoi]').tap();
    await expect(page.locator('[data-panneau^="notion-"]')).toBeVisible();
    await page.keyboard.press('5');
    await page.keyboard.press('Escape');
    await expect(page.locator('.panneau')).toHaveCount(0);
    await expect(pierre).toHaveAttribute('data-poses', '');
    await expect(pierre).toHaveAttribute('data-aide', '0');
    expect(defauts).toEqual([]);
  });
}
