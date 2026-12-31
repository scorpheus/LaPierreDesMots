/**
 * LE PETIT TOUR DE GOBI (parent, 1er janv. 2027) — le jeu fini, avec de vrais exercices réussis en base :
 * la petite fenêtre qui l'annonce, les trois exercices, la fin, et les deux réparations de la carte.
 */
import { readFileSync } from 'node:fs';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil, fermerLesNouveautes, jouerLeColoriage } from './qa-outils.js';

const REGIONS = (JSON.parse(readFileSync('contenu/monde/regions.json', 'utf8')) as { regions: { region: string; noeuds: string[] }[] }).regions;

for (const [width, height] of [[1100, 700], [800, 1100], [360, 640]] as const) {
  test(`le jeu fini propose trois exercices, et les rejoue, en ${String(width)}×${String(height)}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const prenom = `Tour${String(width)}`;
    await appliquerReglagesLectureReels(page, prenom);
    // Tout est réussi ; il manque deux étoiles à un exercice, une à un autre.
    const etoiles: Record<string, number> = { 'clairiere-01': 1, 'galeries-01': 2 };
    await page.evaluate(async ({ nom, progression }) => {
      await (window as unknown as { __test: { chargerProfil(f: unknown): Promise<void> } }).__test.chargerProfil({
        id: `profil-test-${nom.toLowerCase()}`, prenom: nom, avatar: 'gobi', paletteVariante: 'defaut', progression,
      });
    }, { nom: prenom, progression: REGIONS.flatMap((r) => r.noeuds).map((noeud) => ({ noeud, etoiles: etoiles[noeud] ?? 3 })) });
    // Le lendemain : à la même seconde et à la même graine, rejouer serait la partie déjà enregistrée.
    await page.evaluate(() => { (window as unknown as { __test: { figerHorloge(i: string): void } }).__test.figerHorloge('2027-01-02T09:00:00.000Z'); });
    await choisirLeProfil(page, prenom);
    await expect(page.locator('.carte-lieu[data-region]')).toHaveCount(6);
    // Les six Éclats viennent d'être gagnés : la fête finale passe d'abord.
    await page.locator('[data-fete-finale] [data-poser-eclat]').click();
    await expect(page.locator('[data-nouveau-lieu]')).toHaveCount(1);
    await fermerLesNouveautes(page);

    // Réparation 1 : la carte garde le lieu choisi, même fini.
    await page.locator('[data-region="volcan"] button').click();
    await expect(page.locator('[data-vue-region="volcan"]')).toBeVisible();
    await page.locator('[data-vers="campement"]').click();
    await page.locator('[data-ecran="campement"] [data-vers="carte"]').click();
    await expect(page.locator('[data-vue-region="volcan"]')).toBeVisible();

    await page.locator('[data-destination="petit-tour"] button').click();
    const feuille = page.locator('[data-petit-tour]');
    await expect(feuille.locator('[data-etape-du-tour]')).toHaveCount(3);
    await expect(feuille.locator('[data-etape-du-tour]').first()).toHaveAttribute('data-etape-du-tour', 'clairiere-01');
    await expect(feuille.locator('[data-etape-du-tour]').nth(1)).toHaveAttribute('data-etape-du-tour', 'galeries-01');
    expect(await feuille.locator('.carte-feuille').evaluate((f) => f.scrollHeight - f.clientHeight), 'tout se voit sans défiler').toBeLessThanOrEqual(1);
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `../vues-tour/feuille-${String(width)}.jpg`, type: 'jpeg', quality: 75 });
    await feuille.locator('[data-partir-tour]').click();

    await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-test-pret', 'oui');
    await jouerLeColoriage(page);
    const fin = page.locator('[data-ecran="recompense"]');
    await expect(fin).toHaveAttribute('data-tentative-envoyee', 'oui');
    await expect(fin.locator('[data-progression-tour="1/3"]')).toBeVisible();
    // Réparation 2 : le lieu était déjà fini, sa fête ne revient pas, et les étoiles s'expliquent.
    await expect(fin).toHaveAttribute('data-fin-region', 'non');
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `../vues-tour/fin-${String(width)}.jpg`, type: 'jpeg', quality: 75 });
    await fin.locator('[data-action="exercice-suivant"]').click();
    await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-noeud', 'galeries-01');
  });
}
