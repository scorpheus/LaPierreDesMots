/**
 * Garde responsive court : toutes les recettes, quatre cadres CSS, quatre cas Playwright.
 *
 * La recette R20 historique reste volontairement stricte sur la tablette paysage de référence.
 * Ici, le téléphone a le droit de défiler verticalement : ce qui est interdit est de perdre une
 * commande, de la rogner dans un ancêtre non défilable ou de faire déborder la page sur le côté.
 */
import { expect, test } from '../harnais-serveur.js';
import { attendreGeometrieStable } from './aides-composition.js';

import {
  appliquerReglagesLectureReels,
  entrerDansLeNoeud,
  moteursDeclares,
  noeudsLivres,
  preparer,
  recettesDEcrans,
} from '../e2e/qa-outils.js';

import type { Page } from '@playwright/test';

const FORMATS = [
  { nom: 'tablette portrait', largeur: 720, hauteur: 1017 },
  { nom: 'tablette paysage avec navigateur', largeur: 1017, hauteur: 640 },
  { nom: 'téléphone portrait', largeur: 360, hauteur: 640 },
  { nom: 'téléphone paysage', largeur: 640, hauteur: 360 },
] as const;

/* Une matrice courte autour des dimensions usuelles ET des seuils CSS. Les deux valeurs 899/901
   empêchent notamment qu'un correctif ne fonctionne qu'exactement sur les quatre captures de la
   campagne générale. Ces formats ne rejouent que les trois écrans de coque. */
const FORMATS_COQUE = [
  { nom: 'petit téléphone portrait', largeur: 320, hauteur: 568 },
  { nom: 'téléphone portrait étroit', largeur: 360, hauteur: 640 },
  { nom: 'téléphone portrait courant', largeur: 390, hauteur: 844 },
  { nom: 'téléphone portrait large', largeur: 412, hauteur: 915 },
  { nom: 'petit téléphone paysage', largeur: 568, hauteur: 320 },
  { nom: 'téléphone paysage étroit', largeur: 640, hauteur: 360 },
  { nom: 'téléphone paysage courant', largeur: 844, hauteur: 390 },
  { nom: 'téléphone paysage large', largeur: 915, hauteur: 412 },
  { nom: 'juste sous le seuil compact', largeur: 899, hauteur: 700 },
  { nom: 'juste au-dessus du seuil compact', largeur: 901, hauteur: 700 },
  { nom: 'fenêtre PC réduite', largeur: 800, hauteur: 600 },
  { nom: 'bureau plein écran', largeur: 1920, hauteur: 1080 },
] as const;

interface DefautResponsive {
  readonly ecran: string;
  readonly raison: string;
}

test('chemin étroit — le repli reste stable après rotation et redimensionnement', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await preparer(page, 'CheminEtroit');
  await entrerDansLeNoeud(page, 'foret-muette-05', 'CheminEtroit');
  for (const format of [{ width: 360, height: 640 }, { width: 640, height: 360 },
    { width: 1920, height: 1080 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(format);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode()));
    });
    // Une alternance grille/plateau peut se cacher derrière une capture isolée. On garde
    // les cadres consécutifs, sans temporisation, pour rendre cette boucle observable.
    const cadres = await page.locator('[data-moteur="chemin"]').evaluate(async (moteur) => {
      const resultat = [];
      for (let image = 0; image < 30; image += 1) {
        await new Promise<void>((resoudre) => requestAnimationFrame(() => resoudre()));
        const boite = moteur.getBoundingClientRect();
        resultat.push({ largeur: boite.width, hauteur: boite.height,
          // T88 : le dessin garde ses proportions ; il ne doit pas hésiter entre deux tailles.
          dessin: moteur.querySelector('.chemin__dessin')!.getBoundingClientRect().height,
          page: document.documentElement.scrollWidth, viewport: innerWidth,
          client: document.documentElement.clientWidth });
      }
      return resultat;
    });
    expect(new Set(cadres.slice(-10).map((cadre) => JSON.stringify(cadre))).size,
      JSON.stringify({ format, cadres })).toBe(1);
    expect(cadres.at(-1)!.page, 'aucune expansion du viewport mobile par débordement').toBeLessThanOrEqual(format.width);
    await attendreGeometrieStable(page);
  }
});

/**
 * Un parcours qui ouvre 89 recettes prouve leur atteignabilité, pas leur composition. Chaque
 * moteur déclare donc ici ses pièces indispensables. L'inventaire est comparé à `CodeMoteur` :
 * ajouter un quinzième moteur sans lui donner de sonde fait échouer la QA au lieu de produire un
 * nouveau faux vert.
 */
const SONDES_PAR_MOTEUR: Readonly<Record<string, readonly string[]>> = {
  assemble: ['[data-plateau="blocs"]', '[data-plateau="mot"]'],
  // T10 : le repère d'étape (attrape, eclair, place…) vit dans la barre de consigne de l'écran,
  // hors de la racine du moteur ; il n'est plus une pièce du plateau.
  attrape: ['[data-plateau="cibles"]', '[data-plateau="controles"]'],
  // T94 : la règle est dans la plaque de l'en-tête (gardée par parcours-repere-etape.spec.ts).
  chemin: ['[data-plateau="cases"]'],
  chrono: ['[data-plateau="vignettes"]', '[data-plateau="histoire"]', '[data-fente]'],
  // T94 : la phrase du coloriage est dans la plaque de l'en-tête (gardée par `parcours-repere-etape`).
  colorie: ['svg.pierre-scene', '.pierre-palette'],
  // T88 : chaque lieu a sa source de lumière (luciole, lampe de Roc ou nuage).
  eclair: ['.eclair-nuit', '[data-plateau="options"]', '.eclair-luciole, .eclair-roc, .eclair-nuage'],
  grave: ['[data-mot-central="oui"]', '[data-plateau="clavier"]'],
  histoire: ['[data-plateau="recit"]', '[data-plateau="etape-histoire"]', '[data-plateau="options"]'],
  libre: ['[data-plateau="nuancier"]', '[data-plateau="regions"]'],
  paires: ['[data-plateau="cartes"]'],
  phrase: ['[data-plateau="modele"]', '[data-plateau="etiquettes"]', '[data-plateau="phrase"]'],
  place: ['[data-scene="place"]', '[data-zone-cible]', '[data-reserve="place"]'],
  trace: ['[data-plateau="cible-trace"]', '[data-scene="trace"]'],
  tri: ['[data-plateau="elements"]', '[data-plateau="receptacles"]'],
};

