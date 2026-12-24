/**
 * Retours du parent du 19 décembre 2026, en regardant son enfant jouer sur la tablette tenue
 * verticalement. Docs/tableau-retours.md, T30 (la règle du moment) et T31 (tout le panier reçoit).
 */
import { expect, test } from './invariants.js';
import { appliquerReglagesLectureReels, choisirLeProfil, entrerDansLeNoeud, montrerLesExercices, ouvrirVueRegion } from './qa-outils.js';

const FORMATS = [[800, 1100], [1100, 700]] as const;

for (const [largeur, hauteur] of FORMATS) {
  const format = `${String(largeur)}×${String(hauteur)}`;

  test(`T31 — tri ${format} : toucher ou glisser sur la règle du panier y range le mot`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Panier');
    await entrerDansLeNoeud(page, 'clairiere-12', 'Panier');
    const surLaRegle = (panier: string) => page.evaluate((id) => {
      const panneau = document.querySelector(`[data-receptacle="${id}"]`)!.closest('.tri-panneau')!;
      const r = panneau.querySelector('.zone-lecture')!.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, panier);

    // T88 : les mots arrivent un par un, dans un ordre tiré. Son panier se lit sur le mot.
    const motDuMoment = async (dejaRange?: string): Promise<{ id: string; panier: string }> => {
      const mot = page.locator('[data-element]');
      await expect(mot).toHaveCount(1);
      if (dejaRange !== undefined) await expect(mot).not.toHaveAttribute('data-element', dejaRange);
      return { id: (await mot.getAttribute('data-element'))!, panier: /a/u.test((await mot.textContent())!) ? 'panier-du-a' : 'panier-du-i' };
    };
    const rangeDans = (panier: string, id: string) =>
      page.locator('.tri-panneau').filter({ has: page.locator(`[data-receptacle="${panier}"]`) }).locator(`[data-mot-range="${id}"]`);
    const premier = await motDuMoment();
    const a = await surLaRegle(premier.panier);
    await page.mouse.click(a.x, a.y);
    await expect(rangeDans(premier.panier, premier.id)).toHaveCount(1);

    const second = await motDuMoment(premier.id);
    const depart = (await page.locator(`[data-element="${second.id}"]`).boundingBox())!;
    const i = await surLaRegle(second.panier);
    await page.mouse.move(depart.x + depart.width / 2, depart.y + depart.height / 2);
    await page.mouse.down();
    await page.mouse.move(i.x, i.y, { steps: 15 });
    await page.mouse.up();
    await expect(rangeDans(second.panier, second.id)).toHaveCount(1);
  });

  test(`T30 — place ${format} : la règle du moment est plus grande que la consigne et touche les dessins`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Regle');
    await entrerDansLeNoeud(page, 'clairiere-04', 'Regle');
    const m = await page.evaluate(() => {
      const regle = document.querySelector('[data-regle-du-moment]')!;
      const boite = regle.getBoundingClientRect();
      const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
      return {
        regle: corps('[data-regle-du-moment]'),
        consigne: corps('.activite-consigne-texte'),
        lignes: Math.round((boite.height - 8) / (corps('[data-regle-du-moment]') * 1.35)),
        ecart: document.querySelector('[data-reserve="place"] [data-element]')!.getBoundingClientRect().top - boite.bottom,
      };
    });
    expect(m.regle).toBeGreaterThan(m.consigne);
    expect(m.ecart, 'rien ne sépare la règle des dessins').toBeGreaterThanOrEqual(0);
    expect(m.ecart, 'rien ne sépare la règle des dessins').toBeLessThanOrEqual(24);
    if (largeur < hauteur) expect(m.lignes, 'une seule ligne en vertical').toBe(1);
  });
}

