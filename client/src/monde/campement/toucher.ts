import type { PointInteraction } from '@pierre/partage';

/**
 * L'objet du dessin touché en (x, y), dans le repère du dessin. Quand deux objets se recouvrent, le
 * plus petit gagne : le livre posé sur le tapis passe avant la tente derrière lui.
 */
export function pointTouche(points: readonly PointInteraction[], x: number, y: number, debout = false): PointInteraction | null {
  return points
    .flatMap((point) => {
      const zone = debout ? point.zoneDebout : point.zone;
      if (zone === undefined) return [];
      const [gauche, haut, largeur, hauteur] = zone;
      return x >= gauche && x <= gauche + largeur && y >= haut && y <= haut + hauteur ? [{ point, aire: largeur * hauteur }] : [];
    })
    .reduce<{ readonly point: PointInteraction; readonly aire: number } | null>((choisi, candidat) =>
      choisi === null || candidat.aire < choisi.aire ? candidat : choisi, null)?.point ?? null;
}
