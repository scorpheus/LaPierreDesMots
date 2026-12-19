/**
 * Retours du parent du 19 décembre 2026, en regardant son enfant jouer sur la tablette tenue
 * verticalement. Docs/tableau-retours.md, T30 (la règle du moment) et T31 (tout le panier reçoit).
 */
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud } from './qa-outils.js';

const FORMATS = [[800, 1100], [1100, 700]] as const;

for (const [largeur, hauteur] of FORMATS) {
  const format = `${String(largeur)}×${String(hauteur)}`;

  test(`T31 — tri ${format} : toucher ou glisser sur la règle du panier y range le mot`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Panier');
    await entrerDansLeNoeud(page, 'clairiere-12', 'Panier');
    const surLaRegle = (panier: string) => page.evaluate((id) => {
      const panneau = document.querySelector(`[data-receptacle="${id}"]`)!.closest('.tri-panneau')!;
      const r = panneau.querySelector('.zone-lecture')!.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, panier);

    const mots = page.locator('[data-element][data-range="non"]');
    const premier = await mots.filter({ hasText: /chat|papa|lac|sac|rat|banane/u }).first().getAttribute('data-element');
    await page.locator(`[data-element="${premier!}"]`).click();
    const a = await surLaRegle('panier-du-a');
    await page.mouse.click(a.x, a.y);
    await expect(page.locator(`[data-element="${premier!}"]`)).toHaveAttribute('data-range', 'oui');

    const second = await mots.filter({ hasText: /lit|riz|midi|ville/u }).first().getAttribute('data-element');
    const depart = (await page.locator(`[data-element="${second!}"]`).boundingBox())!;
    const i = await surLaRegle('panier-du-i');
    await page.mouse.move(depart.x + depart.width / 2, depart.y + depart.height / 2);
    await page.mouse.down();
    await page.mouse.move(i.x, i.y, { steps: 15 });
    await page.mouse.up();
    await expect(page.locator(`[data-element="${second!}"]`)).toHaveAttribute('data-range', 'oui');
  });

  test(`T30 — place ${format} : la règle du moment est plus grande que la consigne et touche les dessins`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Regle');
    await entrerDansLeNoeud(page, 'clairiere-04', 'Regle');
    const m = await page.evaluate(() => {
      const regle = document.querySelector('[data-regle-du-moment]')!;
      const boite = regle.getBoundingClientRect();
      const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
      return {
        regle: corps('[data-regle-du-moment]'),
        consigne: corps('.activite-consigne-texte'),
        lignes: Math.round((boite.height - 8) / (corps('[data-regle-du-moment]') * 1.35)),
        ecart: document.querySelector('[data-reserve="place"] [data-element]')!.getBoundingClientRect().top - boite.bottom,
      };
    });
    expect(m.regle).toBeGreaterThan(m.consigne);
    expect(m.ecart, 'rien ne sépare la règle des dessins').toBeGreaterThanOrEqual(0);
    expect(m.ecart, 'rien ne sépare la règle des dessins').toBeLessThanOrEqual(24);
    if (largeur < hauteur) expect(m.lignes, 'une seule ligne en vertical').toBe(1);
  });
}

test('T30 — chemin 800×1100 : la règle est plus grande que la consigne, la lettre dans sa vignette', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Lettre');
  await entrerDansLeNoeud(page, 'clairiere-08', 'Lettre');
  const m = await page.evaluate(() => {
    const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
    const lettre = getComputedStyle(document.querySelector('[data-grapheme-repere]')!);
    return { regle: corps('[data-regle-courte]'), consigne: corps('.activite-consigne-texte'), bord: lettre.borderTopWidth };
  });
  expect(m.regle).toBeGreaterThan(m.consigne);
  expect(m.bord).toBe('3px');
});

test('T30 — chemin 800×1100 : aucun mot n’est coupé en deux, aucune case ne sort du plateau', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Moto');
  await entrerDansLeNoeud(page, 'clairiere-08', 'Moto');
  const defauts = await page.evaluate(() => {
    const plateau = document.querySelector('.chemin')!.getBoundingClientRect();
    return [...document.querySelectorAll('[data-case]')].flatMap((c) => {
      const boite = c.getBoundingClientRect();
      const tops = new Set<number>();
      const textes = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      while (textes.nextNode()) {
        // L'écriteau « Départ » et la coche ne sont pas le mot de la case.
        if (textes.currentNode.parentElement!.closest('[aria-hidden="true"]') !== null) continue;
        const etendue = document.createRange();
        etendue.selectNodeContents(textes.currentNode);
        for (const r of etendue.getClientRects()) tops.add(Math.round(r.top));
      }
      const lignes = tops.size;
      const sort = boite.left < plateau.left - 1 || boite.right > plateau.right + 1;
      return lignes > 1 || sort ? [`${c.getAttribute('data-case') ?? ''} : ${String(lignes)} ligne(s), sort=${String(sort)}`] : [];
    });
  });
  expect(defauts).toEqual([]);
});

