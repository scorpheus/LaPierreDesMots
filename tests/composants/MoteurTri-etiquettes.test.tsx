/**
 * Retour du parent du 18 déc. 2026 (tableau, T25 et E25, galeries-13) : « les textes dans les
 * cases comme "les mots avec la lettre f", il faut revoir leur positionnement, c'est pas simple a
 * lire ». Règle du parent n° 3 : les étiquettes se lisent du premier coup d'œil.
 *
 * Mesuré (sonde, 11 tri × 800×1100 et 1100×700, `bac-a-sable/chantier-fr/tri/sonde-etiquettes.jsonl`) :
 * deux critères qui ne diffèrent que d'une lettre (« … la lettre f » / « … la lettre v ») se
 * lisaient à l'identique, la lettre utile rejetée seule en bout de ligne. Ce qui DISTINGUE un panier
 * des autres se met en graisse (le même rendu que les mots cibles d'une consigne, `TexteSyllabe`),
 * jamais en couleur ni en taille : une seule taille de police dans une question (T19).
 *
 * La mise en page (centrage, respiration, pas de mot orphelin) se mesure dans le navigateur :
 * `tests/e2e/parcours-tri-etiquettes.spec.ts`.
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { moteurTri } from '@partage/moteurs/tri/moteur';
import { MoteurTri, motsQuiDistinguent } from '@client/moteurs/tri/MoteurTri';
import type { ContenuTri } from '@partage/moteurs/tri/types';
import type { Exercice, Habillage } from '@pierre/partage';
import type { ServicesJeu } from '@client/moteurs/types';

import { aleaDeTest, horlogeDeTest, lireJson, servicesDeTest } from '../configuration/preparation.js';

const habillage = lireJson<Habillage>('contenu/habillages/galeries/grottes.habillage.json');
const contenu = lireJson<Exercice>('contenu/exercices/galeries/grottes-fv-01.json').jeu.contenu as ContenuTri;

const services: ServicesJeu = {
  ...servicesDeTest(),
  haptique: { vibrer(): void {}, disponible: false },
  retour: {
    async depotCorrect(): Promise<void> {},
    async depotRefuse(): Promise<void> {},
    async palierFranchi(): Promise<void> {},
    reinitialiserSerie(): void {},
    animationsDesactivees: true,
  },
};

afterEach(() => {
  cleanup();
});

describe('tri — ce qui distingue un panier se voit (T25, E25)', () => {
  it('« les mots avec la lettre f » / « … v » : seules f et v sont en graisse', () => {
    const etat = moteurTri.creerEtat({ contenu, habillage, alea: aleaDeTest(), horloge: horlogeDeTest() });
    const { container } = render(
      <MoteurTri contenu={contenu} habillage={habillage} etat={etat} emettre={() => {}} services={services} animationsDesactivees />,
    );
    const graisses = [...container.querySelectorAll('.tri-panneau .zone-lecture')].map((zone) =>
      [...zone.querySelectorAll('[data-cible="oui"]')].map((mot) => mot.getAttribute('data-mot')),
    );
    expect(graisses).toEqual([['f'], ['v']]);
  });

  it('les mots communs à tous les paniers ne sont jamais en graisse ; au-delà de deux mots, rien', () => {
    // Les onze critères réels, mesurés le 18 déc.
    expect(motsQuiDistinguent(['le même son que dans « fille »', 'le même son que dans « montagne »', 'pas le même son que dans « fille »']))
      .toEqual([['fille'], ['montagne'], ['pas', 'fille']]);
    expect(motsQuiDistinguent(['la dernière lettre se dit', 'la dernière lettre ne se dit pas'])).toEqual([[], ['ne', 'pas']]);
    expect(motsQuiDistinguent(['les mots de couleur', 'les autres mots'])).toEqual([['de', 'couleur'], ['autres']]);
    // « avec la lettre » contre « qui n'ont pas de » : trop de mots diffèrent, la graisse ne
    // désignerait plus rien.
    expect(motsQuiDistinguent(['les mots avec la lettre s', "les mots qui n'ont pas de s"])).toEqual([[], []]);
    // Un seul panier : rien à distinguer.
    expect(motsQuiDistinguent(['les mots du renard'])).toEqual([[]]);
  });
});
