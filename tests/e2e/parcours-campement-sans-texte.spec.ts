/**
 * R18 au campement — **« ça se comprend sans qu'un adulte explique quoi que ce soit »**, et
 * ici : sans qu'une ligne de texte soit lue. Lot N6, revu par la refonte T70 (23 déc. 2026).
 *
 * « Le père n'a pas compris le campement. » La réponse du lot N6 était un pictogramme par sortie. Celle
 * de T70, validée par le parent sur maquette, est l'objet lui-même : la carte, le coffre, le chaudron et
 * le jardin SONT dessinés, et chacun se touche en entier. On masque donc les noms, et on vérifie que
 * chaque lieu garde son dessin visible, et que toucher ce dessin y mène.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from './invariants.js';

import type { Page } from '@playwright/test';

const RACINE = new URL('../../', import.meta.url);
const fixtureProfil = JSON.parse(
  readFileSync(fileURLToPath(new URL('tests/fixtures/profils/enfant.json', RACINE)), 'utf8')
) as Record<string, unknown>;

const GRAINE = Number(process.env['ATELIER_GRAINE'] ?? 20260801);
const INSTANT = '2026-09-01T08:00:00Z';

/** Côté minimal d'un dessin pour qu'il tienne lieu de mot, en px CSS. */
const DESSIN_MIN_PX = 24;

interface CrochetsTest {
  chargerProfil(fixture: unknown): Promise<void>;
  sauterAnimations(): void;
  graine(n: number): void;
  figerHorloge(instant: string): void;
}
type FenetreTest = Window & { __test: CrochetsTest };

async function preparer(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => (window as FenetreTest).__test !== undefined);
  await page.evaluate(
    async ({ fixture, graine, instant }) => {
      const crochets = (window as FenetreTest).__test;
      crochets.sauterAnimations();
      crochets.graine(graine);
      crochets.figerHorloge(instant);
      await crochets.chargerProfil(fixture);
    },
    { fixture: fixtureProfil, graine: GRAINE, instant: INSTANT }
  );
}

/**
 * R27 — l'étagère de Gobi a QUITTÉ le campement pour le coffre.
 *
 * « Dans le coffre, il y a aussi les Gobi. Je pense qu'il faut les laisser dans le coffre, ça
 * sert à rien de les mettre dans le campement. »
 *
 * Les deux gardes de l'étagère ci-dessous ne sont ni retirés ni assouplis : ils changent
 * d'écran, parce que l'objet qu'ils gardent a changé d'écran. Une exigence qui disparaîtrait
 * avec le déménagement n'aurait jamais rien gardé.
 */
async function allerAuCoffre(page: Page): Promise<void> {
  await allerAuCampement(page);
  await page.locator('[data-vers="coffre"]').click();
  await expect(page.locator('[data-ecran="coffre"]')).toBeVisible();
}

async function allerAuCampement(page: Page): Promise<void> {
  await expect(page.locator('[data-ecran="profils"]')).toBeVisible();
  await page.getByText(String(fixtureProfil['prenom']), { exact: false }).first().click();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  await expect(page.locator('[data-interaction="libre"]').first()).toBeVisible();
}

