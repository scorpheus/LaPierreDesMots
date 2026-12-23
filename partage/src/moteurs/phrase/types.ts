/**
 * Types du moteur `phrase` — lot L2-E.
 *
 * Ordonner des étiquettes-mots pour reconstruire une phrase. L'ordre est **imposé** : la
 * syntaxe est justement ce qui s'exerce.
 *
 * Ce fichier ne contient QUE des types. Contrat gelé : contrat-features-v2.md § 4.8.
 */

import type { CheminAsset, IdConsigne } from '../../identifiants.js';
import type { ConfusionObservee, ModeReponse } from '../../pedagogie/types.js';
import type { FormeConsigne } from '../colorie/types.js';
import type { AideProposee, NiveauAide } from '../types.js';

export type IdEtiquette = string;

export interface EtiquettePhrase {
  readonly id: IdEtiquette;
  /** Le mot écrit sur l'étiquette, ponctuation comprise. */
  readonly mot: string;
  /** Une étiquette offerte qui n'entre dans aucune phrase de l'exercice. */
  readonly intrus: boolean;
}

/** Un dessin posé dans le décor quand la phrase est finie. Repère 960 × 640, celui de l'illustration. */
export interface DessinDePhrase {
  readonly asset: CheminAsset;
  /** Le milieu du bas du dessin : là où il touche le sol. */
  readonly x: number;
  readonly y: number;
  readonly hauteur: number;
  /** Retourné de gauche à droite. */
  readonly miroir?: boolean;
}

/**
 * Ce que dit la phrase, montré dans le décor (T83). Absent quand les images n'existent pas : une
 * image qui montrerait autre chose que la phrase tromperait plus qu'elle n'aiderait.
 */
export interface TableauDePhrase {
  readonly dessins: readonly DessinDePhrase[];
  /** Le décor passe à la nuit : la phrase dit « la nuit » ou « ce soir ». */
  readonly nuit?: boolean;
}

export interface ConsignePhrase {
  readonly id: IdConsigne;
  readonly texte: string;
  readonly forme: FormeConsigne;
  readonly audio: CheminAsset | null;
  /** La phrase attendue, pour l'aide vocale et le libellé a11y. */
  readonly phrase: string;
  /** Les étiquettes **dans l'ordre**. */
  readonly ordre: readonly IdEtiquette[];
  readonly motsCles: readonly string[];
  readonly tableau?: TableauDePhrase;
}

export interface ContenuPhrase {
  readonly consignes: readonly ConsignePhrase[];
  readonly etiquettes: readonly EtiquettePhrase[];
  readonly competence: string;
  /**
   * T83 (parent, 23 déc. 2026) : l'enfant lit la phrase, la cache avec « J'ai lu », la refait, peut
   * la revoir sans rien perdre, puis la regarde finie. Absent : la phrase modèle reste affichée.
   * C'est une affaire d'écran : ni l'état, ni le journal, ni le verdict n'en dépendent.
   */
  readonly cacherLaPhrase?: boolean;
}

export type MotifRefusPhrase =
  | 'etiquette-hors-ordre' // la bonne étiquette, mais pas à son rang
  | 'etiquette-intruse'
  | 'etiquette-deja-placee'
  | 'case-occupee' // la case visée tient déjà son mot — refus sans erreur (T21)
  | 'etiquette-inconnue';

export interface RefusPhrase {
  readonly etiquette: IdEtiquette | null;
  readonly motif: MotifRefusPhrase;
  readonly instantMs: number;
}

