/**
 * Les histoires longues tiennent dans l'écran de la tablette, sans défiler — lot histoire-longue
 * du chantier « finir le français » (18 déc. 2026).
 *
 * Règle 1 du parent (Docs/regles-du-parent-exercices.md, T24, E59) : « tout devrait rentrer dans
 * la page sans avoir a scroller » ; un exercice trop dense se découpe ; un texte n'est jamais
 * rogné. Le lot contenu-lecture a ajouté quatre récits d'environ 500 caractères
 * (clairiere-20, galeries-20, foret-muette-20, cite-des-histoires-20) : mesuré avant ce lot, le
 * récit défilait dans son panneau (305 à 454 px cachés), parce que le décor gardait sa hauteur
 * minimale et que le récit se repliait.
 *
 * Ce qui est vérifié, aux réglages de lecture réels de la tablette (Andika 27 px, interligne 2),
 * en 800 × 1100 et 1100 × 700 :
 *   1. aucun élément de l'exercice ne défile, et la page non plus ;
 *   2. chaque mot affiché du récit est entier dans son panneau (rien de rogné) ;
 *   3. en tournant les pages, l'enfant lit TOUT le récit, dans l'ordre, sans mot en double ;
 *   4. la question et les réponses restent entières dans l'écran ;
 *   5. le lieu garde au moins 300 × 200 px (T88 : la réponse s'y joue ; avant, un récit long l'effaçait).
 * Les six histoires validées par le parent sont jugées par les mêmes règles.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud } from './qa-outils.js';

// clairiere-20 et galeries-20 sont devenus cite-des-histoires-22 et -23 le 18 déc. 2026 (décision du parent).
const LONGUES = ['cite-des-histoires-22', 'cite-des-histoires-23', 'foret-muette-20', 'cite-des-histoires-20'] as const;
const VALIDEES = ['clairiere-09', 'galeries-10', 'foret-muette-07', 'cite-des-histoires-01', 'cite-des-histoires-05', 'cite-des-histoires-11'] as const;
const FORMATS = [[800, 1100], [1100, 700]] as const;

/** Le récit tel que le contenu l'écrit, découpé comme `ZoneDeLecture` découpe ses mots. */
function motsDuRecit(noeud: string): string[] {
  const racine = join(process.cwd(), 'contenu', 'exercices');
  for (const region of readdirSync(racine)) {
    const dossier = join(racine, region);
    let fichiers: string[];
    try { fichiers = readdirSync(dossier).filter((f) => f.endsWith('.json')); } catch { continue; }
    for (const fichier of fichiers) {
      const exercice = JSON.parse(readFileSync(join(dossier, fichier), 'utf8')) as {
        jeu?: { noeud?: string; moteur?: string; contenu?: { recit?: string } };
      };
      if (exercice.jeu?.noeud === noeud && exercice.jeu.moteur === 'histoire') {
        return (exercice.jeu.contenu?.recit ?? '').split(/\s+/u).filter((m) => m !== '');
      }
    }
  }
  throw new Error(`aucun exercice histoire pour ${noeud}`);
}

interface ReleveDePage {
  readonly mots: string[];
  readonly rognes: string[];
  readonly defilants: string[];
  readonly pageCachee: number;
  readonly horsEcran: string[];
  readonly decor: readonly [largeur: number, hauteur: number];
  readonly suivante: boolean;
}