/**
 * Décision du parent du 30 oct. (contrat du socle § 12, point 3) : une phrase de récit n'a pas de
 * largeur minimale en pixels ; on juge le RÉSULTAT. Aucun mot coupé en fin de ligne (la coupure
 * au trait d'union d'un mot composé reste permise, c'est la typographie française), aucun mot
 * qui dépasse sa carte, et des lignes d'au moins 15 caractères — la dernière ligne exceptée,
 * qui finit la phrase où elle peut.
 */
async function defautsDesLignesDeRecit(page: Page, ecran: string): Promise<DefautResponsive[]> {
  return page.locator('[data-moteur="chrono"] [data-vignette]').evaluateAll((cartes, nomEcran) => {
    const defauts: DefautResponsive[] = [];
    for (const carte of cartes) {
      const cadre = carte.getBoundingClientRect();
      if (cadre.width === 0 || cadre.height === 0 || getComputedStyle(carte).display === 'none') continue;
      // La lecture colorée pose une syllabe par élément : le texte réel de la carte se reconstitue
      // donc en mettant bout à bout ses nœuds texte, et un mot se mesure par une plage qui peut
      // enjamber plusieurs nœuds. Un texte réservé au lecteur d'écran (sans surface) est écarté ;
      // un blanc, jamais : en fin de ligne il n'a pas de surface, mais il sépare deux mots.
      const morceaux: Array<{ noeud: Text; debut: number }> = [];
      let complet = '';
      const arbre = document.createTreeWalker(carte, NodeFilter.SHOW_TEXT);
      for (let noeud = arbre.nextNode() as Text | null; noeud !== null; noeud = arbre.nextNode() as Text | null) {
        const valeur = noeud.nodeValue ?? '';
        if (valeur.trim() !== '') {
          const plage = document.createRange();
          plage.selectNodeContents(noeud);
          if (![...plage.getClientRects()].some((r) => r.width > 1 && r.height > 1)) continue;
        }
        morceaux.push({ noeud, debut: complet.length });
        complet += valeur;
      }
      const position = (decalage: number, fin: boolean): [Text, number] => {
        const morceau = [...morceaux].reverse().find((m) => (fin ? m.debut < decalage : m.debut <= decalage))!;
        return [morceau.noeud, decalage - morceau.debut];
      };
      const libelle = complet.trim();
      const mots: Array<{ debut: number; fin: number; haut: number }> = [];
      for (const trouve of complet.matchAll(/[^\s-]+-?/gu)) {
        const plage = document.createRange();
        plage.setStart(...position(trouve.index, false));
        plage.setEnd(...position(trouve.index + trouve[0].length, true));
        const rectangles = [...plage.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
        if (rectangles.length === 0) continue;
        const hauteur = Math.min(...rectangles.map((r) => r.height));
        const hauts = rectangles.map((r) => r.top);
        if (Math.max(...hauts) - Math.min(...hauts) > hauteur / 2) {
          defauts.push({ ecran: nomEcran, raison: `mot coupé en fin de ligne : « ${trouve[0]} » dans « ${libelle} »` });
        }
        const gauche = Math.min(...rectangles.map((r) => r.left));
        const droite = Math.max(...rectangles.map((r) => r.right));
        if (gauche < cadre.left - 1 || droite > cadre.right + 1) {
          defauts.push({ ecran: nomEcran, raison: `mot qui dépasse sa carte : « ${trouve[0]} » dans « ${libelle} »` });
        }
        mots.push({ debut: trouve.index, fin: trouve.index + trouve[0].length, haut: Math.min(...hauts) });
      }
      const lignes: Array<{ haut: number; debut: number; fin: number }> = [];
      for (const mot of mots) {
        const ligne = lignes.find((l) => Math.abs(l.haut - mot.haut) <= 4);
        if (ligne === undefined) lignes.push({ ...mot });
        else ligne.fin = mot.fin;
      }
      const ordonnees = lignes.sort((a, b) => a.haut - b.haut).map((l) => complet.slice(l.debut, l.fin));
      for (const ligne of ordonnees.slice(0, -1)) {
        if (ligne.length < 15) {
          defauts.push({ ecran: nomEcran, raison: `ligne de récit trop courte (${String(ligne.length)} caractères) : « ${ligne} » dans « ${libelle} »` });
        }
      }
    }
    return defauts;
  }, ecran);
}

async function defautsDe(page: Page, ecran: string): Promise<DefautResponsive[]> {
  // Un ResizeObserver peut encore changer le repli après deux frames. La sonde commune
  // exige trois cadres identiques et refuse les images cassées, sans masquer leurs erreurs.
  await attendreGeometrieStable(page);
  return [...await defautsDeLaCoque(page, ecran), ...await defautsDesLignesDeRecit(page, ecran)];
}

async function defautsDeLaCoque(page: Page, ecran: string): Promise<DefautResponsive[]> {
  return page.evaluate((nomEcran) => {
    const defauts: DefautResponsive[] = [];
    const racine = document.documentElement;
    if (racine.scrollWidth > racine.clientWidth + 1) {
      defauts.push({
        ecran: nomEcran,
        raison: `page plus large que le viewport (${String(racine.scrollWidth)} > ${String(racine.clientWidth)}) : ` +
          [...document.querySelectorAll<HTMLElement>('[data-ecran] *')]
            .filter((element) => element.getBoundingClientRect().right > racine.clientWidth + 1)
            .slice(0, 5).map((element) => element.outerHTML.slice(0, 220)).join(' · '),
      });
    }

    const ecranCourant = document.querySelector<HTMLElement>('[data-ecran]');
    if (ecranCourant !== null && ecranCourant.scrollWidth > ecranCourant.clientWidth + 1) {
      defauts.push({
        ecran: nomEcran,
        raison: `écran avec sous-scroll horizontal (${String(ecranCourant.scrollWidth)} > ${String(ecranCourant.clientWidth)})`,
      });
    }

    const controles = [...document.querySelectorAll<HTMLElement>('button, [role="button"], a, input')];
    for (const controle of controles) {
      const style = getComputedStyle(controle);
      const masqueSemantiquement =
        controle.hidden ||
        controle.closest('[hidden], [aria-hidden="true"]') !== null ||
        style.display === 'none' ||
        style.visibility === 'hidden';
      if (masqueSemantiquement) continue;

      const nom = (controle.getAttribute('aria-label') ?? controle.textContent ?? controle.tagName)
        .trim()
        .replace(/\s+/gu, ' ')
        .slice(0, 55);
      const boite = controle.getBoundingClientRect();
      const estDansSvg = controle.namespaceURI === 'http://www.w3.org/2000/svg';
      if (boite.width < 1 || boite.height < 1) {
        defauts.push({ ecran: nomEcran, raison: `commande sans surface : « ${nom} »` });
        continue;
      }

      for (let parent = controle.parentElement; parent !== null; parent = parent.parentElement) {
        const styleParent = getComputedStyle(parent);
        const rogneX = styleParent.overflowX === 'hidden' || styleParent.overflowX === 'clip';
        const rogneY = styleParent.overflowY === 'hidden' || styleParent.overflowY === 'clip';
        if (!rogneX && !rogneY) continue;
        const cadre = parent.getBoundingClientRect();
        /* Une grande région SVG peut légitimement continuer hors du viewBox : sa partie visible
           reste une cible. Un bouton HTML, lui, doit être présenté en entier. */
        const rogne = estDansSvg
          ? (rogneX && (boite.right <= cadre.left + 1 || boite.left >= cadre.right - 1)) ||
            (rogneY && (boite.bottom <= cadre.top + 1 || boite.top >= cadre.bottom - 1))
          : (rogneX && (boite.left < cadre.left - 1 || boite.right > cadre.right + 1)) ||
            (rogneY && (boite.top < cadre.top - 1 || boite.bottom > cadre.bottom + 1));
        if (rogne) {
          defauts.push({
            ecran: nomEcran,
            raison: `commande rognée : « ${nom} » par ${parent.tagName.toLowerCase()}${parent.className === '' ? '' : `.${String(parent.className).replace(/\s+/gu, '.')}`} (${String(Math.round(boite.left))},${String(Math.round(boite.top))},${String(Math.round(boite.width))}×${String(Math.round(boite.height))} dans ${String(Math.round(cadre.left))},${String(Math.round(cadre.top))},${String(Math.round(cadre.width))}×${String(Math.round(cadre.height))})`,
          });
          break;
        }
      }
    }

    const sceneColorie = document.querySelector<SVGSVGElement>('[data-moteur="colorie"] > svg.pierre-scene');
    if (sceneColorie !== null && innerHeight <= 520) {
      const boite = sceneColorie.getBoundingClientRect();
      if (boite.height < 160 || boite.width < Math.min(200, innerWidth * 0.35)) {
        defauts.push({
          ecran: nomEcran,
          raison: `dessin de coloriage illisible en paysage court (${String(Math.round(boite.width))}×${String(Math.round(boite.height))} px)`,
        });
      }
    }

    const recompense = document.querySelector<HTMLElement>('[data-ecran="recompense"]');
    if (recompense !== null && (innerWidth <= 700 || innerHeight <= 700)) {
      const actionPrincipale = recompense.querySelector<HTMLElement>('.action-recompense--principale');
      const boite = actionPrincipale?.getBoundingClientRect();
      if (boite === undefined || boite.top < 0 || boite.bottom > innerHeight + 1) {
        defauts.push({
          ecran: nomEcran,
          raison: boite === undefined
            ? 'récompense sans action principale'
            : `action principale de récompense hors du premier écran (y=${String(Math.round(boite.top))}–${String(Math.round(boite.bottom))})`,
        });
      }
    }

    const enteteReglages = document.querySelector<HTMLElement>('[data-ecran="reglages-lecture"] .reglages-entete');
    if (enteteReglages !== null && (innerWidth <= 700 || innerHeight <= 700)) {
      const hauteurMaximale = innerWidth > innerHeight ? 90 : 150;
      if (enteteReglages.getBoundingClientRect().height > hauteurMaximale) {
        defauts.push({
          ecran: nomEcran,
          raison: `en-tête des réglages surdimensionné (${String(Math.round(enteteReglages.getBoundingClientRect().height))} px)`,
        });
      }
    }

    const chrono = document.querySelector<HTMLElement>('[data-moteur="chrono"]');
    if (chrono !== null) {
      const boite = (element: Element): DOMRect => element.getBoundingClientRect();
      const visibles = (selecteur: string): Element[] =>
        [...chrono.querySelectorAll(selecteur)].filter((element) => {
          const cadre = boite(element);
          return cadre.width > 0 && cadre.height > 0 && getComputedStyle(element).display !== 'none';
        });
      const intersection = (a: DOMRect, b: DOMRect): number =>
        Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const cartes = visibles('[data-vignette]');
      const fentes = visibles('[data-fente]');
      const cartouche = document.querySelector('[data-repere-etape="chrono"]');
      const recouvrements = [
        ...cartes.flatMap((carte) =>
          fentes.map((fente) => intersection(boite(carte), boite(fente))),
        ),
        ...(cartouche === null
          ? []
          : cartes.map((carte) => intersection(boite(cartouche), boite(carte)))),
      ].filter((surface) => surface > 1);
      if (recouvrements.length > 0) {
        defauts.push({
          ecran: nomEcran,
          raison: `${String(recouvrements.length)} recouvrement(s) entre repère, cartes et frise du récit`,
        });
      }
      // T88 : la place d'une image EST la case dessinée du décor ; elle se juge dans le dessin, pas en pixels.
      const dessin = chrono.querySelector('.lieu-du-jeu__cadre')?.getBoundingClientRect();
      const horsDuDessin = dessin === undefined ? [] : fentes.map(boite).filter((f) =>
        f.top < dessin.top - 1 || f.bottom > dessin.bottom + 1 || f.left < dessin.left - 1 || f.right > dessin.right + 1);
      if (horsDuDessin.length > 0) {
        defauts.push({ ecran: nomEcran, raison: `${String(horsDuDessin.length)} case(s) du film hors du dessin` });
      }
      const hauteurMaxFente = dessin === undefined ? Math.max(0, ...fentes.map((fente) => boite(fente).height)) : 0;
      if (hauteurMaxFente > 140) {
        defauts.push({
          ecran: nomEcran,
          raison: `frise du récit surdimensionnée (${String(Math.round(hauteurMaxFente))} px de haut)`,
        });
      }
      // La largeur des cartes de récit ne se juge plus en pixels : `defautsDesLignesDeRecit`.
    }

    const tri = document.querySelector<HTMLElement>('[data-moteur="tri"]');
    if (tri !== null && innerWidth <= 900) {
      const mots = [...tri.querySelectorAll<HTMLElement>('[data-element][data-range="non"]')]
        .filter((mot) => {
          const cadre = mot.getBoundingClientRect();
          return cadre.width > 0 && cadre.height > 0;
        });
      const receptacles = [...tri.querySelectorAll<HTMLElement>('[data-receptacle]')];
      const intersection = (a: DOMRect, b: DOMRect): number =>
        Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const motsSuperposes = mots.flatMap((mot, index) =>
        mots.slice(index + 1).map((autre) =>
          intersection(mot.getBoundingClientRect(), autre.getBoundingClientRect()),
        ),
      ).filter((surface) => surface > 1);
      const motsSurReceptacle = mots.flatMap((mot) =>
        receptacles.map((receptacle) =>
          intersection(mot.getBoundingClientRect(), receptacle.getBoundingClientRect()),
        ),
      ).filter((surface) => surface > 1);
      const lignes: number[] = [];
      for (const mot of mots) {
        const y = mot.getBoundingClientRect().top;
        if (!lignes.some((haut) => Math.abs(haut - y) <= 8)) lignes.push(y);
      }
      const populationMaximale = Math.max(
        0,
        ...lignes.map((haut) =>
          mots.filter((mot) => Math.abs(mot.getBoundingClientRect().top - haut) <= 8).length,
        ),
      );
      if (motsSuperposes.length > 0 || motsSurReceptacle.length > 0) {
        defauts.push({
          ecran: nomEcran,
          raison: `${String(motsSuperposes.length)} mot(s) superposé(s), ` +
            `${String(motsSurReceptacle.length)} mot(s) posé(s) sur un panier`,
        });
      }
      if (populationMaximale > 4) {
        defauts.push({
          ecran: nomEcran,
          raison: `${String(populationMaximale)} mots tassés sur la même ligne de tri`,
        });
      }
    }

    // T88 : la nuit couvre toute la scène, et aucun mot ne dort sous un autre, sous le nuage ou hors du dessin.
    const nuit = document.querySelector<HTMLElement>('[data-moteur="eclair"] .eclair-nuit');
    if (nuit !== null) {
      const cadre = nuit.getBoundingClientRect();
      const prises = [...nuit.querySelectorAll<HTMLElement>('[data-option], [data-action="nuage"]')]
        .map((e) => ({ nom: e.getAttribute('data-option') ?? 'nuage', r: e.getBoundingClientRect() }));
      prises.forEach(({ nom, r }, i) => {
        if (r.left < cadre.left - 1 || r.right > cadre.right + 1 || r.top < cadre.top - 1 || r.bottom > cadre.bottom + 1) {
          defauts.push({ ecran: nomEcran, raison: `« ${nom} » sort du dessin de la nuit` });
        }
        for (const autre of prises.slice(i + 1)) {
          if (Math.min(r.right, autre.r.right) - Math.max(r.left, autre.r.left) > 1 &&
            Math.min(r.bottom, autre.r.bottom) - Math.max(r.top, autre.r.top) > 1) {
            defauts.push({ ecran: nomEcran, raison: `« ${nom} » et « ${autre.nom} » se recouvrent dans la nuit` });
          }
        }
      });
    }
    return defauts;
  }, ecran);
}

test.describe('responsive — aucune commande ne disparaît', () => {
  /* Les recettes sont découpées en lots : le raccordement des grands décors raster a rendu le cas
     monolithique plus long que son délai, puis le test a accusé l'écran suivant sans même l'avoir
     ouvert. Chaque lot garde un navigateur et une limite propres. La série reste séquentielle pour
     ne pas affamer le serveur ; `RESPONSIVE_LOT=2` permet une itération courte sur un seul tiers. */
  test.describe.configure({ mode: 'serial' });

  const tailleLot = 30;
  const filtreLot = Number.parseInt(process.env.RESPONSIVE_LOT ?? '', 10);
  const lots = Array.from(
    { length: Math.ceil(recettesDEcrans().length / tailleLot) },
    (_, index) => ({
      numero: index + 1,
      recettes: recettesDEcrans().slice(index * tailleLot, (index + 1) * tailleLot),
    }),
  ).filter((lot) => !Number.isFinite(filtreLot) || filtreLot === lot.numero);

  for (const format of FORMATS) {
    lots.forEach((lot) => {
      test(`${format.nom} — écrans du lot ${String(lot.numero)} restent utilisables`, async ({ page }) => {
        test.setTimeout(150_000);
        await page.setViewportSize({ width: format.largeur, height: format.hauteur });
        const defauts: DefautResponsive[] = [];
        for (const recette of lot.recettes) {
          await recette.aller(page);
          await expect(page.locator(`[data-ecran="${recette.attendu}"]`)).toBeVisible();
          defauts.push(...(await defautsDe(page, recette.nom)));
        }
        expect(
          defauts,
          `${format.nom} (${String(format.largeur)}×${String(format.hauteur)} CSS), lot ${String(lot.numero)} : défauts responsive`,
        ).toEqual([]);
      });
    });
  }
});

test.describe('responsive — la coque ne garde pas les proportions tablette sur téléphone', () => {
  const recettesCoque = recettesDEcrans().filter((recette) =>
    ['profils', 'carte', 'campement'].includes(recette.attendu),
  );

  for (const format of FORMATS_COQUE) {
    test(`${format.nom} — navigation compacte et texte proportionné`, async ({ page }) => {
      await page.setViewportSize({ width: format.largeur, height: format.hauteur });
      for (const recette of recettesCoque) {
        await recette.aller(page);
        await expect(page.locator(`[data-ecran="${recette.attendu}"]`)).toBeVisible();
        await defautsDe(page, recette.nom);

        const mesure = await page.evaluate((ecran) => {
          const selecteurEntete =
            ecran === 'profils' ? '.entete-profils' :
            ecran === 'carte' ? '.entete-carte' : '.campement-joueur';
          const entete = document.querySelector<HTMLElement>(selecteurEntete);
          const tailles = [entete, ...(entete?.querySelectorAll<HTMLElement>('button, h1') ?? [])]
            .filter((element) => element !== null)
            .map((element) => Number.parseFloat(getComputedStyle(element).fontSize));
          return {
            hauteurEntete: entete?.getBoundingClientRect().height ?? 0,
            plusGrandePolice: Math.max(0, ...tailles),
            campement: ecran === 'campement' ? (() => {
              const scene = document.querySelector<HTMLElement>('[data-scene="campement"]');
              // T70 : la scène est une fenêtre sur le dessin, qui garde, lui, le rapport du PNG.
              const plan = scene?.querySelector<HTMLElement>('[data-interaction="libre"]')?.getBoundingClientRect();
              const main = document.querySelector<HTMLElement>('[data-ecran="campement"]');
              const boite = scene?.getBoundingClientRect();
              return {
                largeurScene: boite?.width ?? 0,
                basScene: boite?.bottom ?? 0,
                rapportScene: plan === undefined || plan.height === 0 ? 0 : plan.width / plan.height,
                debordementHorizontal:
                  main === null ? Number.POSITIVE_INFINITY : Math.max(0, main.scrollWidth - main.clientWidth),
              };
            })() : null,
            carte: ecran === 'carte' ? (() => {
              const scene = document.querySelector<HTMLElement>('[data-scene-adaptative="carte"]');
              // T70 : la légende est devenue la fiche du lieu choisi, posée sous la carte ou sur son bas.
              const fiche = document.querySelector<HTMLElement>('[data-vue-region]');
              const titreFiche = fiche?.querySelector<HTMLElement>('h2');
              const boiteScene = scene?.getBoundingClientRect();
              const boiteFiche = fiche?.getBoundingClientRect();
              const hauteursDeparts = [...(fiche?.querySelectorAll<HTMLElement>('[data-depart]') ?? [])]
                .map((depart) => depart.getBoundingClientRect().height);
              return {
                partCarte: (boiteScene?.width ?? 0) / innerWidth,
                fichePresente: fiche !== null,
                sousScrollFiche: fiche === null
                  ? 0
                  : Math.max(0, fiche.scrollHeight - fiche.clientHeight),
                corpsTitreFiche: titreFiche == null
                  ? 0
                  : Number.parseFloat(getComputedStyle(titreFiche).fontSize),
                espaceAvantFiche:
                  boiteScene === undefined || boiteFiche === undefined
                    ? 0
                    : Math.max(0, boiteFiche.top - boiteScene.bottom),
                plusGrandDepart: Math.max(0, ...hauteursDeparts),
              };
            })() : null,
          };
        }, recette.attendu);

        const compact = format.largeur <= 900 || format.hauteur <= 520;
        const hauteurMaximale = compact
          ? recette.attendu === 'campement' ? 125 : recette.attendu === 'profils' ? 110 : 82
          : recette.attendu === 'campement' ? 205 : recette.attendu === 'profils' ? 150 : 105;
        expect(
          mesure.hauteurEntete,
          `${recette.nom} : l’en-tête occupe trop de hauteur sur ${format.nom}`,
        ).toBeLessThanOrEqual(hauteurMaximale);
        expect(
          mesure.plusGrandePolice,
          `${recette.nom} : la typographie de navigation reste dimensionnée pour une tablette`,
        ).toBeLessThanOrEqual(compact ? 32 : 68);

        if (mesure.campement !== null) {
          expect(
            mesure.campement.debordementHorizontal,
            `${recette.nom} : le campement ne doit pas devenir un panorama à faire défiler`,
          ).toBe(0);
          expect(
            mesure.campement.largeurScene,
            `${recette.nom} : la scène entière doit tenir dans le viewport`,
          ).toBeLessThanOrEqual(format.largeur);
          expect(
            mesure.campement.rapportScene,
            `${recette.nom} : la scène et ses zones tactiles doivent garder le rapport du dessin`,
          ).toBeCloseTo(format.largeur < format.hauteur ? 1000 / 1600 : 1586 / 992, 2);
          if (format.largeur > format.hauteur && format.hauteur <= 520) {
            expect(
              mesure.campement.basScene,
              `${recette.nom} : le campement entier doit rester visible en paysage court`,
            ).toBeLessThanOrEqual(format.hauteur + 1);
          }
        }

        if (mesure.carte !== null) {
          expect(mesure.carte.fichePresente, `${recette.nom} : la fiche du lieu est mesurée`).toBe(true);
          expect(
            mesure.carte.sousScrollFiche,
            `${recette.nom} : la fiche ne défile pas`,
          ).toBe(0);
          if (format.largeur > format.hauteur) {
            expect(
              mesure.carte.partCarte,
              `${recette.nom} : la carte doit rester le héros en paysage`,
            ).toBeGreaterThanOrEqual(0.5);
          }
          expect(
            mesure.carte.corpsTitreFiche,
            // T70 : ce titre est le nom du lieu, le mot à lire de la fiche (40 px dans la maquette
            // validée), et non plus la question « Où veux-tu aller ? » qui se plaçait entre deux listes.
            `${recette.nom} : le nom du lieu garde la taille de la maquette`,
          ).toBeLessThanOrEqual(compact ? 36 : 48);
          expect(
            mesure.carte.espaceAvantFiche,
            `${recette.nom} : aucun grand vide ne doit séparer la carte de sa fiche`,
          ).toBeLessThanOrEqual(32);
          if (format.largeur > format.hauteur && format.hauteur <= 520) {
            expect(
              mesure.carte.plusGrandDepart,
              `${recette.nom} : un départ ne doit pas devenir un panneau géant en paysage court`,
            ).toBeLessThanOrEqual(80);
          }
        }
      }
    });
  }
});

test.describe('responsive — chacun des moteurs a une sonde de composition sur la tablette réelle', () => {
  const moteurs = moteursDeclares();
  const noeudParMoteur = new Map<string, string>();
  for (const noeud of noeudsLivres()) {
    if (!noeudParMoteur.has(noeud.moteur)) noeudParMoteur.set(noeud.moteur, noeud.id);
  }

  test('l’inventaire des sondes est exactement celui de CodeMoteur', () => {
    expect(Object.keys(SONDES_PAR_MOTEUR).sort()).toEqual([...moteurs].sort());
    expect([...noeudParMoteur.keys()].sort(), 'chaque moteur déclaré doit avoir un nœud jouable').toEqual(
      [...moteurs].sort(),
    );
  });

  for (const moteur of moteurs) {
    test(`${moteur} — ses plateaux structurants restent visibles avec le profil enfant`, async ({ page }) => {
      const noeud = noeudParMoteur.get(moteur);
      const sondes = SONDES_PAR_MOTEUR[moteur];
      if (noeud === undefined || sondes === undefined) {
        throw new Error(`Sonde responsive incomplète pour le moteur « ${moteur} ».`);
      }
      const prenom = `Responsive-${moteur}`;
      await page.setViewportSize({ width: 800, height: 1100 });
      await appliquerReglagesLectureReels(page, prenom);
      await entrerDansLeNoeud(page, noeud, prenom);
      await expect(page.locator(`[data-moteur="${moteur}"]`)).toBeVisible();

      const defauts = await defautsDe(page, `${noeud} (${moteur}, profil enfant)`);
      expect(defauts, 'aucune commande ne doit être coupée, masquée ou rejetée hors écran').toEqual([]);

      const mesures = await page.locator(`[data-moteur="${moteur}"]`).evaluate((racine, selecteurs) => {
        const cadreRacine = racine.getBoundingClientRect();
        return selecteurs.map((selecteur) => {
          const candidats = [...racine.querySelectorAll<HTMLElement>(selecteur)];
          const visibles = candidats.filter((element) => {
            const style = getComputedStyle(element);
            const cadre = element.getBoundingClientRect();
            return !element.hidden && style.display !== 'none' && style.visibility !== 'hidden' &&
              cadre.width > 1 && cadre.height > 1;
          });
          const horsLargeur = visibles.filter((element) => {
            const cadre = element.getBoundingClientRect();
            return cadre.left < cadreRacine.left - 1 || cadre.right > cadreRacine.right + 1;
          }).length;
          return { selecteur, trouves: candidats.length, visibles: visibles.length, horsLargeur };
        });
      }, sondes);

      expect(
        mesures.filter((mesure) => mesure.trouves === 0),
        'chaque pièce déclarée par la sonde doit exister dans le moteur',
      ).toEqual([]);
      expect(
        mesures.filter((mesure) => mesure.visibles === 0),
        'chaque pièce structurante doit avoir au moins une occurrence visible au premier écran',
      ).toEqual([]);
      expect(
        mesures.filter((mesure) => mesure.horsLargeur > 0),
        'aucun plateau structurant ne doit déborder latéralement de son moteur',
      ).toEqual([]);
    });
  }
});

test('photo tablette — le coloriage de la maîtresse garde le dessin comme zone principale', async ({ page }) => {
  const prenom = 'Photo-Maitresse-Colorie';
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, prenom);
  await entrerDansLeNoeud(page, 'clairiere-01', prenom);
  const moteur = page.locator('[data-moteur="colorie"]');
  await expect(moteur).toBeVisible();
  expect(await defautsDe(page, 'clairiere-01, coloriage de la maîtresse')).toEqual([]);

  const mesure = await moteur.evaluate((racine) => {
    const scene = racine.querySelector<SVGSVGElement>('svg.pierre-scene');
    const palette = racine.querySelector<HTMLElement>('.pierre-palette');
    const cible = racine.querySelector<SVGGraphicsElement>('[data-region-svg][data-active="oui"]');
    const boiteRacine = racine.getBoundingClientRect();
    const boiteScene = scene?.getBoundingClientRect();
    const boitePalette = palette?.getBoundingClientRect();
    const boiteCible = cible?.getBoundingClientRect();
    return {
      largeurRacine: boiteRacine.width,
      largeurScene: boiteScene?.width ?? 0,
      hauteurScene: boiteScene?.height ?? 0,
      hauteurPalette: boitePalette?.height ?? Number.POSITIVE_INFINITY,
      paletteSousScene: boiteScene !== undefined && boitePalette !== undefined &&
        boitePalette.top >= boiteScene.bottom - 1,
      cibleVisible: boiteCible !== undefined && boiteCible.width >= 44 && boiteCible.height >= 44 &&
        boiteScene !== undefined && boiteCible.left >= boiteScene.left - 1 && boiteCible.right <= boiteScene.right + 1 &&
        boiteCible.top >= boiteScene.top - 1 && boiteCible.bottom <= boiteScene.bottom + 1,
    };
  });

  if (process.env['PIERRE_CAPTURE_RESPONSIVE'] === '1') {
    await page.screenshot({
      path: 'bac-a-sable/colorie-maitresse-tablette.png',
      fullPage: false,
      scale: 'css',
    });
  }

  expect(mesure.largeurScene, 'le décor de l’école doit occuper la largeur utile').toBeGreaterThanOrEqual(
    mesure.largeurRacine * 0.82,
  );
  expect(mesure.hauteurScene, 'la maîtresse et les zones à peindre doivent rester identifiables').toBeGreaterThanOrEqual(340);
  expect(mesure.hauteurPalette, 'la palette ne doit pas repousser le dessin hors de l’écran').toBeLessThanOrEqual(250);
  expect(mesure.paletteSousScene, 'la palette et le dessin doivent rester disjoints').toBe(true);
  expect(mesure.cibleVisible, 'la cible active doit conserver une vraie surface dans le décor').toBe(true);
});

