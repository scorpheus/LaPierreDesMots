/**
 * T87 (24 déc. 2026, le parent) : « le aide-moi dans cet exercice fonctionne que pour la première fois
 * […] mais pas la suite ». Une fois demandée, l'aide restait sur une réponse déjà trouvée, et un nouvel
 * appel ne faisait rien. Joué sur chaque exercice livré : à chaque geste, « Aide-moi ! » montre ce qui reste.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { initialiserRegistreMoteurs } from '@pierre/partage';
import type { AideProposee } from '@pierre/partage';
import { CAS_MOTEURS, monter, reduire } from './propriete-outils.js';

initialiserRegistreMoteurs();

interface EtatLu {
  readonly aide: AideProposee | null;
  readonly termineMs: number | null;
  readonly indexEtape?: number;
  readonly etapes?: readonly { readonly restantes: readonly string[] }[];
  readonly indexConsigne?: number;
  readonly consignes?: readonly {
    readonly ciblesRestantes?: readonly { readonly region: string; readonly couleur: string }[];
    readonly depotsRestants?: readonly { readonly element: string; readonly zone: string }[];
  }[];
  readonly zones?: readonly { readonly id: string; readonly centroide: readonly [number, number] }[];
  readonly trous?: readonly { readonly id: string; readonly attendu: string }[];
  readonly elements?: readonly { readonly id: string; readonly receptacleAttendu: string }[];
  readonly cartes?: readonly { readonly id: string; readonly paire: string }[];
  readonly indexLettre?: number;
  readonly indexTrait?: number;
  readonly lettres?: readonly { readonly traits: readonly { readonly id: string; readonly points: readonly (readonly [number, number])[] }[] }[];
}

/** Ce que l'aide doit pouvoir désigner maintenant, dans l'ordre où l'enfant peut le faire. */
function restantes(etat: EtatLu): readonly string[] {
  if (etat.lettres !== undefined) return (etat.lettres[etat.indexLettre ?? 0]?.traits ?? []).slice(etat.indexTrait ?? 0).map((t) => t.id);
  const consigne = etat.consignes?.[etat.indexConsigne ?? 0];
  if (consigne?.ciblesRestantes !== undefined) return consigne.ciblesRestantes.map((c) => c.region);
  if (consigne?.depotsRestants !== undefined) return consigne.depotsRestants.map((d) => d.zone);
  return etat.etapes?.[etat.indexEtape ?? 0]?.restantes ?? [];
}

/** Les gestes justes pour la première réponse qui reste. */
function bonsGestes(code: string, etat: EtatLu): readonly unknown[] {
  const id = restantes(etat)[0];
  const consigne = etat.consignes?.[etat.indexConsigne ?? 0];
  switch (code) {
    case 'attrape': return [{ type: 'toucher', cible: id }];
    case 'assemble': return [{ type: 'poser', bloc: id }];
    case 'chemin': return [{ type: 'avancer', caseVisee: id }];
    case 'chrono': return [{ type: 'numeroter', vignette: id }];
    case 'phrase': return [{ type: 'placer', etiquette: id }];
    case 'eclair': return [{ type: 'finExposition' }, { type: 'repondre', option: id }];
    case 'histoire': return [{ type: 'repondre', option: id }];
    case 'grave': return [{ type: 'graver', lettre: etat.trous?.find((t) => t.id === id)?.attendu }];
    case 'tri': return [
      { type: 'saisir', element: id },
      { type: 'deposer', element: id, receptacle: etat.elements?.find((e) => e.id === id)?.receptacleAttendu },
    ];
    case 'paires': return (etat.cartes ?? []).filter((c) => c.paire === id).map((c) => ({ type: 'retourner', carte: c.id }));
    case 'colorie': return [
      { type: 'choisirCouleur', couleur: consigne?.ciblesRestantes?.[0]?.couleur },
      { type: 'peindre', region: id },
    ];
    case 'place': return [
      { type: 'saisir', element: consigne?.depotsRestants?.[0]?.element },
      { type: 'deposer', point: etat.zones?.find((z) => z.id === id)?.centroide },
    ];
    case 'trace': {
      const geste = (etat.lettres?.[etat.indexLettre ?? 0]?.traits[etat.indexTrait ?? 0]?.points ?? [])
        .map((point, rang) => ({ point, instantMs: 1000 + rang * 40 }));
      return [
        { type: 'commencerGeste', echantillon: geste[0] },
        ...geste.slice(1).map((echantillon) => ({ type: 'prolongerGeste', echantillon })),
        { type: 'terminerGeste' },
      ];
    }
    default: throw new Error(`moteur sans geste : ${code}`);
  }
}

const RACINE = resolve('contenu/exercices');
const EXERCICES = readdirSync(RACINE, { recursive: true, encoding: 'utf8' })
  .filter((nom) => nom.endsWith('.json'))
  .map((nom) => JSON.parse(readFileSync(join(RACINE, nom), 'utf8')) as { id: string; jeu?: { moteur: string; contenu: unknown } });

// `libre` n'a pas de bonne réponse : rien à montrer.
const CAS = CAS_MOTEURS.filter((cas) => cas.code !== 'libre');

describe('T87 — « Aide-moi ! » montre toujours ce qui reste à faire', () => {
  for (const cas of CAS) {
    it(`${cas.code} : à chaque geste, dans tous les exercices livrés`, () => {
      const livres = EXERCICES.filter((e) => e.jeu?.moteur === cas.code);
      expect(livres.length, `des exercices ${cas.code} sont livrés`).toBeGreaterThan(0);
      for (const exercice of livres) {
        const { moteur, etatInitial, contexte } = monter({ ...cas, contenu: exercice.jeu?.contenu });
        let etat = etatInitial as EtatLu;
        const jouer = (action: unknown): void => { etat = reduire(moteur, etat, action, contexte) as EtatLu; };
        let gestes = 0;
        while (etat.termineMs === null) {
          expect(gestes, `${exercice.id} : l'exercice se termine`).toBeLessThan(200);
          jouer({ type: 'demanderAide' });
          // Colorie, Place et Trace disent d'abord, puis montrent au second appel.
          if (etat.aide?.niveau === 'indice') jouer({ type: 'demanderAide' });
          expect(etat.aide?.cible, `${exercice.id}, geste ${String(gestes + 1)} : l'aide vise ce qui reste`).toBe(restantes(etat)[0]);
          for (const action of bonsGestes(cas.code, etat)) jouer(action);
          if (etat.aide !== null && etat.aide.cible !== null) {
            expect(restantes(etat), `${exercice.id} : le repère quitte une réponse trouvée`).toContain(etat.aide.cible);
          }
          gestes += 1;
        }
      }
    });
  }
});
