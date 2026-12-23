/**
 * Le jardin du campement (T48), joué au doigt : bêcher, planter, arroser, laisser pousser, récolter.
 * À chaque état, la page ne défile pas, rien de ce qu'on touche ne sort de l'écran ni n'est recouvert.
 *
 * Le serveur de la suite vit à l'heure du système : sa croissance prendrait de vraies minutes. Les parcours
 * de croissance passent donc par un port joué ici, bâti sur les vraies règles et une horloge simulée ;
 * le dernier parcours parle au vrai serveur.
 */
import type { Page } from '@playwright/test';
import { creerHorlogeFigee } from '../../partage/src/horloge.js';
import { etatDuJardin, type GesteJardin, type PoserGesteJardin } from '../../partage/src/jardin/index.js';
import { expect, test } from './invariants.js';
import { INSTANT, appliquerReglagesLectureReels, choisirLeProfil } from './qa-outils.js';

const FORMATS = [
  { nom: 'tablette-paysage', largeur: 1280, hauteur: 800 },
  { nom: 'paysage-bas', largeur: 1280, hauteur: 720 },
  { nom: 'tablette-portrait', largeur: 800, hauteur: 1100 },
  { nom: 'telephone', largeur: 390, hauteur: 800 },
] as const;
type Format = (typeof FORMATS)[number];
const DOSSIER = process.env['PIERRE_CAPTURES_JARDIN'];