test('photo tablette — le placement sur l’école garde scène, cible et réserve lisibles', async ({ page }) => {
  const prenom = 'Photo-Maitresse-Place';
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, prenom);
  await entrerDansLeNoeud(page, 'clairiere-04', prenom);
  const moteur = page.locator('[data-moteur="place"]');
  await expect(moteur).toBeVisible();
  expect(await defautsDe(page, 'clairiere-04, placement sur l’école')).toEqual([]);

  const mesure = await moteur.evaluate((racine) => {
    const scene = racine.querySelector<SVGSVGElement>('[data-scene="place"]');
    const etape = document.querySelector<HTMLElement>('[data-repere-etape="place"]');
    const reserve = racine.querySelector<HTMLElement>('[data-reserve="place"]');
    const cible = racine.querySelector<SVGGraphicsElement>('[data-zone-cible]');
    const boiteRacine = racine.getBoundingClientRect();
    const boiteScene = scene?.getBoundingClientRect();
    const boiteEtape = etape?.getBoundingClientRect();
    const boiteReserve = reserve?.getBoundingClientRect();
    const boiteCible = cible?.getBoundingClientRect();
    return {
      largeurRacine: boiteRacine.width,
      largeurScene: boiteScene?.width ?? 0,
      hauteurScene: boiteScene?.height ?? 0,
      hauteurEtape: boiteEtape?.height ?? Number.POSITIVE_INFINITY,
      reserveSousScene: boiteScene !== undefined && boiteReserve !== undefined &&
        boiteReserve.top >= boiteScene.bottom - 1,
      cibleVisible: boiteCible !== undefined && boiteCible.width >= 44 && boiteCible.height >= 44 &&
        boiteScene !== undefined && boiteCible.left >= boiteScene.left - 1 && boiteCible.right <= boiteScene.right + 1 &&
        boiteCible.top >= boiteScene.top - 1 && boiteCible.bottom <= boiteScene.bottom + 1,
    };
  });

  if (process.env['PIERRE_CAPTURE_RESPONSIVE'] === '1') {
    await page.screenshot({
      path: 'bac-a-sable/place-maitresse-tablette.png',
      fullPage: false,
      scale: 'css',
    });
  }

  expect(mesure.largeurScene, 'l’école doit rester le plateau principal').toBeGreaterThanOrEqual(
    mesure.largeurRacine * 0.82,
  );
  expect(mesure.hauteurScene, 'les trois zones de placement doivent rester reconnaissables').toBeGreaterThanOrEqual(340);
  expect(mesure.hauteurEtape, 'le rappel d’étape ne doit pas devenir une bulle géante').toBeLessThanOrEqual(112);
  expect(mesure.reserveSousScene, 'la réserve ne doit pas recouvrir le décor').toBe(true);
  expect(mesure.cibleVisible, 'la première zone de placement doit rester une vraie cible').toBe(true);
});

