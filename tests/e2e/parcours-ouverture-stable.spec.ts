import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil, noeudsLivres } from './qa-outils.js';

/**
 * L'ouverture d'un exercice (27 déc. 2026). Animations réduites, une durée de transition de 1 ms sur TOUT
 * élément retardait d'une image chaque mise en page : la pêche montrait d'abord des mots coupés à droite.
 * On relève donc chaque image depuis la première, pas l'état final.
 */
const PECHES = noeudsLivres().filter((n) => n.moteur === 'attrape').map((n) => n.id).sort();

test('pêche au téléphone : aucun mot ne sort de l’écran, dès la première image', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await appliquerReglagesLectureReels(page, 'Ouverture');
  await choisirLeProfil(page, 'Ouverture');
  // Les exercices s'enchaînent sans autre écran entre eux : chacun doit montrer SES mots.
  for (const id of PECHES) {
    const releve = await page.evaluate(async (noeud) => {
      const images: { cibles: number; dehors: number }[] = [];
      let vues = 0;
      const fini = new Promise<void>((resoudre) => {
        let restantes = 300;
        const image = (): void => {
          const cibles = [...document.querySelectorAll(`[data-ecran="noeud"][data-noeud="${noeud}"] [data-cible]`)]
            .map((cible) => cible.getBoundingClientRect()).filter((boite) => boite.width > 0);
          if (cibles.length > 0) {
            vues += 1;
            images.push({ cibles: cibles.length, dehors: cibles.filter((b) => b.right > innerWidth + 1 || b.left < -1).length });
          }
          restantes -= 1;
          if (vues >= 12 || restantes === 0) resoudre(); else requestAnimationFrame(image);
        };
        requestAnimationFrame(image);
      });
      await (window as unknown as { __test: { allerAuNoeud(i: string): Promise<void> } }).__test.allerAuNoeud(noeud);
      await fini;
      return images;
    }, id);
    expect(releve.length, `${id} : les mots s’affichent`).toBeGreaterThan(0);
    expect(releve.map((image) => image.dehors), `${id} : mots hors de l’écran, image par image`)
      .toEqual(releve.map(() => 0));
  }
});