for (const [noeud, attendue] of [
  ['clairiere-06', /^Attrape\s: /u],
  ['clairiere-11', 'Quelle voyelle lis-tu dans ce mot ?'],
  // T36 — aux Galeries, « la règle qui est en dessous, elle est petite ».
  ['galeries-03', 'Retrouve le mot que tu viens de lire.'],
] as const) {
  for (const [largeur, hauteur] of FORMATS) {
    test(`T30 — ${noeud} ${String(largeur)}×${String(hauteur)} : la règle est grande, au-dessus du jeu, sans rien recouvrir`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      await appliquerReglagesLectureReels(page, 'Encart');
      await entrerDansLeNoeud(page, noeud, 'Encart');
      const regle = page.locator('[data-regle-du-moment]');
      if (noeud !== 'clairiere-06') await page.locator('[data-action="pret"]').click();
      await expect(regle).toHaveText(attendue);
      const m = await page.evaluate(() => {
        const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
        const r = document.querySelector('[data-regle-du-moment]')!.getBoundingClientRect();
        const prises = [...document.querySelectorAll('[data-moteur] button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 0);
        return {
          regle: corps('[data-regle-du-moment]'),
          consigne: corps('.activite-consigne-texte'),
          recouvertes: prises.filter((b) => b.top < r.bottom - 1).length,
          horsEcran: prises.filter((b) => b.bottom > innerHeight + 1).length,
        };
      });
      expect(m.regle).toBeGreaterThan(m.consigne);
      expect(m.recouvertes, 'aucune prise sous la règle').toBe(0);
      expect(m.horsEcran, 'tout tient dans l’écran').toBe(0);
    });
  }
}

for (const [largeur, hauteur] of FORMATS) {
  test(`T39 — histoire ${String(largeur)}×${String(hauteur)} : la question est seule, grande, juste au-dessus des réponses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Histoire');
    await entrerDansLeNoeud(page, 'galeries-10', 'Histoire');
    const question = page.locator('[data-regle-du-moment="histoire"]');
    await expect(question).toHaveText(/\S/u);
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-histoire-${String(largeur)}.png` });
    const m = await question.evaluate((q) => {
      const corps = (e: Element): number => Number.parseFloat(getComputedStyle(e).fontSize);
      const options = [...document.querySelectorAll('.histoire__option')].map((o) => o.getBoundingClientRect());
      return {
        question: corps(q), consigne: corps(document.querySelector('.activite-consigne-texte')!),
        ecart: Math.min(...options.map((o) => o.top)) - q.getBoundingClientRect().bottom,
        horsEcran: options.filter((o) => o.bottom > innerHeight + 1).length,
      };
    });
    expect(m.question).toBeGreaterThan(m.consigne);
    expect(m.ecart).toBeGreaterThanOrEqual(0);
    expect(m.ecart, 'les réponses suivent la question').toBeLessThan(40);
    expect(m.horsEcran).toBe(0);
  });
}

/** T42 — l'aide demandée montre la bonne réponse, et la bulle nomme ce repère. */
const JEUX_AIDES = [
  ['clairiere-06', 'attrape'], ['galeries-03', 'eclair'], ['galeries-05', 'grave'], ['galeries-10', 'histoire'],
  ['galeries-11', 'paires'], ['clairiere-12', 'tri'], ['clairiere-07', 'assemble'], ['galeries-09', 'chrono'],
  ['clairiere-05', 'phrase'], ['marais-jumeau-04', 'chemin'],
] as const;

for (const [noeud, moteur] of JEUX_AIDES) {
  test(`T42 — ${moteur} : « Aide-moi ! » entoure la bonne réponse`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 1100 });
    await appliquerReglagesLectureReels(page, 'Aide');
    await entrerDansLeNoeud(page, noeud, 'Aide');
    await expect(page.locator(`[data-moteur="${moteur}"]`).first()).toBeVisible();
    const repere = page.locator('.aide-cible, [data-aide-cible="oui"]');
    await expect(repere, 'rien n’est montré avant la demande').toHaveCount(0);
    await expect(page.locator('[data-action="aide"]')).toHaveText('Aide-moi !');
    await page.locator('[data-action="aide"]').click();
    await expect(repere).toHaveCount(moteur === 'paires' || moteur === 'tri' ? 2 : 1);
    for (const r of await repere.all()) await expect(r).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('[data-gobi-dit="aide"]')).toContainText(/bleu/u);
  });
}

test('T41 — chemin des sons : le son cherché est dans sa vignette', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Son');
  await entrerDansLeNoeud(page, 'marais-jumeau-04', 'Son');
  await expect(page.locator('[data-regle-courte]')).toHaveText(/Cherche le son ou comme dans «\s*trou\s*»/u);
  const vignette = page.locator('[data-grapheme-repere]');
  await expect(vignette).toHaveText('ou');
  await expect(vignette).toHaveCSS('border-top-width', '3px');
});