test('photo tablette — le récit à remettre en ordre garde trois zones lisibles et disjointes', async ({
  page,
}) => {
  /* Reproduction du 4 septembre : Galaxy Tab en portrait, barres du navigateur déjà retirées,
     et réglages de lecture réellement enregistrés pour l'enfant. La matrice générale passait
     parce qu'elle ne croisait que le corps par défaut avec des critères d'atteignabilité. */
  await page.setViewportSize({ width: 720, height: 1017 });
  const prenom = 'Photo-Chrono';
  await appliquerReglagesLectureReels(page, prenom);
  await entrerDansLeNoeud(page, 'galeries-09', prenom);
  await expect(page.locator('[data-moteur="chrono"]')).toBeVisible();
  await attendreGeometrieStable(page);
  expect(
    await defautsDesLignesDeRecit(page, 'galeries-09'),
    'une phrase de récit garde des mots entiers, dans sa carte, en lignes d’au moins 15 caractères',
  ).toEqual([]);

  const mesure = await page.locator('[data-moteur="chrono"]').evaluate((racine) => {
    const boite = (element: Element): DOMRect => element.getBoundingClientRect();
    const visibles = (selecteur: string): Element[] =>
      [...racine.querySelectorAll(selecteur)].filter((element) => {
        const cadre = boite(element);
        return cadre.width > 0 && cadre.height > 0 && getComputedStyle(element).display !== 'none';
      });
    const intersection = (a: DOMRect, b: DOMRect): number =>
      Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
      Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

    const cartes = visibles('[data-vignette]');
    const fentes = visibles('[data-fente]');
    const cartouche = document.querySelector('[data-repere-etape="chrono"]');
    const recouvrements = [
      ...cartes.flatMap((carte) =>
        fentes.map((fente) => intersection(boite(carte), boite(fente))),
      ),
      ...(cartouche === null
        ? []
        : cartes.map((carte) => intersection(boite(cartouche), boite(carte)))),
    ].filter((surface) => surface > 1);
    return {
      nbCartes: cartes.length,
      nbFentes: fentes.length,
      // T88 : chaque place est une case du dessin, entière à l'écran, et porte son rang.
      placesDansLeDessin: fentes.filter((fente) => {
        const [f, d] = [boite(fente), boite(racine.querySelector('.lieu-du-jeu__cadre')!)];
        return f.top >= Math.max(0, d.top - 1) && f.bottom <= d.bottom + 1 && f.left >= d.left - 1 && f.right <= d.right + 1;
      }).map((fente) => fente.textContent),
      recouvrements,
    };
  });

  if (process.env['PIERRE_CAPTURE_RESPONSIVE'] === '1') {
    await page.screenshot({
      path: 'bac-a-sable/chrono-tablette-portrait-apres.png',
      fullPage: false,
      scale: 'css',
    });
  }

  expect(mesure.nbCartes, 'les trois images du triplet doivent être visibles').toBe(3);
  expect(mesure.nbFentes, 'les trois places de l’histoire doivent être visibles').toBe(3);
  expect(mesure.placesDansLeDessin, 'une place vide est la case dessinée, et annonce son rang').toEqual(['1', '2', '3']);
  expect(mesure.recouvrements, 'cartouche, cartes et places doivent rester disjoints').toEqual([]);
});