test('T30 — chemin 800×1100 : la règle est plus grande que la consigne, la lettre dans sa vignette', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Lettre');
  await entrerDansLeNoeud(page, 'clairiere-08', 'Lettre');
  const m = await page.evaluate(() => {
    const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
    const lettre = getComputedStyle(document.querySelector('[data-grapheme-repere]')!);
    return { regle: corps('[data-regle-courte]'), consigne: corps('.activite-consigne-texte'), bord: lettre.borderTopWidth };
  });
  expect(m.regle).toBeGreaterThan(m.consigne);
  expect(m.bord).toBe('3px');
});

test('T30 — chemin 800×1100 : aucun mot n’est coupé en deux, aucune case ne sort du plateau', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Moto');
  await entrerDansLeNoeud(page, 'clairiere-08', 'Moto');
  const defauts = await page.evaluate(() => {
    const plateau = document.querySelector('.chemin')!.getBoundingClientRect();
    return [...document.querySelectorAll('[data-case]')].flatMap((c) => {
      const boite = c.getBoundingClientRect();
      const tops = new Set<number>();
      const textes = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      while (textes.nextNode()) {
        // L'écriteau « Départ » et la coche ne sont pas le mot de la case.
        if (textes.currentNode.parentElement!.closest('[aria-hidden="true"]') !== null) continue;
        const etendue = document.createRange();
        etendue.selectNodeContents(textes.currentNode);
        for (const r of etendue.getClientRects()) tops.add(Math.round(r.top));
      }
      const lignes = tops.size;
      const sort = boite.left < plateau.left - 1 || boite.right > plateau.right + 1;
      return lignes > 1 || sort ? [`${c.getAttribute('data-case') ?? ''} : ${String(lignes)} ligne(s), sort=${String(sort)}`] : [];
    });
  });
  expect(defauts).toEqual([]);
});