/** Ce qui sort de l'écran, ce qui est recouvert, ce qui est trop petit. Un panneau ouvert se juge seul. */
async function mesurer(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const defauts: string[] = [], html = document.documentElement;
    if (html.scrollWidth > innerWidth) defauts.push(`défile de côté : ${String(html.scrollWidth - innerWidth)} px`);
    if (html.scrollHeight > innerHeight) defauts.push(`défile : ${String(html.scrollHeight - innerHeight)} px`);
    const racine = document.querySelector('.jardin-panneau') ?? document.querySelector('.ecran-jardin');
    if (racine === null) return ['le jardin n’est pas à l’écran'];
    const suivis = [racine, ...racine.querySelectorAll<HTMLElement>('button, li, .activite-consigne-texte, .jardin-panneau__titre, .jardin-pastille')];
    for (const e of suivis) {
      const r = e.getBoundingClientRect(), nom = `${e.getAttribute('aria-label') ?? ''} ${e.className}`.trim().slice(0, 70);
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) defauts.push(`hors écran : ${nom}`);
      if (e.matches('.activite-consigne-texte, .jardin-panneau__titre, .jardin-espece')) {
        const contenu = document.createRange();
        contenu.selectNodeContents(e);
        const c = contenu.getBoundingClientRect(), cadre = (e.closest('.activite-consigne') ?? e).getBoundingClientRect();
        if (c.left < cadre.left - 1 || c.right > cadre.right + 1 || c.top < cadre.top - 1 || c.bottom > cadre.bottom + 1) defauts.push(`texte coupé : ${nom}`);
      }
      if (e.matches('button:not(:disabled)')) {
        const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (dessus === null || !e.contains(dessus)) defauts.push(`recouvert : ${nom} par ${dessus?.getAttribute('class') ?? dessus?.tagName ?? 'rien'}`);
        if (Math.min(r.width, r.height) < 64) defauts.push(`petit : ${nom} ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
      }
    }
    // Un dessin de parcelle ne monte ni sur l'en-tête, ni sur les outils.
    const haut = document.querySelector('.jardin-entete')!.getBoundingClientRect().bottom, bas = document.querySelector('.jardin-outils')!.getBoundingClientRect().top;
    for (const p of document.querySelectorAll('.jardin-parcelle')) {
      const r = p.getBoundingClientRect();
      if (r.top < haut - 1 || r.bottom > bas + 1) defauts.push(`parcelle ${p.getAttribute('data-parcelle') ?? ''} sous l’en-tête ou les outils`);
    }
    return defauts;
  });
}

/** Le port joué : les vraies règles, sur une heure que le parcours avance. */
async function jouerLePort(page: Page, graines: number): Promise<{ readonly avancer: (minutes: number) => void }> {
  const horloge = creerHorlogeFigee(INSTANT), gestes: GesteJardin[] = [];
  await page.route('**/api/jardin**', async (route) => {
    const requete = route.request();
    if (requete.method() === 'POST') {
      const { cleGeste, parcelle, geste, espece } = requete.postDataJSON() as PoserGesteJardin;
      gestes.push({ cleGeste, parcelle, geste, espece, faitLe: String(horloge.maintenant()) });
    }
    await route.fulfill({ json: etatDuJardin(gestes, graines, String(horloge.maintenant())) });
  });
  return { avancer: (minutes) => { horloge.avancer({ minutes }); } };
}

async function allerAuCampement(page: Page, format: Format, prenom: string): Promise<void> {
  await page.setViewportSize({ width: format.largeur, height: format.hauteur });
  await appliquerReglagesLectureReels(page, prenom);
  await choisirLeProfil(page, prenom);
  await page.locator('[data-vers="campement"]').click();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
}
async function ouvrirLeJardin(page: Page): Promise<void> {
  await page.locator('[data-ecran="campement"] [data-vers="jardin"]').tap();
  await expect(page.locator('.jardin-parcelle')).toHaveCount(6);
  await page.evaluate(async () => { await document.fonts.ready; });
}

for (const format of FORMATS) {
  test(`jardin : de l’herbe au panier, en ${format.nom}`, async ({ page }) => {
    const defauts: string[] = [];
    const etat = async (nom: string): Promise<void> => {
      for (const d of await mesurer(page)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-${nom}.png` });
    };
    await allerAuCampement(page, format, `jardin ${format.nom}`.slice(0, 20));
    // Après l'arrivée : la préparation d'un profil retire toutes les routes jouées.
    const port = await jouerLePort(page, 9);
    await page.clock.install();
    await ouvrirLeJardin(page);
    await etat('1-herbe');

    const parcelle = (n: number): ReturnType<Page['locator']> => page.locator(`[data-parcelle="${String(n)}"]`);
    const planter = async (n: number, espece: string): Promise<void> => {
      if (await parcelle(n).getAttribute('data-terre') === 'herbe') await parcelle(n).tap();
      await expect(parcelle(n)).toHaveAttribute('data-terre', 'bechee');
      await parcelle(n).tap();
      await expect(page.locator('[data-panneau="graines"]')).toBeVisible();
      if (n === 0) await etat('2-graines');
      await page.locator(`[data-choix-espece="${espece}"]`).tap();
      await expect(parcelle(n)).toHaveAttribute('data-attend', 'arroser');
    };
    /** Arrose, puis laisse passer les cinq minutes du radis et de la tulipe : la page le voit seule. */
    const grandir = async (parcelles: readonly number[], stade: number): Promise<void> => {
      for (const n of parcelles) {
        await parcelle(n).tap();
        await expect(parcelle(n)).toHaveAttribute('data-attend', '');
      }
      port.avancer(6);
      await page.clock.runFor(61_000);
      for (const n of parcelles) await expect(parcelle(n)).toHaveAttribute('data-stade', String(stade));
    };

    await planter(0, 'radis');
    await planter(1, 'tulipe');
    await etat('3-soif');
    for (const stade of [1, 2, 3]) await grandir([0, 1], stade);
    await planter(2, 'marguerite');
    await parcelle(2).tap();
    await expect(parcelle(2)).toHaveAttribute('data-attend', '');
    await planter(3, 'carotte');
    await parcelle(4).tap();
    await expect(parcelle(4)).toHaveAttribute('data-terre', 'bechee');
    await etat('4-tous-les-etats');

    // Au campement, l'entrée montre sans mots ce qui est mûr et ce qui a soif.
    await page.locator('[data-ecran="jardin"] [data-vers="campement"]').tap();
    const entree = page.locator('[data-ecran="campement"] [data-vers="jardin"]');
    await expect(entree).toHaveAttribute('data-jardin-mure', 'oui');
    await expect(entree).toHaveAttribute('data-jardin-soif', 'oui');
    const tient = await entree.evaluate((e) => {
      const r = e.getBoundingClientRect();
      return [...e.children].every((x) => { const b = x.getBoundingClientRect(); return b.left >= r.left && b.right <= r.right && b.top >= r.top - 1 && b.bottom <= r.bottom + 1; });
    });
    expect(tient, 'le dessin, le nom et les bulles tiennent dans l’entrée').toBe(true);
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-campement.png`, fullPage: true });
    await ouvrirLeJardin(page);

    for (const n of [0, 1]) {
      await parcelle(n).tap();
      await expect(parcelle(n)).toHaveAttribute('data-terre', 'bechee');
    }
    await expect(page.locator('[data-nouvelle-espece="salade"]')).toBeVisible();
    await etat('5-nouvelle-plante');
    await page.locator('[data-outil="panier"]').tap();
    await expect(page.locator('[data-recolte="radis"]')).toHaveAttribute('data-nombre', '1');
    await expect(page.locator('[data-recolte][data-connue="non"]')).toHaveCount(3);
    await etat('6-panier');
    expect([...new Set(defauts)]).toEqual([]);
  });
}

test('jardin : sans graine, on montre où en gagner, et le chemin mène à la carte', async ({ page }) => {
  await allerAuCampement(page, FORMATS[3], 'jardin sans graine');
  await jouerLePort(page, 0);
  await ouvrirLeJardin(page);
  const terre = page.locator('[data-parcelle="0"]');
  await terre.tap();
  await expect(terre).toHaveAttribute('data-terre', 'bechee');
  await terre.tap();
  const panneau = page.locator('[data-panneau="jouer"]');
  await expect(panneau).toBeVisible();
  expect(await mesurer(page)).toEqual([]);
  await panneau.getByRole('button', { name: 'La carte' }).tap();
  await expect(page.locator('[data-ecran="carte"]')).toBeVisible();
});

test('jardin : ce qui est planté est gardé par le serveur', async ({ page }) => {
  await allerAuCampement(page, FORMATS[2], 'jardin garde');
  await ouvrirLeJardin(page);
  await expect(page.locator('[data-graines]')).toHaveAttribute('data-graines', '3');
  const terre = page.locator('[data-parcelle="5"]');
  await terre.tap();
  await expect(terre).toHaveAttribute('data-terre', 'bechee');
  await terre.tap();
  await page.locator('[data-choix-espece="tulipe"]').tap();
  await expect(terre).toHaveAttribute('data-attend', 'arroser');
  await terre.tap();
  await expect(terre).toHaveAttribute('data-attend', '');
  await page.locator('[data-ecran="jardin"] [data-vers="campement"]').tap();
  await ouvrirLeJardin(page);
  await expect(terre).toHaveAttribute('data-espece', 'tulipe');
  await expect(terre).toHaveAttribute('data-attend', '');
  await expect(page.locator('[data-graines]')).toHaveAttribute('data-graines', '2');
});
