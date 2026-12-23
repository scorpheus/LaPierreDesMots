/**
 * T81 et T82 — dans une histoire, chaque question livrée a sa phrase à relire, et Gobi parle de la
 * réponse donnée sans jamais donner la bonne (Docs/francais-t80-t85-2026-12-23.md).
 */
import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { explicationHistoire, passagesARelire } from '@partage/moteurs/histoire/explication';
import type { ContenuHistoire } from '@partage/moteurs/histoire/types';
import { estAuLexique, estUnNomDuMonde } from '../../scripts/generer-phonologie.mjs';
import { lireJson } from '../configuration/preparation.js';
import { MOTS_DE_GOBI } from '../configuration/mots-de-gobi.js';

const histoires = readdirSync('contenu/exercices', { recursive: true }).map(String)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, jeu: lireJson<{ jeu: { moteur: string; contenu: ContenuHistoire } }>(`contenu/exercices/${f.replaceAll('\\', '/')}`).jeu }))
  .filter(({ jeu }) => jeu.moteur === 'histoire')
  .map(({ f, jeu }) => ({ f, contenu: jeu.contenu }));
const questions = histoires.flatMap(({ f, contenu }) => contenu.questions.map((question) => ({ f, contenu, question })));

describe('la phrase du récit à relire', () => {
  it('existe pour chacune des questions livrées, entière et mot pour mot dans le récit', () => {
    expect(histoires.length).toBeGreaterThanOrEqual(14);
    expect(questions.length).toBeGreaterThanOrEqual(75);
    for (const { f, contenu, question } of questions) {
      const ou = `${f} ${question.id}`;
      const phrases = question.aRelire ?? [];
      expect(phrases.length, `${ou} : une phrase, deux au plus`).toBeGreaterThanOrEqual(1);
      expect(phrases.length, ou).toBeLessThanOrEqual(2);
      const passages = passagesARelire(contenu.recit, question);
      expect(passages.map((p) => contenu.recit.slice(p.debut, p.fin)), `${ou} : dans l'ordre du récit`).toEqual(phrases);
      for (const phrase of phrases) {
        const debut = contenu.recit.indexOf(phrase);
        expect(contenu.recit.indexOf(phrase, debut + 1), `${ou} : une seule fois dans le récit`).toBe(-1);
        expect(contenu.recit.slice(0, debut), `${ou} : commence avec une phrase`).toMatch(/(^|[.!?…»] )$/u);
        expect(phrase, `${ou} : finit avec la phrase`).toMatch(/[.!?…]( »)?$/u);
        expect(contenu.recit.slice(debut + phrase.length), `${ou} : le guillemet reste avec elle`).toMatch(/^($| [^»])/u);
      }
    }
  });

  it('n’allume rien quand la question n’en dit rien', () => {
    expect(passagesARelire('Le loup dort.', {})).toEqual([]);
    expect(passagesARelire('Le loup dort.', undefined)).toEqual([]);
  });
});

describe('ce que Gobi dit d’une mauvaise réponse', () => {
  const dites = questions.flatMap(({ f, contenu, question }) => {
    const libelle = (id: string): string => contenu.options.find((o) => o.id === id)!.libelle;
    return question.options.filter((id) => id !== question.reponse).flatMap((id) => [true, false].map((visible) => ({
      ou: `${f} ${question.id} ${id}`, visible, donnee: libelle(id), bonne: libelle(question.reponse),
      nb: question.aRelire?.length ?? 0, phrase: explicationHistoire(libelle(id), question.aRelire?.length ?? 0, visible), contenu, question,
    })));
  });

  it('parle de la réponse donnée, jamais de la bonne, en 60 caractères', () => {
    expect(dites.length).toBeGreaterThan(200);
    for (const { ou, phrase, donnee, bonne } of dites) {
      expect(phrase.length, `${ou} : ${phrase}`).toBeLessThanOrEqual(60);
      expect(phrase, ou).toContain(`« ${donnee} »`);
      expect(phrase, ou).not.toContain(`« ${bonne} »`);
      expect(phrase, ou).not.toMatch(/\b(faux|fausse|raté|erreur)\b/iu);
    }
  });

  it('dit vrai : une ou deux phrases jaunes, et aucune quand l’histoire est cachée', () => {
    for (const { ou, phrase, visible, nb } of dites) {
      const attendu = !visible ? 'Relis l’histoire.' : nb === 1 ? 'Relis la phrase jaune.' : 'Relis les phrases jaunes.';
      expect(phrase.endsWith(attendu), `${ou} : ${phrase}`).toBe(true);
    }
    expect(explicationHistoire('le chat', 0, true)).toBe('Ce n’est pas « le chat ». Relis l’histoire.');
    expect(explicationHistoire('le chat', 1, true)).toBe('Ce n’est pas « le chat ». Relis la phrase jaune.');
    expect(explicationHistoire('x'.repeat(80), 1, true)).toBe('Relis la phrase jaune.');
  });

  it('n’emploie que des mots permis', () => {
    const hors = new Set<string>();
    for (const { phrase, contenu, question } of dites) {
      const textes = [contenu.titre, contenu.recit, question.texte, ...contenu.options.map((o) => o.libelle)].join(' ').toLowerCase();
      const siens = new Set(textes.match(/\p{L}{2,}/gu));
      for (const mot of phrase.toLowerCase().match(/\p{L}{2,}/gu) ?? []) {
        if (!estAuLexique(mot) && !estUnNomDuMonde(mot) && !MOTS_DE_GOBI.includes(mot) && !siens.has(mot)) hors.add(mot);
      }
    }
    expect([...hors]).toEqual([]);
  });
});

describe('les dessins des bonnes réponses', () => {
  it('sont des images déjà sur le disque, entières dans le décor', () => {
    const dessins = questions.flatMap(({ f, question }) => (question.dessin === undefined ? [] : [{ f, d: question.dessin }]));
    expect(dessins.length).toBeGreaterThan(15);
    for (const { f, d } of dessins) {
      expect(existsSync(`contenu/${String(d.asset)}`), `${f} : ${String(d.asset)}`).toBe(true);
      expect(d.x - d.largeur / 2, f).toBeGreaterThanOrEqual(0);
      expect(d.x + d.largeur / 2, f).toBeLessThanOrEqual(100);
    }
  });
});