for (const [noeud, attendue] of [
  // T80 (23 déc. 2026) : la règle dit la phrase de l'exercice, plus la liste des réponses.
  ['clairiere-06', /^Attrape les lucioles avec le mot «\sbleu\s»\.$/u],
  // T88 — la lampe : la règle montre le mot à trouver, dès l'arrivée.
  ['clairiere-11', /^Quel son entends-tu dans «\s?[a-zéèêàôûî]+\s?»\s?\?$/u],
  // T36 — aux Galeries, « la règle qui est en dessous, elle est petite ».
  ['galeries-03', /^Trouve «\s?[a-zéèêàôûî]+\s?» dans le noir\.$/u],
] as const) {
  for (const [largeur, hauteur] of FORMATS) {
    test(`T30 — ${noeud} ${String(largeur)}×${String(hauteur)} : la règle est grande, au-dessus du jeu, sans rien recouvrir`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      await appliquerReglagesLectureReels(page, 'Encart');
      await entrerDansLeNoeud(page, noeud, 'Encart');
      const regle = page.locator('[data-regle-du-moment]');
      await expect(regle).toHaveText(attendue);
      const m = await page.evaluate(() => {
        const corps = (s: string): number => Number.parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
        const r = document.querySelector('[data-regle-du-moment]')!.getBoundingClientRect();
        const prises = [...document.querySelectorAll('[data-moteur] button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 0);
        return {
          regle: corps('[data-regle-du-moment]'),
          consigne: corps('.activite-consigne-texte'),
          recouvertes: prises.filter((b) => b.top < r.bottom - 1).length,
          horsEcran: prises.filter((b) => b.bottom > innerHeight + 1).length,
        };
      });
      expect(m.regle).toBeGreaterThan(m.consigne);
      expect(m.recouvertes, 'aucune prise sous la règle').toBe(0);
      expect(m.horsEcran, 'tout tient dans l’écran').toBe(0);
    });
  }
}

for (const [largeur, hauteur] of FORMATS) {
  test(`T39 — histoire ${String(largeur)}×${String(hauteur)} : la question est seule, grande, juste au-dessus des réponses`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Histoire');
    await entrerDansLeNoeud(page, 'galeries-10', 'Histoire');
    const question = page.locator('[data-regle-du-moment="histoire"]');
    await expect(question).toHaveText(/\S/u);
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-histoire-${String(largeur)}.png` });
    const m = await question.evaluate((q) => {
      const corps = (e: Element): number => Number.parseFloat(getComputedStyle(e).fontSize);
      const options = [...document.querySelectorAll('.histoire__option')].map((o) => o.getBoundingClientRect());
      return {
        question: corps(q), consigne: corps(document.querySelector('.activite-consigne-texte')!),
        ecart: Math.min(...options.map((o) => o.top)) - q.getBoundingClientRect().bottom,
        horsEcran: options.filter((o) => o.bottom > innerHeight + 1).length,
      };
    });
    expect(m.question).toBeGreaterThan(m.consigne);
    expect(m.ecart).toBeGreaterThanOrEqual(0);
    expect(m.ecart, 'les réponses suivent la question').toBeLessThan(40);
    expect(m.horsEcran).toBe(0);
  });
}

/** T42 — l'aide demandée montre la bonne réponse, et la bulle nomme ce repère. */
const JEUX_AIDES = [
  ['clairiere-06', 'attrape'], ['galeries-03', 'eclair'], ['galeries-05', 'grave'], ['galeries-10', 'histoire'],
  ['galeries-11', 'paires'], ['clairiere-12', 'tri'], ['clairiere-07', 'assemble'], ['galeries-09', 'chrono'],
  ['clairiere-05', 'phrase'], ['marais-jumeau-04', 'chemin'],
] as const;

for (const [noeud, moteur] of JEUX_AIDES) {
  test(`T42 — ${moteur} : « Aide-moi ! » entoure la bonne réponse`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 1100 });
    await appliquerReglagesLectureReels(page, 'Aide');
    await entrerDansLeNoeud(page, noeud, 'Aide');
    await expect(page.locator(`[data-moteur="${moteur}"]`).first()).toBeVisible();
    const repere = page.locator('.aide-cible, [data-aide-cible="oui"]');
    await expect(repere, 'rien n’est montré avant la demande').toHaveCount(0);
    await expect(page.locator('[data-action="aide"]')).toHaveText('Aide-moi !');
    await page.locator('[data-action="aide"]').click();
    await expect(repere).toHaveCount(moteur === 'paires' || moteur === 'tri' ? 2 : 1);
    for (const r of await repere.all()) await expect(r).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('[data-gobi-dit="aide"]')).toContainText(/bleu/u);
  });
}

test('T41 — chemin des sons : le son cherché est dans sa vignette', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Son');
  await entrerDansLeNoeud(page, 'marais-jumeau-04', 'Son');
  await expect(page.locator('[data-regle-courte]')).toHaveText(/^Saute sur les mots avec le même son que dans «\s*trou\s*»\.$/u);
  const vignette = page.locator('[data-grapheme-repere]');
  await expect(vignette).toHaveText('ou');
  await expect(vignette).toHaveCSS('border-top-width', '3px');
});

/** T46 — l'histoire cachée rend sa place au dessin, longue histoire comprise. */
for (const noeud of ['galeries-10', 'cite-des-histoires-22']) for (const [largeur, hauteur] of FORMATS) {
  test(`T46 — ${noeud} ${String(largeur)}×${String(hauteur)} : sans l'histoire, le dessin prend la place libre`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Dessin');
    await entrerDansLeNoeud(page, noeud, 'Dessin');
    await page.locator('[data-action="recit"]').click();
    await expect(page.locator('[data-plateau="recit"]')).toHaveAttribute('data-visible', 'non');
    const decor = page.locator('.histoire__decor');
    await expect(decor).toBeInViewport({ ratio: 0.98 });
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-dessin-${noeud}-${String(largeur)}.png` });
    const m = await page.evaluate(() => {
      const r = (s: string): DOMRect => document.querySelector(s)!.getBoundingClientRect();
      return { decor: r('.histoire__decor').height, scene: r('.histoire__grille').height, options: r('.histoire__options').height };
    });
    expect(m.decor / m.scene, 'part de la scène').toBeGreaterThan(0.5);
    await page.locator('[data-action="recit"]').click();
    await expect(page.locator('[data-plateau="recit"]')).toHaveAttribute('data-visible', 'oui');
  });
}

/** T47 — « c'est juste des paires parce que ça commence pareil ? » : la règle est écrite. */
for (const [noeud, regle] of [['foret-muette-30', /comme «\s*haut\s*» et «\s*haute\s*»/u], ['marais-jumeau-31', /contraire/u], ['cite-des-histoires-30', /animal/u]] as const) {
  test(`T47 — ${noeud} : la consigne dit pourquoi deux mots vont ensemble`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 1100 });
    await appliquerReglagesLectureReels(page, 'Paires');
    await entrerDansLeNoeud(page, noeud, 'Paires');
    await expect(page.locator('.activite-consigne-texte')).toHaveText(regle);
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-paires-${noeud}.png` });
  });
}

