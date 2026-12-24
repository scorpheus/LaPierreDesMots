/**
 * Préparation du plateau visible de `chemin`.
 *
 * Les phrases reconnues et leurs classes phonétiques sont DÉLIBÉRÉMENT bornées aux sept fiches
 * livrées. Ce module ne devine pas la prononciation d'un mot français : un seul mot inconnu
 * force le repli conservateur vers le plateau entier. C'est particulièrement important pour
 * « sans le son de fille » : l'absence d'un mot dans une liste n'établit jamais son absence de
 * son /j/.
 */

import type { CaseChemin, ContenuChemin } from './types.js';

/** Un mot de comparaison et le groupe de lettres qui y porte le son cherché : « trou », « ou ». */
export interface RepereDeSon {
  readonly mot: string;
  readonly groupe: string;
}

/** Ce que l'enfant cherche : une lettre ou un son, présent ou absent. */
export interface RegleDuChemin {
  readonly lettre?: string;
  readonly repere?: RepereDeSon;
  /** « sans » : les bons mots sont ceux qui n'ont pas la lettre, ou pas le son. */
  readonly inverse: boolean;
}

export interface PlateauCheminPrepare {
  readonly cases: readonly CaseChemin[];
  readonly critereReconnu: boolean;
  /** Absente quand la phrase n'est pas reconnue : l'ordre d'une histoire, par exemple. */
  readonly regle?: RegleDuChemin;
}

type VerdictCritere = boolean | null;

interface CriterePlateau extends RegleDuChemin {
  classer(libelle: string): VerdictCritere;
}

function normaliser(libelle: string): string {
  return libelle.trim().toLocaleLowerCase('fr-FR');
}

function critereLettre(lettre: string, inverse: boolean): CriterePlateau {
  return { lettre, inverse, classer: (libelle) => normaliser(libelle).includes(lettre) !== inverse };
}

/**
 * Classe un corpus fermé de libellés. `null` n'est pas « faux » : c'est précisément la porte
 * de sûreté qui empêche de cacher une bonne réponse ajoutée plus tard sans visa phonologique.
 */
function critereSon(
  repere: RepereDeSon,
  inverse: boolean,
  conformes: readonly string[],
  contraires: readonly string[],
): CriterePlateau {
  const oui = new Set(conformes.map(normaliser));
  const non = new Set(contraires.map(normaliser));
  return {
    repere,
    inverse,
    classer(libelle): VerdictCritere {
      const mot = normaliser(libelle);
      if (oui.has(mot)) return true;
      if (non.has(mot)) return false;
      return null;
    },
  };
}

const MARAIS_OU = ['boule', 'jour', 'loup', 'poule', 'four', 'tour', 'cour', 'route'] as const;
const MARAIS_OI = ['roi', 'soir', 'toit', 'poire'] as const;
const MARAIS_IN = ['lapin', 'matin', 'jardin', 'sapin', 'pain', 'copain', 'raisin', 'dinde'] as const;
const MARAIS_ON = ['ballon', 'citron', 'savon', 'bonbon'] as const;
const VOLCAN_ILL = ['fille', 'bille', 'quille', 'famille'] as const;
const VOLCAN_GN = ['montagne', 'ligne', 'signe', 'agneau'] as const;
const VOLCAN_L = ['balle', 'salle', 'colle', 'pile'] as const;
const VOLCAN_SANS_ILL = [...VOLCAN_L, ...VOLCAN_GN] as const;

/** Le mot de référence du son de chaque mot livré (T81). `ville` : le son l de la fin, « balle », « pile ». */
const SON_DE: ReadonlyMap<string, string> = new Map(
  ([
    ['trou', MARAIS_OU], ['noir', MARAIS_OI], ['main', MARAIS_IN], ['pont', MARAIS_ON],
    ['fille', VOLCAN_ILL], ['montagne', VOLCAN_GN], ['ville', VOLCAN_L],
  ] as const).flatMap(([reference, mots]) => mots.map((mot) => [mot, reference] as const)),
);

