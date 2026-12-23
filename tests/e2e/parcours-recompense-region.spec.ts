/**
 * T33 — la fin d'une région, sur la tablette (Docs/tableau-retours.md, 19 déc. 2026).
 *
 * Le parent : « on se rend pas compte qu'il faut scroller […] il y a des trous […] tout est aligné
 * en bas, et du coup c'est pas visible. J'aimerais bien que ce soit plus facile à trouver ».
 */
import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil, jouerJusquALaRecompense, ouvrirVueRegion } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

const REGIONS = (JSON.parse(readFileSync('contenu/monde/regions.json', 'utf8')) as {
  regions: { region: string; noeuds: string[] }[];
}).regions;
const DERNIER = 'clairiere-01';

/** Toute la Clairière est faite, sauf l'exercice que le test va jouer. */
async function presqueFinirLaClairiere(page: Page, prenom: string, sauf: string = DERNIER): Promise<void> {
  const noeuds = REGIONS.find((r) => r.region === 'clairiere')!.noeuds.filter((n) => n !== sauf);
  await page.evaluate(async ({ prenom: nom, faits }) => {
    const { chargerProfil } = (window as unknown as { __test: { chargerProfil(f: unknown): Promise<void> } }).__test;
    await chargerProfil({
      id: `profil-test-${nom.toLowerCase()}`, prenom: nom, avatar: 'gobi', paletteVariante: 'defaut',
      progression: faits.map((noeud) => ({ noeud, etoiles: 3 })),
    });
  }, { prenom, faits: noeuds });
}

for (const [largeur, hauteur] of [[800, 1100], [720, 1017], [1100, 700], [1366, 768]] as const) {
  for (const fin of [true, false]) {
    test(`T33 — ${fin ? 'fin de région' : 'exercice ordinaire'} ${String(largeur)}×${String(hauteur)} : tout se voit sans défiler`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      const prenom = fin ? 'FinRegion' : 'FinExercice';
      const unique = `${prenom}${String(largeur)}`;
      await appliquerReglagesLectureReels(page, unique);
      if (fin) await presqueFinirLaClairiere(page, unique);
      await jouerJusquALaRecompense(page, DERNIER, unique);
      const ecran = page.locator('[data-ecran="recompense"]');
      await expect(ecran).toHaveAttribute('data-tentative-envoyee', 'oui');
      if (fin) {
        // Depuis les 20 exercices de la Clairière (19 déc. 2026), le dernier ne fait plus grandir Gobi :
        // aucune fête ne passe devant les cadeaux.
        await expect(page.locator('[data-victoire-region="oui"]')).toBeVisible();
        await expect(page.locator('[data-evolution-gobi="oui"]')).toHaveCount(0);
        await expect(page.locator('[data-compagnon-rallie], [data-objet-rapporte], [data-nouvelle-region]')).toHaveCount(3);
      }
      await attendreGeometrieStable(page);
      if (process.env['SONDE_NOM'] !== undefined) {
        await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-${prenom}-${String(largeur)}.png`, fullPage: true });
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'rien à faire défiler').toBeLessThanOrEqual(0);
    });
  }
}

for (const [largeur, hauteur] of [[800, 1100], [1100, 700]] as const) {
  test(`T35 — ${String(largeur)}×${String(hauteur)} : Filou entier, et pas de ligne vide sous sa phrase`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const prenom = `AvecFilou${String(largeur)}`;
    await appliquerReglagesLectureReels(page, prenom);
    await presqueFinirLaClairiere(page, prenom, '');
    await choisirLeProfil(page, prenom);
    const vue = await ouvrirVueRegion(page, 'galeries');
    await vue.locator('[data-depart="galeries"]').click();
    await page.locator('[data-choisir-compagnon="filou"]').click();
    await page.locator('[data-confirmer-depart]').click();
    await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-test-pret', 'oui');
    const portrait = page.locator('.gobi .compagnon-portrait--aide[data-aideur="filou"]');
    await expect(portrait).toBeVisible();
    await attendreGeometrieStable(page);
    const mesure = await portrait.evaluate((cadre) => {
      const image = cadre.querySelector('img')!.getBoundingClientRect();
      const r = cadre.getBoundingClientRect();
      const bulle = document.querySelector('.gobi-bulle')!;
      const phrase = bulle.querySelector('p')!.getBoundingClientRect();
      const s = getComputedStyle(bulle);
      return {
        coupe: Math.max(r.left - image.left, image.right - r.right, r.top - image.top, image.bottom - r.bottom),
        vide: bulle.clientHeight - phrase.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom),
      };
    });
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-filou-${String(largeur)}.png` });
    expect(mesure.coupe, 'le dessin ne dépasse pas de son cadre').toBeLessThanOrEqual(1);
    expect(mesure.vide, 'la bulle a la hauteur de sa phrase').toBeLessThanOrEqual(2);
  });
}