/** T49 — « quand on fait un exercice, on ne sait plus dans quelle région on est ». */
for (const noeud of ['clairiere-06', 'galeries-03', 'marais-jumeau-04', 'foret-muette-30', 'volcan-03', 'cite-des-histoires-30']) {
  for (const [largeur, hauteur] of FORMATS) {
    test(`T49 — ${noeud} ${String(largeur)}×${String(hauteur)} : le paysage de la région est derrière la consigne`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      await appliquerReglagesLectureReels(page, 'Region');
      await entrerDansLeNoeud(page, noeud, 'Region');
      const region = noeud.replace(/-\d+$/u, '');
      const entete = page.locator('.entete-activite');
      await expect(entete).toHaveAttribute('data-decor-region', region);
      const fonds = await entete.evaluate(async (e) => {
        const image = getComputedStyle(e).backgroundImage;
        const adresse = /url\("([^"]+)"\)/u.exec(image)?.[1] ?? '';
        const reponse = await fetch(adresse);
        const transparents = [...e.querySelectorAll('.activite-consigne-texte, .activite-retour, .jauge-palier')]
          .filter((enfant) => getComputedStyle(enfant).backgroundColor === 'rgba(0, 0, 0, 0)').length;
        return { adresse, statut: reponse.status, type: reponse.headers.get('content-type'), transparents };
      });
      expect(fonds.adresse).toContain(`regions/${region}.webp`);
      expect(fonds.statut).toBe(200);
      expect(fonds.type).toContain('image/webp');
      expect(fonds.transparents, 'aucun texte posé directement sur le paysage').toBe(0);
      if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-region-${region}-${String(largeur)}.png` });
    });
  }
}

/** T51 — « voir là où on a eu une étoile ou deux, et pouvoir refaire directement pour s'améliorer ». */
for (const [largeur, hauteur] of FORMATS) {
  test(`T51 — ${String(largeur)}×${String(hauteur)} : la région montre les étoiles et relance l'exercice touché`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Etoiles');
    // De vraies étoiles, enregistrées : l'écran des joueurs lit déjà la progression, une réponse
    // simulée après coup n'atteindrait plus la carte.
    await page.evaluate(async () => {
      const crochets = (window as unknown as { __test: { chargerProfil(f: unknown): Promise<void> } }).__test;
      await crochets.chargerProfil({ id: 'profil-test-etoiles', prenom: 'Etoiles', avatar: 'gobi', paletteVariante: 'clairiere', progression: [
        { noeud: 'clairiere-01', etoiles: 3 }, { noeud: 'clairiere-03', etoiles: 1 }, { noeud: 'clairiere-04', etoiles: 2 },
      ] });
    });
    await choisirLeProfil(page, 'Etoiles');
    const vue = await ouvrirVueRegion(page, 'clairiere');
    // T70 : debout, les étoiles sont dans la fiche ; couchée, derrière « Mes étoiles », avec l'invitation.
    const enFeuille = await vue.getAttribute('data-pierres') === 'panneau';
    await montrerLesExercices(vue);
    await expect(vue.locator('[data-revisiter="clairiere-01"]')).toHaveAttribute('data-etoiles', '3');
    await expect(vue.locator('[data-revisiter="clairiere-03"]')).toHaveAttribute('data-etoiles', '1');
    await expect(vue.locator('[data-revisiter="clairiere-04"]')).toHaveAccessibleName(/2 étoiles sur 3/u);
    await expect(vue.locator('[data-ameliorer]')).toHaveCount(enFeuille ? 1 : 0);
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-etoiles-${String(largeur)}.png` });
    const rond = (await vue.locator('[data-revisiter="clairiere-03"]').boundingBox())!;
    expect(Math.min(rond.width, rond.height), 'assez grand pour le doigt').toBeGreaterThanOrEqual(64);
    await vue.locator('[data-revisiter="clairiere-03"]').click();
    await expect(page.locator('[data-ecran="noeud"]')).toHaveAttribute('data-noeud', 'clairiere-03');
  });
}

test('T51 — le coffre dit combien d’exercices manquent pour la prochaine forme', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Formes');
  await choisirLeProfil(page, 'Formes');
  await page.locator('[data-vers="campement"]').click();
  await page.locator('[data-vers="coffre"]').first().click();
  await page.locator('[data-etat-lettre="suivante"]').click();
  await expect(page.locator('[data-detail-lettre]')).toHaveText(/Encore 5 exercices.*est à toi/u);
  if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-coffre.png` });
});

