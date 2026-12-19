/** T32 — Gobi montre le compagnon dont l'exercice parle (Docs/tableau-retours.md, 19 déc. 2026). */
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud } from './qa-outils.js';

for (const [largeur, hauteur] of [[800, 1100], [1100, 700]] as const) {
  for (const [noeud, noms] of [['clairiere-21', ['Plume']], ['cite-des-histoires-05', ['Filou', 'Plume']]] as const) {
    test(`T32 — ${noeud} ${String(largeur)}×${String(hauteur)} : ${noms.join(' et ')} visible et nommé sans défiler`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      await appliquerReglagesLectureReels(page, 'Personnages');
      await entrerDansLeNoeud(page, noeud, 'Personnages');
      const bulle = page.locator('.gobi-bulle');
      await expect(bulle).toContainText(`Voici ${noms.join(' et ')}.`);
      await expect(page.locator('[data-personnage-cite]')).toHaveCount(noms.length);
      await expect.poll(() => bulle.evaluate((b) => {
        const cadre = b.getBoundingClientRect();
        return [...b.querySelectorAll<HTMLElement>('img, p')].flatMap((e) => {
          const r = e.getBoundingClientRect();
          const charge = !(e instanceof HTMLImageElement) || e.naturalWidth > 0;
          return charge && r.top >= cadre.top - 1 && r.bottom <= cadre.bottom + 1 ? [] : [`${e.tagName} ${String(Math.round(r.bottom - cadre.bottom))}`];
        });
      })).toEqual([]);
      if (process.env['SONDE_NOM'] === 'images') await page.screenshot({ path: `bac-a-sable/phrase-etape/plume-${noeud}-${String(largeur)}.png` });
    });
  }
}
