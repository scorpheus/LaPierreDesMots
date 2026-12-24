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

/** La lave que l'illustration du volcan n'a pas : une coulée qui descend du cratère et barre le passage. */
export function TraverseeDessinee({ couchee = false }: { /** Petit écran : on la passe de haut en bas, elle coule donc en travers. */ readonly couchee?: boolean }): ReactElement {
  return (
    <svg className="chemin__lave" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="chemin-lave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd24a" /><stop offset="0.45" stopColor="#ff8a2a" /><stop offset="1" stopColor="#e4481f" />
        </linearGradient>
      </defs>
      <g transform={couchee ? 'matrix(0 1.06 -1.7 0 160 -3)' : undefined}>
      <path className="chemin__lave-bord" d="M65 15 C67 24 70 30 67 38 C78 46 84 60 82 74 C81 86 86 94 88 101 L12 101 C16 90 20 82 18 70 C17 56 30 46 58 39 C62 32 61 24 64 15 Z" />
      <path fill="url(#chemin-lave)" d="M65 15 C67 24 70 30 67 38 C78 46 84 60 82 74 C81 86 86 94 88 101 L12 101 C16 90 20 82 18 70 C17 56 30 46 58 39 C62 32 61 24 64 15 Z" />
      <path className="chemin__lave-reflet" d="M30 60 C40 55 48 62 58 57 M24 78 C36 74 46 82 60 76 M40 92 C52 88 62 94 74 89 M62 46 C66 48 70 47 73 51" />
      </g>
    </svg>
  );
}
