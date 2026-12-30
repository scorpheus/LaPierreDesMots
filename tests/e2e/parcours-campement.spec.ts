/**
 * LE CAMPEMENT DANS LE VRAI NAVIGATEUR — R11, R14, R16, et la maquette T70 (23 déc. 2026).
 *
 * Le référentiel est servi par le vrai serveur, le décor chargé par le réseau local, le monde lu par
 * sa route. `campement-affordance.test.tsx` prouve les trente objets un par un ; ici on touche, au
 * doigt, ceux que l'écran montre réellement, tablette debout puis couchée.
 *
 * On attend un ÉTAT, jamais une durée, et on ne cible que des attributs `data-*`.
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

/** Les trois seuils de R11, recopiés du référentiel `partage/src/monde/campement.ts`. */
const R11_POINTS_MIN = 25;
const R11_ANIMATIONS_UNIQUES_MIN = 10;
const R11_REPLIQUES_MIN = 6;

interface PointDuFichier {
  readonly id: string;
  readonly zone: readonly [number, number, number, number];
  readonly zoneDebout?: readonly [number, number, number, number];
  readonly reaction: string;
  readonly animationUnique: boolean;
}
const POINTS = (JSON.parse(
  readFileSync(fileURLToPath(new URL('contenu/monde/campement.json', RACINE)), 'utf8')
) as { readonly points: readonly PointDuFichier[] }).points;

const TABLETTES = [
  { nom: 'tablette debout', width: 800, height: 1280, dessin: [1000, 1600] },
  { nom: 'tablette couchée', width: 1280, height: 800, dessin: [1586, 992] },
] as const;

interface CrochetsTest {
  chargerProfil(fixture: unknown): Promise<void>;
  allerAuNoeud(id: string): Promise<void>;
  repondre(action: unknown): Promise<void>;
  etat(): { readonly ecran: string };
  sauterAnimations(): void;
  graine(n: number): void;
  figerHorloge(instant: string): void;
}
type FenetreTest = Window & { __test: CrochetsTest };

/** Installe le profil et neutralise les trois sources de non-déterminisme (annexe T § 2.4). */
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

/** Le chemin de l'enfant : je choisis mon profil, j'arrive au campement. */
async function allerAuCampement(page: Page): Promise<void> {
  await expect(page.locator('[data-ecran="profils"]')).toBeVisible();
  await page.getByText(String(fixtureProfil['prenom']), { exact: false }).first().click();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  // Le décor est chargé quand les points sont posés : on attend l'ÉTAT, pas une durée.
  await expect(page.locator('[data-interaction="libre"]').first()).toBeVisible();
}

