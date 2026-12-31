/**
 * Les fils du chemin (T88) : blancs vers les mots où l'on peut sauter, jaune pour le chemin fait. Tout est
 * en pour cent de l'illustration, comme les places.
 */
import type { ReactElement } from 'react';

import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Une liane qui pend jusqu'au dernier mot d'une colonne. */
export const lianePendue = (x: number, bas: number): string =>
  `M${String(x)} -2 C${String(x + 3)} ${String(bas * 0.3)} ${String(x - 3)} ${String(bas * 0.65)} ${String(x)} ${String(bas)}`;
/** Une liane tendue d'un arbre à l'autre, derrière une rangée de mots. */
export const lianeTendue = (y: number): string => `M-3 ${String(y - 4)} C25 ${String(y + 3)} 75 ${String(y + 3)} 103 ${String(y - 4)}`;

/** Un saut se dessine en arc : il monte, puis retombe. */
function arc([x1, y1]: PointDuLieu, [x2, y2]: PointDuLieu): string {
  const sommet = Math.max(2, Math.min(y1, y2) - 6 - Math.abs(x2 - x1) * 0.12);
  return `M${String(x1)} ${String(y1)} Q${String((x1 + x2) / 2)} ${String(sommet)} ${String(x2)} ${String(y2)}`;
}

/** Sur petit écran, on descend d'une rangée à la suivante : le saut part de côté, puis tombe sur le mot. */
const chute = ([x1, y1]: PointDuLieu, [x2, y2]: PointDuLieu): string => `M${String(x1)} ${String(y1)} Q${String(x2)} ${String(y1)} ${String(x2)} ${String(y2)}`;

export function Fils({ lianes, fait, depuis, vers, descend = false }: {
  /** Le tracé de chaque liane qui porte des mots. */
  readonly lianes: readonly string[];
  readonly fait: readonly PointDuLieu[];
  readonly depuis: PointDuLieu;
  readonly vers: readonly PointDuLieu[];
  readonly descend?: boolean;
}): ReactElement {
  const saut = descend ? chute : arc;
  return (
    <svg className="chemin__fils" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lianes.map((trace, rang) => (
        <g key={rang} data-liane="oui"><path className="chemin__liane-bord" d={trace} /><path className="chemin__liane" d={trace} /></g>
      ))}
      {fait.slice(1).map((point, rang) => {
        const trace = saut(fait[rang] ?? point, point);
        return <g key={`fait-${String(rang)}`} data-trait-parcouru="oui"><path className="chemin__fil-bord" d={trace} /><path className="chemin__fil-fait" d={trace} /></g>;
      })}
      {vers.map((point, rang) => {
        const trace = saut(depuis, point);
        return <g key={`vers-${String(rang)}`} data-trait-actif="oui"><path className="chemin__fil-bord" d={trace} /><path className="chemin__fil" d={trace} /></g>;
      })}
    </svg>
  );
}
