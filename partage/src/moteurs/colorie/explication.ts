/**
 * La phrase de Gobi après une mauvaise couleur dans `colorie` — T81 (Docs/francais-t80-t85-2026-12-23.md).
 *
 * Fonction pure : ni l'état ni le journal ne la portent. Elle nomme la couleur que l'enfant vient de
 * mettre, ou la partie qu'il vient de toucher, jamais celles qu'il fallait.
 */
import type { RefusColorie } from './types.js';

export interface ColoriageAExpliquer {
  readonly refus: RefusColorie;
  /** Le nom de la partie touchée, tel que l'habillage le donne (« le banc »). */
  readonly libelleRegion: string | null;
}

const RELIRE = 'Relis la phrase jaune.';
const LONGUEUR_MAX = 60;

export function expliquerRefusColorie({ refus, libelleRegion }: ColoriageAExpliquer): string {
  switch (refus.motif) {
    case 'aucune-couleur-choisie':
      return 'Choisis d’abord une couleur.';
    case 'region-deja-peinte':
      return `Cette place a sa couleur. ${RELIRE}`;
    case 'couleur-fausse':
      return `Tu mets ${refus.couleur === 'orange' ? 'de l’' : 'du '}${String(refus.couleur)}. Quelle est la couleur dans la phrase ?`;
    case 'region-hors-consigne': {
      if (libelleRegion === null) return RELIRE;
      const ici = `Ici, ${/^les /u.test(libelleRegion) ? 'ce sont' : 'c’est'} ${libelleRegion}.`;
      return [`${ici} ${RELIRE}`, `${ici} Relis la phrase.`, `${ici} Relis.`]
        .find((phrase) => phrase.length <= LONGUEUR_MAX) ?? RELIRE;
    }
  }
}
