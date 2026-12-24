/**
 * `moteurTri` — la mécanique pure de `tri`. Lot L2-E.
 *
 * Ranger des éléments dans 2 ou 3 réceptacles. Le critère écrit sur le réceptacle est ce
 * qui se déchiffre ; l'élément, lui, est reconnu.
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
import { SCHEMA_CONTENU_TRI } from './schema-contenu.js';
import { evaluerTri, modeReponseTri } from './validation.js';
import type { DecisionTri } from './validation.js';
import type {
  ActionTri,
  ContenuTri,
  EtatTri,
  EtatEtapeTri,
  IdElementTri,
  RefusTri,
} from './types.js';

function remplacer(
  etapes: readonly EtatEtapeTri[],
  index: number,
  remplacante: EtatEtapeTri,
): readonly EtatEtapeTri[] {
  return etapes.map((e, i) => (i === index ? remplacante : e));
}

/**
 * T88 — les étapes d'un tri posent toutes la même question : où va ce mot ? Les réceptacles ne
 * changent pas de la première à la dernière. Une étape faite d'une seule sorte de mots donnait donc
 * la réponse avant la question. Les mots sont redistribués dans l'ordre TIRÉ : chaque étape garde
 * son identifiant et son nombre de mots, seuls ses mots changent. L'étape en cours commence
 * toujours par le mot que l'enfant a sous les yeux, celui que l'aide montre.
 */
function distribuer(contenu: ContenuTri, ordre: readonly IdElementTri[]): readonly (readonly IdElementTri[])[] {
  const nommes = contenu.consignes.flatMap((consigne) => consigne.aRanger);
  const tires = ordre.filter((id) => nommes.includes(id));
  // Un mot nommé deux fois, ou absent du catalogue : les étapes écrites restent telles quelles.
  if (tires.length !== nommes.length) return contenu.consignes.map((consigne) => consigne.aRanger);
  let debut = 0;
  return contenu.consignes.map(({ aRanger }) => tires.slice(debut, (debut += aRanger.length)));
}

/**
 * Le réducteur accepte tout mot posé dans son bon réceptacle, quelle que soit l'étape : un mot
 * rangé en avance quitte les étapes à venir, et les étapes déjà vides sont sautées, sans laisser
 * l'enfant devant un écran « suivant » impossible. L'écran, lui, présente les mots un par un.
 */
function avancerEtapes(
  etapes: readonly EtatEtapeTri[],
  indexDepart: number,
  acquis: Readonly<Record<string, string>>,
  instant: number,
): { readonly etapes: readonly EtatEtapeTri[]; readonly index: number; readonly termine: boolean } {
  const maj = etapes.map((etape) => ({
    ...etape,
    restantes: etape.restantes.filter((id) => acquis[id] === undefined),
  }));
  let index = indexDepart;
  while (index < maj.length) {
    const courante = maj[index];
    if (courante === undefined || courante.restantes.length > 0) break;
    if (courante.finMs === null) maj[index] = { ...courante, finMs: instant };
    index += 1;
    const suivante = maj[index];
    if (suivante !== undefined) {
      maj[index] = { ...suivante, debutMs: instant, derniereActionMs: instant };
    }
  }
  return { etapes: maj, index: Math.min(index, Math.max(0, maj.length - 1)), termine: index >= maj.length };
}

/**
 * Fait mûrir les seuils d'inactivité et d'erreurs.
 *
 * La relecture automatique est **gratuite** (R15) : elle n'avance jamais `niveauAide`, ne
 * repousse pas `derniereActionMs` et ne coûte aucune étoile. Le quota — au plus une relecture
 * par tranche de `relectureMs` — reprend la convention mesurée du `colorie` : sans lui, un
 * hôte qui bat à la seconde ferait reparler Gobi vingt-cinq fois de suite.
 */
