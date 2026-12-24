import type { CSSProperties } from 'react';
import type { Pancarte, Place } from './decor.js';

/** Les mesures du dessin passent à la feuille en variables : elle seule connaît l'échelle et le format. */
export function mesures(valeurs: Readonly<Record<string, number>>): CSSProperties {
  return Object.fromEntries(Object.entries(valeurs).map(([nom, valeur]) => [`--${nom}`, valeur])) as CSSProperties;
}

export function mesuresDePlace(place: Place): CSSProperties {
  const { debout, entre, couche, hauteurs } = place;
  return mesures({ xd: debout[0], yd: debout[1], xe: entre[0], ye: entre[1], xc: couche[0], yc: couche[1], hc: hauteurs[0], hd: hauteurs[1] });
}

export function mesuresDePancarte({ couche, debout }: Pancarte): CSSProperties {
  const [xc, yc, lc, hc] = couche.zone;
  const [xd, yd, ld, hd] = debout.zone;
  return mesures({ xc, yc, lc, hc, nc: couche.nom, xd, yd, ld, hd, nd: debout.nom });
}
