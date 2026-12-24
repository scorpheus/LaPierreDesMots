/**
 * `moteurAssemble` — la mécanique pure de `assemble`. Lot L2-E.
 *
 * Faire glisser des blocs-syllabes pour former un mot. L'ordre fait partie de la réponse.
 *
 * Aucun DOM, aucun `setTimeout`, aucun `Date.now`, aucun `Math.random` : le temps entre par
 * `ContexteMoteur.horloge` et mûrit par `battementHorloge` (§ 4.8, règle 3).
 *
 * QUATRE RÈGLES DURES, opposables en revue (§ 4.8) :
 *   1. les cinq membres de `Moteur` sont déclarés en **syntaxe de méthode** — en
 *      propriété-fonction, `MoteurQuelconque` cesse d'être assignable et les deux registres
 *      ne compilent plus (contrat v1 § 4.1, note normative) ;
 *   2. `resume().reussi` vaut **toujours `true`** (R14) — `false` est structurellement
 *      inatteignable, et l'écrire ferait naître le seul écran d'échec possible du dépôt ;
 *   3. l'escalade d'aide vient de `../commun/aide.js`, jamais réimplantée ;
 *   4. le barème d'étoiles n'est pas ici : `calculerEtoiles` en est le seul dépositaire.
 */

import {
  DELAIS_AIDE_PAR_DEFAUT,
  aideApresReussite,
  aideLaPlusHaute,
  construireAide,
  memeAide,
  motifsDeSuites,
  niveauAideSuivant,
  progressionDepuisEtapes,
  relecturesDues,
  resumeDepuisEtapes,
  tirerSansMotif,
} from '../commun/index.js';
import type {
  AideProposee,
  ContexteMoteur,
  EntreeMoteur,
  Moteur,
  ProgressionMoteur,
  ResumeTentative,
} from '../types.js';
import { SCHEMA_CONTENU_ASSEMBLE } from './schema-contenu.js';
import { evaluerAssemble, modeReponseAssemble, modeReponseChoixDeFin } from './validation.js';
import type { DecisionAssemble } from './validation.js';
import type {
  ActionAssemble,
  BlocSyllabe,
  ContenuAssemble,
  EtatAssemble,
  EtatEtapeAssemble,
  IdBloc,
  RefusAssemble,
} from './types.js';

function remplacer(
  etapes: readonly EtatEtapeAssemble[],
  index: number,
  remplacante: EtatEtapeAssemble,
): readonly EtatEtapeAssemble[] {
  return etapes.map((e, i) => (i === index ? remplacante : e));
}

/**
 * Fait mûrir les seuils d'inactivité et d'erreurs.
 *
 * La relecture automatique est **gratuite** (R15) : elle n'avance jamais `niveauAide`, ne
 * repousse pas `derniereActionMs` et ne coûte aucune étoile. Le quota — au plus une relecture
 * par tranche de `relectureMs` — reprend la convention mesurée du `colorie` : sans lui, un
 * hôte qui bat à la seconde ferait reparler Gobi vingt-cinq fois de suite.
 */
function appliquerPaliers(etat: EtatAssemble, instant: number): EtatAssemble {
  if (etat.termineMs !== null) return etat;
  const etape = etat.etapes[etat.indexEtape];
  if (etape === undefined) return etat;

  // `relecturesDues` porte le quota, `niveauAideSuivant` porte la monotonie : les deux
  // viennent du socle commun de L2-C, jamais réimplantés ici (§ 4.8, règle 4).
  const relit = relecturesDues(etape, instant, DELAIS_AIDE_PAR_DEFAUT) > etape.nbEcoutes;
  const niveau = niveauAideSuivant(etape, instant, DELAIS_AIDE_PAR_DEFAUT);

  if (niveau === etape.niveauAide && !relit) return etat;

  const maj: EtatEtapeAssemble = {
    ...etape,
    nbEcoutes: relit ? etape.nbEcoutes + 1 : etape.nbEcoutes,
    niveauAide: niveau,
    instantIndiceMs: etape.instantIndiceMs ?? (niveau === 'aucune' ? null : instant),
    derniereActionMs: niveau === etape.niveauAide ? etape.derniereActionMs : instant,
  };

  if (niveau === etape.niveauAide) {
    return { ...etat, etapes: remplacer(etat.etapes, etat.indexEtape, maj) };
  }
  return {
    ...etat,
    etapes: remplacer(etat.etapes, etat.indexEtape, maj),
    niveauAide: aideLaPlusHaute(etat.niveauAide, niveau),
    aide: construireAide(niveau, maj.restantes[0] ?? null, null),
  };
}