test.describe('R18 — le campement se comprend sans lire', () => {
  test('Gobi ouvre le coffre sur ses dix stades, ceux qui viennent en ombre', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);

    await page.locator('[data-ouvrir-evolutions-gobi="oui"]').click();
    const tiroir = page.locator('[data-ecran="coffre"] [data-tiroir="gobi"]');
    await expect(tiroir).toBeVisible();
    await expect(tiroir.locator('[data-evolution-stade]')).toHaveCount(10);
    // Un stade à venir se montre en ombre : sa forme, jamais ses couleurs.
    const futurs = await tiroir.locator('[data-stade-acquis="non"] img')
      .evaluateAll((images) => images.map((image) => getComputedStyle(image).filter));
    expect(futurs).toHaveLength(9);
    for (const filtre of futurs) expect(filtre).toMatch(/brightness\(0\)|grayscale\(1\)|saturate\(0\)/u);

    // Le profil neuf possède l'Œuf : son raster est visible, et son ancien carré clair n'existe plus.
    // On lit le vrai pixel décodé par Chromium, pas un attribut déclaratif.
    const alphaCoin = await tiroir.locator('[data-stade-acquis="oui"] img').first().evaluate(
      async (image) => {
        const element = image as HTMLImageElement;
        if (!element.complete) await element.decode();
        const toile = document.createElement('canvas');
        toile.width = element.naturalWidth;
        toile.height = element.naturalHeight;
        toile.getContext('2d')!.drawImage(element, 0, 0);
        return toile.getContext('2d')!.getImageData(0, 0, 1, 1).data[3];
      }
    );
    expect(alphaCoin, 'le coin du Gobi porte encore son fond carré').toBe(0);
  });

  test('une lettre à venir se touche, dit qu’elle viendra, et ne montre pas ses couleurs', async ({ page }) => {
    await preparer(page);
    await allerAuCoffre(page);

    const future = page.locator('[data-case-etagere][data-etat-lettre="plus-tard"]').first();
    await expect(future).toBeVisible();
    const lettre = await future.getAttribute('data-case-etagere');
    await future.click();
    const detail = page.locator('[data-detail-lettre]');
    await expect(detail).toHaveAttribute('data-detail-lettre', String(lettre));
    await expect(detail).toContainText('arrive plus tard');
    await expect(detail.locator('img, [data-mot-de-lettre]')).toHaveCount(0);
  });

  test('chaque lieu garde son dessin quand les noms s’effacent, et le dessin y mène', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);
    // On efface les noms, comme pour un enfant qui ne déchiffre pas encore.
    await page.addStyleTag({ content: '[data-interaction="libre"] button :is(b, .titre) { visibility: hidden !important; }' });

    for (const [porte, ecran] of [
      ['[data-vers="carte"]', 'carte'], ['[data-vers="coffre"]', 'coffre'],
      ['[data-chaudron-entree="oui"]', 'cuisine'], ['[data-chevalet-entree="oui"]', 'chevalet'], ['[data-vers="jardin"]', 'jardin'],
    ] as const) {
      const bouton = page.locator(`[data-ecran="campement"] ${porte}`);
      // Le dessin : ce qui reste du bouton au-dessus de son nom.
      const dessin = await bouton.evaluate((element) => {
        const b = element.getBoundingClientRect();
        const nom = element.querySelector('b, .titre')!.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + (nom.top - b.top) / 2, largeur: b.width, hauteur: nom.top - b.top };
      });
      expect(Math.min(dessin.largeur, dessin.hauteur), `${ecran} : le nom cache son dessin`).toBeGreaterThanOrEqual(DESSIN_MIN_PX);
      await page.mouse.click(dessin.x, dessin.y);
      await expect(page.locator(`[data-ecran="${ecran}"]`)).toBeVisible();
      await page.locator(`[data-ecran="${ecran}"] [data-vers="campement"]`).first().click();
      await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
    }
  });

  test('chaque bouton porte un nom accessible, et aucun ne ressemble à un autre', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);
    const noms = await page.locator('[data-ecran="campement"] button')
      .evaluateAll((boutons) => boutons.map((bouton) => (bouton.getAttribute('aria-label') ?? bouton.textContent ?? '').trim()));
    expect(noms.length).toBeGreaterThanOrEqual(8);
    expect(noms).not.toContain('');
    expect(new Set(noms).size).toBe(noms.length);
  });

  /** Le relevé se prend d'un seul coup (lot P3) : quatre lectures pouvaient enjamber un re-rendu. */
  test('l’étagère montre ses cases VIDES — c’est ce qui donne envie de revenir (D44)', async ({
    page
  }) => {
    await preparer(page);
    await allerAuCoffre(page);

    const relever = async (): Promise<{ total: number; obtenues: number; rendues: number; vides: number }> =>
      page.locator('[data-ecran="coffre"] [data-cases-total]').evaluate((liste) => ({
        total: Number(liste.getAttribute('data-cases-total')),
        obtenues: Number(liste.getAttribute('data-cases-obtenues')),
        rendues: liste.querySelectorAll('[data-case-etagere]').length,
        vides: liste.querySelectorAll('[data-obtenue="non"]').length
      }));
    await expect.poll(async () => (await relever()).total, {
      message: 'l’étagère n’a jamais annoncé de total : `monde/gobi-stades.json` n’a pas répondu, ou il ne déclare aucune forme.'
    }).toBeGreaterThan(0);

    const { total, obtenues, rendues, vides } = await relever();
    // La propriété qui fait tout : aucune case n'est absente de la liste.
    expect(rendues).toBe(total);
    expect(obtenues + vides).toBe(total);
    // Un profil neuf n'a rien gagné : ce sont donc les cases VIDES qui portent tout l'écran.
    expect(vides).toBeGreaterThan(0);
    expect(await page.locator('[data-obtenue="non"]').first().isVisible()).toBe(true);
  });

  test('l’étagère ne cadenasse rien et ne peut rien rater — R14', async ({ page }) => {
    await preparer(page);
    await allerAuCoffre(page);

    const cases = page.locator('[data-ecran="coffre"] [data-case-etagere]');
    // Même fenêtre que le cas précédent, même remède : `count()` ne réessaie pas, et
    // l'étagère se peuple à l'arrivée de son catalogue. `not.toHaveCount(0)` réessaie et dit
    // rigoureusement la même chose — la stabilité change, l'exigence non.
    await expect(cases, 'l’étagère doit porter des cases : sans elles, rien n’est audité ici')
      .not.toHaveCount(0);
    expect(await page.locator('[data-verrou]').count()).toBe(0);
    expect(await page.locator('[data-etat="echec"]').count()).toBe(0);

    // Chaque case est réellement peinte : une case « visible » de 0 px ne montre aucun vide.
    const boite = await cases.first().boundingBox();
    expect(boite).not.toBeNull();
    expect(boite!.height).toBeGreaterThan(0);
  });
});
