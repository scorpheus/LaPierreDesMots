import type { Page } from '@playwright/test';
import { expect, test } from './invariants.js';
import { entrerDansLeNoeud, etatDuJeu, noeudsLivres, preparer } from './qa-outils.js';
import { jouerProchainGesteDom, lireEtatDom } from './gestes-dom.js';

// T88 (24 déc. 2026) : le mot ne passe plus en éclair, il dort dans le noir et l'enfant l'éclaire.
// La garde du 9 oct. (E02, « le mot montré a changé de place ») devient : un mot éclairé n'a pas bougé, rien ne
// le recouvre, et rien ne se lit sans lumière.
const NOEUDS_ECLAIR = noeudsLivres().filter((n) => n.moteur === 'eclair').map((n) => n.id).sort();

interface Bilan {
  readonly mots: number;
  readonly places: string;
  readonly defauts: readonly string[];
}

/** Géométrie de la nuit : les mots entre eux, sous le nuage, dans le dessin, et ce que la lumière découvre. */
async function mesurerLaNuit(page: Page): Promise<Bilan> {
  return page.evaluate(async () => {
    const nuit = document.querySelector<HTMLElement>('.eclair-nuit')!;
    // La lumière glisse d'un mot à l'autre : on mesure quand elle est arrivée (un état, pas une durée).
    await Promise.all(nuit.getAnimations().map((a) => a.finished));
    const noir = nuit.querySelector<HTMLElement>('.eclair-noir')!;
    const cadre = nuit.getBoundingClientRect();
    const style = getComputedStyle(noir);
    const centre = [cadre.left + cadre.width * Number.parseFloat(style.getPropertyValue('--lumiere-x')) / 100,
      cadre.top + cadre.height * Number.parseFloat(style.getPropertyValue('--lumiere-y')) / 100] as const;
    // `--rayon-clair` se lit en pixels sur un témoin : c'est la largeur qu'il donne.
    const temoin = document.createElement('div');
    temoin.style.cssText = 'position:absolute;inline-size:var(--rayon-clair)';
    noir.append(temoin);
    const rayon = temoin.getBoundingClientRect().width;
    temoin.remove();

    const prises = [...nuit.querySelectorAll<HTMLElement>('[data-option], [data-action="nuage"]')];
    const boite = (e: Element): DOMRect => e.getBoundingClientRect();
    const nom = (e: Element): string => e.getAttribute('data-option') ?? 'nuage';
    const defauts: string[] = [];
    prises.forEach((prise, i) => {
      const r = boite(prise);
      if (r.width < 64 || r.height < 64) defauts.push(`${nom(prise)} fait ${String(r.width)}×${String(r.height)}`);
      if (r.left < cadre.left - 1 || r.right > cadre.right + 1 || r.top < cadre.top - 1 || r.bottom > cadre.bottom + 1) {
        defauts.push(`${nom(prise)} sort du dessin`);
      }
      for (const autre of prises.slice(i + 1)) {
        const a = boite(autre);
        if (Math.min(r.right, a.right) - Math.max(r.left, a.left) > 1 && Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top) > 1) {
          defauts.push(`${nom(prise)} et ${nom(autre)} se recouvrent`);
        }
      }
    });
    const mots = prises.filter((p) => p.hasAttribute('data-option'));
    // Le noir est peint au-dessus de chaque mot, et opaque à une fois et demie le rayon.
    noir.style.pointerEvents = 'auto';
    for (const mot of mots) {
      const r = boite(mot);
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      const loin = Math.hypot(x - centre[0], y - centre[1]);
      const eclaire = mot.getAttribute('data-eclairee') === 'oui';
      if (y > 0 && y < innerHeight && !document.elementsFromPoint(x, y).includes(noir)) defauts.push(`${nom(mot)} se lit sans lumière`);
      if (eclaire && loin > rayon * 0.5) defauts.push(`${nom(mot)} est éclairé mais loin de la lumière`);
      if (!eclaire && loin < rayon) defauts.push(`${nom(mot)} se lit dans la lumière d’un autre mot`);
    }
    noir.style.pointerEvents = '';
    return {
      mots: mots.length, defauts,
      places: mots.map((m) => { const r = boite(m); return `${nom(m)}@${String(Math.round(r.x + r.width / 2 - cadre.x))},${String(Math.round(r.y + r.height / 2 - cadre.y))}`; }).join(' '),
    };
  });
}

for (const noeud of NOEUDS_ECLAIR)
for (const [width, height] of [[1280, 720], [800, 1100], [1366, 768], [1920, 940], [1100, 700]] as const) {
  test(`éclair ${noeud} : les mots dorment à leur place, la lumière les montre un par un ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await preparer(page);
    await entrerDansLeNoeud(page, noeud);
    const racine = page.locator('[data-moteur="eclair"]');
    const defauts: string[] = [];
    let etapes = 0;
    // Borne de sécurité, jamais une attente.
    for (let tour = 0; tour < 20 && (await etatDuJeu(page)).ecran === 'noeud'; tour += 1) {
      const etat = await lireEtatDom(page);
      const attendu = etat.etapes?.[etat.indexEtape ?? 0]?.restantes[0];
      if (attendu === undefined || (etat.termineMs ?? null) !== null) break;
      await expect(racine.locator('.eclair-nuit')).toHaveAttribute('data-jour', 'non');
      await expect(racine.locator(`[data-option="${attendu}"]`)).toHaveCount(1);
      const avant = await mesurerLaNuit(page);
      expect(avant.mots, 'cinq ou six mots à fouiller').toBeGreaterThanOrEqual(5);
      defauts.push(...avant.defauts.map((d) => `étape ${String(tour + 1)}, départ : ${d}`));
      await racine.locator(`[data-option="${attendu}"]`).tap();
      await expect(racine.locator(`[data-option="${attendu}"]`)).toHaveAttribute('data-eclairee', 'oui');
      const apres = await mesurerLaNuit(page);
      defauts.push(...apres.defauts.map((d) => `étape ${String(tour + 1)}, éclairée : ${d}`));
      expect(apres.places, 'éclairer un mot ne bouge aucun mot').toBe(avant.places);
      await jouerProchainGesteDom(page, 'eclair', tour);
      etapes += 1;
    }
    expect(etapes, 'plusieurs questions ont été jouées').toBeGreaterThan(1);
    expect(defauts).toEqual([]);
  });
}
