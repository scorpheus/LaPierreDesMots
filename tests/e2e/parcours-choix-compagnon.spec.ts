/**
 * « Qui vient avec toi ? » (T70 ; avant : « Avec qui pars-tu ? ») tient dans l'écran avec les six compagnons ralliés (T27, 18 déc. 2026 :
 * Nénu et Braise rejoignent la bande, sept tuiles avec Gobi).
 *
 * Règle du parent n° 1 (`Docs/regles-du-parent-exercices.md`, T24) : « tout devrait rentrer dans
 * la page sans avoir a scroller ». Le choix du compagnon s'ouvre par le portrait, à côté de « Jouer » :
 * si « C'est bon » sort de l'écran, l'enfant reste dans la feuille.
 *
 * Le profil rallie les six compagnons par la vraie API de test (`__test.chargerProfil`, toutes
 * les sorties de progression jouées à trois étoiles), comme `scripts/revue/semer.mjs` : ce sont
 * le serveur et le jeu qui calculent les compagnons, jamais ce fichier.
 */
import { expect, test } from './invariants.js';
import { choisirLeProfil, noeudsLivres, ouvrirVueRegion, preparerSansProfil } from './qa-outils.js';

import type { Page } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true });

const PRENOM = 'Bande';
const REGION = 'clairiere';

/** Les formats de la tablette (portrait, paysage), d'un portable et d'un téléphone. */
const FORMATS = [
  { nom: 'tablette portrait', width: 800, height: 1100 },
  { nom: 'tablette paysage', width: 1100, height: 700 },
  { nom: 'portable', width: 1366, height: 768 },
  { nom: 'téléphone', width: 390, height: 844 },
] as const;

interface CrochetsTest {
  chargerProfil(fixture: unknown): Promise<void>;
}

async function rallierLaBande(page: Page): Promise<void> {
  // Horloge, graine et animations : figées par `preparerSansProfil`.
  await preparerSansProfil(page);
  const progression = noeudsLivres()
    .filter((noeud) => noeud.progression && noeud.moteur !== 'libre')
    .map((noeud) => ({ noeud: noeud.id, etoiles: 3 }));
  await page.evaluate(async ({ prenom, progression: liste }) => {
    await (window as unknown as { __test: CrochetsTest }).__test.chargerProfil({
      id: 'profil-test-bande', prenom, avatar: { forme: 'rond', couleur: 'lagon', accessoire: null },
      paletteVariante: 'clairiere', progression: liste,
    });
  }, { prenom: PRENOM, progression });
  await expect(page.locator('[data-ecran="profils"]')).toBeVisible();
}

interface Mesure {
  readonly fenetre: { readonly largeur: number; readonly hauteur: number };
  readonly defilementCarte: number;
  readonly carte: { readonly haut: number; readonly bas: number };
  readonly partir: { readonly haut: number; readonly bas: number; readonly gauche: number; readonly droite: number };
  readonly tuiles: readonly {
    readonly code: string; readonly haut: number; readonly bas: number; readonly gauche: number;
    readonly droite: number; readonly largeur: number; readonly hauteur: number; readonly texteRogne: boolean;
  }[];
}

async function mesurer(page: Page): Promise<Mesure> {
  return page.evaluate(() => {
    const carte = document.querySelector<HTMLElement>('[data-choix-compagnon] .carte-feuille')!;
    const partir = document.querySelector<HTMLElement>('[data-choix-compagnon] [data-fermer-panneau]')!.getBoundingClientRect();
    return {
      fenetre: { largeur: window.innerWidth, hauteur: window.innerHeight },
      defilementCarte: carte.scrollHeight - carte.clientHeight,
      carte: { haut: carte.getBoundingClientRect().top, bas: carte.getBoundingClientRect().bottom },
      partir: { haut: partir.top, bas: partir.bottom, gauche: partir.left, droite: partir.right },
      tuiles: [...document.querySelectorAll<HTMLElement>('[data-choisir-compagnon]')].map((tuile) => {
        const boite = tuile.getBoundingClientRect();
        const textes = [...tuile.querySelectorAll<HTMLElement>(':scope > strong, :scope > span:not([aria-hidden])')];
        return {
          code: tuile.dataset['choisirCompagnon'] ?? '',
          haut: boite.top, bas: boite.bottom, gauche: boite.left, droite: boite.right,
          largeur: boite.width, hauteur: boite.height,
          texteRogne: tuile.scrollHeight > tuile.clientHeight + 1 || tuile.scrollWidth > tuile.clientWidth + 1
            || textes.some((t) => t.scrollWidth > t.clientWidth + 1),
        };
      }),
    };
  });
}

