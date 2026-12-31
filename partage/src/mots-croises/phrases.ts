/** Ce que Gobi dit pendant une grille. Des phrases courtes, aux mots du CE1. */
import { caseSuivante, casesDuMot, casesSures, type PartieGrille } from './partie.js';

export const PHRASES_GRILLE = {
  consigne: 'Écris le mot du dessin.', consigneAnglais: 'Écris le mot anglais.',
  debut: 'Quel est ce mot ? Touche ses lettres.', dejaUneLettre: 'Regarde : une lettre du mot est là !',
  modele: 'Regarde bien le mot, puis écris-le.', montree: 'Regarde la lettre bleue. C’est elle !', reprise: 'Quelle lettre va dans cette case ?',
  accent: 'Regarde bien l’accent sur la lettre.', premier: 'Quelle lettre est au début du mot ?', bravo: 'Bravo !', encore: 'Bravo ! Et ce dessin ?',
  fini: 'Tous les mots sont écrits. Bravo !', finiAnglais: 'Tu as écrit tous ces mots anglais !',
} as const;

export function phraseDeGobi(partie: PartieGrille, anglais: boolean): string {
  const { retour } = partie;
  if (partie.terminee) return PHRASES_GRILLE.bravo;
  if (partie.montree !== null) return PHRASES_GRILLE.montree;
  if (retour?.type === 'reprise') return PHRASES_GRILLE.reprise;
  if (retour?.type === 'refus') return retour.raison === 'accent' ? PHRASES_GRILLE.accent : retour.raison === 'debut' ? (anglais ? PHRASES_GRILLE.modele : PHRASES_GRILLE.premier) : `« ${retour.bon} », c’est bon. Et après ?`;
  if (retour?.type === 'juste') return PHRASES_GRILLE.encore;
  if (anglais) return PHRASES_GRILLE.modele;
  const sures = casesSures(partie), aDejaUneLettre = casesDuMot(partie.grille.mots[partie.actif]!).some((k) => sures.has(k));
  return aDejaUneLettre && caseSuivante(partie) !== null ? PHRASES_GRILLE.dejaUneLettre : PHRASES_GRILLE.debut;
}
