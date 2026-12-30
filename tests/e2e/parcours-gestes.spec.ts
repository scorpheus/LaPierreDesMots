/**
 * T55 : les amis peints bougent (planches du parent, 30 déc. 2026). La pose se pose exactement sur le portrait, le
 * geste répond à ce qui arrive, et rien ne bouge quand les animations sont calmes. Nénu n'a pas encore sa planche.
 */
import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './invariants.js';
import { jouerProchainGesteDom } from './gestes-dom.js';
import { INSTANT, appliquerReglagesLectureReels, choisirLAmi, choisirLeProfil, lireJson, ouvrirVueRegion, partirDuLieu, poserLesEclats, type FenetreTest } from './qa-outils.js';

const DOSSIER = process.env['PIERRE_CAPTURES_CUISINE'];
const AMIS = lireJson<{ readonly compagnons: readonly object[] }>('contenu/monde/compagnons.json').compagnons;
const NOEUDS = (JSON.parse(readFileSync('contenu/monde/regions.json', 'utf8')) as { regions: { region: string; noeuds: string[] }[] })
  .regions.find((r) => r.region === 'clairiere')!.noeuds;

async function tousLesAmis(page: Page): Promise<void> {
  await page.route(/\/api\/(profils\/[^/]+\/monde|monde\/[^/]+)$/u, async (route) => {
    const reponse = await route.fetch(), monde = await reponse.json() as object;
    await route.fulfill({ response: reponse, json: { ...monde, compagnons: AMIS.map((ami) => ({ ...ami, rallieLe: INSTANT })) } });
  });
  await page.reload();
  await expect(page.locator('[data-ecran="profils"]')).toBeVisible();
}
const photo = async (page: Page, nom: string): Promise<void> => { if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/gestes-${nom}.png` }); };

/** L'écart, en pixels, entre le portrait dessiné et le cadre où ses poses se posent. */
const ecart = (ami: Locator): Promise<number> => ami.evaluate((e) => {
  const image = e.querySelector('img')!, r = image.getBoundingClientRect(), g = e.querySelector('.geste')!.getBoundingClientRect();
  const dans = (b: DOMRect): readonly number[] => {
    const k = Math.min(b.width / image.naturalWidth, b.height / image.naturalHeight), l = image.naturalWidth * k, h = image.naturalHeight * k;
    return [b.left + (b.width - l) / 2, b.top + (b.height - h) / 2, l, h];
  };
  const a = dans(r), b = dans(g);
  return Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));
});
const joue = (ami: Locator): Promise<string> => ami.locator('.geste image').evaluate((e) => getComputedStyle(e).animationName);

/** La préparation coupe les animations pour aller vite ; l'enfant, lui, les voit. Avant le premier chargement. */
async function garderAnime(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let surface: Record<string, unknown> | undefined;
    Object.defineProperty(window, '__test', {
      configurable: true,
      get: () => surface,
      set: (valeur: Record<string, unknown>) => { surface = { ...valeur, sauterAnimations: () => undefined }; },
    });
  });
}
const lireAvancement = (page: Page): Promise<string> => page.evaluate(() => JSON.stringify((window as unknown as FenetreTest).__test.etat().progression));

for (const [nom, width, height] of [['paysage', 1280, 800], ['portrait', 800, 1100]] as const) {
  test(`gestes : au campement, dans la fiche et sur la carte, en ${nom}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await appliquerReglagesLectureReels(page, `gestes ${nom}`);
    await tousLesAmis(page);
    await choisirLeProfil(page, `gestes ${nom}`);
    await page.locator('[data-vers="campement"]').click();
    const amis = page.locator('[data-ecran="campement"] .compagnon-sprite[data-bouge="oui"]');
    await expect(amis).toHaveCount(5);
    for (const ami of await amis.all()) {
      expect(await ecart(ami), await ami.getAttribute('data-compagnon-sprite') ?? '').toBeLessThanOrEqual(1);
      expect(await joue(ami)).toBe('geste-attend');
    }
    await expect(page.locator('[data-compagnon="nenu"] .geste'), 'Nénu garde son portrait').toHaveCount(0);
    await photo(page, `campement-${nom}`);

    await page.locator('[data-compagnon="filou"]').click();
    const fiche = page.locator('[data-fiche-compagnon="filou"] .compagnon-sprite');
    await expect(fiche.locator('.geste[data-geste="bravo"]')).toHaveCount(1);
    await expect(fiche).toHaveAttribute('data-bouge', 'oui');
    expect(await ecart(fiche)).toBeLessThanOrEqual(1);
    await photo(page, `fiche-${nom}`);
    // Il saute une fois, puis il attend.
    await expect(fiche.locator('.geste[data-geste="attend"]')).toHaveCount(1);
    await page.locator('[data-fermer-fiche]').click();

    await page.locator('[data-ecran="campement"] [data-vers="jardin"]').click();
    await expect(page.locator('[data-vignette="papillon"], [data-vignette="bourdon"], [data-vignette="escargot"]')).toHaveCount(3);
    await photo(page, `jardin-${nom}`);
  });

  test(`gestes : l’ami de l’exercice saute à la bonne réponse et montre quand on l’appelle, en ${nom}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const prenom = `aide ${nom}`;
    await garderAnime(page);
    await appliquerReglagesLectureReels(page, prenom);
    await page.evaluate(async ({ prenom: p, faits }) => {
      await (window as unknown as FenetreTest).__test.chargerProfil({ id: `profil-test-${p.replace(' ', '-')}`, prenom: p, avatar: 'gobi', paletteVariante: 'defaut',
        progression: faits.map((noeud) => ({ noeud, etoiles: 3 })) });
    }, { prenom, faits: NOEUDS });
    await choisirLeProfil(page, prenom);
    await poserLesEclats(page, ['clairiere']);
    const vue = await ouvrirVueRegion(page, 'galeries');
    await choisirLAmi(page, 'filou');
    await partirDuLieu(vue, 'galeries');
    await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-test-pret', 'oui');
    const filou = page.locator('.gobi [data-aideur="filou"]').first();
    await expect(filou).toBeVisible();
    await expect(filou.locator('.geste'), 'il ne bouge pas pendant qu’on lit').toHaveCount(0);
    await page.locator('.gobi [data-action="aide"]').click();
    await expect(filou.locator('.geste[data-geste="cherche"]')).toHaveCount(1);
    expect(await joue(filou), 'couché, il montrerait le vide').toBe(nom === 'paysage' ? 'geste-idee' : 'geste-cherche');
    await expect(filou).toHaveAttribute('data-bouge', 'oui');
    expect(await ecart(filou)).toBeLessThanOrEqual(1);
    await photo(page, `aide-${nom}`);

    // Une bonne réponse : il saute une fois, puis redevient tranquille.
    await jouerProchainGesteDom(page, 'trace', 0);
    await expect(filou.locator('.geste[data-geste="bravo"]')).toHaveCount(1);
    await expect(filou.locator('.geste[data-geste="bravo"]')).toHaveCount(0);

    const ecran = page.locator('[data-ecran="recompense"]');
    for (let tour = 1; tour < 30; tour += 1) {
      const avant = await lireAvancement(page);
      if (avant.includes('"termine":true')) break;
      await jouerProchainGesteDom(page, 'trace', tour);
      await expect.poll(() => lireAvancement(page)).not.toBe(avant);
    }
    await expect(ecran).toBeVisible();
    const fete = ecran.locator('.compagnon-sprite[data-compagnon-sprite="filou"]');
    await expect(fete).toHaveAttribute('data-bouge', 'oui');
    expect(await joue(fete)).toBe('geste-bravo');
    expect(await ecart(fete)).toBeLessThanOrEqual(1);
    await photo(page, `recompense-${nom}`);
  });
}

test('gestes : animations calmes, chacun garde sa pose et l’ami de la fiche n’attend rien', async ({ page }) => {
  await appliquerReglagesLectureReels(page, 'gestes calmes');
  await tousLesAmis(page);
  await choisirLeProfil(page, 'gestes calmes');
  await page.locator('[data-vers="campement"]').click();
  await page.evaluate(() => { (window as unknown as FenetreTest).__test.sauterAnimations(); });
  await expect(page.locator('html')).toHaveAttribute('data-animations', 'desactivees');
  const amis = page.locator('[data-ecran="campement"] .compagnon-sprite[data-bouge="oui"]');
  await expect(amis).toHaveCount(5);
  for (const ami of await amis.all()) expect(await joue(ami)).toBe('none');
  await page.locator('[data-compagnon="roc"]').click();
  await expect(page.locator('[data-fiche-compagnon="roc"] .geste[data-geste="attend"]')).toHaveCount(1);
});
