/**
 * `attrape` tient dans la tablette PENDANT le jeu — retours du parent E59 et T24 (18 déc. 2026).
 *
 *   E59 : « pour e59, tout devrait rentrer dans la page sans avoir a scroller »
 *   T24 (vu sur E27) : « essayer de tout mettre dans l'image en vertical pour ne pas avoir de trou »
 *
 * Pourquoi un spec à part : la garde du socle (`tests/qualite/socle-activite.spec.ts`) et
 * `parcours-attrape-accessibilite.spec.ts` ouvrent l'exercice comme toute la suite, animations
 * COUPÉES (`sauterAnimations`, `reducedMotion: 'reduce'`). Or la tablette du parent joue avec
 * les animations : chaque cible dérivait, et le moteur lui réservait une marge de dérive. Mesuré par
 * l'orchestrateur le 18 déc. : E59 défile de 198 px en portrait et 615 px en paysage, E35 et E51
 * de 28 px en paysage, alors que la garde reste verte.
 *
 * Ce spec joue donc comme la tablette : animations ALLUMÉES, et il mesure à chaque étape, à
 * quatre instants de la dérive (les animations sont figées à 0, 25, 50 et 75 % de leur cycle
 * par l'API Web Animations : aucune attente de durée) :
 *   1. aucun défilement de la page, aucun sous-défilement ;
 *   2. chaque cible encore à prendre entièrement dans l'écran ET dans la zone de jeu (la zone
 *      rogne ce qui la dépasse : une cible rognée est une cible qu'on ne voit pas) ;
 *   3. aucune cible n'en recouvre une autre ;
 *   4. en portrait, pas de trou : aucune bande horizontale vide de plus d'un quart de la zone ;
 *   5. (T88, 24 déc.) le mot ne bouge plus : seul son habit remue derrière lui. Aucun bouton ne change de
 *      place, ni d'un instant à l'autre, ni quand un voisin est pris, et aucun ne passe sous la récolte.
 * Puis il prend les bonnes cibles de l'étape par un vrai toucher, jusqu'à la fin.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, entrerDansLeNoeud, noeudsDuMoteurBalayes } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

// La tablette ne demande pas de mouvement réduit : la dérive des cibles est ce que voit l'enfant.
test.use({ reducedMotion: 'no-preference' });

const FORMATS = [
  { nom: 'portrait', width: 800, height: 1100, sansTrou: true },
  { nom: 'paysage', width: 1100, height: 700, sansTrou: false },
] as const;

/** Part maximale de la zone de jeu qu'une bande horizontale sans aucune cible peut occuper. */
const TROU_MAX = 0.25;

interface Mesure {
  readonly phase: number;
  readonly defilement: number;
  readonly sousDefilements: readonly string[];
  readonly zone: { readonly haut: number; readonly bas: number; readonly gauche: number; readonly droite: number };
  readonly horsZone: readonly string[];
  readonly recouvrements: readonly string[];
  readonly plusGrandTrou: number;
  /** Le milieu de chaque cible, dans la zone : il ne doit jamais changer pendant le jeu. */
  readonly places: Readonly<Record<string, string>>;
  readonly sousLaRecolte: readonly string[];
  /** Ce qui aide à lire un défilement : régime de la grille, hauteurs de la scène et de la zone. */
  readonly diagnostic: string;
}

/**
 * Garde l'exercice animé : `preparer` appelle `__test.sauterAnimations()`, qui coupe toutes les
 * animations du jeu. On rend ce seul crochet inerte, avant que le bundle ne pose `__test`.
 */
async function garderLesAnimations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let surface: Record<string, unknown> | undefined;
    Object.defineProperty(window, '__test', {
      configurable: true,
      get: () => surface,
      set: (valeur: Record<string, unknown>) => {
        surface = { ...valeur, sauterAnimations: () => undefined };
      },
    });
  });
}

