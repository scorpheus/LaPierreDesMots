/**
 * T20, DÉCISION DU PARENT DU 18 DÉC. 2026 : « Sur demande seulement ».
 *
 * La question posée : « si l'enfant ne touche rien pendant 45 secondes, la bonne réponse se met à
 * briller en bleu (c'était le « chat » bleu qui donnait la réponse dans E08). Que veux-tu ? »
 * Réponse : « Sur demande seulement ».
 *
 * Avant, `niveauAideSuivant` (`partage/src/moteurs/commun/aide.ts`) faisait monter le palier tout
 * seul : 45 s sans geste → `indice`, 2 erreurs → `indice`, 3 erreurs ou 30 s de plus →
 * `demonstration`, où la cible brille. Ce fichier garde l'inverse, sur les treize moteurs qui ont
 * une aide : ni le temps, ni les erreurs ne font monter le palier ; seul le bouton de Gobi le fait.
 *
 * La relecture de la consigne (`relectureMs`, 20 s) n'est PAS une aide : elle reste.
 */
import { describe, expect, test } from 'vitest';

import {
  aideDemandeeSuivante,
  niveauAideSuivant,
  type EtatAidable,
} from '../../partage/src/moteurs/commun/aide.js';
import { DELAIS_AIDE_PAR_DEFAUT } from '../../partage/src/moteurs/commun/delais.js';
import { moteurColorie } from '../../partage/src/moteurs/colorie/moteur.js';
import type { ContenuColorie, EtatColorie } from '../../partage/src/moteurs/colorie/types.js';
import type { Exercice, Habillage } from '@pierre/partage';

import {
  CHEMIN_EXERCICE_ECOLE,
  aleaDeTest,
  habillageEcole,
  horlogeDeTest,
  lireJson,
} from '../configuration/preparation.js';
import { CAS_MOTEURS, monter, reduire } from './propriete-outils.js';

const CAS_AVEC_AIDE = CAS_MOTEURS.filter((cas) => cas.code !== 'libre');

describe('T20 — le socle ne fait plus monter l’aide tout seul', () => {
  const base: EtatAidable = {
    nbErreurs: 0,
    niveauAide: 'aucune',
    debutMs: 0,
    derniereActionMs: 0,
    instantIndiceMs: null,
  };

  test('ni 10 minutes sans geste, ni 10 erreurs ne donnent un palier', () => {
    expect(niveauAideSuivant(base, 600_000, DELAIS_AIDE_PAR_DEFAUT)).toBe('aucune');
    expect(niveauAideSuivant({ ...base, nbErreurs: 10 }, 1, DELAIS_AIDE_PAR_DEFAUT)).toBe('aucune');
  });

  test('un indice DEMANDÉ ne devient pas démonstration avec le temps ou les erreurs', () => {
    const demande: EtatAidable = { ...base, niveauAide: 'indice', instantIndiceMs: 0, nbErreurs: 10 };
    expect(niveauAideSuivant(demande, 600_000, DELAIS_AIDE_PAR_DEFAUT)).toBe('indice');
  });

  test('le palier courant n’est jamais retiré (monotonie, R14)', () => {
    const montre: EtatAidable = { ...base, niveauAide: 'demonstration', instantIndiceMs: 0 };
    expect(niveauAideSuivant(montre, 600_000, DELAIS_AIDE_PAR_DEFAUT)).toBe('demonstration');
  });

  test('chaque appui sur Gobi monte d’un palier, et plafonne à la démonstration', () => {
    expect(aideDemandeeSuivante('aucune')).toBe('indice');
    expect(aideDemandeeSuivante('indice')).toBe('demonstration');
    expect(aideDemandeeSuivante('demonstration')).toBe('demonstration');
  });

  test.each(CAS_AVEC_AIDE)('$code : attendre 45 s, puis 2 min, ne propose aucune aide', (cas) => {
    const { moteur, etatInitial, contexte } = monter(cas);
    let etat = etatInitial;
    for (const secondes of [21, 25, 31, 60, 120]) {
      contexte.horloge.avancer({ secondes });
      etat = reduire(moteur, etat, { type: 'battementHorloge' }, contexte);
      expect(moteur.aideProposee(etat as never), `${cas.code} : aide spontanée`).toBeNull();
    }
    const demandee = reduire(moteur, etat, { type: 'demanderAide' }, contexte);
    expect(moteur.aideProposee(demandee as never), `${cas.code} : Gobi ne répond pas`).not.toBeNull();
  });
});

describe('T20 — colorie : la région ne brille que si l’enfant le demande', () => {
  const exercice = lireJson<Exercice>(CHEMIN_EXERCICE_ECOLE);
  const contenu = exercice.jeu.contenu as ContenuColorie;
  const habillage: Habillage = habillageEcole();

  function partie() {
    const alea = aleaDeTest();
    const horloge = horlogeDeTest();
    const etat = moteurColorie.creerEtat({ contenu, habillage, alea, horloge });
    const jouer = (e: EtatColorie, ...actions: Parameters<typeof moteurColorie.reduire>[1][]) =>
      actions.reduce((c, a) => moteurColorie.reduire(c, a, { alea, horloge }), e);
    return { etat, jouer, horloge };
  }

  test('cinq erreurs sur la consigne active ne montrent rien', () => {
    const { etat: depart, jouer } = partie();
    const cible = depart.consignes[0]!.ciblesRestantes[0]!;
    const fausse = contenu.nuancierAutorise.find((c) => c !== cible.couleur)!;
    let etat = jouer(depart, { type: 'choisirCouleur', couleur: fausse });
    for (let i = 0; i < 5; i += 1) etat = jouer(etat, { type: 'peindre', region: cible.region });
    expect(etat.consignes[0]!.nbErreurs).toBe(5);
    expect(etat.niveauAide).toBe('aucune');
    expect(etat.aide).toBeNull();
  });

  test('premier appui : l’indice (les mots-clés) ; deuxième appui : la région attendue brille', () => {
    const { etat: depart, jouer, horloge } = partie();
    const cible = depart.consignes[0]!.ciblesRestantes[0]!;
    let etat = jouer(depart, { type: 'demanderAide' });
    expect(etat.aide?.niveau).toBe('indice');
    expect(etat.aide?.cible).toBeNull();

    horloge.avancer({ secondes: 120 });
    etat = jouer(etat, { type: 'battementHorloge' });
    expect(etat.aide?.niveau, 'la démonstration est arrivée sans appui').toBe('indice');

    etat = jouer(etat, { type: 'demanderAide' });
    expect(etat.aide?.niveau).toBe('demonstration');
    expect(etat.aide?.cible).toBe(cible.region);
    expect(moteurColorie.resume(etat).aideUtilisee).toBe('demonstration');
  });
});
