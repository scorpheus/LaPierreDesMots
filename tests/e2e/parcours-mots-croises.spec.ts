/**
 * Les mots croisés (T105) et l'anglais (T106), joués au doigt : de la carte à la fin d'une grille, une erreur,
 * l'aide, une grille quittée puis retrouvée, une leçon entière, et l'essai du parent qui n'écrit rien.
 * À chaque écran et à chaque format, tout ce qui se touche est dans l'image et assez grand.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import type { EtatMonde } from '../../partage/src/index.js';
import { casesDuMot, type GrilleDuJeu, type GrilleMots } from '../../partage/src/mots-croises/index.js';
import { expect, test } from './invariants.js';
import { ouvrirLaZoneParent, preparer, toutFini } from './qa-outils.js';

const VUES = process.env['PIERRE_VUES'];
const lire = <T>(chemin: string): T => JSON.parse(readFileSync(`contenu/${chemin}`, 'utf8')) as T;
const GRILLES = lire<readonly GrilleDuJeu[]>('mots-croises/grilles.json');
const LECONS = lire<{ mots: Record<string, { fr: string }>; lecons: readonly { code: string; mots: readonly string[]; grille: GrilleMots }[] }>('anglais/lecons.json').lecons;
const FORMATS = [['paysage', 1280, 720], ['navigateur', 1100, 700], ['debout', 800, 1100], ['pc', 1920, 1080], ['telephone', 390, 844], ['couche', 640, 360]] as const;

const vue = async (page: Page, nom: string): Promise<void> => {
  if (VUES !== undefined) await page.screenshot({ path: `${VUES}/mots-${nom}.png` });
};
const ecrits = (page: Page) => page.locator('[data-vue-mots="grille"]').getAttribute('data-mots-ecrits');
const actif = async (page: Page, grille: GrilleMots) => grille.mots[Number(await page.locator('.grille-dessin[data-actif="oui"]').getAttribute('data-dessin'))]!;
/** Touche les lettres dans l'ordre donné, une par case vide. */
const toucher = async (page: Page, lettres: readonly string[]): Promise<void> => {
  for (const x of lettres) await page.locator(`.grille-lettre[data-lettre="${x}"][data-posee="non"]`).first().click();
};
async function manquantes(page: Page, { mot, ...pose }: GrilleMots['mots'][number]): Promise<string[]> {
  const cases = casesDuMot({ mot, ...pose }), reste: string[] = [];
  for (const [i, k] of cases.entries()) if (await page.locator(`.grille-case[data-case="${k}"]`).textContent() === '') reste.push([...mot][i]!);
  return reste;
}
async function ecrireUnMot(page: Page, grille: GrilleMots): Promise<string> {
  const pose = await actif(page, grille), avant = await ecrits(page);
  await toucher(page, await manquantes(page, pose));
  await expect(page.locator(`[data-vue-mots="grille"][data-mots-ecrits="${avant!}"]`)).toHaveCount(0);
  return pose.mot;
}
async function finirLaGrille(page: Page, grille: GrilleMots): Promise<void> {
  while (await page.locator('[data-vue-mots="grille"][data-reussi="non"]').count() > 0) await ecrireUnMot(page, grille);
  await expect(page.locator('[data-vue-mots="fin"]')).toBeVisible();
}
/** `grand` : rien ne défile et tout est dans l'écran. Sur un téléphone, la page peut défiler vers le bas. */
async function toutTient(page: Page, nom: string, grand: boolean): Promise<void> {
  const ecarts = await page.evaluate((grand) => {
    const large = document.documentElement.clientWidth, haut = document.documentElement.clientHeight, sorties: string[] = [];
    const visibles = (s: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(s)].filter((b) => b.checkVisibility({ visibilityProperty: true }));
    for (const b of visibles('main button')) {
      const r = b.getBoundingClientRect(), dit = b.getAttribute('aria-label') ?? b.innerText;
      if (r.left < -1 || r.right > large + 1 || (grand && (r.top < -1 || r.bottom > haut + 1))) sorties.push(`${dit} sort`);
      if (r.width < 63.5 || r.height < 63.5) sorties.push(`${dit} : ${r.width.toFixed(0)} × ${r.height.toFixed(0)}`);
    }
    // Ce qui se touche ne se recouvre pas.
    const boites = visibles('main button').map((b) => ({ dit: b.getAttribute('aria-label') ?? b.innerText, r: b.getBoundingClientRect() }));
    boites.forEach((a, i) => { for (const b of boites.slice(i + 1)) {
      const l = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (l > 6 && h > 6) sorties.push(`${a.dit} sur ${b.dit}`);
    } });
    if (grand && document.documentElement.scrollHeight > haut + 1) sorties.push('la page défile');
    return sorties;
  }, grand);
  expect(ecarts, nom).toEqual([]);
}
async function entrer(page: Page, lieu: 'cabane' | 'montgolfiere'): Promise<void> {
  await page.locator(`[data-destination="${lieu}"] button`).click();
  await expect(page.locator('.mots-porte').first()).toBeVisible();
}

