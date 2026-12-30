/**
 * LE CHAUDRON MÈNE QUELQUE PART — R25, et le garde de toute une classe de défauts.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * « Le chaudron dans le campement devrait fonctionner directement, je ne sais pas ce qu'il attend,
 * ce qu'il mijote. »
 *
 * Il n'attendait rien : `surOuvrirChaudron` était déclaré sur `EcranCampement`, relayé jusqu'au
 * bouton de `Chaudron.tsx`, et **jamais fourni** par `HoteCampement`. Le composant retombait alors
 * sur son message d'attente — « Le chaudron mijote encore » — que le père a lu mot pour mot.
 *
 * ── CE QUE CE FICHIER GARDE, ET POURQUOI IL FALLAIT PLUS QU'UN CLIC ───────────────────────────
 * Recensé par OBJET et non par occurrence (`bac-a-sable/rappels-morts/auditer.mjs`) :
 *
 *     27 rappels optionnels déclarés sur 21 composants
 *      7 ne sont fournis NULLE PART — autant de boutons qui ne font rien
 *
 * Le père en a trouvé deux en jouant, à des semaines d'intervalle. Aucun test ne pouvait les
 * voir : chaque recette injecte elle-même les rappels dont elle a besoin, donc **aucune ne
 * traverse le câblage réel du routeur**. C'est le défaut « champ déclaré, câblé jusqu'à la
 * sortie, jamais affecté », et il est invisible au compilateur comme à la relecture.
 *
 * Ce fichier passe donc par le CHEMIN DE L'ENFANT — profil, campement, tap — sans injecter quoi
 * que ce soit, et exige d'arriver dans l'activité libre du chaudron.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
/* Depuis le 30 déc. 2026, le coloriage est au CHEVALET : le chaudron, dont parle le récit ci-dessous, est devenu
 * la cuisine (demande du parent). Ce que ce garde exige n’a pas changé, seule la porte a bougé. */
import { readFileSync } from "node:fs";

import { expect, test } from "./invariants.js";

import { choisirLeProfil, preparer } from "./qa-outils.js";

/** Ce que le CONTENU déclare, relu ici : le garde ne réinvente pas la destination. */
const CAMPEMENT = JSON.parse(
  readFileSync(new URL("../../contenu/monde/campement.json", import.meta.url), "utf8"),
) as { readonly coloriageLibre?: string };
const NOEUD_CHAUDRON = JSON.parse(
  readFileSync(
    new URL(`../../contenu/noeuds/${String(CAMPEMENT.coloriageLibre)}.json`, import.meta.url),
    "utf8",
  ),
) as { readonly exercice: string };
const EXERCICE_CHAUDRON = JSON.parse(
  readFileSync(
    new URL(`../../contenu/exercices/galeries/paroi-libre-01.json`, import.meta.url),
    "utf8",
  ),
) as { readonly id: string; readonly jeu: { readonly habillage: string } };

