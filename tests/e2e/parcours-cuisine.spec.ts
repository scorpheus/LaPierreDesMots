/**
 * La cuisine du campement, jouée au doigt : du panier vide au plat, du plat à l'ami, et l'ami qui garde son
 * pouvoir au campement. À chaque état, la page ne défile pas, rien de ce qu'on touche ne sort ni n'est recouvert.
 *
 * Les récoltes demandent de vraies minutes au jardin : les parcours passent par un port joué ici, bâti sur les
 * vraies règles ; le dernier parle au vrai serveur.
 */
import type { Page } from '@playwright/test';
import { creerHorlogeFigee } from '../../partage/src/horloge.js';
import { etatDeLaCuisine, type GesteCuisine, type PoserGesteCuisine } from '../../partage/src/cuisine/index.js';
import { expect, test } from './invariants.js';
import { INSTANT, appliquerReglagesLectureReels, choisirLeProfil, lireJson } from './qa-outils.js';

const FORMATS = [
  { nom: 'tablette-paysage', largeur: 1280, hauteur: 800 },
  { nom: 'paysage-bas', largeur: 1280, hauteur: 720 },
  { nom: 'tablette-portrait', largeur: 800, hauteur: 1100 },
  { nom: 'telephone', largeur: 390, hauteur: 800 },
] as const;
type Format = (typeof FORMATS)[number];
const DOSSIER = process.env['PIERRE_CAPTURES_CUISINE'];
const AMIS = lireJson<{ readonly compagnons: readonly object[] }>('contenu/monde/compagnons.json').compagnons;
const RECOLTES = { radis: 3, carotte: 4, salade: 3, tomate: 4, citrouille: 2, tulipe: 3, marguerite: 2, tournesol: 2 };