/**
 * Le corps commun des onze moteurs : une décision entre, un état sort.
 *
 * `extra` porte ce que ce moteur-ci a de particulier à mettre à jour. C'est le seul endroit
 * où les onze diffèrent, et c'est voulu — un réducteur par moteur multiplierait par onze les
 * occasions de laisser filer un `reussi: false` ou une aide qui régresse.
 */
function appliquerDecision(
  etat: EtatAssemble,
  decision: DecisionAssemble,
  refus: RefusAssemble,
  instant: number,
  extra: Partial<EtatAssemble>,
): EtatAssemble {
  const etape = etat.etapes[etat.indexEtape];
  if (etape === undefined) return etat;

  if (!decision.acceptee) {
    // Le geste ne prend pas. Aucun rouge, aucun son négatif, aucun écran d'échec : une
    // oscillation de 6 px, jouée par la couche de rendu (R14, v2 § 8).
    const majEtape: EtatEtapeAssemble = {
      ...etape,
      premiereActionMs: etape.premiereActionMs ?? instant,
      nbErreurs: decision.compteErreur ? etape.nbErreurs + 1 : etape.nbErreurs,
      derniereActionMs: decision.compteErreur ? instant : etape.derniereActionMs,
      confusion: decision.confusion ?? etape.confusion,
    };
    return appliquerPaliers(
      {
        ...etat,
        ...extra,
        etapes: remplacer(etat.etapes, etat.indexEtape, majEtape),
        dernierRefus: refus,
      },
      instant,
    );
  }

  const cle = decision.acquis === null ? null : decision.acquis[0];
  let etapes = remplacer(etat.etapes, etat.indexEtape, {
    ...etape,
    restantes: cle === null ? etape.restantes : etape.restantes.filter((r) => r !== cle),
    premiereActionMs: etape.premiereActionMs ?? instant,
    derniereActionMs: instant,
    finMs: decision.etapeSatisfaite ? instant : etape.finMs,
  });

  // Passage automatique à l'étape suivante : il n'existe ni « valider » ni « suivant »
  // (contrat v1 § 5.3, v2 § 5.1 — le retour est immédiat).
  let indexEtape = etat.indexEtape;
  if (decision.etapeSatisfaite && !decision.exerciceTermine) {
    indexEtape += 1;
    const suivante = etapes[indexEtape];
    if (suivante !== undefined) {
      etapes = remplacer(etapes, indexEtape, {
        ...suivante,
        debutMs: instant,
        derniereActionMs: instant,
      });
    }
  }

  return appliquerPaliers(
    {
      ...etat,
      ...extra,
      etapes,
      indexEtape,
      acquis:
        decision.acquis === null
          ? etat.acquis
          : { ...etat.acquis, [decision.acquis[0]]: decision.acquis[1] },
      dernierRefus: null,
      // L'aide affichée appartient à l'étape qui vient de se clore.
      aide: decision.etapeSatisfaite ? null : aideApresReussite(etat.aide, etapes[etat.indexEtape]?.restantes ?? []),
      termineMs: decision.exerciceTermine ? instant : etat.termineMs,
    },
    instant,
  );
}

