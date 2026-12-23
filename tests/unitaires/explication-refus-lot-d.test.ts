/**
 * T81, T83, T84 — après une erreur, Gobi dit quoi regarder. Moteurs `phrase` et `place`.
 *
 * Tous les exercices LIVRÉS (et les six brouillons « placer »), et toutes les mauvaises réponses que
 * l'écran laisse donner, par le vrai réducteur : une phrase pour chacune, 60 caractères, mots permis,
 * jamais la bonne réponse, et VRAIE — ce qu'elle affirme est revérifié depuis le contenu.
 */
import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ContexteMoteur, Exercice, Habillage } from '@pierre/partage';
import { moteurPhrase } from '@partage/moteurs/phrase/moteur';
import { moteurPlace } from '@partage/moteurs/place/moteur';
import { expliquerRefusPhrase } from '@partage/moteurs/phrase/explication';
import { expliquerRefusPlace, lieuDeZone } from '@partage/moteurs/place/explication';
import type { ContenuPhrase, EtatPhrase } from '@partage/moteurs/phrase/types';
import type { ContenuPlace, EtatPlace } from '@partage/moteurs/place/types';
import { estAuLexique, estUnNomDuMonde } from '../../scripts/generer-phonologie.mjs';
import { aleaDeTest, horlogeDeTest, lireJson } from '../configuration/preparation.js';
import { MOTS_DE_GOBI } from '../configuration/mots-de-gobi.js';

const habillage = {} as Habillage;
const outils = { alea: aleaDeTest(), horloge: horlogeDeTest() };
const BROUILLONS = 'contenu/brouillons/place-2026-12-23/exercices';

function exercices<T>(moteur: string, racines: readonly string[]): readonly { readonly nom: string; readonly contenu: T }[] {
  return racines.filter((racine) => existsSync(racine)).flatMap((racine) =>
    readdirSync(racine, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ nom: f.replace(/\\/gu, '/'), exercice: lireJson<Exercice>(`${racine}/${f}`) }))
      .filter(({ exercice }) => String(exercice.jeu.moteur) === moteur)
      .map(({ nom, exercice }) => ({ nom, contenu: exercice.jeu.contenu as T })));
}

/** Longueur, mots, ton : ce que toute phrase de Gobi doit tenir. `duContenu` : ses mots sont permis. */
function verifierLaPhrase(texte: string | null, ou: string, duContenu: string): asserts texte is string {
  expect(texte, `${ou} : aucune phrase`).not.toBeNull();
  const phrase = texte ?? '';
  expect(phrase.length, `${ou} : « ${phrase} »`).toBeLessThanOrEqual(60);
  expect(phrase, ou).toMatch(/[.!?]$/u);
  expect(phrase, ou).not.toMatch(/\b(?:faux|fausse|raté|erreur|mauvais|non)\b/iu);
  const permis = new Set([...MOTS_DE_GOBI, ...(duContenu.toLocaleLowerCase('fr-FR').match(/\p{L}+/gu) ?? [])]);
  for (const mot of phrase.toLocaleLowerCase('fr-FR').match(/\p{L}+/gu) ?? []) {
    if (mot.length === 1 || permis.has(mot)) continue;
    expect(estAuLexique(mot) || estUnNomDuMonde(mot), `${ou} : « ${mot} » hors de la liste CE1`).toBe(true);
  }
}

const DE_PHRASE = exercices<ContenuPhrase>('phrase', ['contenu/exercices']);

/** Chaque étape, à chaque avancement : les cases remplies depuis le début, puis dans le désordre. */
function etatsDeJeu(contenu: ContenuPhrase): readonly EtatPhrase[] {
  const vus: EtatPhrase[] = [];
  let etat = moteurPhrase.creerEtat({ contenu, habillage, ...outils } as ContexteMoteur<ContenuPhrase>);
  for (const consigne of contenu.consignes) {
    const poser = (depart: EtatPhrase, rang: number): EtatPhrase =>
      moteurPhrase.reduire(depart, { type: 'placer', etiquette: consigne.ordre[rang] ?? '', case: rang }, outils);
    // Une seule case remplie, n'importe laquelle : l'enfant commence où il veut.
    if (consigne.ordre.length > 2) consigne.ordre.forEach((_, rang) => vus.push(poser(etat, rang)));
    consigne.ordre.forEach((_, rang) => { vus.push(etat); etat = poser(etat, rang); });
  }
  return vus;
}

