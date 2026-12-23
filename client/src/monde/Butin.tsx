// Le butin du campement — ce que l'enfant a rapporté de chaque région. Lot S5.
//
// ── LE DÉFAUT QUE CE COMPOSANT SOLDE, MESURÉ AVANT D'ÊTRE ÉCRIT ─────────────────────────────
//
// `contenu/monde/campement.json` déclare **six objets rapportés**, un par région : le fanion de
// la Clairière, la géode des Galeries, le nénuphar du Marais Jumeau, la feuille de la Forêt
// Muette, la braise du Volcan, le livre de la Cité des Histoires. Le serveur les sert
// (`serveur/src/depots/monde.ts:503`), le type les porte (`ObjetCampement.placeLe`), et :
//
//     rendus au campement          = 0 sur 6   (`EcranCampement.tsx` ne les montrait nulle part)
//     dessinés au coffre           = 0 sur 6   (une seule besace grise pour les six)
//     `asset` déclaré              = `habillages/campement/campement.svg` pour les six —
//                                    c'est-à-dire le décor entier, donc rien
//
// Depuis T70 (23 déc. 2026), l'objet gagné est posé sur le dessin du campement et rangé au coffre,
// onglet Trésors. Ce fichier ne porte plus que la table des dessins : une récompense ne peut donc pas
// avoir deux apparences d'un écran à l'autre. Les images sont des PNG détourés du campement v6.
import type { ReactElement } from 'react';

import { urlAsset } from '../api/client.js';

/** Une illustration de butin, détourée et lisible aussi en petite vignette. */
interface DessinDeclare {
  /** Ce que l'enfant reconnaît d'un coup d'œil. Sert d'`aria-label` de repli. */
  readonly quoi: string;
  readonly asset: string;
}

/**
 * Les six butins, un par région. Chaque chemin pointe vers un PNG RGBA 256 × 256 dont
 * l’empreinte est verrouillée dans `production/coffre-raster.lock.json`.
 */
export const DESSIN_BUTIN: Readonly<Record<string, DessinDeclare>> = {
  'fanion-clairiere': {
    quoi: 'un fanion sur son mât',
    asset: 'assets/coffre/objets/fanion-clairiere.png'
  },
  'geode-galeries': {
    quoi: 'une géode ouverte',
    asset: 'assets/coffre/objets/geode-galeries.png'
  },
  'nenuphar-marais': {
    quoi: 'un nénuphar en fleur',
    asset: 'assets/coffre/objets/nenuphar-marais.png'
  },
  'feuille-foret': {
    quoi: 'une feuille nervurée',
    asset: 'assets/coffre/objets/feuille-foret.png'
  },
  'braise-volcan': {
    quoi: 'une braise qui rougeoie',
    asset: 'assets/coffre/objets/braise-volcan.png'
  },
  'livre-cite': {
    quoi: 'un livre ouvert',
    asset: 'assets/coffre/objets/livre-cite.png'
  }
};

/**
 * Le dessin de repli : une besace.
 *
 * Il existe pour qu'un objet ajouté au fichier de contenu s'affiche quand même — un objet
 * rapporté qui ne se dessinerait pas serait une récompense muette. Il n'est PAS une excuse :
 * `tests/composants/butin-du-campement.test.tsx` échoue si l'un des codes réels de
 * `contenu/monde/campement.json` retombe dessus, ce qui est le seul moyen d'empêcher la table
 * ci-dessus de pourrir en silence.
 */
export const BESACE: DessinDeclare = {
  quoi: 'une besace',
  asset: 'assets/vignettes/galeries-frise/vignette-sac.png'
};

/** Vrai si ce code a son dessin propre. Le test s'en sert ; le rendu, jamais. */
export function estDessine(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(DESSIN_BUTIN, code);
}

export function dessinDuButin(code: string): DessinDeclare {
  return DESSIN_BUTIN[code] ?? BESACE;
}

/** Le dessin seul — le coffre le monte aussi, pour que les deux écrans montrent la même chose. */
export function DessinButin({
  code,
  taille = 88
}: {
  readonly code: string;
  readonly taille?: number;
}): ReactElement {
  const dessin = dessinDuButin(code);
  return (
    <img
      className="dessin-butin"
      width={taille}
      height={taille}
      src={urlAsset(dessin.asset)}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      data-butin-dessin={estDessine(code) ? code : 'besace'}
    />
  );
}
