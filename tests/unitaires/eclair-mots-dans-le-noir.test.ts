/**
 * T88 — les mots qui dorment dans le noir (`client/src/moteurs/eclair/mots-dans-le-noir.ts`).
 *
 * Le noir se remplit avec les mots d'autres questions : la garde est qu'il n'y ait JAMAIS une deuxième bonne
 * réponse, sur tous les exercices livrés et sur plusieurs parties.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { lieuEclair } from '@client/moteurs/eclair/lieux';
import { motsDansLeNoir } from '@client/moteurs/eclair/mots-dans-le-noir';
import { motifsDeRangs } from '@partage/moteurs/commun/melange';
import { moteurEclair } from '@partage/moteurs/eclair/moteur';
import type { ContenuEclair } from '@partage/moteurs/eclair/types';
import type { Exercice, Habillage } from '@pierre/partage';
import { aleaDeTest, horlogeDeTest } from '../configuration/preparation.js';

const RACINE = 'contenu/exercices';
const EXERCICES = readdirSync(RACINE, { recursive: true }).map(String).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(RACINE, f), 'utf8')) as Exercice)
  .filter((e) => e.jeu.moteur === 'eclair');

describe('T88 — éclair : les mots dans le noir', () => {
  it('lit les neuf exercices livrés', () => { expect(EXERCICES.length).toBeGreaterThanOrEqual(9); });

  for (const exercice of EXERCICES) {
    const contenu = exercice.jeu.contenu as unknown as ContenuEclair;
    const lieu = lieuEclair(String(exercice.jeu.habillage));
    const parties = [1, 2, 3, 4, 5].map((graine) => {
      const etat = moteurEclair.creerEtat({
        contenu, habillage: {} as Habillage, alea: aleaDeTest(graine), horloge: horlogeDeTest(`2026-12-24T10:0${String(graine)}:00.000Z`),
      });
      return { etat, mots: motsDansLeNoir(contenu, etat, lieu.large.mots.length) };
    });
    const libelle = (id: string): string => contenu.options.find((o) => o.id === id)?.libelle ?? '';

    it(`${exercice.id} : cinq ou six mots, toutes les réponses de la question, jamais deux bonnes`, () => {
      for (const { mots } of parties) contenu.consignes.forEach((consigne, rang) => {
        const ici = mots[rang] ?? [];
        expect(ici.length).toBeGreaterThanOrEqual(5);
        expect(ici.length).toBeLessThanOrEqual(lieu.large.mots.length);
        expect(new Set(ici.map(libelle)).size, 'aucun mot écrit deux fois').toBe(ici.length);
        for (const option of consigne.options) expect(ici).toContain(option);
        const chercheUnSon = libelle(consigne.reponse) !== consigne.mot;
        const ajoutes = ici.filter((id) => !consigne.options.includes(id));
        for (const id of ajoutes) {
          if (chercheUnSon) expect(consigne.mot, `« ${libelle(id)} » dans « ${consigne.mot} »`).not.toContain(libelle(id));
          else expect(libelle(id)).not.toBe(consigne.mot);
        }
      });
    });

    it(`${exercice.id} : la réponse change de place d’une question à l’autre, et d’une partie à l’autre`, () => {
      const rangs = parties.map(({ mots }) => contenu.consignes.map((c, rang) => mots[rang]?.indexOf(c.reponse)));
      expect(new Set(rangs.map((r) => r.join())).size).toBeGreaterThan(1);
    });

    // T77 — la règle commune, sur ce que l'enfant VOIT : l'ordre du moteur est rebrassé avec les mots ajoutés.
    it(`${exercice.id} : ni trois fois la même place, ni une alternance ; deux fois de suite reste possible`, () => {
      let deuxDeSuite = 0;
      for (let graine = 1; graine <= 300; graine += 1) {
        const etat = moteurEclair.creerEtat({
          contenu, habillage: {} as Habillage, alea: aleaDeTest(graine), horloge: horlogeDeTest('2026-12-24T10:00:00.000Z'),
        });
        for (const places of [lieu.large, lieu.etroit, lieu.petit].map((d) => d.mots.length)) {
          const rangs = motsDansLeNoir(contenu, etat, places).map((mots, i) => mots.indexOf(contenu.consignes[i]?.reponse ?? ''));
          expect(motifsDeRangs(rangs), `graine ${String(graine)} : ${rangs.join(' ')}`).toBe(0);
          if (rangs.some((rang, i) => i > 0 && rang === rangs[i - 1])) deuxDeSuite += 1;
        }
      }
      // L'interdire dirait à l'enfant où la réponse n'est pas.
      expect(deuxDeSuite).toBeGreaterThan(90);
    });

    it(`${exercice.id} : une partie reprise retrouve ses mots à leur place`, () => {
      const { etat, mots } = parties[0] as (typeof parties)[number];
      const plusLoin = moteurEclair.reduire(etat, { type: 'repondre', option: contenu.consignes[0]?.reponse ?? '' },
        { alea: aleaDeTest(99), horloge: horlogeDeTest() });
      expect(motsDansLeNoir(contenu, plusLoin, lieu.large.mots.length)).toEqual(mots);
    });
  }
});