describe('T83 — un mot mal posé : Gobi parle de ce mot et de cette case', () => {
  it('porte sur les treize exercices livrés', () => {
    expect(DE_PHRASE.length).toBeGreaterThanOrEqual(13);
  });

  it.each(DE_PHRASE)('$nom', ({ nom, contenu }) => {
    let essais = 0;
    const texteDuContenu = JSON.stringify(contenu);
    for (const etat of etatsDeJeu(contenu)) {
      const etape = etat.etapes[etat.indexEtape];
      if (etape === undefined) continue;
      const mots = etape.solution.map((id) => contenu.etiquettes.find((e) => e.id === id)?.mot ?? '');
      const restantes = contenu.etiquettes.filter((e) => etat.acquis[e.id] === undefined
        && (etape.solution.includes(e.id) || e.intrus));
      for (const etiquette of restantes) {
        for (let rang = 0; rang < etape.solution.length; rang += 1) {
          const attendue = etape.solution[rang] ?? '';
          if (etat.acquis[attendue] !== undefined || mots[rang] === etiquette.mot) continue;
          const apres = moteurPhrase.reduire(etat, { type: 'placer', etiquette: etiquette.id, case: rang }, outils);
          expect(apres.dernierRefus?.etiquette, 'le réducteur refuse bien cette pose').toBe(etiquette.id);
          const texte = expliquerRefusPhrase(etat, etiquette.id, rang);
          const ou = `${nom}, « ${etiquette.mot} » dans la case ${String(rang + 1)}`;
          verifierLaPhrase(texte, ou, texteDuContenu);
          essais += 1;
          // La bonne réponse n'est jamais dite : Gobi ne cite que le mot essayé et son voisin déjà posé.
          const cite = /« (.+?) »/u.exec(texte)?.[1] ?? '';
          const voisin = mots[rang - 1] ?? '';
          expect(['', '?', '!', etiquette.mot, `${voisin} ${etiquette.mot}`], `${ou} : ${texte}`).toContain(cite);
          if (cite === `${voisin} ${etiquette.mot}`) {
            expect(etat.acquis[etape.solution[rang - 1] ?? ''], ou).toBeDefined();
          }
          // Et la phrase dit vrai.
          if (texte.startsWith('Une phrase commence')) {
            expect(rang === 0 && /^\p{Lu}/u.test(mots[0] ?? '') && !/^\p{Lu}/u.test(etiquette.mot), ou).toBe(true);
          } else if (texte.startsWith('Une phrase finit')) {
            expect(rang === mots.length - 1 && /[.!?]$/u.test(mots.at(-1) ?? '') && !/[.!?]$/u.test(etiquette.mot), ou).toBe(true);
          } else if (texte.startsWith('Le point')) {
            expect(rang < mots.length - 1 && /[.!?]$/u.test(etiquette.mot), ou).toBe(true);
          } else if (texte.startsWith('La majuscule')) {
            expect(rang > 0 && /^\p{Lu}/u.test(etiquette.mot) && etiquette.mot === mots[0], ou).toBe(true);
          } else {
            const seul = `« ${etiquette.mot} » ne va pas ici.`;
            const avecVoisin = `« ${mots[rang - 1] ?? ''} ${etiquette.mot} » ne va pas ici.`;
            expect([seul, avecVoisin].some((debut) => texte.startsWith(debut)), `${ou} : ${texte}`).toBe(true);
          }
        }
      }
    }
    expect(essais).toBeGreaterThan(0);
  });

  it('ne dit rien quand la case est déjà prise ou le mot juste', () => {
    const contenu = DE_PHRASE[0]?.contenu as ContenuPhrase;
    const ordre = contenu.consignes[0]?.ordre ?? [];
    const depart = moteurPhrase.creerEtat({ contenu, habillage, ...outils } as ContexteMoteur<ContenuPhrase>);
    expect(expliquerRefusPhrase(depart, ordre[0] ?? '', 0)).toBeNull();
    const pose = moteurPhrase.reduire(depart, { type: 'placer', etiquette: ordre[0] ?? '', case: 0 }, outils);
    expect(expliquerRefusPhrase(pose, ordre[1] ?? '', 0)).toBeNull();
    expect(expliquerRefusPhrase(depart, 'inconnue', 0)).toBeNull();
  });
});