test('« Qui vient avec toi ? » : sept tuiles et « C’est bon » tiennent dans l’écran, sans défiler', async ({ page }) => {
  await page.setViewportSize({ width: FORMATS[0].width, height: FORMATS[0].height });
  await rallierLaBande(page);
  await choisirLeProfil(page, PRENOM);
  const vue = await ouvrirVueRegion(page, REGION);
  await vue.locator('[data-ouvrir-compagnon]').click();
  const dialogue = page.locator('[data-choix-compagnon]');
  await expect(dialogue).toBeVisible();
  // Six compagnons ralliés par le jeu, plus Gobi.
  await expect(page.locator('[data-choisir-compagnon]')).toHaveCount(7);

  for (const format of FORMATS) {
    await page.setViewportSize({ width: format.width, height: format.height });
    await expect.poll(async () => (await mesurer(page)).fenetre.largeur).toBe(format.width);
    await page.evaluate(() => document.fonts.ready);
    // On mesure une géométrie STABLE : deux relevés successifs identiques (attendre un état).
    let precedent = '';
    await expect.poll(async () => {
      const releve = JSON.stringify(await mesurer(page));
      const stable = releve === precedent;
      precedent = releve;
      return stable;
    }, { message: `${format.nom} : la géométrie se stabilise` }).toBe(true);
    const m = JSON.parse(precedent) as Mesure;
    console.log(`[choix-compagnon] ${format.nom} ${String(format.width)}×${String(format.height)} : ` +
      `défilement carte=${String(m.defilementCarte)} carte=${m.carte.haut.toFixed(0)}→${m.carte.bas.toFixed(0)} ` +
      `partir=${m.partir.haut.toFixed(0)}→${m.partir.bas.toFixed(0)} ` +
      `tuiles=${m.tuiles.map((t) => `${t.code}:${t.largeur.toFixed(0)}×${t.hauteur.toFixed(0)}@${t.haut.toFixed(0)}`).join(' ')}`);

    expect(m.defilementCarte, `${format.nom} : la fenêtre du choix ne doit pas défiler`).toBeLessThanOrEqual(1);
    expect(m.carte.haut, `${format.nom} : la fenêtre du choix commence dans l’écran`).toBeGreaterThanOrEqual(0);
    expect(m.carte.bas, `${format.nom} : la fenêtre du choix finit dans l’écran`).toBeLessThanOrEqual(m.fenetre.hauteur);
    expect(m.partir.haut, `${format.nom} : « C’est bon » visible en haut`).toBeGreaterThanOrEqual(0);
    expect(m.partir.bas, `${format.nom} : « C’est bon » visible en bas`).toBeLessThanOrEqual(m.fenetre.hauteur);
    expect(m.partir.gauche).toBeGreaterThanOrEqual(0);
    expect(m.partir.droite).toBeLessThanOrEqual(m.fenetre.largeur);
    for (const tuile of m.tuiles) {
      expect(tuile.haut, `${format.nom} : tuile ${tuile.code} dans l’écran`).toBeGreaterThanOrEqual(0);
      expect(tuile.bas, `${format.nom} : tuile ${tuile.code} dans l’écran`).toBeLessThanOrEqual(m.fenetre.hauteur);
      expect(tuile.gauche, `${format.nom} : tuile ${tuile.code} dans l’écran`).toBeGreaterThanOrEqual(0);
      expect(tuile.droite, `${format.nom} : tuile ${tuile.code} dans l’écran`).toBeLessThanOrEqual(m.fenetre.largeur);
      // R16 : une cible tactile d'au moins 64 × 64 px.
      expect(tuile.largeur, `${format.nom} : tuile ${tuile.code} assez large`).toBeGreaterThanOrEqual(64);
      expect(tuile.hauteur, `${format.nom} : tuile ${tuile.code} assez haute`).toBeGreaterThanOrEqual(64);
      expect(tuile.texteRogne, `${format.nom} : le texte de la tuile ${tuile.code} n’est jamais rogné`).toBe(false);
    }
    // Aucune tuile ne chevauche le bouton « C’est bon ».
    for (const tuile of m.tuiles) {
      const chevauche = tuile.bas > m.partir.haut + 1 && tuile.haut < m.partir.bas - 1
        && tuile.droite > m.partir.gauche + 1 && tuile.gauche < m.partir.droite - 1;
      expect(chevauche, `${format.nom} : la tuile ${tuile.code} ne cache pas « C’est bon »`).toBe(false);
    }
  }
});