test('une petite grille : une erreur, l’aide, une pause, puis la fin et ses étoiles', async ({ page }) => {
  await preparer(page);
  await toutFini(page);
  await entrer(page, 'cabane');
  await page.locator('[data-taille="petite"]').click();
  const grille = GRILLES[0]!, premier = await actif(page, grille);
  // Les lettres à l'envers : la mauvaise lettre repart, le mot reste à écrire.
  await toucher(page, [...premier.mot].reverse());
  await expect(page.locator('[data-refus="oui"]')).toBeVisible();
  await expect(page.locator('[data-refus="non"]')).toBeVisible();
  expect(await ecrits(page)).toBe('0');
  // Une lettre posée se reprend en la touchant.
  while (await page.locator('.grille-lettre[data-posee="oui"]').count() > 0) await page.locator('.grille-case[data-etat="active"]:not(:empty)').first().click();
  // L'aide montre la première lettre, puis la pose.
  await page.locator('[data-action="aide"]').click();
  await expect(page.locator('.grille-lettre.aide-cible')).toHaveText([...premier.mot][0]!);
  await page.locator('[data-action="aide"]').click();
  const mot = await ecrireUnMot(page, grille);
  // On sort, on revient : le mot écrit est toujours là.
  await page.locator('[data-vers="cabane"]').click();
  await expect(page.locator('[data-taille="petite"]')).toContainText('Continue');
  await page.locator('[data-vers="carte"]').click();
  await entrer(page, 'cabane');
  await page.locator('[data-taille="petite"]').click();
  expect(await ecrits(page)).toBe('1');
  await expect(page.locator(`.grille-dessin[data-dessin="${String(grille.mots.findIndex((m) => m.mot === mot))}"]`)).toHaveAttribute('data-ecrit', 'oui');
  await finirLaGrille(page, grille);
  // Une erreur et une aide : une étoile, et tous les mots se relisent.
  await expect(page.locator('[data-etoiles-gagnees="1"]')).toBeVisible();
  await expect(page.locator('.grille-relire li')).toHaveCount(4);
  await page.locator('[data-action="encore"]').click();
  await expect(page.locator('[data-vue-mots="grille"][data-mots-ecrits="0"]')).toBeVisible();
  await page.locator('[data-vers="cabane"]').click();
  await expect(page.locator('[data-taille="petite"]')).toHaveAttribute('data-grille', 'petite-02');
});