const DE_PLACE = exercices<ContenuPlace>('place', ['contenu/exercices', BROUILLONS]);
const RELATION_DITE = { dans: 'dans', sur: 'sur', sous: 'sous', 'a-cote-de': 'à côté', devant: 'devant', derriere: 'derrière', entre: 'entre', 'au-dessus': 'au-dessus', 'en-dessous': 'en dessous' } as const;

describe('T84 — un dessin mal placé : Gobi lit ce que l’enfant a fait', () => {
  it.each(DE_PLACE)('$nom', ({ nom, contenu }) => {
    let essais = 0;
    let etat: EtatPlace = moteurPlace.creerEtat({ contenu, habillage, ...outils } as ContexteMoteur<ContenuPlace>);
    for (const consigne of contenu.consignes) {
      const depot = consigne.depots[0];
      const bonneZone = contenu.zones.find((z) => z.id === depot?.zone);
      if (depot === undefined || bonneZone === undefined) throw new Error(`${nom} : consigne sans dépôt`);
      for (const element of contenu.reserve.filter((e) => etat.places[e.id] === undefined)) {
        for (const zone of contenu.zones) {
          if (element.id === depot.element && zone.id === depot.zone) continue;
          if (Object.values(etat.places).includes(zone.id)) continue;
          const tenu = moteurPlace.reduire(etat, { type: 'saisir', element: element.id }, outils);
          const apres = moteurPlace.reduire(tenu, { type: 'deposer', point: zone.centroide }, outils);
          const texte = expliquerRefusPlace(contenu, apres.dernierRefus);
          const ou = `${nom}, ${element.libelle} ${lieuDeZone(zone)}`;
          verifierLaPhrase(texte, ou, JSON.stringify(contenu));
          essais += 1;
          expect(texte, ou).toContain(` est ${RELATION_DITE[zone.relation]}`);
          expect(texte, ou).toContain(zone.libelle.replace(/^à côté /u, ''));
          expect(texte, ou).toContain(element.libelle.replace(/^(?:une?|le|la|l’)\s*/u, ''));
          expect(texte, ou).not.toMatch(/\bun[e]? |à côté de à|de le |de les /u);
          if (zone.id !== bonneZone.id) expect(texte, ou).not.toContain(` ${lieuDeZone(bonneZone)}.`);
        }
      }
      etat = moteurPlace.reduire(etat, { type: 'saisir', element: depot.element }, outils);
      etat = moteurPlace.reduire(etat, { type: 'deposer', point: bonneZone.centroide }, outils);
    }
    expect(etat.termineMs).not.toBeNull();
    expect(essais).toBeGreaterThan(10);
  });

  it('accorde et élide : « Pose-la », « l’ours »', () => {
    const contenu = DE_PLACE.find(({ nom }) => nom.includes('echo-conte'))?.contenu as ContenuPlace;
    const lire = (index: number): string => {
      let etat = moteurPlace.creerEtat({ contenu, habillage, ...outils } as ContexteMoteur<ContenuPlace>);
      for (let rang = 0; rang < index; rang += 1) {
        const depot = contenu.consignes[rang]?.depots[0];
        const zone = contenu.zones.find((z) => z.id === depot?.zone);
        etat = moteurPlace.reduire(etat, { type: 'saisir', element: depot?.element ?? '' }, outils);
        etat = moteurPlace.reduire(etat, { type: 'deposer', point: zone?.centroide ?? [0, 0] }, outils);
      }
      return JSON.stringify(moteurPlace.reduire(etat, { type: 'demanderAide' }, outils).aide);
    };
    expect(lire(1)).toContain('l’ours');
    expect(lire(1)).not.toMatch(/l’ ours|le ours/u);
    expect(lire(2)).toContain('Pose-la dans l’eau');
    expect(lire(0)).toContain('Pose-le sur le banc');
  });
});