export interface EtatEtapePhrase {
  /** `identifiant`, et non `id` : c'est le nom qu'`EtapeGenerique` (L2-C) impose. */
  readonly identifiant: IdConsigne;
  /**
   * L'ordre dans lequel les étiquettes sont OFFERTES à l'enfant — R44.
   *
   * Le contenu range `ordre` dans l'ordre de la RÉPONSE ; le rendre tel quel laissait gagner
   * sans lire. Le mélange est tiré **une seule fois, à la création de l'état**, par `Alea` —
   * donc reproductible à la graine près, donc le rejeu reste exact. C'est le même contrat que
   * `ordreOptions` d'`eclair`, et c'est délibérément le même mécanisme : quatre autres moteurs
   * portent le même biais, et deux mécanismes pour une seule règle finissent par diverger
   * (c'est ce qui est arrivé aux deux listes de polices, R8).
   *
   * ── POURQUOI CE CHAMP EST DÉCLARÉ AVANT `restantes`, ET POURQUOI CE N'EST PAS COSMÉTIQUE ───
   * Le garde Q4 (`tests/unitaires/melange-des-reponses.test.ts`) cherche l'ordre affiché en
   * parcourant `Object.values(etatEtape)` et retient le PREMIER tableau d'identifiants dont le
   * contenu trié égale celui des éléments présentés. Or `restantes` vaut `[...ordre]` à la
   * création : il satisfait ce critère lui aussi, et il n'est pas mélangé. Déclaré après
   * `restantes`, ce champ serait invisible au garde — et le mélange resterait « non mesuré »
   * tout en existant.
   *
   * Le tri des clés est donc porteur de sens ici, ce qui est fragile. La levée d'ambiguïté
   * durable appartient au garde — chercher un champ NOMMÉ plutôt qu'une forme — et elle est
   * signalée à la campagne qui possède `tests/`.
   */
  readonly ordreAffichage: readonly IdEtiquette[];
  /** Ce qu'il reste à faire sur cette étape. Vide = étape close. */
  readonly restantes: readonly string[];
  readonly nbErreurs: number;
  readonly niveauAide: NiveauAide;
  /** R15 — le palier que l'enfant a RÉCLAMÉ. Seul lui compte dans le journal. */
  readonly aideDemandee: NiveauAide;
  readonly nbEcoutes: number;
  readonly debutMs: number;
  readonly finMs: number | null;
  readonly premiereActionMs: number | null;
  readonly derniereActionMs: number;
  readonly instantIndiceMs: number | null;
  readonly modeReponse: ModeReponse;
  /**
   * Le nombre d'étiquettes-mots à ordonner. `modeReponse` vaut `'ordre'` : `p_devinette`
   * vaut `1 / n!` et se calcule depuis CE nombre (D13).
   *
   * C'est le champ dont l'absence faisait rendre 500 à `POST /api/tentatives` et perdait
   * la tentative entière sur le nœud `clairiere-05` — progression, étoiles et maîtrise
   * comprises, sans que rien ne se voie à l'écran (Q-I14).
   */
  readonly nbElements: number | null;
  readonly confusion: ConfusionObservee | null;
  /**
   * Le mot attendu dans chaque case, dans l'ordre : le mot de la case de rang `i` est
   * `solution[i]`. `restantes` perd ses mots à mesure ; celui-ci, jamais — c'est lui que la pose
   * par case consulte (T21, décision du parent du 18 déc. 2026, même contrat qu'`assemble`).
   *
   * Il part de `ordre` et ne change que dans un cas : deux étiquettes au MÊME mot (« la … la »).
   * Poser l'une dans la case de l'autre est juste — on ne demande pas à l'enfant de deviner
   * quel « la » est lequel — et les deux identifiants échangent alors leur case ici, pour que
   * `restantes` reste « les mots des cases vides, dans l'ordre ».
   *
   * Déclaré EN DERNIER, après `ordreAffichage` et `restantes` : le garde Q4 retient le premier
   * tableau d'identifiants qui contient les éléments présentés (voir `ordreAffichage`).
   */
  readonly solution: readonly IdEtiquette[];
}

export interface EtatPhrase {
  readonly indexEtape: number;
  readonly etapes: readonly EtatEtapePhrase[];
  readonly etiquettes: readonly EtiquettePhrase[];
  readonly competence: string;
  /** Clé = `IdEtiquette`, valeur = le rang occupé, en base 1. */
  readonly acquis: Readonly<Record<string, string>>;
  readonly niveauAide: NiveauAide;
  readonly aide: AideProposee | null;
  readonly dernierRefus: RefusPhrase | null;
  readonly demarreMs: number;
  readonly termineMs: number | null;
}

export type ActionPhrase =
  | {
      readonly type: 'placer';
      readonly etiquette: IdEtiquette;
      /**
       * Rang de la case visée, base 0. Absent : comportement d'avant (le mot doit être
       * `restantes[0]`, la case suivante) — les journaux de référence du rejeu en portent.
       * Présent : le verdict porte sur CETTE case, l'ordre de remplissage est libre (T21).
       */
      readonly case?: number;
    }
  | { readonly type: 'ecouterConsigne' }
  | { readonly type: 'demanderAide' }
  | { readonly type: 'battementHorloge' };
