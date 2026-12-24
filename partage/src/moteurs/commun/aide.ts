/**
 * L'escalade d'aide, commune aux treize moteurs — lot L2-C.
 *
 * Contrat gelé : contrat-features-v2.md § 4.3.1. **Importé par L2-E**, qui ne réimplante
 * jamais cette règle (§ 4.8, règle 4).
 *
 * Tout ce fichier est PUR : le temps entre par `maintenantMs`, jamais par `Date.now`.
 *
 * INVARIANT DUR, opposable en revue : `niveauAideSuivant` est **monotone croissante**.
 * Elle ne rend jamais un niveau inférieur à `etat.niveauAide`. Une aide obtenue n'est
 * jamais retirée (contrat v1 § 5.6, R14). Un moteur qui régresse le niveau d'aide viole
 * R14 — et c'est `tests/unitaires/place-validation.test.ts` qui le prouve par propriété.
 */

import type { AideProposee, NiveauAide } from '../types.js';
import type { DelaisAide } from './delais.js';

/** Le minimum qu'un état de moteur doit exposer pour que l'escalade d'aide s'applique. */
export interface EtatAidable {
  readonly nbErreurs: number;
  readonly niveauAide: NiveauAide;
  readonly debutMs: number;
  readonly derniereActionMs: number;
  /** Instant du passage à `indice`, `null` tant qu'il n'a pas eu lieu. */
  readonly instantIndiceMs: number | null;
}

/**
 * Rang ordinal des trois paliers. C'est LUI qui rend la monotonie vérifiable : « le niveau
 * ne décroît jamais » se lit `RANG_AIDE[apres] >= RANG_AIDE[avant]`, et se teste.
 */
export const RANG_AIDE: Readonly<Record<NiveauAide, number>> = {
  aucune: 0,
  indice: 1,
  demonstration: 2,
};

/** Le plus haut des deux paliers. Seule façon d'écrire une progression d'aide. */
export function aideLaPlusHaute(a: NiveauAide, b: NiveauAide): NiveauAide {
  return RANG_AIDE[a] >= RANG_AIDE[b] ? a : b;
}

/**
 * Le niveau d'aide qui s'impose à cet instant : **toujours le niveau courant**.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════
 * T20, DÉCISION DU PARENT DU 18 DÉC. 2026 : « Sur demande seulement ».
 *
 * Question posée : « si l'enfant ne touche rien pendant 45 secondes, la bonne réponse se met à
 * briller en bleu (c'était le « chat » bleu qui donnait la réponse dans E08). Que veux-tu ? »
 *
 * Avant, deux voies faisaient monter le palier SANS que l'enfant demande rien : l'inactivité
 * (45 s → `indice`, puis 30 s → `demonstration`) et les erreurs (2 → `indice`, 3 →
 * `demonstration`). Elles sont retirées : seul `demanderAide` monte le palier, par
 * `aideDemandeeSuivante`. La relecture de la consigne (`relectureMs`) n'est pas une aide et
 * reste (`relecturesDues`).
 *
 * La fonction garde sa signature (les treize moteurs l'appellent à chaque battement) et
 * l'invariant de monotonie : elle rend le palier courant, jamais un palier inférieur.
 * Garde : `tests/unitaires/aide-sur-demande.test.ts`.
 * ══════════════════════════════════════════════════════════════════════════════════════════
 */
export function niveauAideSuivant(
  etat: EtatAidable,
  _maintenantMs: number,
  _delais: DelaisAide,
): NiveauAide {
  return etat.niveauAide;
}

/**
 * Le palier que donne un appui sur Gobi, depuis le palier courant (T20) : `aucune` → `indice`,
 * `indice` → `demonstration`, plafonné à `demonstration`. Un moteur dont la démonstration
 * montrait la cible (colorie, place, trace) ne la montre donc qu'au DEUXIÈME appui, jamais seul.
 */
export function aideDemandeeSuivante(courant: NiveauAide): NiveauAide {
  return courant === 'aucune' ? 'indice' : 'demonstration';
}

