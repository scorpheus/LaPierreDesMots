/**
 * T88 — À CHAQUE SAUT, UN SEUL BON MOT ET AU MOINS UN LEURRE.
 *
 * Un mot qui suit la règle, mais prévu plus tard dans le parcours, pouvait toucher la case de l'enfant : il
 * lisait juste et le jeu comptait une erreur. Le plateau tiré ne met plus jamais ces deux cases côte à côte.
 * La règle du jeu, le journal et la reprise ne changent pas : seul le tirage du plateau écarte ces dessins.
 */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { creerAlea } from '@partage/alea';
import { moteurChemin } from '@partage/moteurs/chemin/moteur';
import { preparerPlateauChemin } from '@partage/moteurs/chemin/plateau';
import type { ContenuChemin, EtatChemin } from '@partage/moteurs/chemin/types';

import { horlogeDeTest, lireJson } from '../configuration/preparation.js';

interface Exercice { readonly id: string; readonly jeu: { readonly moteur: string; readonly contenu: ContenuChemin } }

const exercices = readdirSync('contenu/exercices', { recursive: true }).map(String).filter((f) => f.endsWith('.json'))
  .map((f) => lireJson<Exercice>(`contenu/exercices/${f.replaceAll('\\', '/')}`))
  .filter((e) => e.jeu.moteur === 'chemin');

describe('T88 — les choix d’un saut', () => {
  it('les sept chemins sont là', () => { expect(exercices).toHaveLength(7); });

  it.each(exercices.map((e) => [e.id, e.jeu.contenu] as const))('%s', (_id, contenu) => {
    for (let graine = 1; graine <= 80; graine += 1) {
      const contexte = { alea: creerAlea(graine), horloge: horlogeDeTest() };
      let etat: EtatChemin = moteurChemin.creerEtat({ contenu, habillage: {} as never, ...contexte });
      const partie = { ...contenu, cases: etat.cases };
      for (const [index, consigne] of contenu.consignes.entries()) for (const attendue of consigne.parcours) {
        const ici = preparerPlateauChemin(partie, index).cases.find((c) => c.id === etat.position);
        const choix = (ici?.voisines ?? []).filter((id) => !etat.visiteesEtape.includes(id));
        const ou = `graine ${String(graine)}, ${consigne.id}, vers ${attendue}`;
        // Le bon mot est là, et c'est le seul du parcours : lire juste ne coûte jamais une erreur.
        expect(choix.filter((id) => consigne.parcours.includes(id)), ou).toEqual([attendue]);
        expect(choix.length, `${ou} : un vrai choix`).toBeGreaterThanOrEqual(2);
        etat = moteurChemin.reduire(etat, { type: 'avancer', caseVisee: attendue }, contexte);
      }
      expect(etat.termineMs).not.toBeNull();
      expect(etat.etapes.every((e) => e.nbErreurs === 0)).toBe(true);
    }
  });
});