function appliquerPaliers(etat: EtatTri, instant: number): EtatTri {
  if (etat.termineMs !== null) return etat;
  const etape = etat.etapes[etat.indexEtape];
  if (etape === undefined) return etat;

  // `relecturesDues` porte le quota, `niveauAideSuivant` porte la monotonie : les deux
  // viennent du socle commun de L2-C, jamais réimplantés ici (§ 4.8, règle 4).
  const relit = relecturesDues(etape, instant, DELAIS_AIDE_PAR_DEFAUT) > etape.nbEcoutes;
  const niveau = niveauAideSuivant(etape, instant, DELAIS_AIDE_PAR_DEFAUT);

  if (niveau === etape.niveauAide && !relit) return etat;

  const maj: EtatEtapeTri = {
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
  etat: EtatTri,
  decision: DecisionTri,
  refus: RefusTri,
  instant: number,
  extra: Partial<EtatTri>,
): EtatTri {
  const etape = etat.etapes[etat.indexEtape];
  if (etape === undefined) return etat;

  if (!decision.acceptee) {
    // Le geste ne prend pas. Aucun rouge, aucun son négatif, aucun écran d'échec : une
    // oscillation de 6 px, jouée par la couche de rendu (R14, v2 § 8).
    const majEtape: EtatEtapeTri = {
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
  const acquis =
    decision.acquis === null
      ? etat.acquis
      : { ...etat.acquis, [decision.acquis[0]]: decision.acquis[1] };
  let etapes = remplacer(etat.etapes, etat.indexEtape, {
    ...etape,
    restantes: cle === null ? etape.restantes : etape.restantes.filter((r) => r !== cle),
    premiereActionMs: etape.premiereActionMs ?? instant,
    derniereActionMs: instant,
    finMs: decision.etapeSatisfaite ? instant : etape.finMs,
  });

  // Passage automatique à l'étape suivante : il n'existe ni « valider » ni « suivant »
  // (contrat v1 § 5.3, v2 § 5.1 — le retour est immédiat).
  const avancement = avancerEtapes(etapes, etat.indexEtape, acquis, instant);
  etapes = avancement.etapes;
  const indexEtape = avancement.index;

  return appliquerPaliers(
    {
      ...etat,
      ...extra,
      etapes,
      indexEtape,
      acquis,
      dernierRefus: null,
      // L'aide affichée appartient à l'étape qui vient de se clore.
      aide: decision.etapeSatisfaite ? null : aideApresReussite(etat.aide, etapes[etat.indexEtape]?.restantes ?? []),
      termineMs: avancement.termine ? instant : etat.termineMs,
    },
    instant,
  );
}

export const moteurTri: Moteur<ContenuTri, EtatTri, ActionTri> = {
  code: 'tri',
  version: 1,
  capacites: {
    ordreEtapesImpose: true,
    recolorieLeDecor: false,
    // Aligné sur `maxItems` du schéma de contenu : les deux doivent bouger ensemble.
    nbEtapesMax: 8,
  },
  schemaContenu: SCHEMA_CONTENU_TRI,

  creerEtat(entree: EntreeMoteur<ContenuTri>): EtatTri {
    const instant = entree.horloge.maintenantMs();
    // Les éléments ne doivent jamais suivre l'ordre du fichier de contenu : lorsqu'un lot
    // regroupe d'abord toutes les bonnes réponses puis tous les leurres, cet ordre devient une
    // réponse gratuite. Le moteur garde le contenu dans l'état pour rester rejouable, mais en
    // tire une copie mélangée une seule fois par Alea (jamais au rendu). C'est aussi l'ordre dans
    // lequel les mots arrivent, d'une étape à la suivante (`distribuer`).
    // T77 — et repris tant qu'il sort un panier après l'autre, ou un panier sur deux.
    const elementsMelanges = tirerSansMotif(
      () => entree.alea.melanger(entree.contenu.elements),
      (tirage) => {
        const paniers = tirage.map((element) => element.receptacleAttendu);
        const cycle = new Set(paniers).size;
        const changements = paniers.filter((panier, i) => i > 0 && panier !== paniers[i - 1]).length;
        const enCycle = paniers.every((panier, i) => i < cycle || panier === paniers[i - cycle]);
        return cycle > 1 && (changements === cycle - 1 || enCycle) ? 1 : 0;
      },
    );
    const series = distribuer(entree.contenu, elementsMelanges.map((element) => element.id));
    const etapes = entree.contenu.consignes.map(
      (etape, index): EtatEtapeTri => ({
        identifiant: etape.id,
        restantes: series[index] ?? [...etape.aRanger],
        nbErreurs: 0,
        niveauAide: 'aucune',
        aideDemandee: 'aucune',
        nbEcoutes: 0,
        debutMs: index === 0 ? instant : 0,
        finMs: null,
        premiereActionMs: null,
        derniereActionMs: instant,
        instantIndiceMs: null,
        modeReponse: modeReponseTri(entree.contenu),
        // Mode à `p_devinette` tabulée : aucun nombre d'éléments à transmettre (D13).
        nbElements: null,
        confusion: null,
      }),
    );

    return {
      indexEtape: 0,
      etapes,
      receptacles: [...entree.contenu.receptacles],
      elements: [...elementsMelanges],
      competence: entree.contenu.competence,
      acquis: {},
      elementSaisi: null,
      niveauAide: 'aucune',
      aide: null,
      dernierRefus: null,
      demarreMs: instant,
      // Un contenu sans étape est refusé par le schéma (`minItems: 1`) ; s'il passait, la
      // partie serait close d'emblée plutôt que sans issue (test `singe`).
      termineMs: etapes.length === 0 ? instant : null,
    };
  },

  reduire(etat: EtatTri, action: ActionTri, contexte: ContexteMoteur): EtatTri {
    const instant = contexte.horloge.maintenantMs();
    const etape = etat.etapes[etat.indexEtape];

    switch (action.type) {
      case 'saisir':
        // Prendre un élément ne juge rien et ne compte rien : c'est un geste.
        return { ...etat, elementSaisi: action.element, dernierRefus: null };

      case 'deposer': {
        const decision = evaluerTri(etat, action.element, action.receptacle);
        return appliquerDecision(
          etat,
          decision,
          {
            element: action.element,
            receptacle: action.receptacle,
            motif: decision.motif ?? 'element-inconnu',
            instantMs: instant,
          },
          instant,
          // L'élément retourne toujours à la réserve : un refus ne bloque jamais la main.
          { elementSaisi: null },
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
        const maj: EtatEtapeTri = {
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

  progression(etat: EtatTri): ProgressionMoteur {
    return progressionDepuisEtapes(etat.etapes, etat.indexEtape);
  },

  aideProposee(etat: EtatTri): AideProposee | null {
    return etat.aide;
  },

  resume(etat: EtatTri): ResumeTentative {
    const fin =
      etat.termineMs ??
      etat.etapes.reduce((max, e) => Math.max(max, e.finMs ?? e.derniereActionMs), etat.demarreMs);
    return resumeDepuisEtapes(etat.etapes, etat.demarreMs, fin);
  },
};