/** Ce qui sort de l'écran, ce qui est recouvert, ce qui est trop petit. Un panneau ouvert se juge seul. */
async function mesurer(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const defauts: string[] = [], html = document.documentElement;
    if (html.scrollWidth > innerWidth) defauts.push(`défile de côté : ${String(html.scrollWidth - innerWidth)} px`);
    if (html.scrollHeight > innerHeight) defauts.push(`défile : ${String(html.scrollHeight - innerHeight)} px`);
    const panneau = document.querySelector('.panneau'), racine = panneau ?? document.querySelector('.ecran-cuisine');
    if (racine === null) return ['la cuisine n’est pas à l’écran'];
    // Le livre et une étagère pleine défilent dans leur cadre : seul ce qui s'y voit se mesure.
    const defile = panneau?.classList.contains('panneau--grand') === true ? panneau.querySelector('.panneau__contenu') : null;
    if (panneau !== null && defile === null && panneau.scrollHeight > panneau.clientHeight + 1) defauts.push('le panneau déborde');
    for (const e of [racine, ...racine.querySelectorAll<HTMLElement>('button, .activite-consigne-texte, .panneau__titre, .cuisine-pastille, .cuisine-phrase, .cuisine-question, .cuisine-convive > span')]) {
      const r = e.getBoundingClientRect(), nom = `${e.getAttribute('aria-label') ?? ''} ${e.className}`.trim().slice(0, 70);
      if (defile?.contains(e) === true) { if (r.left < -1 || r.right > innerWidth + 1) defauts.push(`hors écran : ${nom}`); continue; }
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) defauts.push(`hors écran : ${nom}`);
      if (e.matches('.activite-consigne-texte, .panneau__titre, .cuisine-phrase, .cuisine-question, .cuisine-convive > span:not(.cuisine-portrait)')) {
        const contenu = document.createRange();
        contenu.selectNodeContents(e);
        const c = contenu.getBoundingClientRect(), cadre = (e.closest('.activite-consigne, .cuisine-convive') ?? e).getBoundingClientRect();
        if (c.left < cadre.left - 1 || c.right > cadre.right + 1 || c.top < cadre.top - 1 || c.bottom > cadre.bottom + 1) defauts.push(`texte coupé : ${nom}`);
      }
      if (e.matches('button:not(:disabled)')) {
        const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (dessus === null || !e.contains(dessus)) defauts.push(`recouvert : ${nom} par ${dessus?.getAttribute('class') ?? dessus?.tagName ?? 'rien'}`);
        if (Math.min(r.width, r.height) < 64) defauts.push(`petit : ${nom} ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
      }
    }
    return defauts;
  });
}

/** Le port joué, et tous les amis déjà rencontrés. */
async function jouerLePort(page: Page, recoltes: Readonly<Record<string, number>>): Promise<void> {
  const horloge = creerHorlogeFigee(INSTANT), gestes: GesteCuisine[] = [];
  await page.route('**/api/cuisine**', async (route) => {
    const requete = route.request();
    if (requete.method() === 'POST') {
      const { profilId: _, ...geste } = requete.postDataJSON() as PoserGesteCuisine;
      gestes.push({ ...geste, faitLe: String(horloge.maintenant()) });
    }
    await route.fulfill({ json: etatDeLaCuisine(gestes, recoltes, String(horloge.maintenant())) });
  });
  await page.route(/\/api\/(profils\/[^/]+\/monde|monde\/[^/]+)$/u, async (route) => {
    const reponse = await route.fetch(), monde = await reponse.json() as object;
    await route.fulfill({ response: reponse, json: { ...monde, compagnons: AMIS.map((ami) => ({ ...ami, rallieLe: INSTANT })) } });
  });
}

async function allerAuCampement(page: Page, format: Format, prenom: string, recoltes?: Readonly<Record<string, number>>): Promise<void> {
  await page.setViewportSize({ width: format.largeur, height: format.hauteur });
  await appliquerReglagesLectureReels(page, prenom);
  // Après la préparation du profil, qui retire toutes les routes jouées.
  // L'accueil a déjà lu le monde de chaque joueur : on le relit une fois le port posé.
  if (recoltes !== undefined) {
    await jouerLePort(page, recoltes);
    await page.reload();
    await expect(page.locator('[data-ecran="profils"]')).toBeVisible();
  }
  await choisirLeProfil(page, prenom);
  await page.locator('[data-vers="campement"]').click();
  await expect(page.locator('[data-ecran="campement"]')).toBeVisible();
}
async function ouvrirLaCuisine(page: Page): Promise<void> {
  await page.locator('[data-chaudron-entree="oui"]').tap();
  await expect(page.locator('[data-ecran="cuisine"]:not([aria-busy])')).toBeVisible();
  await page.evaluate(async () => { await document.fonts.ready; });
}
/** Un tour complet au doigt, en rond autour du chaudron. */
async function tournerEnRond(page: Page): Promise<void> {
  const boite = await page.locator('.chaudron').boundingBox();
  if (boite === null) throw new Error('le chaudron n’est pas à l’écran');
  const e = boite.width / 600, point = (a: number): [number, number] => [boite.x + (300 + 110 * Math.cos(a)) * e, boite.y + (172 + 55 * Math.sin(a)) * e];
  await page.mouse.move(...point(0));
  await page.mouse.down();
  for (let i = 1; i <= 26; i += 1) await page.mouse.move(...point(i * Math.PI / 12));
  await page.mouse.up();
}

for (const format of FORMATS) {
  test(`cuisine : du panier à l’ami, en ${format.nom}`, async ({ page }) => {
    const defauts: string[] = [];
    const etat = async (nom: string): Promise<void> => {
      // Un panneau se mesure une fois ouvert, pas pendant qu'il s'ouvre ; un plat, une fois sorti du nuage.
      await page.evaluate(async () => { await Promise.all([...document.querySelectorAll('.panneau, .cuisine-plat > .plat, .cuisine-nouvelle')].flatMap((e) => e.getAnimations().map(async (a) => a.finished))); });
      for (const d of await mesurer(page)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-${nom}.png` });
    };
    const recolte = (code: string): ReturnType<Page['locator']> => page.locator(`[data-recolte="${code}"]`);
    const cuisiner = async (premier: string, second: string): Promise<void> => {
      await recolte(premier).tap();
      await recolte(second).tap();
      await expect(page.locator('.chaudron')).toHaveAttribute('data-pret', 'oui');
      for (const tours of ['1', '2']) {
        await page.locator('[data-cuillere]').tap();
        await expect(page.locator('.chaudron')).toHaveAttribute('data-tours', tours);
      }
      await page.locator('[data-cuillere]').tap();
      await expect(page.locator('[data-panneau="servir"]')).toBeVisible();
    };
    const donner = async (convive: string): Promise<void> => {
      await page.locator(`[data-convive="${convive}"]`).tap();
      await expect(page.locator('[data-humeur]:not([data-humeur="mange"])')).toBeVisible();
    };

    await allerAuCampement(page, format, `cuisine ${format.nom}`.slice(0, 20), RECOLTES);
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-0-campement.png` });
    await ouvrirLaCuisine(page);
    await etat('1-panier');

    // On change d'avis tant qu'on n'a pas remué : la récolte retourne au panier.
    await recolte('tomate').tap();
    await expect(recolte('tomate')).toHaveAttribute('data-nombre', '3');
    await page.locator('[data-flottant="tomate"]').tap();
    await expect(recolte('tomate')).toHaveAttribute('data-nombre', '4');
    await recolte('tomate').tap();
    await recolte('tomate').tap();
    await expect(page.locator('.chaudron')).toHaveAttribute('data-pret', 'oui');
    // Pendant que la récolte saute du panier au chaudron, elle passe devant la cuillère : le doigt doit toucher la cuillère (31 déc. 2026).
    const attrapes = await page.evaluate(() => {
      const cuillere = document.querySelector('[data-cuillere]')!, r = cuillere.getBoundingClientRect(), pris: string[] = [];
      for (const saut of document.querySelectorAll('.chaudron-saut')) for (const vol of saut.getAnimations()) {
        vol.pause();
        for (let ms = 0; ms <= 640; ms += 20) {
          vol.currentTime = ms;
          const touche = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (touche === null || !cuillere.contains(touche)) pris.push(`${String(ms)} ms : ${touche?.closest('button')?.getAttribute('aria-label') ?? 'rien'}`);
        }
        vol.finish();
      }
      return pris;
    });
    expect(attrapes, 'ce qui prend le doigt à la place de la cuillère').toEqual([]);
    await etat('2-pret');
    await tournerEnRond(page);
    await expect(page.locator('.chaudron')).toHaveAttribute('data-tours', '1');
    await tournerEnRond(page);
    await tournerEnRond(page);
    await expect(page.locator('[data-panneau="servir"]')).toContainText('La soupe de tomates');
    await expect(page.locator('[data-panneau="servir"]')).toContainText('Nouvelle recette !');
    await etat('3-servir');
    await donner('gobi');
    await etat('4-gouter');
    await page.locator('[data-encore]').tap();

    await cuisiner('radis', 'tomate');
    // Roc mange sur ses propres poses, puis fait sa grimace.
    await page.locator('[data-convive="roc"]').tap();
    await expect(page.locator('[data-humeur="mange"] [data-bouge="oui"] .geste[data-geste="mange"]')).toHaveCount(1);
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-4-mange.png` });
    await expect(page.locator('[data-humeur="grimace"] [data-bouge="oui"] .geste[data-geste="grimace"]')).toHaveCount(1);
    await etat('5-grimace');
    await page.locator('[data-encore]').tap();

    // Gardée sur l'étagère, la potion se donne plus tard.
    await cuisiner('tulipe', 'tulipe');
    await page.locator('[data-garder]').tap();
    await page.locator('[data-ouvrir="etagere"]').tap();
    await etat('6-etagere');
    await page.locator('[data-pret="tulipe-tulipe"]').tap();
    await donner('filou');
    await expect(page.locator('[data-panneau="gouter"] [data-pouvoir="fete"]')).toBeVisible();
    await etat('7-pouvoir');
    await page.locator('[data-encore]').tap();
    await cuisiner('marguerite', 'marguerite');
    await donner('gobi');
    await page.locator('[data-encore]').tap();

    await page.locator('[data-ouvrir="livre"]').tap();
    await expect(page.locator('[data-page]')).toHaveCount(26);
    await expect(page.locator('[data-page][data-connue="oui"]')).toHaveCount(4);
    await etat('8-livre');
    // Une recette connue remet ses deux récoltes toutes seules, quand il en reste.
    await expect(page.locator('div[data-page="tomate-tomate"]'), 'plus assez de tomates').toBeVisible();
    await page.locator('button[data-page="radis-tomate"]').tap();
    await expect(page.locator('.chaudron')).toHaveAttribute('data-pret', 'oui');

    await page.locator('[data-ecran="cuisine"] [data-vers="campement"]').tap();
    await expect(page.locator('[data-compagnon="filou"] [data-pouvoir="fete"]')).toBeVisible();
    await expect(page.locator('.campement-ami--gobi [data-pouvoir="neige"]')).toBeVisible();
    if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-9-campement.png` });
    await page.locator('[data-ecran="campement"] [data-vers="carte"]').tap();
    await expect(page.locator('[data-ecran="carte"]')).toBeVisible();
    await expect(page.locator('[data-ecran="carte"] [data-pouvoir]').first()).toBeVisible();
    expect([...new Set(defauts)]).toEqual([]);
  });
}

test('cuisine : le vrai serveur, un panier vide, et le chemin du jardin', async ({ page }) => {
  await allerAuCampement(page, FORMATS[3], 'cuisine vide');
  await ouvrirLaCuisine(page);
  await expect(page.locator('.activite-consigne-texte')).toHaveText('Ton panier est vide. Va au jardin !');
  if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/telephone-vide.png` });
  expect(await mesurer(page)).toEqual([]);
  await page.locator('[data-ecran="cuisine"] [data-vers="jardin"]').tap();
  await expect(page.locator('.jardin-parcelle')).toHaveCount(6);
});