async function releverPage(page: Page): Promise<ReleveDePage> {
  return page.evaluate(() => {
    const panneau = document.querySelector('[data-plateau="recit"]')!;
    const cadre = panneau.getBoundingClientRect();
    const mots = [...panneau.querySelectorAll<HTMLElement>('.mot-lecture')]
      .filter((m) => m.closest('[aria-hidden="true"]') === null);
    const rognes = mots.filter((m) => {
      const b = m.getBoundingClientRect();
      return b.top < cadre.top - 0.5 || b.bottom > cadre.bottom + 0.5 || b.left < cadre.left - 0.5 || b.right > cadre.right + 0.5;
    }).map((m) => m.dataset.mot ?? '');
    const defilants = [...document.querySelectorAll<HTMLElement>('[data-moteur="histoire"], [data-moteur="histoire"] *')]
      .filter((e) => /auto|scroll/u.test(getComputedStyle(e).overflowY) && e.scrollHeight - e.clientHeight > 1)
      .map((e) => `${e.className || e.tagName} : ${String(e.scrollHeight - e.clientHeight)} px cachés`);
    const doc = document.scrollingElement!;
    const horsEcran = [...document.querySelectorAll<HTMLElement>('[data-plateau="etape-histoire"], [data-option]')]
      .filter((e) => {
        const b = e.getBoundingClientRect();
        return b.top < -0.5 || b.left < -0.5 || b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5;
      }).map((e) => e.getAttribute('data-option') ?? 'question');
    const suivante = document.querySelector<HTMLElement>('[data-action="page-suivante"]');
    const lieu = document.querySelector('.histoire__scene-jouee')!.getBoundingClientRect();
    return {
      mots: mots.map((m) => m.dataset.mot ?? ''),
      rognes,
      defilants,
      pageCachee: doc.scrollHeight - doc.clientHeight,
      horsEcran,
      decor: [Math.round(lieu.width), Math.round(lieu.height)] as const,
      suivante: suivante !== null && getComputedStyle(suivante).visibility === 'visible'
        && suivante.closest('[data-seule="oui"]') === null,
    };
  });
}

for (const [largeur, hauteur] of FORMATS) {
  test.describe(`Histoires en ${String(largeur)}×${String(hauteur)}`, () => {
    for (const noeud of [...LONGUES, ...VALIDEES]) {
      test(`${noeud} : le récit se lit en entier, sans défiler ni être rogné`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: hauteur });
        await appliquerReglagesLectureReels(page, 'Histoires');
        await entrerDansLeNoeud(page, noeud, 'Histoires');
        await page.evaluate(async () => document.fonts.ready);
        await expect(page.locator('[data-plateau="recit"]')).toBeVisible();

        const attendus = motsDuRecit(noeud);
        const lus: string[] = [];
        // Une page de plus que de mots est impossible : la boucle est bornée par le récit.
        for (let tour = 0; tour <= attendus.length; tour += 1) {
          const releve = await releverPage(page);
          expect(releve.defilants, `${noeud}, page ${String(tour + 1)} : rien ne défile dans l'exercice`).toEqual([]);
          expect(releve.pageCachee, `${noeud} : la page entière tient dans l'écran`).toBeLessThanOrEqual(1);
          expect(releve.rognes, `${noeud}, page ${String(tour + 1)} : aucun mot du récit n'est rogné`).toEqual([]);
          expect(releve.horsEcran, `${noeud} : la question et les réponses sont entières dans l'écran`).toEqual([]);
          expect(Math.min(releve.decor[0], releve.decor[1] * 1.5), `${noeud} : le lieu reste visible, c'est là que l'histoire se joue`).toBeGreaterThanOrEqual(300);
          expect(releve.mots.length, `${noeud}, page ${String(tour + 1)} : la page montre du texte`).toBeGreaterThan(0);
          lus.push(...releve.mots);
          if (!releve.suivante) break;
          await page.locator('[data-action="page-suivante"]').click();
        }
        expect(lus.join(' '), `${noeud} : en tournant les pages, on lit tout le récit, une fois, dans l'ordre`)
          .toBe(attendus.join(' '));
      });
    }
  });
}

test('une histoire longue : revenir à la page d’avant redonne la même page', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Histoires');
  await entrerDansLeNoeud(page, 'cite-des-histoires-22', 'Histoires');
  await page.evaluate(async () => document.fonts.ready);
  const premiere = (await releverPage(page)).mots;
  await expect(page.locator('[data-action="page-suivante"]')).toBeVisible();
  await page.locator('[data-action="page-suivante"]').click();
  expect((await releverPage(page)).mots).not.toEqual(premiere);
  await page.locator('[data-action="page-avant"]').click();
  expect((await releverPage(page)).mots).toEqual(premiere);
  // Les réponses restent tapables pendant la lecture (R15) : répondre ne dépend pas de la page.
  await expect(page.locator('[data-option]').first()).toBeEnabled();
});