test.describe('parcours campement — R11', () => {
  test('toucher le dessin fait répondre l’objet sous le doigt, et n’ouvre jamais rien — R11, R14', async ({
    page
  }) => {
    // Le fichier tient les trois chiffres de R11 ; les trois lieux qui ont un nom écrit s'ouvrent.
    expect(POINTS.length).toBeGreaterThanOrEqual(R11_POINTS_MIN);
    expect(POINTS.filter((point) => point.animationUnique).length).toBeGreaterThanOrEqual(R11_ANIMATIONS_UNIQUES_MIN);
    expect(POINTS.filter((point) => point.reaction === 'replique').length).toBeGreaterThanOrEqual(R11_REPLIQUES_MIN);

    await preparer(page);
    await allerAuCampement(page);
    const vus = new Set<string>();
    for (const format of TABLETTES) {
      await page.setViewportSize({ width: format.width, height: format.height });
      await expect(page.locator('[data-decor-campement]')).toBeVisible();
      // L'écran a fini de tourner : le bon dessin est posé, à son échelle.
      await expect.poll(() => page.locator('[data-interaction="libre"]').evaluate((plan) => {
        const { width, height } = plan.getBoundingClientRect();
        return [window.innerWidth, Math.round((width / height) * 100)];
      })).toEqual([format.width, Math.round((format.dessin[0] / format.dessin[1]) * 100)]);
      // Pour chaque objet du fichier : un endroit visible, qu'aucun bouton ni objet plus petit ne couvre.
      const points = POINTS.flatMap(({ id, zone, zoneDebout }) => {
        const prise = format.width < format.height ? zoneDebout : zone;
        return prise === undefined ? [] : [{ id, zone: prise }];
      });
      const endroits = await page.evaluate(({ points, dessin }) => {
        const plan = document.querySelector<HTMLElement>('[data-interaction="libre"]')!;
        const cadre = plan.getBoundingClientRect();
        const trouve: { id: string; x: number; y: number }[] = [];
        for (const { id, zone: [gauche, haut, largeur, hauteur] } of points) {
          chercher: for (let j = 1; j < 12; j += 1) for (let i = 1; i < 12; i += 1) {
            const dx = gauche + (largeur * i) / 12, dy = haut + (hauteur * j) / 12;
            const dessus = points.filter(({ zone: [g, h, l, t] }) => dx >= g && dx <= g + l && dy >= h && dy <= h + t)
              .sort((a, b) => a.zone[2] * a.zone[3] - b.zone[2] * b.zone[3])[0];
            const x = cadre.left + (dx * cadre.width) / dessin[0], y = cadre.top + (dy * cadre.height) / dessin[1];
            const element = document.elementFromPoint(x, y);
            if (dessus?.id !== id || element === null || !plan.contains(element) || element.closest('button') !== null) continue;
            trouve.push({ id, x, y });
            break chercher;
          }
        }
        return trouve;
      }, { points, dessin: format.dessin });
      for (const { id, x, y } of endroits) {
        await page.mouse.click(x, y);
        await expect(page.locator('[data-effet-campement]')).toHaveAttribute('data-effet-campement', id);
        vus.add(id);
      }
      console.log(`[T70] ${format.nom} : ${String(endroits.length)} objet(s) répondent au doigt`);
    }
    // Mesuré le 24 déc. 2026 : 25 objets se touchent sur l'une ou l'autre des deux tablettes. Les autres sont
    // sous un nom ou sous « Lire » et « Compter », ou répondent sur un écran plus large.
    expect(vus.size).toBeGreaterThanOrEqual(R11_POINTS_MIN);
    await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
    expect(await page.locator('[data-etat="echec"]').count()).toBe(0);
  });

  test('les noms écrits ouvrent réellement leur destination', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);

    await page.locator('[data-vers="carte"]').click();
    await expect(page.locator('[data-ecran="carte"]')).toBeVisible();

    await page.locator('[data-vers="campement"]').click();
    await page.locator('[data-vers="coffre"]').click();
    await expect(page.locator('[data-ecran="coffre"]')).toBeVisible();

    await page.locator('[data-vers="campement"]').click();
    await page.locator('[data-vers="jardin"]').click();
    await expect(page.locator('[data-ecran="jardin"]')).toBeVisible();

    await page.locator('[data-ecran="jardin"] [data-vers="campement"]').click();
    await page.locator('[data-chaudron-entree="oui"]').click();
    await expect(page.locator('[data-ecran="cuisine"]')).toBeVisible();

    await page.locator('[data-ecran="cuisine"] [data-vers="campement"]').click();
    await page.locator('[data-chevalet-entree="oui"]').click();
    await expect(page.locator('[data-ecran="chevalet"][data-activite="libre"]')).toBeVisible();
  });

  test('Gobi porte son stade au campement, et le coffre dit ce qui le fait grandir', async ({
    page
  }) => {
    await preparer(page);
    await allerAuCampement(page);

    // Un profil neuf part de l'œuf. Le stade ne recule jamais ensuite (D28).
    const gobi = page.locator('[data-ouvrir-evolutions-gobi="oui"]');
    await expect(gobi.locator('img')).toHaveAttribute('src', /assets\/gobi\/stades\/stade-1\.webp$/u);
    await expect(page.locator('.campement-bulle')).toHaveText('Touche un nom pour y aller.');

    await gobi.click();
    await expect(page.locator('[data-tiroir="gobi"] h2')).toHaveText(/^Encore \d+ lettres? et Gobi grandit !$/u);
  });

  test('le coffre s’ouvre depuis le campement et n’enlève jamais rien', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);

    await page.locator('[data-vers="coffre"]').click();
    await expect(page.locator('[data-ecran="coffre"]')).toBeVisible();

    // Trois onglets, toujours là, et le vide y est montré : rien n'est caché.
    await expect(page.locator('[data-onglet]')).toHaveCount(3);
    await expect(page.locator('[data-case-etagere]')).toHaveCount(25);
    await page.locator('[data-onglet="tresors"]').click();
    await expect(page.locator('[data-collection="eclat"]')).toHaveCount(6);
    await expect(page.locator('[data-collection="objet"]')).toHaveCount(6);
    await page.locator('[data-onglet="gobi"]').click();
    await expect(page.locator('[data-evolution-stade]')).toHaveCount(10);

    await page.locator('[data-vers="campement"]').click();
    await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
  });

  /**
   * ── CE CAS A CHANGÉ AVEC R25, ET SA PROPRIÉTÉ N'A PAS BOUGÉ ──────────────────────────────
   *
   * Il exigeait qu'après le tap on soit ENCORE au campement (`[data-chaudron="oui"]` visible).
   * C'était juste tant que le chaudron ne menait nulle part : `surOuvrirChaudron` n'était fourni
   * par aucun hôte et le composant retombait sur « Le chaudron mijote encore ».
   *
   * Le père a tranché : « le chaudron devrait fonctionner directement ». Rester sur place est
   * donc devenu le DÉFAUT, pas la garantie. Ce que ce cas protégeait — « une sortie de secours,
   * jamais un échec » — est intact et vérifié ci-dessous ; c'est la destination qui a changé.
   *
   * Le détail (le moteur atteint, l'absence de mot d'échec, la déclaration du contenu) vit dans
   * `parcours-chaudron.spec.ts`, qui a été vu ROUGE 4/4 avant la correction.
   */
  test('le chaudron reste une sortie de secours, jamais un échec', async ({ page }) => {
    await preparer(page);
    await allerAuCampement(page);

    await page.locator('[data-chaudron-entree="oui"]').click();

    // Il MÈNE quelque part — c'est R25.
    await expect(
      page.locator('[data-ecran="cuisine"]'),
      'le chaudron ne mène nulle part : c’est le défaut que R25 a corrigé'
    ).toBeVisible();

    // Et il reste une sortie de secours — c'est la propriété d'origine, inchangée.
    expect(await page.locator('[data-etat="echec"]').count()).toBe(0);
  });

  test('aucun appel sortant depuis le campement — R10, R4', async ({ page }) => {
    const sortants: string[] = [];
    await page.route('**/*', async (route) => {
      const cible = new URL(route.request().url());
      if (cible.hostname !== '127.0.0.1' && cible.hostname !== 'localhost') {
        sortants.push(cible.href);
        await route.abort();
        return;
      }
      await route.continue();
    });

    await preparer(page);
    await allerAuCampement(page);

    expect(sortants, 'liste blanche vide : aucune requête hors du serveur local').toEqual([]);
  });
});