/** Le mot de référence du son que porte `libelle`, ou `null` hors du corpus fermé. */
export function sonDeReference(libelle: string): string | null {
  return SON_DE.get(normaliser(libelle)) ?? null;
}

/** Les phrases des exercices livrés, mot pour mot (T88) : une phrase inconnue ne certifie rien. */
const CRITERES_PAR_TEXTE: ReadonlyMap<string, CriterePlateau> = new Map<string, CriterePlateau>([
  ...['a', 'i', 'o', 'u', 's', 'b', 'd'].map((lettre) =>
    [`Saute sur les mots avec la lettre ${lettre}.`, critereLettre(lettre, false)] as const),
  ['Saute sur les mots sans la lettre s.', critereLettre('s', true)],
  ['Saute sur les mots avec le même son que dans « trou ».', critereSon({ mot: 'trou', groupe: 'ou' }, false, MARAIS_OU, MARAIS_OI)],
  ['Saute sur les mots avec le même son que dans « noir ».', critereSon({ mot: 'noir', groupe: 'oi' }, false, MARAIS_OI, MARAIS_OU)],
  ['Saute sur les mots avec le même son que dans « main ».', critereSon({ mot: 'main', groupe: 'ain' }, false, MARAIS_IN, MARAIS_ON)],
  ['Saute sur les mots avec le même son que dans « pont ».', critereSon({ mot: 'pont', groupe: 'on' }, false, MARAIS_ON, MARAIS_IN)],
  ['Saute sur les mots avec le même son que dans « fille ».', critereSon({ mot: 'fille', groupe: 'ill' }, false, VOLCAN_ILL, [...VOLCAN_SANS_ILL, 'ville'])],
  ["Saute sur les mots où tu n'entends pas le même son que dans « fille ».", critereSon({ mot: 'fille', groupe: 'ill' }, true, [...VOLCAN_SANS_ILL, 'ville'], VOLCAN_ILL)],
  ['Saute sur les mots avec le même son que dans « montagne ».', critereSon({ mot: 'montagne', groupe: 'gn' }, false, VOLCAN_GN, [...VOLCAN_ILL, ...VOLCAN_L, 'ville'])],
]);

function repli(contenu: ContenuChemin): PlateauCheminPrepare {
  return { cases: contenu.cases, critereReconnu: false };
}

export function preparerPlateauChemin(
  contenu: ContenuChemin,
  indexEtape: number,
): PlateauCheminPrepare {
  const etape = contenu.consignes[indexEtape];
  if (etape === undefined) return repli(contenu);

  const critere = CRITERES_PAR_TEXTE.get(etape.texte);
  if (critere === undefined) return repli(contenu);

  const classifications = contenu.cases.map((caseChemin) => ({
    caseChemin,
    conforme: critere.classer(caseChemin.libelle),
  }));
  if (classifications.some(({ conforme }) => conforme === null)) return repli(contenu);

  const conformeParId = new Map(
    classifications.map(({ caseChemin, conforme }) => [caseChemin.id, conforme]),
  );
  if (etape.parcours.some((id) => conformeParId.get(id) !== true)) {
    // Une cible contradictoire ne doit jamais hériter du sceau « critère reconnu » uniquement
    // parce que son id appartient au segment : on conserve alors le plateau original, visible
    // à la relecture plutôt que de cacher un défaut de contenu.
    return repli(contenu);
  }

  const segment = new Set([etape.depart, ...etape.parcours]);
  const idsVisibles = new Set(
    classifications
      .filter(({ caseChemin, conforme }) => segment.has(caseChemin.id) || conforme === false)
      .map(({ caseChemin }) => caseChemin.id),
  );

  return {
    cases: contenu.cases
      .filter((caseChemin) => idsVisibles.has(caseChemin.id))
      .map((caseChemin) => ({
        ...caseChemin,
        voisines: caseChemin.voisines.filter((id) => idsVisibles.has(id)),
      })),
    critereReconnu: true,
    regle: {
      inverse: critere.inverse,
      ...(critere.lettre === undefined ? {} : { lettre: critere.lettre }),
      ...(critere.repere === undefined ? {} : { repere: critere.repere }),
    },
  };
}
