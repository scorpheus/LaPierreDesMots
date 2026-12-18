import { expect, test } from './invariants.js';
import { choisirLeProfil, preparer } from './qa-outils.js';

for (const format of [{ width: 1536, height: 1200 }, { width: 360, height: 640 }]) {
  test(`les six cartouches restent à l’intérieur du parchemin en ${format.width}×${format.height}`, async ({ page }) => {
    await page.setViewportSize(format);
    await preparer(page);
    await choisirLeProfil(page);
    const carte = page.locator('[data-parchemin] > svg');
    await expect(carte.locator('[data-region] [data-cadre-cartouche]')).toHaveCount(6);
    const coupes = await carte.evaluate((svg) => {
      const contour = svg.querySelector<SVGPathElement>(':scope > path')!;
      return [...svg.querySelectorAll<SVGRectElement>('[data-region] [data-cadre-cartouche]')].flatMap((cartouche) => {
        const boite = cartouche.getBBox();
        // Les deux traits sont centrés sur leur chemin : réserver leurs demi-épaisseurs.
        const marge = (Number.parseFloat(getComputedStyle(contour).strokeWidth)
          + Number.parseFloat(getComputedStyle(cartouche).strokeWidth)) / 2;
        const coins = [
          [boite.x - marge, boite.y - marge],
          [boite.x + boite.width + marge, boite.y - marge],
          [boite.x - marge, boite.y + boite.height + marge],
          [boite.x + boite.width + marge, boite.y + boite.height + marge],
        ];
        return coins.every(([x, y]) => contour.isPointInFill(new DOMPoint(x, y)))
          ? [] : [cartouche.closest('[data-region]')!.getAttribute('data-region')];
      });
    });
    expect(coupes, 'le bord du papier ne doit recouvrir aucun cartouche').toEqual([]);
  });
}

/*
 * 18 déc. 2026, le parent sur la carte du monde : « le texte n'est pas à la bonne taille, par
 * exemple "le marais jumeau", et on ne voit pas la progression, on voit à peine les chiffres ».
 * Mesuré sur l'ancien gabarit : « Le Marais Jumeau » dépassait son cadre de 196 px, et son cadre
 * recouvrait le chiffre des Galeries. Ce cas exige, dans les deux formats extrêmes : chaque nom et
 * chaque avancement DANS son cadre, aucun cadre sur un autre ni sur le sceau d'une autre région,
 * et un avancement d'au moins 16 px à l'écran.
 */
for (const format of [{ width: 1536, height: 1200 }, { width: 800, height: 1100 }, { width: 1100, height: 700 }, { width: 360, height: 640 }]) {
  test(`chaque nom et chaque avancement tiennent dans leur cartouche, sans chevauchement, en ${format.width}×${format.height}`, async ({ page }) => {
    await page.setViewportSize(format);
    await preparer(page);
    await choisirLeProfil(page);
    const carte = page.locator('[data-parchemin] > svg');
    await expect(carte.locator('[data-region] [data-cadre-cartouche]')).toHaveCount(6);
    const mesure = await carte.evaluate((svg) => {
      type Boite = { x: number; y: number; width: number; height: number };
      const dedans = (a: Boite, b: Boite): boolean => a.x >= b.x - 0.5 && a.y >= b.y - 0.5
        && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
      const croise = (a: Boite, b: Boite): boolean => a.x < b.x + b.width && b.x < a.x + a.width
        && a.y < b.y + b.height && b.y < a.y + a.height;
      const defauts: string[] = [];
      const cadres = [...svg.querySelectorAll<SVGGElement>('[data-cartouche-region]')].map((groupe) => {
        const code = groupe.getAttribute('data-cartouche-region')!;
        const cadre = groupe.querySelector<SVGRectElement>('[data-cadre-cartouche]')!.getBBox();
        for (const [nom, element] of [['nom', groupe.querySelector('[data-nom-region]')], ['avancement', groupe.querySelector('[data-avancement-region]')]] as const) {
          if (element !== null && !dedans((element as SVGGraphicsElement).getBBox(), cadre)) defauts.push(`${code} : ${nom} hors du cadre`);
        }
        return { code, cadre };
      });
      for (const [i, a] of cadres.entries()) for (const b of cadres.slice(i + 1)) {
        if (croise(a.cadre, b.cadre)) defauts.push(`${a.code} chevauche ${b.code}`);
      }
      for (const sceau of svg.querySelectorAll<SVGGElement>('[data-region]')) {
        const code = sceau.getAttribute('data-region')!;
        const cercle = sceau.querySelector<SVGCircleElement>('circle')!.getBBox();
        for (const c of cadres) if (c.code !== code && croise(c.cadre, cercle)) defauts.push(`${c.code} recouvre le sceau de ${code}`);
      }
      const chiffres = [...svg.querySelectorAll<SVGTextElement>('[data-avancement-region] text')]
        .map((texte) => texte.getBoundingClientRect().height);
      return { defauts, plusPetitChiffre: Math.min(...chiffres) };
    });
    expect(mesure.defauts).toEqual([]);
    if (format.width >= 800) expect(mesure.plusPetitChiffre, 'l’avancement se lit sans effort').toBeGreaterThanOrEqual(16);
  });
}
