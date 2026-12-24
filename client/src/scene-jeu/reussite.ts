/**
 * LA RÉUSSITE SE VOIT, PUIS LE JEU CONTINUE — `grave` et `assemble`, T88 (24 décembre 2026).
 *
 * Le réducteur passe à l'étape suivante dès la dernière bonne pose : le mot trouvé n'était jamais montré. Ce
 * crochet garde l'étape finie à l'écran moins d'une seconde ; le journal n'attend pas, l'action est partie.
 * La fin de l'exercice, elle, est tenue par `etat/finale.ts`. Animations coupées : l'étape suivante vient
 * tout de suite.
 */
import { useEffect, useMemo, useState } from 'react';

import type { Habillage } from '@pierre/partage';

import type { RegionAllumee } from '../habillages/SceneDecor.js';
import { lireViewBox, planifierCascade, regionsAllumeesDepuisAcquis, regionsColoriables } from '../moteurs/commun/mise-en-scene.js';

/** Le contrat borne à une seconde ce qui retient le doigt. */
export const DUREE_REUSSITE_MS = 950;

export interface Reussite {
  /** Le rang de l'étape à montrer : la finie, le temps de sa réussite, puis la courante. */
  readonly rang: number;
  /** Vrai pendant l'instant de la réussite. */
  readonly enCours: boolean;
}

export function useReussite(rangCourant: number, termine: boolean, animationsDesactivees: boolean): Reussite {
  const [suivi, fixerSuivi] = useState<{ readonly courant: number; readonly fini: number | null }>({ courant: rangCourant, fini: null });
  if (suivi.courant !== rangCourant) {
    fixerSuivi({ courant: rangCourant, fini: !animationsDesactivees && rangCourant > suivi.courant ? suivi.courant : null });
  }
  useEffect(() => {
    if (suivi.fini === null) return undefined;
    const minuterie = setTimeout(() => { fixerSuivi((avant) => ({ ...avant, fini: null })); }, DUREE_REUSSITE_MS);
    return () => { clearTimeout(minuterie); };
  }, [suivi.fini]);
  return { rang: suivi.fini ?? rangCourant, enCours: suivi.fini !== null || (termine && !animationsDesactivees) };
}

const BOITE = { largeur: 64, hauteur: 64 } as const;

/**
 * Les régions du décor que les réussites rallument : une par clé acquise, dans l'ordre des étapes. Le jeu ne se
 * pose plus sur elles (il a ses places), elles ne servent qu'à la couleur : le dessin entier sert de cadre.
 */
export function useRegionsRallumees(
  habillage: Habillage,
  listesParEtape: readonly (readonly string[])[],
  acquis: Readonly<Record<string, string>>,
): readonly RegionAllumee[] {
  const { plans, centroides } = useMemo(() => {
    const regions = regionsColoriables(habillage);
    const { largeur, hauteur } = lireViewBox(habillage.scene.viewBox);
    return {
      centroides: new Map(regions.map((r) => [r.id, r.centroide] as const)),
      plans: planifierCascade({
        habillage, listesParEtape, regions, cadre: { largeur, hauteur },
        bornes: { xMin: 0, yMin: 0, xMax: largeur, yMax: hauteur }, mesurer: () => BOITE,
      }),
    };
  }, [habillage, listesParEtape]);
  return useMemo(() => regionsAllumeesDepuisAcquis(plans, acquis, centroides), [plans, acquis, centroides]);
}
