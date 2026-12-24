/**
 * T73 — « quand on appuie, on voit que le bouton descend, mais ça valide pas » (parent, 23 déc. 2026).
 * De vrais touchers, envoyés au navigateur doigt par doigt : le doigt d'un enfant glisse, appuie long, tombe au bord.
 */
import type { CDPSession, Page } from '@playwright/test';
import { expect, test } from './invariants.js';

type Point = readonly [number, number];
async function toucher(cdp: CDPSession, points: readonly Point[]): Promise<void> {
  const [depart, ...suite] = points;
  const doigt = ([x, y]: Point): object[] => [{ x, y }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: doigt(depart!) as never });
  for (const point of suite) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: doigt(point) as never });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function banc(page: Page, prise: string): Promise<{ cdp: CDPSession; boite: { x: number; y: number; width: number; height: number } }> {
  const bouton = page.locator(prise);
  await expect(bouton).toBeVisible();
  // On juge le toucher, pas l'écran : sans l'arrêter là, le premier clic ouvre la création de joueur par-dessus le bouton (T90).
  await bouton.evaluate((b) => { b.addEventListener('click', (e) => { e.stopPropagation(); b.setAttribute('data-clics', String(Number(b.getAttribute('data-clics') ?? '0') + 1)); }); });
  return { cdp: await page.context().newCDPSession(page), boite: (await bouton.boundingBox())! };
}
const PRISE = 'button[aria-label="Créer un nouveau joueur"]';
const CAS: readonly { nom: string; points: (b: { x: number; y: number; width: number; height: number }) => readonly Point[]; clics: number }[] = [
  { nom: 'un toucher net', points: (b) => [[b.x + b.width / 2, b.y + b.height / 2]], clics: 1 },
  { nom: 'le bord haut, qui descend sous le doigt', points: (b) => [[b.x + b.width / 2, b.y + 1.5]], clics: 1 },
  { nom: 'un doigt qui glisse de 25 px sans quitter le bouton', points: (b) => [6, 12, 18, 25].reduce<Point[]>((l, d) => [...l, [b.x + b.width / 2 + d, b.y + b.height / 2]], [[b.x + b.width / 2, b.y + b.height / 2]]), clics: 1 },
  { nom: 'un doigt qui descend de 25 px sans quitter le bouton', points: (b) => [6, 12, 18, 25].reduce<Point[]>((l, d) => [...l, [b.x + b.width / 2, b.y + b.height / 2 + d]], [[b.x + b.width / 2, b.y + b.height / 2]]), clics: 1 },
  { nom: 'un doigt qui part loin du bouton renonce', points: (b) => [[b.x + b.width / 2, b.y + b.height / 2], [b.x + b.width / 2, b.y + b.height + 60], [b.x + b.width / 2, b.y + b.height + 120]], clics: 0 },
];
for (const cas of CAS) {
  test(`T73 — ${cas.nom} : ${String(cas.clics)} clic`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const { cdp, boite } = await banc(page, PRISE);
    await toucher(cdp, cas.points(boite));
    // Un second toucher net, ailleurs dans le bouton : quand il a compté, le premier a fini d'être traité.
    await toucher(cdp, [[boite.x + boite.width / 2, boite.y + boite.height * 0.6]]);
    await expect(page.locator(PRISE)).toHaveAttribute('data-clics', String(cas.clics + 1));
  });
}

test('T73 — un appui long valide au relâcher', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const { cdp, boite } = await banc(page, PRISE);
  const point = { x: boite.x + boite.width / 2, y: boite.y + boite.height / 2 };
  await page.evaluate(() => { document.addEventListener('touchstart', (e) => { document.body.dataset['appui'] = String(e.timeStamp); }, { once: true, capture: true }); });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  // Le navigateur tient un appui pour long après une demi-seconde environ.
  await expect.poll(() => page.evaluate(() => document.timeline.currentTime as number - Number(document.body.dataset['appui']))).toBeGreaterThan(1200);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator(PRISE)).toHaveAttribute('data-clics', '1');
});

test('T73 — une paume déjà posée n’empêche pas le doigt de valider', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const { cdp, boite } = await banc(page, PRISE);
  const paume = { x: 30, y: 780, id: 1 }, doigt = { x: boite.x + boite.width / 2, y: boite.y + boite.height / 2, id: 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [paume] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [paume, doigt] });
  // L'outil lève les deux doigts ensemble : le navigateur, lui, ne ferait aucun clic de ce geste à deux doigts.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator(PRISE)).toHaveAttribute('data-clics', '1');
});
