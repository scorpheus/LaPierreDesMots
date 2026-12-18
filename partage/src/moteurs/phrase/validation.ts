/**
 * Validation du moteur `phrase` — lot L2-E. Fonction pure.
 */

import { axeDeLaPaire } from '../../pedagogie/miroir.js';
import type { ConfusionObservee, ModeReponse } from '../../pedagogie/types.js';
import type { ContenuPhrase, EtatPhrase, IdEtiquette, MotifRefusPhrase } from './types.js';

export const REFUS_PHRASE_COMPTE_ERREUR: Readonly<Record<MotifRefusPhrase, boolean>> = {
  'etiquette-hors-ordre': true,
  'etiquette-intruse': true,
  'etiquette-deja-placee': false,
  'case-occupee': false,
  'etiquette-inconnue': false,
};

/** Ordre : `p_devinette` vaut 1/n!, calculé au BKT depuis le nombre d'étiquettes (D13). */
export function modeReponsePhrase(_contenu: ContenuPhrase): ModeReponse {
  return 'ordre';
}

export interface DecisionPhrase {
  readonly acceptee: boolean;
  readonly motif: MotifRefusPhrase | null;
  readonly compteErreur: boolean;
  readonly etapeSatisfaite: boolean;
  readonly exerciceTermine: boolean;
  readonly confusion: ConfusionObservee | null;
  readonly acquis: readonly [string, string] | null;
  /**
   * Pose par case seulement : la solution de l'étape après la pose. Elle ne diffère de
   * `etape.solution` que si l'enfant a posé un mot identique à celui de la case (« la » pour
   * « la ») : les deux identifiants échangent leur case. `null` sans case.
   */
  readonly solution: readonly IdEtiquette[] | null;
}

const REFUS = (
  motif: MotifRefusPhrase,
  confusion: ConfusionObservee | null = null,
): DecisionPhrase => ({
  acceptee: false,
  motif,
  compteErreur: REFUS_PHRASE_COMPTE_ERREUR[motif],
  etapeSatisfaite: false,
  exerciceTermine: false,
  confusion,
  acquis: null,
  solution: null,
});

export function evaluerPhrase(
  etat: EtatPhrase,
  etiquette: IdEtiquette,
  rangCase?: number,
): DecisionPhrase {
  const etape = etat.etapes[etat.indexEtape];
  if (etape === undefined || etat.termineMs !== null) return REFUS('etiquette-hors-ordre');

  const declaree = etat.etiquettes.find((e) => e.id === etiquette);
  if (declaree === undefined) return REFUS('etiquette-inconnue');
  if (etat.acquis[etiquette] !== undefined) return REFUS('etiquette-deja-placee');

  // Sans case : la case suivante (comportement d'avant). Avec case : le mot de la solution à
  // CE rang, et la case doit être libre — l'ordre de remplissage est libre (T21).
  let attendue: IdEtiquette | undefined;
  if (rangCase === undefined) {
    attendue = etape.restantes[0];
  } else {
    attendue = etape.solution[rangCase];
    if (attendue === undefined) return REFUS('etiquette-inconnue');
    if (etat.acquis[attendue] !== undefined) return REFUS('case-occupee');
  }
  if (attendue === undefined) return REFUS('etiquette-hors-ordre');

  const cible = etat.etiquettes.find((e) => e.id === attendue);
  // Deux étiquettes au même mot se valent : poser l'une dans la case de l'autre est juste.
  const memeMot =
    rangCase !== undefined &&
    !declaree.intrus &&
    cible !== undefined &&
    cible.mot === declaree.mot &&
    etape.solution.includes(etiquette);

  if (attendue !== etiquette && !memeMot) {
    const confusion: ConfusionObservee | null =
      cible === undefined
        ? null
        : {
            attendu: cible.mot,
            rendu: declaree.mot,
            axe: axeDeLaPaire(cible.mot, declaree.mot),
            competence: etat.competence,
          };
    return REFUS(declaree.intrus ? 'etiquette-intruse' : 'etiquette-hors-ordre', confusion);
  }

  const etapeSatisfaite = etape.restantes.length === 1;
  let solution: readonly IdEtiquette[] | null = null;
  if (rangCase !== undefined) {
    const ailleurs = etape.solution.indexOf(etiquette);
    const deplacee: IdEtiquette = attendue;
    solution = etape.solution.map((id, i) =>
      i === rangCase ? etiquette : i === ailleurs ? deplacee : id,
    );
  }
  return {
    acceptee: true,
    motif: null,
    compteErreur: false,
    etapeSatisfaite,
    exerciceTermine: etapeSatisfaite && etat.indexEtape === etat.etapes.length - 1,
    confusion: null,
    acquis: [etiquette, rangCase === undefined ? String(etape.restantes.length) : String(rangCase + 1)],
    solution,
  };
}
