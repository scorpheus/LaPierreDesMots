/**
 * Le dessin du campement et la place de chacun dessus (T70 ; images peintes du parent, 24 déc. 2026).
 *
 * Deux dessins, chacun dans son repère : `campement-couche` (1586 × 992) dès que l'écran est au moins
 * aussi large que haut, `campement-debout` (1000 × 1600) sinon. Entre le carré et le 3/2, le dessin
 * couché est coupé sur sa droite : les places « entre » tiennent dans ce qui reste.
 */
export const IMAGE_CAMPEMENT_COUCHE = 'assets/campement/campement-couche.webp';
export const IMAGE_CAMPEMENT_DEBOUT = 'assets/campement/campement-debout.webp';
/** Le chaudron peint, sans ses taches de peinture : la soupe a remplacé les couleurs, parties au chevalet. */
export const IMAGE_MARMITE_COUCHE = 'assets/campement/marmite-couche.webp';
export const IMAGE_MARMITE_DEBOUT = 'assets/campement/marmite-debout.webp';

/** Le chevalet peint du parent, un dessin commencé dessus. */
export const IMAGE_CHEVALET = 'assets/campement/chevalet.webp';

export const REPERE_COUCHE = [1586, 992] as const;
export const REPERE_DEBOUT = [1000, 1600] as const;

type Point = readonly [x: number, y: number];

/** Où une chose est posée, par son milieu et son pied, et sa hauteur (dessin couché, puis debout). */
export interface Place {
  readonly debout: Point;
  readonly entre: Point;
  readonly couche: Point;
  readonly hauteurs: readonly [couche: number, debout: number];
}

/** Une pancarte : la zone à toucher, et la hauteur du nom dans cette zone. */
interface Prise {
  readonly zone: readonly [x: number, y: number, largeur: number, hauteur: number];
  readonly nom: number;
}
export interface Pancarte {
  readonly couche: Prise;
  readonly debout: Prise;
}

export const PANCARTES = {
  carte: { couche: { zone: [110, 330, 290, 180], nom: 118 }, debout: { zone: [30, 680, 310, 180], nom: 112 } },
  coffre: { couche: { zone: [195, 512, 205, 150], nom: 118 }, debout: { zone: [115, 865, 215, 165], nom: 118 } },
  chaudron: { couche: { zone: [408, 440, 170, 155], nom: 92 }, debout: { zone: [740, 725, 210, 190], nom: 128 } },
  jardin: { couche: { zone: [45, 690, 485, 275], nom: 176 }, debout: { zone: [100, 1095, 460, 270], nom: 176 } }
} as const satisfies Readonly<Record<string, Pancarte>>;

/** Couché, il cache la petite marmite peinte : une seule cuisine au campement. */
export const PLACE_CHEVALET: Place = { debout: [205, 690], entre: [480, 672], couche: [1306, 552], hauteurs: [200, 205] };

export const PLACE_GOBI: Place = { debout: [770, 1335], entre: [730, 955], couche: [965, 960], hauteurs: [225, 250] };

export const PLACE_AMI: Readonly<Record<string, Place>> = {
  filou: { debout: [400, 955], entre: [650, 640], couche: [690, 720], hauteurs: [190, 200] },
  roc: { debout: [645, 895], entre: [745, 500], couche: [1075, 610], hauteurs: [225, 250] },
  nenu: { debout: [625, 1190], entre: [500, 780], couche: [510, 772], hauteurs: [145, 165] },
  plume: { debout: [490, 1180], entre: [600, 818], couche: [1100, 830], hauteurs: [155, 160] },
  braise: { debout: [900, 1135], entre: [585, 440], couche: [960, 540], hauteurs: [172, 190] },
  bulle: { debout: [490, 715], entre: [765, 690], couche: [825, 540], hauteurs: [168, 185] }
};

/** L'objet rapporté de chaque région. */
export const PLACE_OBJET: Readonly<Record<string, Place>> = {
  clairiere: { debout: [50, 1080], entre: [600, 575], couche: [690, 965], hauteurs: [104, 115] },
  galeries: { debout: [620, 1350], entre: [590, 975], couche: [775, 940], hauteurs: [80, 85] },
  'marais-jumeau': { debout: [930, 1330], entre: [100, 690], couche: [1115, 945], hauteurs: [80, 90] },
  'foret-muette': { debout: [935, 690], entre: [505, 818], couche: [600, 800], hauteurs: [58, 70] },
  volcan: { debout: [950, 1240], entre: [148, 584], couche: [148, 584], hauteurs: [72, 80] },
  'cite-des-histoires': { debout: [545, 985], entre: [738, 560], couche: [740, 520], hauteurs: [70, 80] }
};
