// Sème, sur la base du banc de revue, un profil par état de progression qui change ce que l'enfant
// voit : chaque nouveau stade de Gobi, chaque fin de région (compagnon rallié), le début et la fin.
//
// Les tentatives passent par le VRAI serveur et la vraie API (`__test.chargerProfil` de la
// construction de test, qui refuse d'écrire si ses étoiles ne tombent pas juste). Le stade de
// Gobi, les compagnons et la carte sont donc calculés par le jeu, jamais par ce script.
// Idempotent : horloge figée, même graine — relancer ne crée ni doublon ni tentative en plus.
import { join } from 'node:path';

import { RACINE, noeudsDansLOrdre } from './commun.mjs';

const INSTANT = '2026-12-01T08:00:00Z';
const GRAINE = 20260801;
const AVATAR = { forme: 'rond', couleur: 'lagon', accessoire: null };
const NOMS_DE_REGION = {
  clairiere: 'Clairière', galeries: 'Galeries', 'foret-muette': 'Forêt', 'marais-jumeau': 'Marais',
  volcan: 'Volcan', 'cite-des-histoires': 'Cité',
};

async function lireMonde(url, prenom) {
  const profils = await (await fetch(`${url}/api/profils`)).json();
  const profil = profils.find((p) => p.prenom === prenom);
  if (profil === undefined) throw new Error(`semer : profil « ${prenom} » introuvable après création`);
  const monde = await (await fetch(`${url}/api/profils/${profil.id}/monde`)).json();
  return {
    id: profil.id,
    stade: monde.gobi.stade,
    formes: monde.gobi.formes.length,
    compagnons: monde.compagnons.filter((c) => c.rallieLe !== null).map((c) => c.code),
  };
}

/**
 * @param {string} url        serveur du banc (base durable) qui sert la construction de TEST.
 * @param {string} urlSonde   serveur jetable (base `:memory:`), même construction : la sonde y
 *                            repart de zéro à chaque lancement, sans rien laisser dans la base du banc.
 * @returns la liste des états semés, dans l'ordre de la progression.
 */
export async function semerEtats(url, urlSonde) {
  process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(RACINE, 'outils', 'navigateurs');
  const { chromium } = await import('@playwright/test');
  // L'activité libre (chaudron) n'est pas journalisée : elle ne compte pas dans la progression.
  const noeuds = noeudsDansLOrdre().filter((n) => n.moteur !== 'libre');
  const navigateur = await chromium.launch();
  try {
    async function preparer(adresse) {
      const page = await navigateur.newPage();
      await page.goto(`${adresse}/`);
      await page.waitForFunction(() => globalThis.__test !== undefined);
      await page.evaluate(({ instant, graine }) => {
        globalThis.__test.sauterAnimations();
        globalThis.__test.graine(graine);
        globalThis.__test.figerHorloge(instant);
      }, { instant: INSTANT, graine: GRAINE });
      return (prenom, liste) => page.evaluate((f) => globalThis.__test.chargerProfil(f), {
        id: `revue-${prenom}`, prenom, avatar: AVATAR, paletteVariante: 'clairiere',
        progression: liste.map((n) => ({ noeud: n.noeud, etoiles: 3 })),
      });
    }
    const chargerSonde = await preparer(urlSonde);
    const charger = await preparer(url);

    // 1. Une sonde qui avance d'un nœud à la fois (une tentative de plus par appel) : où le jeu
    //    change-t-il ce qu'il montre ?
    const sonde = 'Sonde';
    const parK = [];
    for (let k = 0; k <= noeuds.length; k += 1) {
      await chargerSonde(sonde, k === 0 ? [] : [noeuds[k - 1]]);
      parK.push(await lireMonde(urlSonde, sonde));
    }
    const ks = new Set([0, noeuds.length]);
    for (let k = 1; k <= noeuds.length; k += 1) {
      if (parK[k].stade !== parK[k - 1].stade) ks.add(k);
      const region = noeuds[k - 1].noeud.replace(/-\d{2}$/u, '');
      const suivante = noeuds[k]?.noeud.replace(/-\d{2}$/u, '');
      if (region !== suivante) ks.add(k);
    }

    // 2. Un profil par état retenu, nommé pour être reconnu d'un coup d'œil.
    const etats = [];
    for (const k of [...ks].sort((a, b) => a - b)) {
      const dernier = noeuds[k - 1];
      const region = dernier?.noeud.replace(/-\d{2}$/u, '');
      const finDeRegion = dernier !== undefined && noeuds[k]?.noeud.replace(/-\d{2}$/u, '') !== region;
      const prenom = k === 0 ? 'Revue 00 début'
        : `Revue ${String(k).padStart(2, '0')} ${finDeRegion ? `fin ${NOMS_DE_REGION[region] ?? region}` : `après ${dernier.numero}`}`;
      await charger(prenom, noeuds.slice(0, k));
      const monde = await lireMonde(url, prenom);
      if (monde.stade !== parK[k].stade) throw new Error(`semer : ${prenom} au stade ${monde.stade}, la sonde disait ${parK[k].stade}`);
      etats.push({ prenom, ...monde, noeudsFaits: k, dernier: dernier?.numero ?? null });
    }
    return { etats, courbe: parK.map((e, k) => ({ k, stade: e.stade, formes: e.formes, compagnons: e.compagnons })) };
  } finally {
    await navigateur.close();
  }
}
