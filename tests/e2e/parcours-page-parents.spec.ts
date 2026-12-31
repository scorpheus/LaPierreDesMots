/** T108 : la page des parents, sur le vrai serveur : la semaine, un exercice pour de vrai, les essais sans trace. */
import { creerHorloge } from '../../partage/src/horloge.js';
import { expect, test } from './invariants.js';
import type { Page } from '@playwright/test';
import { attendreQueLaPorteAitDecide, ouvrirLaZoneParent, preparer } from './qa-outils.js';

const FORMATS = [['tablette couchée', 1200, 752], ['tablette debout', 752, 1200], ['téléphone', 390, 844]] as const;
const ONGLETS = ['semaine', 'francais', 'maths', 'essayer', 'reglages'] as const;

async function ouvrir(page: Page): Promise<void> {
  await ouvrirLaZoneParent(page);
  await expect(page.locator('[data-phrase-semaine="oui"]')).toBeVisible();
}
const onglet = async (page: Page, code: (typeof ONGLETS)[number]): Promise<void> => {
  await page.locator(`[data-onglet-parent="${code}"]`).click();
  await expect(page.locator(`#panneau-${code} h2`).first()).toBeVisible();
};

async function poserUnePartie(page: Page, prenom: string): Promise<void> {
  // L'horloge des parcours est figée loin dans le passé : la partie se pose à la date du serveur.
  const maintenant = creerHorloge().maintenant();
  const etapes = ['c1', 'c2', 'c3', 'c4'].map((identifiant) => ({ identifiant, nbErreurs: 0, aideUtilisee: 'aucune', nbEcoutes: 0, dureeMs: 30_000,
    modeReponse: 'colorie', latenceMs: 3000, nbElements: null, confusion: null }));
  const joueurs = await (await page.request.get('/api/profils')).json() as readonly { readonly id: string; readonly prenom: string }[];
  const envoi = await page.request.post('/api/tentatives', { data: { cleIdempotence: `page-parents-${prenom}`, profil: joueurs.find((j) => j.prenom === prenom)?.id, noeud: 'clairiere-01',
    exercice: 'clairiere-ecole-01', moteur: 'colorie', habillage: 'clairiere.ecole', graine: 1, demarreLe: maintenant, termineLe: maintenant,
    resume: { reussi: true, nbErreurs: 0, aideUtilisee: 'aucune', dureeMs: 120_000, etapes } } });
  expect(envoi.status(), await envoi.text()).toBe(201);
}

test('la partie jouée se lit dans la semaine et le français, et tient sur trois formats', async ({ page }) => {
  await preparer(page, 'Suivi');
  await poserUnePartie(page, 'Suivi');
  await preparer(page, 'Suivi');
  await ouvrir(page);
  await expect(page.locator('[data-phrase-semaine="oui"]')).toHaveText('Ces 7 derniers jours, Suivi a joué 2 min, sur 1 jour.');
  await expect(page.locator('[data-lieu-parent="clairiere"]')).toHaveAttribute('data-commence', 'oui');
  for (const [nom, width, height] of FORMATS) {
    await page.setViewportSize({ width, height });
    for (const code of ONGLETS) {
      await onglet(page, code);
      await page.evaluate(async () => { await Promise.all([...document.images].filter((i) => i.loading !== 'lazy').map((i) => i.decode().catch(() => undefined))); });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${nom}, ${code}`).toBeLessThanOrEqual(0);
      if (process.env['PIERRE_VUES'] !== undefined) await page.screenshot({ path: `${process.env['PIERRE_VUES']}/${String(width)}-${code}.png`, fullPage: true });
    }
  }
  // Un exercice lancé depuis un son se joue pour de vrai, et la page se referme derrière l'enfant.
  await onglet(page, 'francais');
  await page.locator('[data-son] [data-jouer-noeud]').first().click();
  await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-journalise', 'oui');
  await page.goBack();
  await expect(page.locator('[data-parent="code"]')).toBeVisible();
});

test('jardin, cuisine et maths s’essaient tout ouverts, sans rien changer à la partie', async ({ page }) => {
  await preparer(page, 'Essai');
  await ouvrir(page);
  const ecritures: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') ecritures.push(`${r.method()} ${r.url()}`); });

  await onglet(page, 'essayer');
  await page.locator('[data-essayer="jardin"]').click();
  // Six plantes mûres dès l'entrée : un toucher récolte.
  await expect(page.locator('[data-parcelle][data-stade="3"]')).toHaveCount(6);
  await page.locator('[data-parcelle="0"]').click();
  await expect(page.locator('[data-parcelle="0"]')).toHaveAttribute('data-terre', 'bechee');
  await page.locator('[data-ecran="jardin"]').getByRole('button', { name: 'Le campement' }).click();

  await onglet(page, 'essayer');
  await page.locator('[data-essayer="cuisine"]').click();
  await expect(page.locator('[data-ecran="cuisine"][data-vue="pot"]')).toBeVisible();
  await page.locator('[data-ecran="cuisine"]').getByRole('button', { name: 'Le campement' }).click();

  await onglet(page, 'essayer');
  await page.locator('[data-essayer="maths"]').click();
  await expect(page.locator('[data-ecran="mathematiques"][data-vue-maths="vallee"]')).toBeVisible();
  await page.getByRole('button', { name: 'Revenir à la carte' }).click();
  await expect(page.locator('[data-parent="dashboard"]')).toBeVisible();
  expect(ecritures).toEqual([]);
});

test('changer d’enfant garde la page des parents ouverte, même quand un enfant jouait', async ({ page }) => {
  await preparer(page, 'Premier');
  await preparer(page, 'Second');
  await poserUnePartie(page, 'Second');
  // « Second » joue un exercice lancé de la page des parents, puis la tablette revient en arrière : c'est lui que la page suit.
  await ouvrir(page);
  await page.locator('[data-changer-enfant="oui"]').click();
  await page.locator('[data-suivre-profil]').filter({ hasText: 'Second' }).click();
  await onglet(page, 'francais');
  await page.locator('[data-son] [data-jouer-noeud]').first().click();
  await expect(page.locator('[data-ecran="noeud"]')).toBeVisible();
  await page.goBack();
  await attendreQueLaPorteAitDecide(page);
  for (const chiffre of '4271') await page.locator(`[data-touche="${chiffre}"]`).click();
  await page.locator('[data-valider="code-parent"]').click();
  await expect(page.locator('.pp-titre h1')).toHaveText('Second');
  await page.locator('[data-changer-enfant="oui"]').click();
  await page.locator('[data-suivre-profil]').filter({ hasText: 'Premier' }).click();
  await expect(page.locator('.pp-titre h1')).toHaveText('Premier');
  await expect(page.locator('[data-phrase-semaine="oui"]')).toHaveText('Premier n’a pas joué ces 7 derniers jours.');
});
