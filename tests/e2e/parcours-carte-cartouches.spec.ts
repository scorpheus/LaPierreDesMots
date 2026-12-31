import { expect, test } from './invariants.js';
import { preparer, toutFini } from './qa-outils.js';

/*
 * 18 déc. 2026, le parent sur la carte du monde : « le texte n'est pas à la bonne taille, par
 * exemple "le marais jumeau", et on ne voit pas la progression, on voit à peine les chiffres ».
 * T70 (23 déc.) : les cartouches du SVG sont devenus un rond et un nom par lieu, posés sur le dessin
 * peint, et l'avancement se lit dans la fiche. Ce que ce fichier exigeait reste exigé : chaque nom
 * entier dans son cadre, aucun nom sur un autre ni sur le rond d'un autre lieu, rien hors de
 * l'écran ni sous la fiche, et un avancement qui se lit sans effort.
 */
const FORMATS = [
  { width: 1536, height: 1200 }, { width: 800, height: 1100 }, { width: 720, height: 1017 },
  { width: 1100, height: 700 }, { width: 1017, height: 640 }, { width: 360, height: 640 },
];

for (const format of FORMATS) {
  test(`chaque lieu et son nom se lisent, sans chevauchement, en ${format.width}×${format.height}`, async ({ page }) => {
    await page.setViewportSize(format);
    await preparer(page);
    // La carte la plus pleine : les trois lieux qui arrivent plus tard y sont aussi.
    await toutFini(page);
    await expect(page.locator('.carte-lieu[data-region]')).toHaveCount(6);
    await expect(page.locator('[data-vue-region]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const mesure = await page.evaluate(() => {
      const defauts: string[] = [];
      const croise = (a: DOMRect, b: DOMRect): boolean => a.left < b.right - 1 && b.left < a.right - 1
        && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const fiche = document.querySelector('[data-vue-region]')!.getBoundingClientRect();
      const lieux = [...document.querySelectorAll<HTMLElement>('.carte-lieu')].map((lieu) => {
        const nom = lieu.querySelector<HTMLElement>('.carte-lieu__nom')!;
        const code = lieu.dataset['region'] ?? lieu.dataset['destination'] ?? '';
        const visible = getComputedStyle(nom).display !== 'none';
        if (visible && (nom.scrollWidth > nom.clientWidth + 1 || nom.scrollHeight > nom.clientHeight + 1)) defauts.push(`${code} : nom hors du cadre`);
        return { code, rond: lieu.querySelector('.carte-lieu__rond')!.getBoundingClientRect(), nom: visible ? nom.getBoundingClientRect() : null,
          police: visible ? Number.parseFloat(getComputedStyle(nom).fontSize) : null };
      });
      for (const [i, a] of lieux.entries()) {
        for (const boite of [a.rond, a.nom]) {
          if (boite === null) continue;
          if (boite.left < -1 || boite.top < -1 || boite.right > innerWidth + 1 || boite.bottom > innerHeight + 1) defauts.push(`${a.code} sort de l’écran`);
          if (croise(boite, fiche)) defauts.push(`${a.code} passe sous la fiche`);
        }
        for (const b of lieux.slice(i + 1)) {
          if (a.nom !== null && b.nom !== null && croise(a.nom, b.nom)) defauts.push(`${a.code} chevauche ${b.code}`);
          if (a.nom !== null && croise(a.nom, b.rond)) defauts.push(`${a.code} recouvre le rond de ${b.code}`);
          if (b.nom !== null && croise(b.nom, a.rond)) defauts.push(`${b.code} recouvre le rond de ${a.code}`);
        }
      }
      return {
        defauts,
        nomsVisibles: lieux.filter(({ nom }) => nom !== null).length,
        plusPetitNom: Math.min(...lieux.flatMap(({ police }) => police ?? [])),
        avancement: Number.parseFloat(getComputedStyle(document.querySelector('[data-reste-a-faire]')!).fontSize),
      };
    });
    expect(mesure.defauts).toEqual([]);
    // Les six régions, la Vallée, le livre, la Cabane et la Montgolfière. Sur un téléphone, seul le lieu choisi dit son nom sur le dessin (T28) ; la fiche le redit.
    expect(mesure.nomsVisibles).toBe(format.width < 600 ? 1 : 10);
    expect(mesure.avancement, 'l’avancement se lit sans effort').toBeGreaterThanOrEqual(16);
    if (format.width >= 600) expect(mesure.plusPetitNom).toBeGreaterThanOrEqual(16);
  });
}