/** Fige chaque dérive à `phase` (0 à 1) de son cycle, puis relève la géométrie. */
async function mesurer(page: Page, phase: number): Promise<Mesure> {
  return page.evaluate(async (phase) => {
    for (const calque of document.querySelectorAll<HTMLElement>('[data-moteur="attrape"] [data-derive="oui"]')) {
      for (const animation of calque.getAnimations()) {
        const duree = Number(animation.effect?.getComputedTiming().duration ?? 0);
        animation.pause();
        animation.currentTime = duree * phase;
      }
    }
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const zone = document.querySelector('[data-zone-jeu="attrape"]')!.getBoundingClientRect();
    const cibles = [...document.querySelectorAll<HTMLElement>('[data-moteur="attrape"] [data-cible]')]
      .filter((bouton) => !bouton.hidden)
      .map((bouton) => ({ id: bouton.dataset['cible']!, r: bouton.getBoundingClientRect() }));
    const horsZone = cibles.filter(({ r }) =>
      r.top < Math.max(zone.top, 0) - 1 || r.bottom > Math.min(zone.bottom, innerHeight) + 1 ||
      r.left < Math.max(zone.left, 0) - 1 || r.right > Math.min(zone.right, innerWidth) + 1)
      .map(({ id, r }) => `${id} [${r.left.toFixed(0)},${r.top.toFixed(0)} → ${r.right.toFixed(0)},${r.bottom.toFixed(0)}]`);
    const recolte = document.querySelector('[data-recolte]')?.getBoundingClientRect();
    const sousLaRecolte = recolte === undefined ? [] : cibles.filter(({ r }) => r.bottom > recolte.top + 1).map(({ id }) => id);
    const places = Object.fromEntries(cibles.map(({ id, r }) =>
      [id, `${((r.left + r.right) / 2 - zone.left).toFixed(0)},${((r.top + r.bottom) / 2 - zone.top).toFixed(0)}`]));
    const recouvrements: string[] = [];
    for (let i = 0; i < cibles.length; i += 1) {
      for (let j = i + 1; j < cibles.length; j += 1) {
        const a = cibles[i]!.r;
        const b = cibles[j]!.r;
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
          recouvrements.push(`${cibles[i]!.id} × ${cibles[j]!.id}`);
        }
      }
    }
    // Plus grande bande horizontale de la zone qu'aucune cible ne touche (haut, entre, bas).
    const intervalles = cibles.map(({ r }) => [Math.max(r.top, zone.top), Math.min(r.bottom, zone.bottom)] as const)
      .sort((a, b) => a[0] - b[0]);
    let curseur = zone.top;
    let plusGrandTrou = 0;
    for (const [haut, bas] of intervalles) {
      plusGrandTrou = Math.max(plusGrandTrou, haut - curseur);
      curseur = Math.max(curseur, bas);
    }
    plusGrandTrou = Math.max(plusGrandTrou, zone.bottom - curseur);
    const sousDefilements: string[] = [];
    let parent: HTMLElement | null = document.querySelector('[data-zone-jeu="attrape"]');
    while (parent !== null && parent !== document.body) {
      if (/auto|scroll/u.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight + 1) {
        sousDefilements.push(parent.outerHTML.slice(0, 120));
      }
      parent = parent.parentElement;
    }
    const plateau = document.querySelector<HTMLElement>('[data-plateau="cibles"]');
    const zoneJeu = document.querySelector<HTMLElement>('[data-zone-jeu="attrape"]')!;
    const scene = zoneJeu.parentElement!.getBoundingClientRect();
    const diagnostic = `grille tient=${plateau?.dataset['grilleTient'] ?? '?'} hauteur-scene=${plateau?.dataset['hauteurScene'] ?? '?'} ajustement=${plateau?.dataset['ajustement'] ?? '?'} ` +
      `scene=[${scene.top.toFixed(0)},${scene.bottom.toFixed(0)}] zone=[${zone.top.toFixed(0)},${zone.bottom.toFixed(0)}] min=${zoneJeu.style.minBlockSize || '—'} ` +
      `pied=${document.querySelector('.disposition-moteur__pied')?.getBoundingClientRect().bottom.toFixed(0) ?? '?'} ` +
      `ecran=${document.querySelector('[data-ecran="noeud"]')?.getBoundingClientRect().bottom.toFixed(0) ?? '?'}`;
    const page = document.scrollingElement!;
    return {
      phase,
      defilement: Math.max(page.scrollHeight - page.clientHeight, page.scrollWidth - page.clientWidth),
      sousDefilements,
      zone: { haut: zone.top, bas: zone.bottom, gauche: zone.left, droite: zone.right },
      horsZone,
      recouvrements,
      plusGrandTrou: zone.height === 0 ? 1 : plusGrandTrou / zone.height,
      places,
      sousLaRecolte,
      diagnostic,
    };
  }, phase);
}

async function reprendreLaDerive(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const calque of document.querySelectorAll<HTMLElement>('[data-moteur="attrape"] [data-derive="oui"]')) {
      for (const animation of calque.getAnimations()) animation.play();
    }
  });
}

/*
 * LE MÉLANGE CHANGE D'UNE SESSION À L'AUTRE. Les cibles s'affichent dans un ordre tiré par
 * `Alea` au montage, et la grille range les cibles dans cet ordre. Le 18 déc. 2026, ce spec
 * était vert seul et rouge dans la campagne complète sur volcan-09 en 1100×700 : la campagne
 * avait tiré un autre ordre (relevé dans sa trace : éléphant, cochon, robe, dauphin…), que des
 * rangées contiguës ne savaient pas loger en 3 rangées. L'enfant tire, lui aussi, un ordre
 * quelconque : le nœud le plus dense est donc rejoué sous plusieurs graines, en plus de celle
 * de la suite. Mesuré le 18 déc. : l'ordre tiré dépend aussi de ce que le profil a déjà joué,
 * une graine ne fixe donc pas un ordre d'une campagne à l'autre ; elle en fait varier six de
 * plus. La propriété « tient quel que soit l'ordre » est prouvée sur 300 ordres dans
 * `tests/composants/MoteurAttrape.test.tsx`, ce spec la vérifie dans le vrai navigateur.
 */