/**
 * Les blocs offerts pour un mot, dans l'ordre du plateau : ceux de la solution et ses INTRUS, ceux
 * dont `confusionAvec` désigne une syllabe de ce mot. T77 : les intrus étaient ajoutés après coup
 * par l'écran, donc toujours en dernière place (100 % des mots à intrus) ; ils se mélangent ici.
 */
function blocsOfferts(blocs: readonly BlocSyllabe[], solution: readonly IdBloc[]): readonly IdBloc[] {
  const syllabes = new Set(blocs.filter((b) => solution.includes(b.id)).map((b) => b.libelle));
  return blocs
    .filter((b) => solution.includes(b.id) || (b.intrus && b.confusionAvec !== null && syllabes.has(b.confusionAvec)))
    .map((b) => b.id);
}

export const moteurAssemble: Moteur<ContenuAssemble, EtatAssemble, ActionAssemble> = {
  code: 'assemble',
  version: 1,
  capacites: {
    ordreEtapesImpose: true,
    // Corrigé au portage de la mise en scène de `phrase` (R47/R52) : `MoteurAssemble.tsx`
    // monte désormais `SceneDecor` et rallume une région à chaque bloc correctement rangé.
    // `false` décrivait un rendu qui n'existe plus — voir `phrase/moteur.ts` pour le même
    // écart, non corrigé là-bas faute de propriétaire dans ce lot.
    recolorieLeDecor: true,
    // Aligné sur `maxItems` du schéma de contenu : les deux doivent bouger ensemble.
    nbEtapesMax: 6,
  },
  schemaContenu: SCHEMA_CONTENU_ASSEMBLE,

  creerEtat(entree: EntreeMoteur<ContenuAssemble>): EtatAssemble {
    const instant = entree.horloge.maintenantMs();
    // R32/R44 — LE MÉLANGE DU PLATEAU, ICI ET UNE SEULE FOIS.
    //
    // `contenu.blocs` liste chaque mot dans l'ordre de sa solution : le premier bloc utile d'un
    // mot était toujours le premier bloc du plateau, et taper de gauche à droite gagnait sans
    // lire. Le mélange porte sur le CATALOGUE ENTIER (tous les mots de l'exercice) — c'est lui
    // qui fixe l'ordre réel du plateau. Le tirage passe par `Alea`, jamais `Math.random`.
    // Repris tant qu'un mot arrive déjà rangé (`commun/melange.ts`, T77).
    const blocsMelanges = tirerSansMotif(
      () => entree.alea.melanger(entree.contenu.blocs),
      (tirage) => motifsDeSuites(entree.contenu.consignes.map(({ solution }) => ({
        affiche: blocsOfferts(tirage, solution), solution,
      }))),
    );
    const idsMelanges = blocsMelanges.map((b) => b.id);
    const etapes = entree.contenu.consignes.map(
      (etape, index): EtatEtapeAssemble => ({
        identifiant: etape.id,
        // La projection, propre à cette étape, de l'ordre du plateau mélangé ci-dessus.
        ordreAffichage: idsMelanges.filter((id) => etape.solution.includes(id)),
        ordreAvecIntrus: blocsOfferts(blocsMelanges, etape.solution),
        restantes: [...etape.solution],
        nbErreurs: 0,
        niveauAide: 'aucune',
        aideDemandee: 'aucune',
        nbEcoutes: 0,
        debutMs: index === 0 ? instant : 0,
        finMs: null,
        premiereActionMs: null,
        derniereActionMs: instant,
        instantIndiceMs: null,
        modeReponse: etape.solution.length === 1
          ? modeReponseChoixDeFin(blocsOfferts(blocsMelanges, etape.solution).length)
          : modeReponseAssemble(entree.contenu),
        // `'ordre'` : `p_devinette = 1/n!` se calcule depuis ce nombre (D13). Un seul bloc après un
        // début écrit est un choix : sa valeur est tabulée, il n'y a pas de nombre à donner.
        nbElements: etape.solution.length === 1 ? null : etape.solution.length,
        confusion: null,
        solution: [...etape.solution],
      }),
    );

    return {
      indexEtape: 0,
      etapes,
      blocs: blocsMelanges,
      competence: entree.contenu.competence,
      acquis: {},

      niveauAide: 'aucune',
      aide: null,
      dernierRefus: null,
      demarreMs: instant,
      // Un contenu sans étape est refusé par le schéma (`minItems: 1`) ; s'il passait, la
      // partie serait close d'emblée plutôt que sans issue (test `singe`).
      termineMs: etapes.length === 0 ? instant : null,
    };
  },

  reduire(etat: EtatAssemble, action: ActionAssemble, contexte: ContexteMoteur): EtatAssemble {
    const instant = contexte.horloge.maintenantMs();
    const etape = etat.etapes[etat.indexEtape];

    switch (action.type) {
      case 'poser': {
        // La solution de l'étape courante vient du contenu : l'état ne porte que `restantes`,
        // qui perd ses blocs et ne dit plus quel rang une case occupée tenait.
        const decision = evaluerAssemble(
          etat,
          action.bloc,
          action.case,
          etape?.solution,
        );
        return appliquerDecision(
          etat,
          decision,
          { bloc: action.bloc, motif: decision.motif ?? 'bloc-inconnu', instantMs: instant },
          instant,
          {},
        );
      }

      case 'ecouterConsigne': {
        // R15 : réécouter est gratuit, sans limite, et ne compte jamais comme une aide.
        if (etape === undefined) return etat;
        return appliquerPaliers(
          {
            ...etat,
            etapes: remplacer(etat.etapes, etat.indexEtape, {
              ...etape,
              nbEcoutes: etape.nbEcoutes + 1,
            }),
          },
          instant,
        );
      }

      case 'demanderAide': {
        // L'appel volontaire de Gobi produit EXACTEMENT le palier `indice`, et coûte la même
        // chose qu'un palier automatique : ni plus, ni moins (contrat v1 § 5.6).
        if (etape === undefined || etat.termineMs !== null) return etat;
        const niveau = aideLaPlusHaute(etape.niveauAide, 'indice');
        // R15 + R17 — LA DEMANDE EST ENREGISTRÉE MÊME SI LE PALIER NE BOUGE PAS.
        //
        // Avant : `if (niveau === etape.niveauAide) return etat;` — donc quand l'aide était
        // DÉJÀ montée toute seule (45 s d'inactivité), taper sur Gobi ne produisait RIEN à
        // l'écran, et le journal retenait quand même une aide jamais demandée. Deux défauts
        // signalés séparément par le père, une seule cause.
        const demandee = aideLaPlusHaute(etape.aideDemandee, 'indice');
        const aide = construireAide(niveau, etape.restantes[0] ?? null, null);
        if (niveau === etape.niveauAide && demandee === etape.aideDemandee && memeAide(etat.aide, aide)) return etat;
        const maj: EtatEtapeAssemble = {
          ...etape,
          niveauAide: niveau,
          aideDemandee: demandee,
          instantIndiceMs: etape.instantIndiceMs ?? instant,
          derniereActionMs: instant,
        };
        return {
          ...etat,
          etapes: remplacer(etat.etapes, etat.indexEtape, maj),
          niveauAide: aideLaPlusHaute(etat.niveauAide, niveau),
          aide,
        };
      }

      case 'battementHorloge':
        return appliquerPaliers(etat, instant);

      default:
        return etat;
    }
  },

  progression(etat: EtatAssemble): ProgressionMoteur {
    return progressionDepuisEtapes(etat.etapes, etat.indexEtape);
  },

  aideProposee(etat: EtatAssemble): AideProposee | null {
    return etat.aide;
  },

  resume(etat: EtatAssemble): ResumeTentative {
    const fin =
      etat.termineMs ??
      etat.etapes.reduce((max, e) => Math.max(max, e.finMs ?? e.derniereActionMs), etat.demarreMs);
    return resumeDepuisEtapes(etat.etapes, etat.demarreMs, fin);
  },
};
