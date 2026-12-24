/**
 * T50 — « Trop vite ! Lis, puis touche. » dans le vrai navigateur, horloge VIVANTE.
 *
 * Les autres parcours figent l'horloge : aucune durée n'y est mesurée, donc aucune pause n'y sort.
 * Ici un robot touche au hasard (tirage à graine fixe) tout ce qui se touche dans l'exercice, aussi
 * vite que le navigateur l'accepte : le panneau doit sortir, tenir dans l'écran, puis rendre
 * l'exercice. Un exercice par moteur ; `trace` et `libre` n'ont pas de pause, par décision.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from './invariants.js';
import type { Page } from '@playwright/test';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

interface Crochets {
  chargerProfil(fixture: unknown): Promise<void>;
  allerAuNoeud(id: string): Promise<void>;
  sauterAnimations(): void;
  graine(n: number): void;
}
type Fenetre = Window & { __test: Crochets };

const PROFIL = {
  ...(JSON.parse(readFileSync(fileURLToPath(new URL('../fixtures/profils/enfant.json', import.meta.url)), 'utf8')) as Record<string, unknown>),
  id: 'profil-trop-vite', prenom: 'Hasard', progression: [],
};

async function entrerHorlogeVivante(page: Page, noeud: string): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as Fenetre).__test !== undefined);
  await page.evaluate(async ({ id, profil }) => {
    const crochets = (window as unknown as Fenetre).__test;
    crochets.sauterAnimations();
    crochets.graine(20261219);
    await crochets.chargerProfil(profil);
    await crochets.allerAuNoeud(id);
  }, { id: noeud, profil: PROFIL });
  await expect(page.locator(`[data-noeud="${noeud}"]`)).toHaveAttribute('data-test-pret', 'oui');
}

/** Touche au hasard jusqu'au panneau, ou jusqu'à la fin de l'exercice. Rend le nombre d'appuis. */
async function toucherAuHasard(page: Page, graine: number): Promise<{ pause: boolean; appuis: number }> {
  return page.evaluate(async (depart) => {
    let etat = depart;
    const tirer = (n: number): number => { etat = (etat * 48271) % 2147483647; return etat % n; };
    for (let appuis = 1; appuis <= 400; appuis += 1) {
      if (document.querySelector('[data-pause]') !== null) return { pause: true, appuis };
      if (document.querySelector('[data-ecran="noeud"]') === null) return { pause: false, appuis };
      const prises = [...document.querySelectorAll<Element>(
        '.porteur-moteur button, .porteur-moteur [role="button"], .porteur-moteur [data-receptacle], .porteur-moteur [data-case], .porteur-moteur [data-region-svg] [id]'
      )].filter((e) => !(e as HTMLButtonElement).disabled && e.getBoundingClientRect().width > 0 &&
        !['recit', 'aide', 'page-avant', 'page-suivante'].includes(e.getAttribute('data-action') ?? ''));
      const prise = prises[tirer(prises.length)];
      if (prise !== undefined) {
        const r = prise.getBoundingClientRect();
        const commun = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: 1, isPrimary: true, button: 0 };
        prise.dispatchEvent(new PointerEvent('pointerdown', { ...commun, buttons: 1 }));
        prise.dispatchEvent(new PointerEvent('pointerup', commun));
        prise.dispatchEvent(new MouseEvent('click', commun));
      }
      await new Promise((suite) => { requestAnimationFrame(() => { requestAnimationFrame(suite); }); });
    }
    return { pause: false, appuis: 400 };
  }, graine);
}

const MOTEURS = [
  ['histoire', 'galeries-10'], ['paires', 'galeries-45'], ['chrono', 'galeries-41'], ['phrase', 'clairiere-42'],
  ['chemin', 'clairiere-08'], ['tri', 'clairiere-12'], ['assemble', 'clairiere-44'], ['colorie', 'clairiere-01'],
  ['eclair', 'clairiere-11'], ['place', 'clairiere-04'], ['attrape', 'clairiere-06'], ['grave', 'galeries-05'],
] as const;

for (const [moteur, noeud] of MOTEURS) {
  test(`T50 — ${moteur} : toucher au hasard fait sortir « Trop vite ! »`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 800, height: 1100 });
    // Une partie au hasard peut tomber juste : le robot recommence, au plus six fois.
    let sortie = { pause: false, appuis: 0 };
    for (let partie = 1; partie <= 6 && !sortie.pause; partie += 1) {
      await entrerHorlogeVivante(page, noeud);
      sortie = await toucherAuHasard(page, partie * 7919);
    }
    expect(sortie.pause, `${moteur} : aucun panneau`).toBe(true);
    await expect(page.locator('[data-etat="echec"]')).toHaveCount(0);

    // Le temps de lire passe, l'enfant reprend où il en était.
    await page.locator('[data-pause="ouverte"] [data-action="reprendre-apres-pause"]').click({ timeout: 12_000 });
    await expect(page.locator('[data-pause]')).toHaveCount(0);
    await expect(page.locator(`[data-ecran="noeud"][data-noeud="${noeud}"]`)).toBeVisible();
  });
}

for (const [largeur, hauteur] of [[800, 1100], [1100, 700], [390, 844], [844, 390], [1366, 768]] as const) {
  for (const noeud of ['galeries-10', 'clairiere-12'] as const) {
    test(`T50 — ${noeud} ${String(largeur)}×${String(hauteur)} : le panneau se lit en entier et cache les réponses`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: largeur, height: hauteur });
      let sortie = { pause: false, appuis: 0 };
      for (let partie = 1; partie <= 6 && !sortie.pause; partie += 1) {
        await entrerHorlogeVivante(page, noeud);
        sortie = await toucherAuHasard(page, partie * 7919);
      }
      expect(sortie.pause).toBe(true);
      const sonde = process.env['SONDE_NOM'];
      if (sonde !== undefined) await page.screenshot({ path: `bac-a-sable/pause/${sonde}-${noeud}-${String(largeur)}.png` });
      // Le panneau suit les réponses quand la page finit de se mettre en place : on mesure ce que l'enfant voit.
      await attendreGeometrieStable(page);
      const m = await page.evaluate(() => {
        const boite = (s: string): DOMRect => document.querySelector(s)!.getBoundingClientRect();
        const bouton = boite('[data-action="reprendre-apres-pause"]');
        const texte = boite('.pause-trop-vite__texte');
        const panneau = boite('.pause-trop-vite');
        const reponses = [...document.querySelectorAll('.histoire__option, .tri [data-element]')]
          .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
        return {
          questionCouverte: (document.querySelector('.histoire__question')?.getBoundingClientRect().bottom ?? 0) > panneau.top + 1 &&
            document.querySelector('.histoire__question') !== null,
          cibleBouton: Math.round(Math.min(bouton.width, bouton.height)),
          coupes: [bouton, texte].filter((r) => r.top < 0 || r.left < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 ||
            r.top < panneau.top - 1 || r.bottom > panneau.bottom + 1).length,
          decouvertes: reponses.filter((r) => r.top < panneau.top - 1 || r.bottom > panneau.bottom + 1 ||
            r.left < panneau.left - 1 || r.right > panneau.right + 1).length,
        };
      });
      expect(m.questionCouverte, 'la question reste lisible').toBe(false);
      expect(m.cibleBouton, 'bouton touchable').toBeGreaterThanOrEqual(64);
      expect(m.coupes, 'texte et bouton entiers, dans l’écran').toBe(0);
      expect(m.decouvertes, 'aucune réponse visible').toBe(0);
    });
  }
}
