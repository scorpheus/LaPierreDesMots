/**
 * Le dessin du campement et la place de chacun dessus (T70, maquette « Le campement » validée le
 * 23 déc. 2026). Toutes les mesures sont dans le repère de `campement-v6.png`, 1586 × 992.
 *
 * Quand une image peinte arrive (`Docs/prompts-images-gemini.md`), son chemin se pose ici, et nulle
 * part ailleurs :
 *  - `campement-couche` garde le même cadrage : changer son seul chemin suffit ;
 *  - `campement-debout` est un autre cadrage : relever aussi les places « debout » de ce fichier.
 */
const DESSIN_ACTUEL = 'assets/campement/campement-v6.png';

export const IMAGE_CAMPEMENT_COUCHE: string = DESSIN_ACTUEL;
export const IMAGE_CAMPEMENT_DEBOUT: string = DESSIN_ACTUEL;

/** Le potager posé par-dessus le dessin actuel. Les images peintes ont déjà le leur. */
export const POTAGER_POSE = IMAGE_CAMPEMENT_COUCHE === DESSIN_ACTUEL && IMAGE_CAMPEMENT_DEBOUT === DESSIN_ACTUEL;

/** Où une chose est posée : son milieu et son pied, tablette debout puis couchée, et sa hauteur. */
export interface Place {
  readonly debout: readonly [x: number, y: number];
  readonly couche: readonly [x: number, y: number];
  readonly hauteur: number;
}

/** Une pancarte : la zone à toucher, et la hauteur du nom dans cette zone. */
export interface Pancarte {
  readonly zone: readonly [x: number, y: number, largeur: number, hauteur: number];
  readonly nom: number;
}

export const PANCARTES = {
  carte: { zone: [120, 330, 290, 190], nom: 126 },
  coffre: { zone: [195, 522, 205, 150], nom: 112 },
  chaudron: { zone: [408, 440, 170, 155], nom: 92 }
} as const satisfies Readonly<Record<string, Pancarte>>;

export const PLACE_GOBI = { debout: [730, 905], couche: [900, 960], hauteurs: [190, 225] } as const;

export const PLACE_AMI: Readonly<Record<string, Place>> = {
  filou: { debout: [650, 640], couche: [690, 720], hauteur: 190 },
  roc: { debout: [745, 500], couche: [1075, 610], hauteur: 225 },
  nenu: { debout: [470, 748], couche: [505, 748], hauteur: 150 },
  plume: { debout: [600, 818], couche: [1085, 830], hauteur: 155 },
  braise: { debout: [585, 440], couche: [960, 540], hauteur: 172 },
  bulle: { debout: [765, 690], couche: [825, 540], hauteur: 168 }
};

/** L'objet rapporté de chaque région. */
export const PLACE_OBJET: Readonly<Record<string, Place>> = {
  clairiere: { debout: [288, 800], couche: [288, 800], hauteur: 104 },
  galeries: { debout: [212, 838], couche: [212, 838], hauteur: 80 },
  'marais-jumeau': { debout: [140, 905], couche: [1080, 945], hauteur: 80 },
  'foret-muette': { debout: [505, 818], couche: [600, 800], hauteur: 58 },
  volcan: { debout: [148, 584], couche: [148, 584], hauteur: 72 },
  'cite-des-histoires': { debout: [738, 560], couche: [740, 520], hauteur: 70 }
};
