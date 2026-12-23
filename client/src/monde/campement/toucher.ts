import type { PointInteraction } from '@pierre/partage';

/**
 * L'objet du dessin touché en (x, y), dans le repère du dessin. Quand deux objets se recouvrent, le
 * plus petit gagne : le livre posé sur le tapis passe avant la tente derrière lui.
 */
export function pointTouche(points: readonly PointInteraction[], x: number, y: number): PointInteraction | null {
  return points
    .filter(({ zone: [gauche, haut, largeur, hauteur] }) => x >= gauche && x <= gauche + largeur && y >= haut && y <= haut + hauteur)
    .reduce<PointInteraction | null>((choisi, point) =>
      choisi === null || point.zone[2] * point.zone[3] < choisi.zone[2] * choisi.zone[3] ? point : choisi, null);
}