test.describe("R25 — le chaudron ouvre le coloriage libre", () => {
  test("LE CONTENU DÉCLARE UNE DESTINATION — sans quoi tout le reste est sans objet", () => {
    // Contrôle positif du fichier : si le contenu perd sa déclaration, le chaudron redevient
    // muet et les cas suivants passeraient en testant un bouton absent.
    expect(
      CAMPEMENT.coloriageLibre,
      "`contenu/monde/campement.json` ne déclare plus `coloriageLibre` : le chaudron n’a " +
        "plus de destination et retombera sur « Le chaudron mijote encore »",
    ).toBeTruthy();
    expect(NOEUD_CHAUDRON.exercice).toBe(EXERCICE_CHAUDRON.id);
    expect(
      EXERCICE_CHAUDRON.jeu.habillage,
      "le chaudron du campement ne doit plus afficher la paroi géométrique des Galeries",
    ).toBe("campement.chaudron");
  });

  test("LE CHAUDRON EST UNE ACTIVITÉ LIBRE — par le chemin de l’enfant", async ({
    page,
  }) => {
    // AUCUNE injection : ni `surOuvrirChaudron`, ni `allerAuNoeud`. C'est précisément le
    // câblage du routeur qui manquait, donc c'est lui qu'il faut traverser.
    await preparer(page);
    await choisirLeProfil(page);
    await page.locator('[data-vers="campement"]').click();
    await expect(page.locator('[data-ecran="campement"]')).toBeVisible();

    const chaudron = page.locator("[data-chevalet] button");
    await expect(chaudron, "le chaudron n’offre aucun bouton").toBeVisible();
    await chaudron.click();

    await expect(page.locator('[data-ecran="chevalet"][data-activite="libre"]')).toBeVisible();
  });

  test("et c’est bien un coloriage SANS consigne — la sortie de secours, pas un exercice de plus", async ({
    page,
  }) => {
    // « La sortie de secours est toujours à un tap : le chaudron de coloriage libre, sans
    // culpabilité » (v2 § 5.4). Un chaudron qui ouvrirait un exercice à valider ne serait pas
    // une sortie de secours, ce serait un piège de plus.
    await preparer(page);
    await choisirLeProfil(page);
    await page.locator('[data-vers="campement"]').click();
    await page.locator("[data-chevalet] button").click();
    await page.locator('[data-dessin="clairiere"]').click();
    await expect(page.locator('[data-ecran="chevalet"] [data-moteur="libre"]')).toHaveAttribute("data-pret", "oui");
  });

  test("T91 — au doigt et à la souris, tout se colorie, rien ne dépasse, et le dessin est gardé", async ({ page }) => {
    await preparer(page);
    await choisirLeProfil(page);
    await page.locator('[data-vers="campement"]').click();
    await page.locator("[data-chevalet] button").click();
    await page.locator('[data-dessin="clairiere"]').click();
    await expect(page.locator(".chevalet-atelier")).toHaveAttribute("data-pret", "oui");

    const toile = page.locator('canvas[data-plateau="regions"]');
    const boite = (await toile.boundingBox())!;
    const point = (x: number, y: number): [number, number] => [boite.x + boite.width * x, boite.y + boite.height * y];
    const teinte = async (x: number, y: number): Promise<string> => toile.evaluate((element, [px, py]) => {
      const canvas = element as HTMLCanvasElement;
      const lu = canvas.getContext("2d")!.getImageData(Math.round(px! * canvas.width), Math.round(py! * canvas.height), 1, 1);
      return [...lu.data].slice(0, 3).join();
    }, [x, y]);
    const [CIEL, HERBE] = [[0.2, 0.05], [0.8, 0.94]] as const;
    const [BLANC, BLEU, VERT, ROSE] = ["255,255,255", "47,168,224", "47,179,68", "255,93,143"];

    // Un toucher remplit sa case, et le ciel n'est pas l'herbe.
    await page.getByRole("button", { name: "bleu", exact: true }).click();
    await page.mouse.click(...point(...CIEL));
    expect(await teinte(...CIEL)).toBe(BLEU);
    expect(await teinte(...HERBE)).toBe(BLANC);
    await page.getByRole("button", { name: "vert", exact: true }).click();
    await page.mouse.click(...point(...HERBE));
    expect(await teinte(...HERBE)).toBe(VERT);

    // Le pinceau part de l'herbe et monte jusqu'au ciel : le ciel reste bleu.
    await page.getByRole("button", { name: "Gros pinceau" }).click();
    await page.getByRole("button", { name: "rose", exact: true }).click();
    await page.mouse.move(...point(...HERBE));
    await page.mouse.down();
    await page.mouse.move(...point(...CIEL), { steps: 12 });
    await page.mouse.up();
    expect(await teinte(...HERBE)).toBe(ROSE);
    expect(await teinte(...CIEL)).toBe(BLEU);

    // On peut toujours revenir en arrière, et effacer.
    await page.getByRole("button", { name: "Annuler" }).click();
    expect(await teinte(...HERBE)).toBe(VERT);
    await page.getByRole("button", { name: "Gomme" }).click();
    await page.mouse.click(...point(...HERBE));
    expect(await teinte(...HERBE)).toBe(BLANC);

    // La loupe : le toucher grossit sans peindre, le suivant peint en grand, et « Tout voir » rend le dessin entier.
    const avant = (await toile.boundingBox())!.width;
    await page.getByRole("button", { name: "Loupe" }).click();
    await page.mouse.click(...point(...HERBE));
    await expect.poll(async () => (await toile.boundingBox())!.width / avant).toBeCloseTo(2.5, 1);
    expect(await teinte(...HERBE)).toBe(BLANC);
    await page.getByRole("button", { name: "Remplir" }).click();
    await page.getByRole("button", { name: "vert", exact: true }).click();
    await page.mouse.click(...point(...HERBE));
    expect(await teinte(...HERBE)).toBe(VERT);
    await page.getByRole("button", { name: "Tout voir" }).click();
    await expect.poll(async () => (await toile.boundingBox())!.width / avant).toBeCloseTo(1, 1);

    // Fini : le dessin est encadré, puis il attend sur le mur.
    await page.getByRole("button", { name: "J’ai fini" }).click();
    await expect(page.locator(".chevalet-cadre img")).toHaveAttribute("src", /^data:image/u);
    await page.getByRole("button", { name: "Un autre dessin" }).click();
    await expect(page.locator('[data-dessin="clairiere"]')).toHaveAttribute("data-peint", "oui");
    await page.locator('[data-vers="campement"]').click();
    await page.locator("[data-chevalet] button").click();
    await expect(page.locator('[data-dessin="clairiere"]')).toHaveAttribute("data-peint", "oui");
    await page.locator('[data-dessin="clairiere"]').click();
    await expect(page.locator(".chevalet-atelier")).toHaveAttribute("data-pret", "oui");
    expect(await teinte(...CIEL)).toBe(BLEU);
  });

  test("AUCUN écran d’échec sur ce chemin (R14)", async ({ page }) => {
    await preparer(page);
    await choisirLeProfil(page);
    await page.locator('[data-vers="campement"]').click();
    await page.locator("[data-chevalet] button").click();
    await expect(page.locator('[data-ecran="chevalet"]')).toBeVisible();

    const texte = ((await page.locator("body").textContent()) ?? "").toLowerCase();
    for (const interdit of ["erreur", "raté", "échec", "perdu", "mijote encore"]) {
      expect(texte, `« ${interdit} » n’a rien à faire sur la sortie de secours`).not.toContain(
        interdit,
      );
    }
  });
});
