import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud, etatDuJeu } from './qa-outils.js';

/** T87 (24 déc. 2026) — les phrases rangées restent lisibles, et « Aide-moi ! » montre chaque fois la suite. */
const HISTOIRES = ['volcan-20', 'cite-des-histoires-24', 'cite-des-histoires-21', 'galeries-41', 'volcan-40'];
const FORMATS = [[800, 1100], [1100, 700], [1280, 800]] as const;

for (const noeud of HISTOIRES) for (const [largeur, hauteur] of FORMATS) {
  test(`T87 — ${noeud} ${String(largeur)}×${String(hauteur)} : l'histoire se relit pendant qu'on la range`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Suite');
    await entrerDansLeNoeud(page, noeud, 'Suite');
    const etapes = ((await etatDuJeu(page)).etatMoteur as { etapes: { restantes: string[] }[] }).etapes;
    const ordre = etapes[0]!.restantes;
    const textes: string[] = [];
    // La dernière phrase clôt l'histoire et ouvre la suivante : on s'arrête juste avant.
    for (const [rang, id] of ordre.slice(0, -1).entries()) {
      await page.locator('[data-action="aide"]').click();
      const repere = page.locator('.aide-cible');
      await expect(repere).toHaveCount(1);
      await expect(repere).toHaveAttribute('data-vignette', id);
      textes.push((await repere.innerText()).trim());
      await repere.click();
      await expect(page.locator('.chrono-fente__phrase')).toHaveText(textes);
      await expect(page.locator('.aide-cible')).toHaveCount(0);
      for (const fente of await page.locator('.chrono-fente').all()) await expect(fente).toBeInViewport({ ratio: 1 });
      const reste = page.locator('.chrono-vignette:visible');
      await expect(reste).toHaveCount(ordre.length - rang - 1);
      for (const carte of await reste.all()) await expect(carte).toBeInViewport({ ratio: 1 });
      if (process.env['SONDE_NOM'] !== undefined && rang === 1) {
        await page.screenshot({ path: `bac-a-sable/images-2026-12-24/${process.env['SONDE_NOM']}-${noeud}-${String(largeur)}.png` });
      }
    }
  });
}