test('photo tablette — le tri ne tasse pas six mots sur une seule ligne', async ({ page }) => {
  /* La capture réelle fait 800 px de large : elle se trouve précisément entre le téléphone de
     la matrice (720 px) et le paysage (1 017 px). À cette largeur, six mots en corps 27 entraient
     de force sur une rangée et plusieurs cibles des lots suivants finissaient masquées. */
  await page.setViewportSize({ width: 800, height: 1100 });
  const prenom = 'Photo-Tri';
  await appliquerReglagesLectureReels(page, prenom);
  await entrerDansLeNoeud(page, 'galeries-13', prenom);
  const moteur = page.locator('[data-moteur="tri"]');
  await expect(moteur).toBeVisible();
  await defautsDe(page, 'galeries-13');

  const mesure = await moteur.evaluate((racine) => {
    const mots = [...racine.querySelectorAll<HTMLElement>('[data-element][data-range="non"]')]
      .filter((mot) => {
        const boite = mot.getBoundingClientRect();
        return boite.width > 0 && boite.height > 0;
      });
    const lignes: number[] = [];
    for (const mot of mots) {
      const y = mot.getBoundingClientRect().top;
      const ligne = lignes.findIndex((haut) => Math.abs(haut - y) <= 8);
      if (ligne < 0) lignes.push(y);
    }
    const populationParLigne = lignes.map((haut) =>
      mots.filter((mot) => Math.abs(mot.getBoundingClientRect().top - haut) <= 8).length,
    );
    const boiteRacine = racine.getBoundingClientRect();
    const motsMasques = mots.filter((mot) => {
      const boite = mot.getBoundingClientRect();
      const x = Math.min(innerWidth - 1, Math.max(0, boite.left + boite.width / 2));
      const y = Math.min(innerHeight - 1, Math.max(0, boite.top + boite.height / 2));
      const dessus = document.elementFromPoint(x, y);
      return (
        boite.left < boiteRacine.left - 1 ||
        boite.right > boiteRacine.right + 1 ||
        dessus === null ||
        (dessus !== mot && !mot.contains(dessus))
      );
    });
    return {
      nbMots: mots.length,
      populationMaximale: Math.max(0, ...populationParLigne),
      motsMasques: motsMasques.map((mot) => mot.getAttribute('data-element')),
    };
  });

  if (process.env['PIERRE_CAPTURE_RESPONSIVE'] === '1') {
    await page.screenshot({
      path: 'bac-a-sable/tri-tablette-portrait-apres.png',
      fullPage: false,
      scale: 'css',
    });
  }

  expect(mesure.nbMots, 'T88 : un mot arrive à la fois').toBe(1);
  expect(
    mesure.populationMaximale,
    'à 800 px avec la grande police, une ligne ne doit pas devenir un ruban de six mots',
  ).toBeLessThanOrEqual(4);
  expect(mesure.motsMasques, 'chaque mot doit rester réellement atteignable au doigt').toEqual([]);
});