test('une leçon d’anglais : découvrir, retrouver, écrire', async ({ page }) => {
  const lecon = LECONS[0]!;
  await preparer(page);
  await toutFini(page);
  await entrer(page, 'montgolfiere');
  await page.locator(`[data-lecon="${lecon.code}"]`).click();
  await page.locator('[data-panneau="mots-anglais"] [data-compris]').click();
  await expect(page.locator('[data-action="suite"]')).toBeDisabled();
  for (const mot of lecon.mots) {
    await page.locator(`.anglais-carte[data-mot="${mot}"]`).click();
    await expect(page.locator(`.anglais-carte[data-mot="${mot}"] b`)).toHaveText(mot);
  }
  await page.locator('[data-action="suite"]').click();
  for (let i = 0; i < lecon.mots.length; i += 1) {
    const demande = await page.locator('[data-mot-demande]').getAttribute('data-mot-demande');
    if (i === 0) {
      await page.locator(`.anglais-carte:not([data-mot="${demande!}"])`).first().click();
      await expect(page.locator('.anglais-carte[data-refusee="oui"]')).toBeVisible();
    }
    await page.locator(`.anglais-carte[data-mot="${demande!}"]`).click();
    await expect(page.locator(`[data-mot-demande="${demande!}"]`)).toHaveCount(0);
  }
  // Le modèle se cache dès la première lettre, et se revoit autant qu'on veut.
  const grille = page.locator('[data-vue-mots="grille"]');
  await expect(grille).toBeVisible();
  const pose = await actif(page, lecon.grille);
  await expect(page.locator('.grille-modele b')).toHaveText(pose.mot);
  await toucher(page, [[...pose.mot][0]!]);
  await expect(page.locator('.grille-modele b')).toHaveCount(0);
  await page.locator('[data-revoir]').click();
  await expect(page.locator('.grille-modele b')).toHaveText(pose.mot);
  await finirLaGrille(page, lecon.grille);
  await expect(page.locator('[data-etoiles-gagnees="2"]')).toBeVisible();
  await page.locator('[data-action="lecons"]').click();
  await expect(page.locator(`[data-lecon="${lecon.code}"] [data-etoiles="2"]`)).toBeVisible();
});

for (const [nom, largeur, hauteur] of FORMATS) test(`tout tient à l’écran : ${nom}`, async ({ page }) => {
  const grand = largeur > 700, ecran = async (quoi: string): Promise<void> => { await vue(page, `${nom}-${quoi}`); await toutTient(page, `${nom} ${quoi}`, grand); };
  // La plus haute et la plus large des grandes grilles : les cases y sont les plus petites.
  const large = [...GRILLES].sort((a, b) => b.lignes * b.colonnes - a.lignes * a.colonnes || b.mots.length - a.mots.length)[0]!;
  await page.setViewportSize({ width: largeur, height: hauteur });
  await preparer(page);
  await page.route('**/api/grilles-mots?*', async (route) => {
    await route.fulfill({ json: { finies: [], enCours: { [large.code]: { trouves: [], erreurs: 0, aideUtilisee: false } } } });
  });
  await toutFini(page);
  await entrer(page, 'cabane');
  await ecran('cabane');
  await page.locator('[data-taille="petite"]').click();
  await ecran('petite');
  await page.locator('[data-vers="cabane"]').click();
  await page.locator(`[data-taille="${large.taille}"]`).click();
  await expect(page.locator('.grille-dessin')).toHaveCount(large.mots.length);
  await ecran('large');
  if (!grand) {
    const avant = await actif(page, large);
    await page.locator('[data-pas="1"]').click();
    expect((await actif(page, large)).mot).not.toBe(avant.mot);
    await page.locator('[data-pas="-1"]').click();
    expect((await actif(page, large)).mot).toBe(avant.mot);
    await page.locator('.grille-lettre').first().click();
    await page.locator('[data-effacer]').click();
    await expect(page.locator('.grille-lettre[data-posee="oui"]')).toHaveCount(0);
  }
  await finirLaGrille(page, large);
  await ecran('fin');
  await page.locator('[data-action="cabane"]').click();
  await page.locator('[data-vers="carte"]').click();
  await vue(page, `${nom}-carte`);
  await entrer(page, 'montgolfiere');
  await ecran('lecons');
  await page.locator('[data-lecon="manger"]').click();
  const compris = page.locator('[data-compris]');
  if (await compris.count() > 0) { await vue(page, `${nom}-quoi`); await compris.click(); }
  await ecran('decouvrir');
  for (const carte of await page.locator('.anglais-carte').all()) await carte.click();
  await page.locator('[data-action="suite"]').click();
  await ecran('retrouver');
});

