/**
 * Régression vécue : les tests qui déclenchaient directement les événements validaient le
 * réducteur, mais pas le doigt. La couche plein écran des réceptacles passait devant les mots et
 * interceptait le hit-test du navigateur. Cette recette utilise donc de vrais `locator.click()`.
 * Réécrite le 24 déc. 2026 (T88) : un mot arrive à la fois, et l'enfant touche qui le mange.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

import { expect, test } from './invariants.js';

import { deuxImages, entrerDansLeNoeud, etatDuJeu, noeudsLivres, preparer } from './qa-outils.js';
import { attendreGeometrieStable } from '../qualite/aides-composition.js';

const NOEUDS_TRI = noeudsLivres().filter((noeud) => noeud.moteur === 'tri');
const DOSSIER_CAPTURES = resolve(process.cwd(), 'bac-a-sable', 'captures-correction-tri');

/** Le mot et les règles écrites doivent tomber SUR l'illustration, pas dans ses marges floues. */
async function horsIllustration(page: Page): Promise<string[]> {
  return page.locator('[data-moteur="tri"]').evaluate((racine) => {
    const svg = racine.querySelector<SVGSVGElement>('[data-decor-svg]');
    if (svg === null) return ['décor absent'];
    const cadre = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const echelle = Math.min(cadre.width / vb.width, cadre.height / vb.height);
    const largeur = vb.width * echelle;
    const hauteur = vb.height * echelle;
    const decor = {
      left: cadre.left + (cadre.width - largeur) / 2,
      right: cadre.left + (cadre.width + largeur) / 2,
      top: cadre.top + (cadre.height - hauteur) / 2,
      bottom: cadre.top + (cadre.height + hauteur) / 2,
    };
    return [...racine.querySelectorAll<HTMLElement>('[data-element], .tri-panneau > .zone-lecture')]
      .filter((element) => {
        const boite = element.getBoundingClientRect();
        const x = boite.left + boite.width / 2;
        const y = boite.top + boite.height / 2;
        return x < decor.left || x > decor.right || y < decor.top || y > decor.bottom;
      })
      .map((element) => element.getAttribute('data-element') ?? element.textContent ?? '?');
  });
}

/**
 * T88 : le receveur ENTIER se touche, mais seul le parchemin de sa règle se pose sur le dessin. Rend la
 * hauteur de la plus grande règle, et la part du cadre qu'elles couvrent ensemble.
 */
async function parchemins(page: Page): Promise<{ hauteur: number; part: number; opaques: number }> {
  return page.locator('.tri-cadre').evaluate((cadre) => {
    const boites = [...cadre.querySelectorAll('.tri-panneau > .zone-lecture')].map((zone) => zone.getBoundingClientRect());
    const c = cadre.getBoundingClientRect();
    return {
      hauteur: Math.max(...boites.map((b) => b.height)),
      part: boites.reduce((somme, b) => somme + b.width * b.height, 0) / (c.width * c.height),
      opaques: [...cadre.querySelectorAll('.tri-panneau, [data-receptacle]')]
        .filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').length,
    };
  });
}

test.describe('tri — le doigt atteint le mot et ceux qui le mangent', () => {
  for (const noeud of NOEUDS_TRI) {
    test(`${noeud.id} : un vrai tap prend le mot, un autre le donne`, async ({ page }) => {
      await preparer(page);
      await entrerDansLeNoeud(page, noeud.id);

      const mot = page.locator('[data-moteur="tri"] [data-element]');
      await expect(mot).toHaveCount(1);
      await expect(mot).toBeVisible();
      // Un blocage de hit-test doit tomber vite : ce n'est pas une attente de contenu lent.
      await mot.click({ timeout: 3_000 });
      await expect(mot).toHaveAttribute('data-saisi', 'oui');

      const idMot = await mot.getAttribute('data-element');
      const etat = await etatDuJeu(page);
      const moteur = etat.etatMoteur as {
        elements: readonly { id: string; receptacleAttendu: string }[];
      };
      const receptacle = moteur.elements.find((element) => element.id === idMot)?.receptacleAttendu;
      expect(receptacle).toBeTruthy();
      const receveur = page.locator('.tri-panneau').filter({ has: page.locator(`[data-receptacle="${String(receptacle)}"]`) });
      await receveur.locator('[data-receptacle]').click({ timeout: 3_000 });
      await expect(receveur.locator(`[data-mot-range="${String(idMot)}"]`)).toHaveCount(1);
      // Le mot suivant arrive, un seul.
      await expect(mot).toHaveCount(1);
      await expect(mot).not.toHaveAttribute('data-element', String(idMot));
    });
  }

  test('clairiere-03 : les règles des paniers ne mangent pas le décor', async ({ page }) => {
    mkdirSync(DOSSIER_CAPTURES, { recursive: true });
    await preparer(page);
    await entrerDansLeNoeud(page, 'clairiere-03');
    await expect(page.locator('[data-fond-illustre]')).toHaveCount(1);
    await expect(page.locator('[data-decor-svg="clairiere.paniers"]')).toHaveAttribute(
      'preserveAspectRatio',
      'xMidYMid meet',
    );
    await deuxImages(page);
    await expect(page.locator('[data-receptacle]')).toHaveCount(2);
    // La seconde mesure garde la proportion de la capture envoyée par le parent : le responsive ne doit
    // pas recréer les immenses panneaux sur un écran plus large et moins haut.
    for (const [nom, taille] of [['tablette', null], ['ecran-large', { width: 1906, height: 890 }]] as const) {
      if (taille !== null) await page.setViewportSize(taille);
      await expect(page.locator('[data-moteur="tri"]')).toBeVisible();
      await attendreGeometrieStable(page);
      await expect.poll(() => horsIllustration(page)).toEqual([]);
      const m = await parchemins(page);
      expect(m.hauteur, `${nom} : une étiquette, pas un panneau`).toBeLessThanOrEqual(180);
      expect(m.part, `${nom} : la part du décor sous les étiquettes`).toBeLessThanOrEqual(0.25);
      expect(m.opaques, `${nom} : rien d'autre que l'étiquette ne cache le panier`).toBe(0);
      await page.screenshot({ path: resolve(DOSSIER_CAPTURES, `clairiere-03-${nom}.png`), scale: 'css' });
    }
  });

  test('clairiere-03 : tous les mots de couleur sont acceptés dans leur panier, quel que soit leur tour', async ({ page }) => {
    await preparer(page);
    await entrerDansLeNoeud(page, 'clairiere-03');
    const etat = (await etatDuJeu(page)).etatMoteur as { elements: readonly { id: string; libelle: string; receptacleAttendu: string }[] };
    const couleurs: string[] = [];
    // Tous les mots sauf le dernier, dont le dépôt ferme l'exercice.
    for (let tour = 0; tour < etat.elements.length - 1; tour += 1) {
      const id = await page.locator('[data-element]').getAttribute('data-element');
      const element = etat.elements.find((candidat) => candidat.id === id)!;
      if (element.receptacleAttendu === 'panier-des-couleurs') couleurs.push(element.libelle);
      await page.locator(`[data-receptacle="${element.receptacleAttendu}"]`).click({ timeout: 3_000 });
      await expect(page.locator(`[data-mot-range="${element.id}"]`), `« ${element.libelle} » est accepté`).toHaveCount(1);
      await expect(page.locator('[data-element]')).not.toHaveAttribute('data-element', element.id);
    }
    const attendues = etat.elements.filter((element) => element.receptacleAttendu === 'panier-des-couleurs').length;
    expect(couleurs.length).toBeGreaterThanOrEqual(attendues - 1);
  });
});
