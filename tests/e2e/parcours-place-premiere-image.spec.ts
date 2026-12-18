import { expect, test } from './invariants.js';
import { entrerDansLeNoeud, noeudsLivres, preparer } from './qa-outils.js';

// Animations réduites, une règle globale donne 1 ms de transition à TOUT élément. La taille de la
// zone à toucher, mesurée dès le montage, partait alors de sa valeur de repli : 40 px le temps
// d'une image (R16). On relève donc la boîte RÉELLE au montage même, pas une image plus tard.
const NOEUDS = noeudsLivres().filter((n) => n.moteur === 'place').map((n) => n.id).sort();

for (const noeud of NOEUDS) {
  test(`place ${noeud} : les zones à toucher font 64 px dès leur montage`, async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.addInitScript(() => {
      const releves: number[][] = [];
      (window as unknown as { __prises: number[][] }).__prises = releves;
      new MutationObserver(() => {
        const prises = [...document.querySelectorAll('[data-scene="place"] [data-cible-frappe]')];
        if (prises.length === 0 || releves.length > 0) return;
        releves.push(prises.map((prise) => {
          const boite = prise.getBoundingClientRect();
          return Math.round(Math.min(boite.width, boite.height));
        }));
      }).observe(document, { childList: true, subtree: true });
    });
    await preparer(page);
    await entrerDansLeNoeud(page, noeud);
    const [premier = []] = await page.evaluate(
      () => (window as unknown as { __prises: number[][] }).__prises);
    expect(premier.length, 'la scène a montré ses zones').toBeGreaterThan(0);
    expect(Math.min(...premier), `premières tailles : ${premier.join(', ')}`).toBeGreaterThanOrEqual(64);
  });
}