test('le parent essaie les deux sans rien noter chez l’enfant', async ({ page }) => {
  const ecritures: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/grilles-mots')) ecritures.push(r.url()); });
  await preparer(page);
  await ouvrirLaZoneParent(page);
  await page.locator('[data-onglet-parent="essayer"]').click();
  await page.locator('[data-essayer="cabane"]').click();
  await page.locator('[data-taille="petite"]').click();
  await finirLaGrille(page, GRILLES[0]!);
  await page.locator('[data-action="cabane"]').click();
  await page.locator('[data-vers="carte"]').click();
  await page.locator('[data-onglet-parent="essayer"]').click();
  await page.locator('[data-essayer="montgolfiere"]').click();
  await expect(page.locator('[data-lecon]')).toHaveCount(9);
  expect(ecritures).toEqual([]);
});

test('la première carte est simple, puis chaque lieu arrive avec sa petite fenêtre', async ({ page }) => {
  let exercices = 0, lieux = 0;
  await preparer(page);
  await page.route(/\/monde(?:\?.*)?$/u, async (route) => {
    if (route.request().method() !== 'GET') { await route.continue(); return; }
    const reponse = await route.fetch(), monde = await reponse.json() as EtatMonde;
    const regions = [...monde.carte.regions].sort((a, b) => a.ordre - b.ordre).map((r, i) => ({ ...r, ouverte: i <= lieux, eclatObtenuLe: i < lieux ? '2026-01-01T08:00:00.000Z' : null,
      pourcentageColorie: i < lieux ? 1 : i === lieux ? exercices / r.noeuds.length : 0 }));
    await route.fulfill({ response: reponse, json: { ...monde, carte: { ...monde.carte, regions } } });
  });
  const carte = async (): Promise<void> => {
    await page.reload();
    // Selon ce qui est joué, l'enfant se réveille sur la carte ou au campement.
    await expect(page.locator('[data-ecran="campement"], [data-ecran="carte"]')).toBeVisible();
    if (await page.locator('[data-ecran="campement"]').count() > 0) await page.locator('[data-ecran="campement"] [data-vers="carte"]').click();
    await expect(page.locator('.carte-lieu button').first()).toBeVisible();
  };
  const presents = async (codes: readonly string[]): Promise<void> => {
    for (const code of ['cabane', 'livre', 'montgolfiere']) await expect(page.locator(`[data-destination="${code}"]`)).toHaveCount(codes.includes(code) ? 1 : 0);
  };
  const fenetre = page.locator('[data-nouveau-lieu]');
  for (exercices of [0, 4]) {
    await carte();
    await presents([]);
    await expect(fenetre).toHaveCount(0);
  }
  exercices = 5;
  await carte();
  await expect(fenetre).toHaveAttribute('data-nouveau-lieu', 'cabane');
  await vue(page, 'nouveau-cabane');
  await presents(['cabane']);
  await fenetre.locator('[data-y-aller]').click();
  await expect(page.locator('[data-ecran="mots-croises"]')).toBeVisible();
  // Une fois présentée, la cabane reste sur la carte sans refaire de fenêtre.
  await page.locator('[data-vers="carte"]').click();
  await presents(['cabane']);
  await carte();
  await presents(['cabane']);
  await expect(fenetre).toHaveCount(0);
  exercices = 0; lieux = 1;
  await carte();
  await expect(fenetre).toHaveAttribute('data-nouveau-lieu', 'livre');
  await fenetre.locator('[data-fermer-panneau]').click();
  await presents(['cabane', 'livre']);
  await expect(fenetre).toHaveCount(0);
  lieux = 2;
  await carte();
  await expect(fenetre).toHaveAttribute('data-nouveau-lieu', 'montgolfiere');
  await fenetre.locator('[data-fermer-panneau]').click();
  await presents(['cabane', 'livre', 'montgolfiere']);
});