/** T58 — « il n'y a que 2 petits ronds, alors qu'il y a l'air d'avoir plus de demandes ». */
for (const [noeud, demandes] of [['volcan-21', 4], ['clairiere-01', 6], ['volcan-08', 8]] as const) {
  test(`T58 — ${noeud} : un rond par coloriage demandé`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 1100 });
    await appliquerReglagesLectureReels(page, 'Ronds');
    await entrerDansLeNoeud(page, noeud, 'Ronds');
    const ronds = page.locator('[data-progression-consignes] > span');
    await expect(ronds).toHaveCount(demandes);
    await expect(page.locator('[data-progression-consignes] > [data-etat="courante"]')).toHaveCount(1);
  });
}

/** T62, T63 — l'histoire en phrases : toutes les cases numérotées à l'écran, et le bon intitulé. */
for (const noeud of ['volcan-20', 'cite-des-histoires-24', 'cite-des-histoires-21']) for (const [largeur, hauteur] of [...FORMATS, [1280, 800]] as const) {
  test(`T62 — ${noeud} ${String(largeur)}×${String(hauteur)} : phrases et cases numérotées tiennent à l'écran`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await appliquerReglagesLectureReels(page, 'Phrases');
    await entrerDansLeNoeud(page, noeud, 'Phrases');
    await expect(page.locator('.activite-consigne-texte')).toHaveText('Range les phrases dans l’ordre de l’histoire.');
    await expect(page.locator('[data-repere-etape="chrono"]')).toContainText('phrases à ranger');
    if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-phrases-${noeud}-${String(largeur)}.png` });
    for (const fente of await page.locator('.chrono-fente').all()) await expect(fente).toBeInViewport({ ratio: 1 });
    for (const phrase of await page.locator('.chrono-vignette').all()) await expect(phrase).toBeInViewport({ ratio: 1 });
  });
}

/** T59 — un panier de phrases ne se présente pas comme un panier de mots. */
test('T59 — cite-des-histoires-42 : la consigne parle de phrases', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1100 });
  await appliquerReglagesLectureReels(page, 'Questions');
  await entrerDansLeNoeud(page, 'cite-des-histoires-42', 'Questions');
  // T88 : la question posée porte sur la phrase ; ni elle ni le titre ne parlent de mots.
  await expect(page.locator('[data-regle-du-moment="tri"]')).toContainText(/Est-ce une question\s?\?/u);
  for (const texte of ['[data-regle-du-moment="tri"]', '.activite-consigne-texte']) await expect(page.locator(texte)).not.toContainText(/\bmots?\b/u);
  if (process.env['SONDE_NOM'] !== undefined) await page.screenshot({ path: `bac-a-sable/phrase-etape/${process.env['SONDE_NOM']}-questions.png` });
});