/**
 * ── T23 PUIS T70 — LE CAMPEMENT REMPLIT LA TABLETTE ──────────────────────────────────────────
 *
 * Le parent, au banc de revue du 18 déc. 2026 : « organisation a revoir, il y a des choses qui pourrait
 * sans doute prendre moins de place » ; « reorganisation a faire pour ne pas avoir de trou » ; « c'est
 * peut-être écrit un poil trop gros » ; « la vallée des nombres, ça rentre pas dans son cadre ».
 *
 * La refonte T70 va plus loin que les bornes de T23 : plus de trou du tout, plus de défilement du tout.
 */
const FORMATS_T70 = [
  ...TABLETTES,
  { nom: 'tablette debout avec navigateur', width: 800, height: 1100 },
  { nom: 'tablette couchée avec navigateur', width: 1100, height: 700 },
] as const;

test.describe('campement — T70, plein écran', () => {
  for (const format of FORMATS_T70) {
    test(`${format.nom} ${String(format.width)}×${String(format.height)} : sans trou, sans défilement, noms dans leur cadre`, async ({ page }) => {
      await page.setViewportSize({ width: format.width, height: format.height });
      await preparer(page);
      await allerAuCampement(page);
      await expect(page.locator('[data-ouvrir-evolutions-gobi]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const mesure = await page.evaluate(() => {
        const main = document.querySelector<HTMLElement>('[data-ecran="campement"]')!;
        const plan = main.querySelector<HTMLElement>('[data-interaction="libre"]')!.getBoundingClientRect();
        const quai = main.querySelector<HTMLElement>('[data-campement-sorties="oui"]')!.getBoundingClientRect();
        const dans = (b: DOMRect, x: number, y: number): boolean => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
        let trous = 0;
        for (let y = 2; y < innerHeight; y += 8) for (let x = 2; x < innerWidth; x += 8) {
          if (!dans(plan, x, y) && !dans(quai, x, y)) trous += 1;
        }
        const boutons = [...main.querySelectorAll<HTMLElement>('button')].map((bouton) => {
          const b = bouton.getBoundingClientRect();
          const noms = [...bouton.querySelectorAll<HTMLElement>('b, .titre, small')].map((nom) => nom.getBoundingClientRect());
          return {
            nom: bouton.textContent ?? '', largeur: b.width, hauteur: b.height,
            dehors: Math.max(0, -b.left, -b.top, b.right - innerWidth, b.bottom - innerHeight),
            nomDehors: Math.max(0, ...noms.flatMap((n) => [-n.left, -n.top, n.right - innerWidth, n.bottom - innerHeight])),
          };
        });
        return {
          trous, boutons,
          petitesLignes: [...main.querySelectorAll<HTMLElement>('.campement-jeux small')]
            .map((ligne) => Math.round(ligne.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(ligne).lineHeight))),
          defilement: Math.max(document.documentElement.scrollHeight - innerHeight, main.scrollHeight - main.clientHeight),
        };
      });

      expect(mesure.trous, 'le dessin et le quai couvrent tout l’écran').toBe(0);
      expect(mesure.defilement, 'rien ne défile').toBeLessThanOrEqual(0);
      expect(mesure.boutons.length).toBeGreaterThanOrEqual(8);
      for (const bouton of mesure.boutons) {
        expect(Math.min(bouton.largeur, bouton.hauteur), `« ${bouton.nom} » se touche au doigt (R16)`).toBeGreaterThanOrEqual(64);
        expect(bouton.dehors, `« ${bouton.nom} » est entier à l’écran`).toBeLessThanOrEqual(1);
        expect(bouton.nomDehors, `le nom « ${bouton.nom} » est entier à l’écran`).toBeLessThanOrEqual(1);
      }
      expect(mesure.petitesLignes, '« La Vallée des Nombres » tient sur une ligne').toEqual([1, 1]);
    });
  }
});
