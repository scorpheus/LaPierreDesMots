/**
 * E69 — « Les ponts de livres » (cite-des-histoires-07, moteur chemin).
 *
 * Retour du parent, 18 déc. 2026, banc de revue au format tablette : « le e69 a des textes trop
 * gros, et on ne voit plus l'exercice, meme si c'est bien d'avoir des grandes phrases, mais a
 * revoir pour cette partie ». Règles du parent n° 1 et 2 (`Docs/regles-du-parent-exercices.md`) :
 * tout tient dans l'écran de la tablette, aucun texte rogné, et une longue phrase ne prend pas la
 * place du jeu.
 *
 * Réécrit pour T88 (24 déc. 2026) : la grille de douze ponts a disparu. Gobi est sur le pont, entre les
 * deux tours, et les phrases à choisir sont des livres ouverts sur la place. « Voir l'exercice » veut donc
 * dire, sur les deux formats tablette du banc : Gobi, « Départ » et « Maison » sont dans l'écran, les
 * livres aussi, sans défiler ; aucune phrase n'est rognée, aucun livre n'en recouvre un autre ni ne
 * recouvre Gobi ; les phrases sont écrites plus petit que le corps du profil (« des textes trop gros ») ;
 * la règle reste sous un quart du moteur, et les livres couvrent au plus 40 % (l'ancien plafond : 65 %).
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

const FORMATS = [
  { nom: 'tablette-portrait', width: 800, height: 1100 },
  { nom: 'tablette-paysage', width: 1100, height: 700 },
] as const;

const JOURNAL = resolve('bac-a-sable', 'chantier-fr', 'phrase-chemin', 'mesures-e69.jsonl');

for (const format of FORMATS) {
  test(`E69 — Gobi, le pont et les phrases restent visibles — ${format.nom}`, async ({ page }) => {
    await page.setViewportSize({ width: format.width, height: format.height });
    const prenom = 'PontsE69';
    await appliquerReglagesLectureReels(page, prenom);
    await entrerDansLeNoeud(page, 'cite-des-histoires-07', prenom);
    const moteur = page.locator('[data-moteur="chemin"]');
    await expect(moteur).toBeVisible();
    await attendreGeometrieStable(page);

    const m = await moteur.evaluate((racine) => {
      const cadre = racine.getBoundingClientRect();
      const panneau = document.querySelector('[data-message-chemin="oui"]')!.getBoundingClientRect();
      const boutons = [...racine.querySelectorAll<HTMLElement>('.chemin__livres button[data-case]')];
      const boites = boutons.map((b) => b.getBoundingClientRect());
      const T = 1;
      let chevauchements = 0;
      for (let i = 0; i < boites.length; i += 1) for (let j = i + 1; j < boites.length; j += 1) {
        const a = boites[i]!; const b = boites[j]!;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > T
          && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > T) chevauchements += 1;
      }
      // Le texte du livre tient dans le livre.
      const rognees = boutons.filter((b) => [...b.children].some((s) => {
        const r = s.getBoundingClientRect(); const c = b.getBoundingClientRect();
        return s.scrollWidth > s.clientWidth + T || r.left < c.left - T || r.right > c.right + T || r.top < c.top - T || r.bottom > c.bottom + T;
      })).length;
      const gobi = racine.querySelector('[data-pion-marqueur] img')!.getBoundingClientRect();
      const reperes = [gobi, ...['[data-depart="oui"]', '.chemin__maison', '.chemin__plateau']
        .map((s) => racine.querySelector(s)!.getBoundingClientRect())];
      const dehors = (r: DOMRect): boolean => r.top < -T || r.left < -T || r.bottom > innerHeight + T || r.right > innerWidth + T;
      const horsEcran = boites.filter(dehors).length;
      const surGobi = boites.filter((r) => r.left < gobi.right - T && r.right > gobi.left + T && r.top < gobi.bottom - T && r.bottom > gobi.top + T).length;
      const surfaceCases = boites.reduce((s, r) => s + r.width * r.height, 0);
      const premier = boutons[0];
      return {
        corpsProfil: getComputedStyle(document.documentElement).getPropertyValue('--lecture-corps').trim(),
        cases: boites.length,
        chevauchements,
        rognees,
        horsEcran,
        reperesHorsEcran: reperes.filter(dehors).length,
        hauteurGobi: Math.round(gobi.height),
        surGobi,
        defilementPage: document.scrollingElement!.scrollHeight - innerHeight,
        cadre: [Math.round(cadre.width), Math.round(cadre.height)],
        hauteurPanneau: Math.round(panneau.height),
        partPanneau: Number((panneau.height / cadre.height).toFixed(3)),
        partCases: Number((surfaceCases / (cadre.width * cadre.height)).toFixed(3)),
        corpsCase: premier === undefined ? null : getComputedStyle(premier.querySelector('span') ?? premier).fontSize,
        boiteCase: premier === undefined ? null : [Math.round(boites[0]!.width), Math.round(boites[0]!.height)],
      };
    });
    mkdirSync(resolve('bac-a-sable', 'chantier-fr', 'phrase-chemin'), { recursive: true });
    appendFileSync(JOURNAL, `${JSON.stringify({ format: format.nom, ...m })}\n`);

    expect(m.cases, 'une phrase juste et au moins une autre').toBeGreaterThanOrEqual(2);
    expect(m.rognees, 'aucune phrase rognée').toBe(0);
    expect(m.chevauchements, 'aucun livre sur un autre').toBe(0);
    expect(m.horsEcran, 'tous les livres dans l’écran').toBe(0);
    expect(m.reperesHorsEcran, 'Gobi, Départ, Maison et le lieu dans l’écran').toBe(0);
    expect(m.defilementPage, 'sans défiler').toBeLessThanOrEqual(1);
    expect(m.hauteurGobi, 'Gobi se voit').toBeGreaterThanOrEqual(48);
    expect(m.surGobi, 'aucun livre sur Gobi').toBe(0);
    expect(parseFloat(m.corpsCase ?? '0'), 'les phrases des livres plus petites que le corps de lecture')
      .toBeLessThan(parseFloat(m.corpsProfil));
    expect(m.partPanneau, 'le panneau de la règle ne mange pas l’exercice').toBeLessThanOrEqual(0.25);
    expect(m.partCases, 'les phrases ne couvrent pas le lieu').toBeLessThanOrEqual(0.4);
  });
}