test('photo tablette — la lampe laisse voir le décor, le repère reste compact', async ({ page }) => {
  /* Deuxième capture réelle : une barre de commande couvrait le décor. T88 l'a retirée ; la garde demeure :
     rien d'autre que la nuit, les mots et la source de lumière ne se pose sur le dessin. */
  await page.setViewportSize({ width: 800, height: 1100 });
  const prenom = 'Photo-Eclair';
  await appliquerReglagesLectureReels(page, prenom);
  await entrerDansLeNoeud(page, 'galeries-14', prenom);
  const moteur = page.locator('[data-moteur="eclair"]');
  await expect(moteur).toBeVisible();
  expect(await defautsDe(page, 'galeries-14')).toEqual([]);

  const mesure = await moteur.evaluate((racine) => {
    const boite = (element: Element | null): DOMRect | undefined => element?.getBoundingClientRect();
    const zone = boite(racine.querySelector('.eclair-zone'));
    const etape = boite(document.querySelector('[data-repere-etape="eclair"]'));
    const regle = boite(document.querySelector('[data-regle-du-moment="eclair"]'));
    const mots = [...racine.querySelectorAll('[data-option]')].map((mot) => mot.getBoundingClientRect());
    const surZone = (r: DOMRect | undefined): number => zone === undefined || r === undefined ? Number.POSITIVE_INFINITY
      : Math.max(0, Math.min(r.right, zone.right) - Math.max(r.left, zone.left)) *
        Math.max(0, Math.min(r.bottom, zone.bottom) - Math.max(r.top, zone.top));
    return {
      hauteurEtape: etape?.height ?? Number.POSITIVE_INFINITY,
      commandesSurLeDecor: surZone(etape) + surZone(regle),
      partDesMots: mots.reduce((somme, r) => somme + surZone(r), 0) / ((zone?.width ?? 0) * (zone?.height ?? 1)),
    };
  });

  if (process.env['PIERRE_CAPTURE_RESPONSIVE'] === '1') {
    await page.screenshot({
      path: 'bac-a-sable/eclair-tablette-portrait-apres.png',
      fullPage: false,
      scale: 'css',
    });
  }

  expect(mesure.commandesSurLeDecor, 'ni la règle ni le repère ne se posent sur le décor').toBe(0);
  expect(mesure.partDesMots, 'les mots laissent voir le décor').toBeLessThanOrEqual(0.35);
  expect(mesure.hauteurEtape, 'le repère d’étape doit rester une information compacte').toBeLessThanOrEqual(96);
});

test('tablette paysage — le coffre tient dans l’écran, onglet par onglet', async ({ page }) => {
  const recette = recettesDEcrans().find((candidate) => candidate.attendu === 'coffre');
  if (recette === undefined) throw new Error('Recette du coffre absente');

  await page.setViewportSize({ width: 1017, height: 640 });
  await recette.aller(page);
  await expect(page.locator('[data-ecran="coffre"]')).toBeVisible();

  // T70 : trois onglets, et aucun ne défile, ni en lui-même ni par son écran.
  for (const onglet of ['lettres', 'tresors', 'gobi']) {
    await page.locator(`[data-onglet="${onglet}"]`).click();
    const tiroir = page.locator(`[data-tiroir="${onglet}"]`);
    await expect(tiroir).toBeVisible();
    const defilements = await tiroir.evaluate((element) =>
      [element, element.closest<HTMLElement>('[data-ecran]')!].map((noeud) => Math.max(0, noeud.scrollHeight - noeud.clientHeight)));
    expect(defilements, onglet).toEqual([0, 0]);
  }
});
