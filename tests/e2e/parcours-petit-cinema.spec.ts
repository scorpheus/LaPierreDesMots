/** T88 — le petit cinéma (`chrono`) : monter le film dans les cases du décor, le lancer, corriger, recommencer. */
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud, etatDuJeu } from './qa-outils.js';
import type { Page } from '@playwright/test';

/** Un exercice en images par décor : la pellicule, le vitrail, la frise, la fresque. */
const FILMS = ['cite-des-histoires-03', 'cite-des-histoires-06', 'galeries-09', 'volcan-07'];
const TABLETTES = [[800, 1100], [1100, 700], [1280, 800]] as const;

interface EtatChronoLu { readonly etapes: readonly { restantes: string[]; nbErreurs: number }[]; readonly acquis: Record<string, string>; readonly indexEtape: number }
const lire = async (page: Page): Promise<EtatChronoLu> => (await etatDuJeu(page)).etatMoteur as EtatChronoLu;
const carte = (page: Page, id: string) => page.locator(`[data-vignette="${id}"]`);

for (const noeud of FILMS) for (const [largeur, hauteur] of TABLETTES) {
  test(`T88 — ${noeud} ${String(largeur)}×${String(hauteur)} : une image mal placée coupe le film, le bon début reste`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Cinema');
    await entrerDansLeNoeud(page, noeud, 'Cinema');
    const [un, deux, trois] = (await lire(page)).etapes[0]!.restantes as [string, string, string];
    const entiers = async (): Promise<void> => {
      for (const e of await page.locator('.chrono-case, .chrono-vignette:visible, .chrono-lance').all()) await expect(e).toBeInViewport({ ratio: 1 });
    };
    await entiers();
    for (const id of [un, trois, deux]) { await carte(page, id).tap(); await expect(carte(page, id)).toBeHidden(); await entiers(); }
    expect((await lire(page)).acquis, 'poser ne juge rien').toEqual({});

    await page.locator('[data-action="lance-film"]').tap();
    await expect.poll(async () => (await lire(page)).etapes[0]!.nbErreurs, { message: 'une coupure, une erreur' }).toBe(1);
    expect(Object.keys((await lire(page)).acquis), 'le début juste est gardé').toEqual([un]);
    await expect(page.locator('.gobi-bulle')).toContainText('Avant cela');
    await expect(carte(page, trois)).toHaveAttribute('data-refusee', 'oui');

    for (const id of [deux, trois]) await carte(page, id).tap();
    await page.locator('[data-action="lance-film"]').tap();
    await expect.poll(async () => (await lire(page)).indexEtape).toBe(1);
  });
}

test('T88 — « Aide-moi ! » montre chaque fois la suite, puis le film à lancer', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await appliquerReglagesLectureReels(page, 'Cinema');
  await entrerDansLeNoeud(page, 'volcan-07', 'Cinema');
  const ordre = (await lire(page)).etapes[0]!.restantes;
  // La première image est mise à la place de la deuxième : l'aide la montre là où elle est.
  await carte(page, ordre[1]!).tap();
  await carte(page, ordre[0]!).tap();
  for (const id of ordre) {
    await page.locator('[data-action="aide"]').click();
    const montree = page.locator('.aide-cible');
    await expect(montree).toHaveCount(1);
    if (id !== ordre[0]) await expect(montree).toHaveAttribute('data-vignette', id);
    await montree.click();
  }
  await expect(page.locator('[data-action="lance-film"]')).toHaveClass(/aide-cible/u);
  await expect(page.locator('.gobi-bulle')).toContainText('Lance-le !');
});

test('T88 — tirer une carte la pose dans la case visée', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await appliquerReglagesLectureReels(page, 'Cinema');
  await entrerDansLeNoeud(page, 'cite-des-histoires-06', 'Cinema');
  const id = (await lire(page)).etapes[0]!.restantes[2]!;
  const [de, vers] = [(await carte(page, id).boundingBox())!, (await page.locator('[data-fente="3"]').boundingBox())!];
  await page.mouse.move(de.x + de.width / 2, de.y + de.height / 2);
  await page.mouse.down();
  await page.mouse.move(vers.x + vers.width / 2, vers.y + vers.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('[data-fente="3"]')).toHaveAttribute('data-placee', 'oui');
  await expect(page.locator('[data-fente="1"]')).toHaveAttribute('data-placee', 'non');
});
