/**
 * Les quinze chemins de la Vallée, joués de bout en bout au doigt (Docs/chemins-maths-construction-2026-12-23.md).
 * Chaque chemin : 24 exercices, une erreur et les deux aides au premier de chaque pierre. À chaque état,
 * la page ne défile pas aux formats tablette et PC, et rien de ce qu'on touche ne sort de l'écran ni n'est
 * recouvert. La fête du chemin et sa couronne (T75) se vérifient aussi. L'horloge du navigateur est avancée : les délais du jeu ne s'attendent pas.
 */
import type { Page } from '@playwright/test';
import { CHEMINS, creerPartieChemin, estUneSuite, jouerChemin, lieuDuChemin, prochainGeste, regleDe, seReprend, suiteDuLieu, type CodeChemin, type ExerciceChemin } from '../../partage/src/mathematiques/index.js';
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil } from './qa-outils.js';

const FORMATS = [
  { nom: 'tablette-portrait', largeur: 800, hauteur: 1100, defile: false },
  { nom: 'tablette-paysage', largeur: 1280, hauteur: 720, defile: false },
  { nom: 'telephone', largeur: 390, hauteur: 800, defile: true },
] as const;
const DOSSIER = process.env['PIERRE_CAPTURES_CHEMINS'];

/** Ce qui sort de l'écran, ce qui est recouvert, la plus petite cible. */
async function mesurer(page: Page, defile: boolean): Promise<readonly string[]> {
  return page.evaluate((peutDefiler) => {
    const defauts: string[] = [], racine = document.documentElement;
    if (racine.scrollWidth > innerWidth) defauts.push(`défile de côté : ${String(racine.scrollWidth - innerWidth)} px`);
    if (!peutDefiler && racine.scrollHeight > innerHeight) defauts.push(`défile : ${String(racine.scrollHeight - innerHeight)} px`);
    for (const e of document.querySelectorAll<HTMLElement>('.ecran-activite button, .ecran-activite [data-valeur], .ecran-activite [data-tourner], .ecran-activite [data-zone-posee], .regle-du-moment, .activite-consigne-texte, .repere-etape, .gobi-bulle, .chemin-dessin')) {
      const r = e.getBoundingClientRect(), nom = `${e.getAttribute('aria-label') ?? ''}${e.className instanceof SVGAnimatedString ? e.className.baseVal : e.className}`.slice(0, 60);
      if (r.left < -1 || r.right > innerWidth + 1 || (!peutDefiler && (r.top < -1 || r.bottom > innerHeight + 1))) defauts.push(`hors écran : ${nom}`);
      if (e instanceof HTMLElement && !e.matches('.chemin-dessin')) {
        const contenu = document.createRange();
        contenu.selectNodeContents(e);
        const c = contenu.getBoundingClientRect();
        if (c.width > 0 && (c.left < r.left - 1 || c.right > r.right + 1)) defauts.push(`texte coupé : ${nom}`);
      }
      if (e.matches('button:not(:disabled), [data-valeur], [data-zone-posee], [data-tourner]')) {
        if (r.top < 0 || r.bottom > innerHeight) continue;
        const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (dessus === null || !(e.contains(dessus) || dessus.contains(e))) defauts.push(`recouvert : ${nom} par ${dessus?.getAttribute('class') ?? dessus?.tagName ?? 'rien'}`);
        // R16 : 64 px, bouton ou zone d'un dessin. Une zone vide de la scène compte par sa place entière.
        // Un dessin est à l'échelle : 63,99 px vaut 64.
        if (Math.min(r.width, r.height) < (e instanceof HTMLButtonElement ? 64 : e.matches('[data-tourner], [data-valeur]') ? 63.5 : 0)) defauts.push(`petit : ${nom} ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
      }
    }
    // Le nombre écrit sur une caisse tient dans la caisse, avec de l'air de chaque côté (parent, 23 déc. 2026).
    for (const caisse of document.querySelectorAll('[data-caisse]')) {
      const bois = caisse.querySelector('image')!.getBoundingClientRect(), texte = caisse.querySelector('text')!.getBoundingClientRect(), air = bois.width * 0.1;
      if (texte.left < bois.left + air || texte.right > bois.right - air) defauts.push('le nombre déborde de sa caisse');
    }
    // Une image encore en route garde sa place : sinon le bouton bouge sous le doigt.
    for (const image of document.querySelectorAll<HTMLImageElement>('.chemin-tuile > img')) if (image.getBoundingClientRect().height < 16) defauts.push(`image sans place réservée : ${image.src.split('/').pop() ?? ''}`);
    return defauts;
  }, defile);
}
/** Un geste qui sera refusé, parmi ce que l'écran propose. */
function gesteFaux(e: ExerciceChemin, proposes: readonly number[]): number | null {
  const regle = regleDe(e);
  if (regle.mode === 'somme' || regle.mode === 'paire') return Math.max(...proposes);
  const partie = creerPartieChemin('riviere', 0, { type: e.type, exercices: [e] });
  // `null` : sur un solide, toutes les faces qu'on voit sont à peindre, aucune n'est fausse.
  return proposes.find((valeur) => jouerChemin(partie, { type: 'toucher', valeur }).retour?.type === 'refus') ?? null;
}
/**
 * Le jeu passe seul à la question suivante au bout de trois secondes. Sur une machine lente, ce délai s'écoulait
 * entre deux touchers et le test répondait à la mauvaise question : seul `runFor` fait avancer le temps.
 */
async function figerLeTemps(page: Page): Promise<void> {
  await page.clock.install({ time: '2026-12-30T10:00:00Z' });
  await page.clock.pauseAt('2026-12-30T10:10:00Z');
}

/** Une face cachée : l'enfant tourne le solide jusqu'à la voir. */
async function montrer(page: Page, valeur: number): Promise<void> {
  const zone = page.locator(`.ecran-activite [data-valeur="${String(valeur)}"]`);
  for (const tour of ['droite', 'droite', 'droite', 'bas', 'droite', 'droite', 'droite']) {
    if (await zone.count() > 0 || await page.locator('[data-tourner]').count() === 0) return;
    await page.locator(`[data-tourner="${tour}"]`).tap();
    await page.clock.runFor(600);
  }
}

/** Du démarrage à l'entrée de la Vallée, avec un profil neuf. */
async function allerALaVallee(page: Page, format: (typeof FORMATS)[number], prenom: string, dejaFinis: readonly CodeChemin[] = []): Promise<void> {
  await page.setViewportSize({ width: format.largeur, height: format.hauteur });
  // `ATELIER_GRAINE`, lue au démarrage (`partage/src/alea.ts`) : les calculs rejoués se reproduisent.
  await page.addInitScript(() => { Object.assign(window, { process: { env: { ATELIER_GRAINE: '23' } } }); });
  await appliquerReglagesLectureReels(page, prenom);
  await choisirLeProfil(page, prenom);
  if (dejaFinis.length > 0) {
    // La suite d'un lieu s'ouvre après ses six premières pierres : elles sont inscrites au carnet, dans l'ordre.
    const profils = (await (await page.request.get('/api/profils')).json()) as readonly { id: string; prenom: string; generationMaths?: number }[];
    const profil = profils.find((p) => p.prenom === prenom)!;
    for (const dejaFini of dejaFinis) for (let rang = 0; rang < 6; rang += 1) {
      const reponse = await page.request.post('/api/mathematiques/chemins', { data: { profilId: profil.id, generationMaths: profil.generationMaths ?? 0, cleGeste: `avant-${dejaFini}-${String(rang)}`, chemin: dejaFini, rang, erreurs: 1, aideUtilisee: false } });
      expect(reponse.status()).toBe(200);
    }
  }
  const allerAuxMaths = page.locator('[data-vers="mathematiques"]');
  if (!await allerAuxMaths.isVisible()) await page.locator('[data-vers="campement"]').click();
  await allerAuxMaths.click();
  await expect(page.locator('[data-vue-maths="vallee"]')).toBeVisible();
  await page.evaluate(async () => { await document.fonts.ready; });
}

for (const format of FORMATS) for (const chemin of CHEMINS) {
  test(`chemins : ${chemin.nom}, les six pierres au doigt en ${format.nom}`, async ({ page }) => {
    const defauts: string[] = [];
    const etat = async (nom: string, capture = false): Promise<void> => {
      for (const d of await mesurer(page, format.defile)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined && capture) await page.screenshot({ path: `${DOSSIER}/${format.nom}-${chemin.code}-${nom}.png`, fullPage: format.defile });
    };
    const lieu = lieuDuChemin(chemin.code), suite = suiteDuLieu(lieu), avant = estUneSuite(chemin.code) ? 6 : 0;
    await allerALaVallee(page, format, `${chemin.code} ${format.nom}`.slice(0, 20), avant > 0 ? [lieu] : []);
    await etat('vallee', chemin.code === 'riviere');
    await page.locator(`.chemin-porte[data-chemin="${lieu}"]`).tap();
    await expect(page.locator('[data-vue-maths="chemin"]')).toHaveAttribute('data-chemin', chemin.code);
    await figerLeTemps(page);

    for (const [rang, pierre] of chemin.pierres.entries()) {
      await expect(page.locator('[data-vue-maths="chemin"]')).toBeVisible();
      if (rang === 3) await etat('chemin', true);
      await page.locator(`.chemin-pierre[data-rang="${String(rang)}"]`).tap();
      const ecran = page.locator('[data-vue-maths="pierre"]');
      for (const [index, e] of pierre.exercices.entries()) {
        await expect(ecran).toHaveAttribute('data-index', String(index));
        await expect(ecran).toHaveAttribute('data-reussi', 'non');
        const nom = `${String(rang + 1)}-${e.type}-${String(index + 1)}`;
        await etat(nom, index === 0);
        if (index === 0) {
          const proposes = await page.locator('.ecran-activite [data-valeur]').evaluateAll((L) => L.map((x) => Number(x.getAttribute('data-valeur'))));
          const faux = gesteFaux(e, proposes);
          if (e.type === 'panier') {
            // Deux objets qui ne font pas la somme.
            const regle = regleDe(e), prix = regle.mode === 'paire' ? regle.prix : [];
            const autre = prix.findIndex((p, i) => i !== 0 && p + prix[0]! !== e.budget);
            await page.locator('.ecran-activite [data-valeur="0"]').tap();
            await page.locator(`.ecran-activite [data-valeur="${String(autre)}"]`).tap();
          } else if (faux !== null) {
            const somme = regleDe(e);
            const fois = somme.mode === 'somme' ? Math.floor(somme.cible / faux) + 1 : 1;
            for (let i = 0; i < fois; i += 1) await page.locator(`.ecran-activite [data-valeur="${String(faux)}"]`).first().tap();
          }
          // Une cible ronde se remplit sans erreur (500 + 500) : l'exercice est alors déjà réussi.
          if (await ecran.getAttribute('data-reussi') === 'non') {
            await etat(`${nom}-erreur`, true);
            await page.clock.runFor(3000);
            await expect(ecran).toHaveAttribute('data-refus', 'non');
            await page.getByRole('button', { name: 'Aide-moi' }).tap();
            await etat(`${nom}-aide`, true);
            await page.getByRole('button', { name: 'Aide-moi' }).tap();
            await expect(page.locator('.aide-cible, .chemin-touchable--cible')).toHaveCount(1);
            await etat(`${nom}-aide2`, true);
          }
        }
        // T93 : ce qui est posé se reprend au doigt, une chose à la fois ou tout d'un coup.
        const petit = seReprend(e) && index === 1 && e.type !== 'guider' ? regleDe(e) : null;
        if (e.type === 'guider' && index === 1) {
          for (const fleche of [0, 1, 0]) await page.locator(`.ecran-activite [data-valeur="${String(fleche)}"]`).tap();
          await expect(ecran).toHaveAttribute('data-poses', '0-1-0');
          await etat(`${nom}-posees`, true);
          await page.locator('.ecran-activite [data-valeur="11"]').tap();
          await expect(ecran).toHaveAttribute('data-poses', '0-0');
          await page.locator('[data-tout-enlever="oui"]').tap();
          await expect(ecran).toHaveAttribute('data-poses', '');
        }
        if (petit !== null) {
          const premier = petit.mode === 'somme' ? Math.min(...petit.valeurs) : prochainGeste(e, [])!;
          const poser = async (): Promise<void> => {
            await page.locator(`.ecran-activite [data-valeur="${String(premier)}"]`).first().tap();
            await expect(page.locator('[data-enlever]').last()).toBeVisible();
          };
          await poser();
          if (petit.mode === 'somme') await poser();
          await etat(`${nom}-posees`, true);
          await page.locator('[data-enlever="0"]').tap();
          await expect(ecran).toHaveAttribute('data-poses', petit.mode === 'somme' ? String(premier) : '');
          if (petit.mode === 'paire') await poser();
          await page.locator('[data-tout-enlever="oui"]').tap();
          await expect(ecran).toHaveAttribute('data-poses', '');
        }
        for (let garde = 0; garde < 24 && await ecran.getAttribute('data-reussi') === 'non'; garde += 1) {
          const poses = (await ecran.getAttribute('data-poses'))!.split('-').filter((p) => p !== '').map(Number);
          // T76 : une fois sur deux, la scie coupe en comptant depuis l'autre bout de la planche.
          const regle = regleDe(e), autre = regle.mode === 'suite' && index % 2 === 1 ? regle.autre : undefined;
          const valeur = autre ?? prochainGeste(e, poses)!;
          await montrer(page, valeur);
          await page.locator(`.ecran-activite [data-valeur="${String(valeur)}"]`).first().tap();
          await expect(ecran).not.toHaveAttribute('data-poses', poses.join('-'));
        }
        await expect(ecran).toHaveAttribute('data-reussi', 'oui');
        await etat(`${nom}-reussi`, index === 1);
        // Gobi suit ses flèches une à une avant la fête : son trajet dure plus longtemps.
        await page.clock.runFor(e.type === 'guider' ? 9000 : 3000);
      }
      const fini = rang === chemin.pierres.length - 1;
      await expect(page.locator(`[data-vue-maths="${fini ? 'chemin-fini' : 'reussite'}"]`)).toBeVisible();
      if (rang === 0 || fini) { await page.clock.runFor(6000); await etat(fini ? 'fete-du-chemin' : 'reussite', true); }
      await page.getByRole('button', { name: 'Continuer' }).tap();
    }
    // Le premier chemin d'un lieu fini, la route continue : la suite s'ouvre, et l'on revient au début.
    if (suite !== null && suite !== chemin.code) {
      await expect(page.locator('[data-vue-maths="chemin"]')).toHaveAttribute('data-chemin', suite);
      await etat('suite-ouverte', true);
      await page.locator('[data-action="autre-moitie"]').tap();
    }
    await expect(page.locator('[data-vue-maths="chemin"]')).toHaveAttribute('data-chemin', chemin.code);
    await expect(page.locator('.chemin-pierre[data-etat="finie"]')).toHaveCount(6);
    await etat('chemin-fini', true);
    // La progression vient du journal : elle est là après un rechargement.
    await page.locator('[data-vers="vallee"]').tap();
    await expect(page.locator(`.chemin-porte[data-chemin="${lieu}"] i[data-faite="oui"]`)).toHaveCount(avant + 6);
    expect([...new Set(defauts)]).toEqual([]);
  });

  // Rejouer : d'autres nombres. Le test ne les connaît pas, il suit la réponse que l'aide entoure de bleu.
  test(`chemins : ${chemin.nom}, les six pierres rejouées avec l'aide en ${format.nom}`, async ({ page }) => {
    const defauts: string[] = [];
    const etat = async (nom: string, capture = false): Promise<void> => {
      for (const d of await mesurer(page, format.defile)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined && capture) await page.screenshot({ path: `${DOSSIER}/${format.nom}-${chemin.code}-${nom}.png`, fullPage: format.defile });
    };
    const lieu = lieuDuChemin(chemin.code), suite = suiteDuLieu(lieu), avant = estUneSuite(chemin.code) ? 6 : 0;
    await allerALaVallee(page, format, `re ${chemin.code} ${format.nom}`.slice(0, 20), avant > 0 ? [lieu, chemin.code] : [chemin.code]);
    await page.locator(`.chemin-porte[data-chemin="${lieu}"]`).tap();
    if (suite !== null && suite !== chemin.code) await page.locator('[data-action="autre-moitie"]').tap();
    await expect(page.locator('[data-vue-maths="chemin"]')).toHaveAttribute('data-chemin', chemin.code);
    await figerLeTemps(page);
    for (const [rang, pierre] of chemin.pierres.entries()) {
      await page.locator(`.chemin-pierre[data-rang="${String(rang)}"]`).tap();
      const ecran = page.locator('[data-vue-maths="pierre"]');
      for (const index of pierre.exercices.keys()) {
        await expect(ecran).toHaveAttribute('data-index', String(index));
        await expect(ecran).toHaveAttribute('data-reussi', 'non');
        const nom = `rejouee-${String(rang + 1)}-${pierre.type}-${String(index + 1)}`;
        await etat(nom, index === 0);
        await page.getByRole('button', { name: 'Aide-moi' }).tap();
        await etat(`${nom}-aide`, index === 1);
        await page.getByRole('button', { name: 'Aide-moi' }).tap();
        for (let garde = 0; garde < 40 && await ecran.getAttribute('data-reussi') === 'non'; garde += 1) {
          const poses = await ecran.getAttribute('data-poses'), entoure = page.locator('.aide-cible, .chemin-touchable--cible').first();
          // La face à peindre est derrière : l'aide entoure le bouton qui tourne le solide.
          if (await entoure.getAttribute('data-tourner') !== null) { await entoure.tap(); await page.clock.runFor(600); continue; }
          await entoure.tap();
          await expect(ecran).not.toHaveAttribute('data-poses', poses!);
          if (await ecran.getAttribute('data-reussi') === 'non' && await ecran.getAttribute('data-aide') !== '2') await page.getByRole('button', { name: 'Aide-moi' }).tap();
        }
        await expect(ecran).toHaveAttribute('data-reussi', 'oui');
        await etat(`${nom}-reussi`);
        await page.clock.runFor(pierre.type === 'guider' ? 9000 : 3000);
      }
      await expect(page.locator('[data-vue-maths="reussite"]')).toBeVisible();
      await page.getByRole('button', { name: 'Continuer' }).tap();
    }
    // Rejouer ne reprend rien : les douze ou les six pierres restent finies.
    await expect(page.locator('.chemin-pierre[data-etat="finie"]')).toHaveCount(6);
    expect([...new Set(defauts)]).toEqual([]);
  });
}

for (const format of FORMATS) {
  test(`chemins : dix-huit étoiles, la couronne reste sur le chemin et sur la carte du lieu en ${format.nom}`, async ({ page }) => {
    const chemin = CHEMINS[0]!, defauts: string[] = [];
    const etat = async (nom: string): Promise<void> => {
      for (const d of await mesurer(page, format.defile)) defauts.push(`${nom} — ${d}`);
      if (DOSSIER !== undefined) await page.screenshot({ path: `${DOSSIER}/${format.nom}-couronne-${nom}.png`, fullPage: format.defile });
    };
    await allerALaVallee(page, format, `couronne ${format.nom}`.slice(0, 20));
    await page.locator(`.chemin-porte[data-chemin="${chemin.code}"]`).tap();
    await figerLeTemps(page);
    const ecran = page.locator('[data-vue-maths="pierre"]');
    for (const [rang, pierre] of chemin.pierres.entries()) {
      await page.locator(`.chemin-pierre[data-rang="${String(rang)}"]`).tap();
      for (const [index, e] of pierre.exercices.entries()) {
        await expect(ecran).toHaveAttribute('data-index', String(index));
        await expect(ecran).toHaveAttribute('data-reussi', 'non');
        for (let garde = 0; garde < 12 && await ecran.getAttribute('data-reussi') === 'non'; garde += 1) {
          const poses = (await ecran.getAttribute('data-poses'))!.split('-').filter((p) => p !== '').map(Number);
          await page.locator(`.ecran-activite [data-valeur="${String(prochainGeste(e, poses))}"]`).first().tap();
          await expect(ecran).not.toHaveAttribute('data-poses', poses.join('-'));
        }
        await page.clock.runFor(3000);
      }
      if (rang < chemin.pierres.length - 1) await page.getByRole('button', { name: 'Continuer' }).tap();
    }
    const fete = page.locator('[data-vue-maths="chemin-fini"]');
    await expect(fete).toHaveAttribute('data-etoiles-total', '18');
    await expect(fete).toHaveAttribute('data-couronne', 'oui');
    await page.clock.runFor(8000);
    await etat('fete');
    await page.getByRole('button', { name: 'Jouer encore' }).tap();
    await expect(page.locator('[data-vue-maths="chemin"] [data-couronne="oui"]')).toBeVisible();
    await etat('chemin');
    await page.locator('[data-vers="vallee"]').tap();
    await expect(page.locator(`.chemin-porte[data-chemin="${chemin.code}"] [data-couronne="oui"]`)).toBeVisible();
    await etat('vallee');
    expect([...new Set(defauts)]).toEqual([]);
  });
}
