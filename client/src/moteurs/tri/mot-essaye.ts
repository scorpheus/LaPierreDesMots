/**
 * LE VOYAGE DU MOT MAL RANGÉ (T81) — demande du parent : « Le mot va vraiment dans le panier choisi, la
 * lettre qui compte s'allume, Gobi le dit, puis le mot revient. Rien n'est perdu. »
 *
 * Tout est de l'affichage : l'état du moteur a déjà rendu le mot à la réserve, l'enfant peut le
 * reprendre à tout instant, ce qui termine le voyage. Animations éteintes, ou mot glissé au doigt
 * (l'enfant a déjà fait le trajet) : le mot est dans le panier sans voler.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { EtatTri } from '@pierre/partage';
import { centreDuReceptacle } from '../commun/fentes.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';
import type { VolDuJeton } from '../commun/fentes.js';

/** Le mot est vu dans le mauvais panier, puis il revient. */
const DUREE_DANS_LE_PANIER_MS = DUREE_ERREUR_MS;

export interface MotEssaye {
  readonly element: string;
  readonly receptacle: string;
  readonly phase: 'aller' | 'panier' | 'retour';
  /** Le trajet, tant que le mot vole. */
  readonly vol: VolDuJeton | null;
}

export function useMotEssaye({ refus, marque, racine, texteDe, dureeVolMs, sansVol, glisse }: {
  /** Le refus en cours, `null` dès que l'enfant reprend la main. */
  readonly refus: EtatTri['dernierRefus'];
  readonly marque: number;
  readonly racine: RefObject<HTMLElement | null>;
  readonly texteDe: (element: string) => string;
  readonly dureeVolMs: number;
  readonly sansVol: boolean;
  /** Vrai quand le dernier dépôt était un glisser. */
  readonly glisse: RefObject<boolean>;
}): MotEssaye | null {
  const [voyage, fixerVoyage] = useState<(MotEssaye & { readonly marque: number }) | null>(null);
  const lireTexte = useRef(texteDe);
  lireTexte.current = texteDe;
  const element = refus?.motif === 'mauvais-receptacle' ? refus.element : null;
  const receptacle = refus?.motif === 'mauvais-receptacle' ? refus.receptacle : null;

  useLayoutEffect(() => {
    if (element === null || receptacle === null) {
      fixerVoyage(null);
      return undefined;
    }
    const trajet = (retour: boolean): VolDuJeton | null => {
      if (sansVol) return null;
      const place = centreDuReceptacle(racine.current, racine.current?.querySelector(`[data-element="${CSS.escape(element)}"]`) ?? null);
      const panier = centreDuReceptacle(racine.current, racine.current?.querySelector(`[data-receptacle="${CSS.escape(receptacle)}"]`) ?? null);
      if (place === null || panier === null) return null;
      return {
        cle: element, texte: lireTexte.current(element), marque: retour ? -marque : marque,
        depart: retour ? panier : place, arrivee: retour ? place : panier,
      };
    };
    const montrer = (phase: MotEssaye['phase'], vol: VolDuJeton | null): void => {
      fixerVoyage({ element, receptacle, phase, vol, marque });
    };
    const aller = glisse.current ? null : trajet(false);
    montrer(aller === null ? 'panier' : 'aller', aller);
    const arrivee = aller === null ? 0 : dureeVolMs;
    const minuteries = [setTimeout(() => {
      const retour = trajet(true);
      if (retour === null) {
        fixerVoyage(null);
        return;
      }
      montrer('retour', retour);
      minuteries.push(setTimeout(() => { fixerVoyage(null); }, dureeVolMs));
    }, arrivee + DUREE_DANS_LE_PANIER_MS)];
    if (aller !== null) minuteries.push(setTimeout(() => { montrer('panier', null); }, arrivee));
    return () => { minuteries.forEach(clearTimeout); };
  }, [element, receptacle, marque, racine, dureeVolMs, sansVol, glisse]);

  // Le mot repris ne reste pas une image de plus dans le panier.
  return element === null || voyage?.marque !== marque ? null : voyage;
}