/**
 * Vrai après `relectureMs` d'inactivité. Ne change JAMAIS `niveauAide` : c'est gratuit (R15).
 *
 * Prédicat BRUT, sans mémoire : il redevient vrai à chaque battement tant que l'inactivité
 * dure. C'est à l'appelant d'appliquer son quota — les moteurs de ce lot relisent quand
 * `nbEcoutes` est en retard sur `⌊inactivité / relectureMs⌋`, exactement comme `colorie`
 * (contrat v1 § 5.8). Sans ce quota, l'hôte battant à la seconde ferait reparler Gobi
 * vingt-cinq fois entre la 20ᵉ et la 45ᵉ seconde.
 */
export function doitRelire(
  etat: EtatAidable,
  maintenantMs: number,
  delais: DelaisAide,
): boolean {
  return maintenantMs - etat.derniereActionMs >= delais.relectureMs;
}

/**
 * Nombre de relectures dues depuis la dernière action. Le quota que `doitRelire` ne porte
 * pas : `relecturesDues(...) > nbEcoutes` est la condition exacte utilisée par `place` et
 * `trace`, et par les onze moteurs de L2-E.
 */
export function relecturesDues(
  etat: EtatAidable,
  maintenantMs: number,
  delais: DelaisAide,
): number {
  if (delais.relectureMs <= 0) return 0;
  return Math.floor(Math.max(0, maintenantMs - etat.derniereActionMs) / delais.relectureMs);
}

/**
 * L'aide à proposer, ou `null` si le niveau courant n'appelle rien de nouveau.
 *
 * `indice` → Gobi relit et souffle. `demonstration` → la cible s'anime. Le `texte` n'est
 * JAMAIS affiché seul (R15) : il est dit par `FournisseurVoix`, et l'écrit ne le remplace
 * pas.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════
 * CE QUE `texte: null` VEUT DIRE — précisé par R46, parce que l'ambiguïté a coûté cher.
 *
 * Recensement PAR OBJET, les quatorze moteurs montés sur un exercice réellement livré :
 *
 *     aide.texte === null : 12   (assemble attrape chemin chrono colorie eclair grave
 *                                 histoire paires phrase place tri)
 *     aide.texte porteur  :  2   (trace « la grande barre », libre « ici, il n'y a rien… »)
 *
 * Douze `null` sur quatorze ne sont PAS douze oublis : un moteur ne connaît ni l'identifiant
 * de son exercice ni le manifeste des voix, donc il ne peut produire aucun texte que le jeu
 * sache PRONONCER — et « rien n'est synthétisé à l'exécution » (CLAUDE.md) fait d'un texte
 * imprononçable un texte inutile.
 *
 * **`texte: null` signifie donc « rien de particulier à dire : le code choisit la stratégie »**,
 * et non « on a oublié ». La coquille — `client/src/composants/aide-de-gobi.ts` — affiche la
 * stratégie du `CodeAideGobi` sans recycler le clip de consigne, car les deux phrases ne sont
 * pas les mêmes.
 *
 * Un moteur ne renseigne `texte` que lorsqu'il a un repère particulier : `trace` nomme le
 * trait attendu, `libre` désamorce la notion même de réussite.
 * ══════════════════════════════════════════════════════════════════════════════════════════
 */
export function construireAide(
  niveau: NiveauAide,
  cible: string | null,
  texte: string | null,
): AideProposee | null {
  if (niveau === 'aucune') return null;
  if (niveau === 'indice') {
    return { niveau: 'indice', code: 'relire-consigne', cible, texte };
  }
  return { niveau: 'demonstration', code: 'montre-cible', cible, texte };
}

/**
 * L'aide après une bonne réponse (T87) : le repère quitte une réponse trouvée. Il reste s'il désigne
 * encore quelque chose à faire. L'enfant redemande quand il veut ; le palier atteint, lui, ne bouge pas.
 */
export function aideApresReussite<A extends AideProposee>(aide: A | null, restantes: readonly string[]): A | null {
  return aide === null || (aide.cible !== null && !restantes.includes(aide.cible)) ? null : aide;
}

/** Vrai si l'écran montre déjà cette aide-là : un nouvel appel n'a rien de plus à dire (T87). */
export function memeAide(affichee: AideProposee | null, proposee: AideProposee | null): boolean {
  return affichee?.cible === proposee?.cible && affichee?.niveau === proposee?.niveau && affichee?.texte === proposee?.texte;
}
