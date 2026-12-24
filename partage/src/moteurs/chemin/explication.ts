/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `chemin`, T81 (Docs/tableau-retours.md).
 *
 * Deux erreurs différentes : la case ne se touche pas encore (« Va d'abord sur une case jaune. », mots du
 * parent), ou elle ne suit pas la règle du chemin, et la phrase dit alors ce que le mot porte. La règle
 * vient de `preparerPlateauChemin`, celle que l'enfant lit au-dessus des cases.
 *
 * Fonction pure, hors de l'état et du journal : le rejeu ne la voit pas.
 */
import { expliquerLettreAbsente, expliquerLettrePresente, expliquerSon } from '../tri/explication.js';
import { preparerPlateauChemin, sonDeReference } from './plateau.js';
import type { ContenuChemin, EtatChemin } from './types.js';

/** Les lettres qui se prennent l'une pour l'autre : dire celle qui est écrite aide à la voir. */
const LETTRE_JUMELLE: Readonly<Record<string, string>> = { b: 'd', d: 'b' };

/**
 * Ce que Gobi dit du dernier refus, ou `null` quand il n'y en a pas.
 * @param contenu le contenu avec les cases de CETTE partie (`etat.cases`), comme à l'écran.
 */
export function expliquerRefusChemin(
  contenu: ContenuChemin,
  etat: Pick<EtatChemin, 'dernierRefus' | 'indexEtape'>,
): string | null {
  const refus = etat.dernierRefus;
  if (refus === null) return null;
  const consigne = contenu.consignes[etat.indexEtape];
  const touchee = contenu.cases.find((c) => c.id === refus.caseVisee);
  if (refus.motif !== 'case-hors-parcours' || consigne === undefined || touchee === undefined) {
    return 'Va d’abord sur une case jaune.';
  }

  const mot = touchee.libelle;
  const duChemin = consigne.depart === touchee.id || consigne.parcours.includes(touchee.id);
  const plateau = preparerPlateauChemin(contenu, etat.indexEtape);
  const { regle } = plateau;
  if (regle === undefined) {
    // Les phrases d'une histoire : seul leur ordre est la règle.
    return duChemin ? 'Avant cela, il y a une autre phrase. Cherche-la.' : 'C’est une autre histoire. Relis la phrase d’avant.';
  }
  // Le mot suit la règle ; une autre case vient avant lui. Seule une partie commencée avant T88, avec un
  // ancien plateau, peut encore y mener (`disposition.ts`).
  if (duChemin) return `« ${mot} » va bien. Avant, il y a une autre case.`;

  if (regle.lettre !== undefined) {
    return (regle.inverse
      ? expliquerLettrePresente(mot, regle.lettre)
      : expliquerLettreAbsente(mot, regle.lettre, LETTRE_JUMELLE[regle.lettre] ?? null)).texte;
  }
  const reference = regle.repere?.mot ?? '';
  if (regle.inverse) {
    return mot === reference ? `Lis « ${mot} » tout haut. Écoute bien la fin.` : `Lis « ${mot} » et « ${reference} ». La fin a le même son.`;
  }
  return expliquerSon(mot, sonDeReference(mot), reference).texte;
}
