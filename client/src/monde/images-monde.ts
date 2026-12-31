/**
 * Les images peintes du monde (T70 ; dessins du parent reçus le 24 déc. 2026). UN SEUL CHEMIN PAR IMAGE :
 * pour en changer, remplacer le brouillon puis relancer `scripts/images/preparer-images-gemini.py`.
 * Le monde gris n'est pas une image : c'est le même dessin, dont la feuille de style retire la couleur.
 */

/** Le monde en couleurs. Les places de `carte/modele.ts` sont dans son repère, 1200 × 800. */
export const IMAGE_MONDE_COULEURS = 'assets/decors/monde-couleurs.webp';

/** La Pierre fendue, vue de près : posée sur celle du monde dans l'histoire. */
export const IMAGE_PIERRE_BRISEE = 'assets/decors/pierre-brisee.webp';

/** L'arbre à gauche, l'oiseau au milieu, la maison à droite. */
export const IMAGE_TROIS_MOTS = 'assets/ouverture/trois-mots.webp';

/** Le livre des histoires, posé contre la Pierre. */
export const IMAGE_LIVRE = 'assets/livre/livre.webp';
export const IMAGE_CABANE = 'assets/decoupes/cabane.webp';
export const IMAGE_MONTGOLFIERE = 'assets/decoupes/montgolfiere.webp';
/** Le petit tour de Gobi : le cartable du départ. */
export const IMAGE_PETIT_TOUR = 'assets/decoupes/cartable.webp';

/** Les petits dessins des boutons de la carte. */
export const imageBouton = (nom: string): string => `assets/boutons/${nom}.webp`;
