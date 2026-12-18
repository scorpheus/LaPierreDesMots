/**
 * E69 — « Les ponts de livres » (cite-des-histoires-07, moteur chemin).
 *
 * Retour du parent, 18 déc. 2026, banc de revue au format tablette : « le e69 a des textes trop
 * gros, et on ne voit plus l'exercice, meme si c'est bien d'avoir des grandes phrases, mais a
 * revoir pour cette partie ». Règles du parent n° 1 et 2 (`Docs/regles-du-parent-exercices.md`) :
 * tout tient dans l'écran de la tablette, aucun texte rogné, et une longue phrase ne prend pas la
 * place du jeu.
 *
 * Ce que « voir l'exercice » veut dire ici, mesurablement : sur les deux formats tablette du banc
 * (800 × 1100 et 1100 × 700), le chemin garde la forme que l'auteur a dessinée (4 colonnes, une
 * étape par rangée, au lieu de 2 ou 3 colonnes qui le cassent), il tient sans défilement ni filet,
 * aucune phrase n'est rognée, aucun pont n'en recouvre un autre, les phrases des ponts sont
 * écrites plus petit que le corps de lecture du profil (« des textes trop gros »), le panneau de
 * la règle reste sous un quart de la hauteur du moteur, et les ponts couvrent au plus 65 % du
 * moteur.
 *
 * Mesuré avant le correctif (corps 27 px) : 1100 × 700 — grille de 2 colonnes, plateau réduit à
 * 8 ponts, filet de défilement ouvert, 2 ponts hors de l'écran, ponts sur 79 % du moteur ;
 * 800 × 1100 — 2 colonnes, plateau réduit, 56 %. Après (corps des ponts 19 px) : 4 colonnes,
 * 12 ponts, aucun filet, 60 % et 43 %. Le plafond de 65 % est une garde de non-régression, pas un
 * idéal : douze phrases à lire tiennent difficilement sous la moitié d'une tablette.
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
  test(`E69 — le chemin des ponts reste visible — ${format.nom}`, async ({ page }) => {
    await page.setViewportSize({ width: format.width, height: format.height });
    const prenom = 'PontsE69';
    await appliquerReglagesLectureReels(page, prenom);
    await entrerDansLeNoeud(page, 'cite-des-histoires-07', prenom);
    const moteur = page.locator('[data-moteur="chemin"]');
    await expect(moteur).toBeVisible();
    await attendreGeometrieStable(page);

    const m = await moteur.evaluate((racine) => {
      const cadre = racine.getBoundingClientRect();
      const panneau = racine.querySelector('[data-message-chemin="oui"]')!.getBoundingClientRect();
      const boutons = [...racine.querySelectorAll<HTMLElement>('button[data-case]')];
      const boites = boutons.map((b) => b.getBoundingClientRect());
      const T = 1;
      let chevauchements = 0;
      for (let i = 0; i < boites.length; i += 1) for (let j = i + 1; j < boites.length; j += 1) {
        const a = boites[i]!; const b = boites[j]!;
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > T
          && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > T) chevauchements += 1;
      }
      // Le texte de la case (son enfant direct, hors écriteau « Départ » et coche) tient dans la case.
      const rognees = boutons.filter((b) => [...b.children].some((s) => {
        if (s.classList.contains('chemin__depart') || s.classList.contains('chemin__coche')) return false;
        const r = s.getBoundingClientRect(); const c = b.getBoundingClientRect();
        return s.scrollWidth > s.clientWidth + T || r.left < c.left - T || r.right > c.right + T || r.top < c.top - T || r.bottom > c.bottom + T;
      })).length;
      const horsEcran = boites.filter((r) => r.top < -T || r.left < -T || r.bottom > innerHeight + T || r.right > innerWidth + T).length;
      const surfaceCases = boites.reduce((s, r) => s + r.width * r.height, 0);
      const premier = boutons[0];
      return {
        disposition: racine.querySelector('[data-plateau="cases"]')?.getAttribute('data-disposition'),
        colonnes: (racine.querySelector<HTMLElement>('.chemin')?.style.getPropertyValue('--chemin-colonnes') ?? '').trim(),
        corpsProfil: (racine.querySelector<HTMLElement>('.chemin')?.style.getPropertyValue('--lecture-corps') ?? '').trim(),
        reduit: racine.getAttribute('data-plateau-reduit'),
        filet: racine.getAttribute('data-filet-defilement'),
        serre: racine.querySelector('.chemin')?.getAttribute('data-serre'),
        cases: boites.length,
        chevauchements,
        rognees,
        horsEcran,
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

    expect(m.cases, 'les ponts de la première étape sont affichés').toBeGreaterThan(0);
    expect(m.rognees, 'aucune phrase rognée').toBe(0);
    expect(m.chevauchements, 'aucun pont sur un autre').toBe(0);
    expect(m.horsEcran, 'tous les ponts dans l’écran, sans défiler').toBe(0);
    expect(m.filet, 'pas de défilement de filet').toBe('non');
    expect(m.disposition === 'libre' || m.colonnes === '4', 'le chemin garde ses 4 colonnes, une étape par rangée').toBe(true);
    expect(parseFloat(m.corpsCase ?? '0'), 'les phrases des ponts plus petites que le corps de lecture')
      .toBeLessThan(parseFloat(m.corpsProfil));
    expect(m.partPanneau, 'le panneau de la règle ne mange pas l’exercice').toBeLessThanOrEqual(0.25);
    expect(m.partCases, 'les phrases ne couvrent pas le plateau (avant : 79 %)').toBeLessThanOrEqual(0.65);
  });
}