const GRAINES_DU_MELANGE: Readonly<Record<string, readonly number[]>> = {
  'volcan-09': [1, 2, 3, 4, 5, 6],
};

const fiches = noeudsDuMoteurBalayes('attrape', 99);
const cas = fiches.flatMap((fiche) => [
  { fiche, graine: undefined as number | undefined },
  ...(GRAINES_DU_MELANGE[fiche.id] ?? []).map((graine) => ({ fiche, graine: graine as number | undefined })),
]);
for (const format of FORMATS) {
  for (const { fiche, graine } of cas) {
    const melange = graine === undefined ? '' : `, mélange de la graine ${String(graine)}`;
    test(`attrape tient — ${fiche.id} en ${format.nom} ${String(format.width)}×${String(format.height)}, animations allumées, à chaque étape${melange}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: format.width, height: format.height });
      await garderLesAnimations(page);
      await appliquerReglagesLectureReels(page, 'AttrapeTient');
      if (graine !== undefined) {
        await page.evaluate((n) => {
          (window as unknown as { __test: { graine(n: number): void } }).__test.graine(n);
        }, graine);
      }
      await entrerDansLeNoeud(page, fiche.id, 'AttrapeTient');
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll('img')].map((image) => image.decode().catch(() => undefined)));
      });
      // La dérive bouge sans fin : on la fige (à 0 %) avant d'attendre une géométrie stable.
      await mesurer(page, 0);
      await attendreGeometrieStable(page);
      const moteur = page.locator('[data-moteur="attrape"]');
      await expect(moteur.locator('[data-derive="oui"]').first(), 'la tablette joue avec les habits qui remuent').toBeAttached();

      const reponse = await page.request.get(`/api/contenu/noeuds/${fiche.id}`);
      const consignes = (await reponse.json()).exercice.jeu.contenu.consignes as { aAttraper: string[] }[];
      const defauts: string[] = [];
      const depart = (await mesurer(page, 0)).places;
      for (const [rang, consigne] of consignes.entries()) {
        for (const phase of [0, 0.25, 0.5, 0.75]) {
          const m = await mesurer(page, phase);
          const ici = `étape ${String(rang + 1)}, dérive ${String(phase * 100)} %`;
          if (m.defilement > 1) defauts.push(`${ici} : la page défile de ${m.defilement.toFixed(0)} px (${m.diagnostic})`);
          if (m.sousDefilements.length > 0) defauts.push(`${ici} : sous-défilement ${m.sousDefilements.join(' | ')}`);
          if (m.horsZone.length > 0) defauts.push(`${ici} : cibles hors de la zone ou de l'écran ${m.horsZone.join(', ')} (zone ${JSON.stringify(m.zone)})`);
          if (m.recouvrements.length > 0) defauts.push(`${ici} : cibles qui se recouvrent ${m.recouvrements.join(', ')}`);
          if (m.sousLaRecolte.length > 0) defauts.push(`${ici} : cibles sous la récolte ${m.sousLaRecolte.join(', ')}`);
          const bougees = Object.entries(m.places).filter(([id, place]) => depart[id] !== place).map(([id, place]) => `${id} ${depart[id] ?? '?'} → ${place}`);
          if (bougees.length > 0) defauts.push(`${ici} : des mots ont bougé ${bougees.join(', ')}`);
          if (rang === 0 && phase === 0) {
            // Une ligne lisible dans le journal : quel ajustement le moteur a dû prendre.
            // L'ordre tiré se journalise aussi : c'est lui qui distinguait la campagne du test seul.
            const ordre = await moteur.locator('[data-cible]').evaluateAll((boutons) =>
              boutons.map((bouton) => (bouton as HTMLElement).dataset['cible']!.replace(/^[a-z]+-/u, '')).join(','));
            console.log(`[attrape-tient] ${fiche.id} ${format.nom}${melange} : ${m.diagnostic} · plus grand trou ${(m.plusGrandTrou * 100).toFixed(0)} % · ordre ${ordre}`);
          }
          if (format.sansTrou && rang === 0 && m.plusGrandTrou > TROU_MAX) {
            defauts.push(`${ici} : trou de ${(m.plusGrandTrou * 100).toFixed(0)} % de la hauteur de la zone sans aucune cible`);
          }
        }
        for (const id of consigne.aAttraper) {
          const bouton = moteur.locator(`[data-cible="${id}"]`);
          await mesurer(page, 0);
          await bouton.scrollIntoViewIfNeeded();
          await bouton.tap();
          await expect(bouton).toBeHidden();
        }
        await reprendreLaDerive(page);
      }
      expect(defauts, `${fiche.id} en ${format.nom} : tout doit tenir dans la tablette pendant le jeu`).toEqual([]);
      // Fini : le moteur est marqué terminé, ou l'écran est déjà passé à la suite.
      await expect(page.locator('[data-moteur="attrape"][data-termine="non"]')).toHaveCount(0);
    });
  }
}
