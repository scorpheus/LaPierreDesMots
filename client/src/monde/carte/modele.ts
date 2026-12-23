import type { CodeRegion, EtatRegion, IdNoeud } from '@pierre/partage';

export const ANCRES_CARTE: readonly (readonly [CodeRegion, number, number, string])[] = [
  ['clairiere', 600, 690, 'La Clairière'],
  ['galeries', 990, 560, 'Les Galeries'],
  ['marais-jumeau', 1040, 370, 'Le Marais Jumeau'],
  ['foret-muette', 990, 150, 'La Forêt Muette'],
  ['volcan', 165, 590, 'Le Volcan'],
  ['cite-des-histoires', 160, 395, 'La Cité des Histoires']
];

/** Le morceau de la carte peinte qui montre le mieux la région sur son bouton. */
export const CENTRE_VIGNETTE: Readonly<Record<CodeRegion, readonly [number, number]>> = {
  clairiere: [430, 330],
  galeries: [1050, 550],
  'marais-jumeau': [1050, 345],
  'foret-muette': [975, 120],
  volcan: [155, 580],
  'cite-des-histoires': [130, 355]
};

/**
 * T67 : l'image d'un bouton de la carte, découpée dans la carte peinte déjà chargée, en couleurs.
 * `x` et `y` : le centre du morceau, dans le repère 1200 × 800 des ancres. `zoom` : la largeur de
 * la carte entière, en largeurs de vignette.
 */
export function vignetteCarte(url: string, x: number, y: number, zoom = 6): Readonly<Record<'backgroundImage' | 'backgroundSize' | 'backgroundPosition', string>> {
  const part = (centre: number, etendue: number): string =>
    `${(Math.min(1, Math.max(0, (centre * etendue - 0.5) / (etendue - 1))) * 100).toFixed(1)}%`;
  return {
    backgroundImage: `url(${url})`,
    backgroundSize: `${String(zoom * 100)}% auto`,
    backgroundPosition: `${part(x / 1200, zoom)} ${part(y / 800, zoom / 1.5)}`
  };
}

export const SVG_CARTE = 'habillages/carte/carte-monde-v3.svg';
export const RASTER_CARTE = 'assets/decors/carte-six-regions.png';
export const ANCRE_CONCLUSION = [600, 470] as const;

/** Décors d'activité validés, employés ici comme aperçu de chaque région. */
export const DECOR_REGION: Readonly<Record<CodeRegion, string>> = {
  clairiere: 'habillages/clairiere/collier.svg',
  galeries: 'habillages/galeries/cristal.svg',
  'marais-jumeau': 'habillages/marais-jumeau/brume.svg',
  'foret-muette': 'habillages/foret-muette/bestiaire.svg',
  volcan: 'habillages/volcan/coulee.svg',
  'cite-des-histoires': 'habillages/cite-des-histoires/banniere.svg'
};

export interface DestinationRegion {
  readonly region: EtatRegion;
  readonly libelle: string;
  readonly noeud: IdNoeud | null;
  readonly rang: number;
  /** Étape mise en avant par le parcours réel. */
  readonly conseillee: boolean;
  /** Nœuds réellement acquis pour ce profil ; aucune déduction par position. */
  readonly noeudsAcquis: ReadonlySet<string>;
  /** T51 : la meilleure note de chaque exercice déjà joué, de 1 à 3 étoiles. */
  readonly etoilesParNoeud: ReadonlyMap<string, number>;
  /** La région est ouverte dans le monde ou entièrement acquise et donc revisitable. */
  readonly jouable: boolean;
}

/**
 * Combien d'exercices de la région sont réussis. Le pourcentage colorié ne redescend jamais (R14) :
 * après l'ajout d'exercices (T59, 19 déc. 2026), une région finie à 15 sur 15 se serait affichée
 * « 20 / 20 » avec cinq exercices neufs. On compte donc les réussites ; le pourcentage ne sert que
 * tant que la progression n'est pas chargée.
 */
export function nombreReussis(region: EtatRegion, noeudsAcquis: ReadonlySet<string>): number {
  const faits = region.noeuds.filter((noeud) => noeudsAcquis.has(String(noeud))).length;
  return faits > 0 ? faits : Math.round(region.pourcentageColorie * region.noeuds.length);
}

export function libelleDeRegion(code: CodeRegion): string {
  return ANCRES_CARTE.find(([ancre]) => ancre === code)?.[3] ?? String(code);
}

export function interieurDuSvg(texte: string): string {
  return texte.replace(/^[\s\S]*?<svg[^>]*>/u, '').replace(/<\/svg>\s*$/u, '');
}
