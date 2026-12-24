/**
 * Les fils du chemin (T88) : blancs vers les mots où l'on peut sauter, jaune pour le chemin fait. Tout est
 * en pour cent de l'illustration, comme les places.
 */
import type { ReactElement } from 'react';

import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Un saut se dessine en arc : il monte, puis retombe. */
function arc([x1, y1]: PointDuLieu, [x2, y2]: PointDuLieu): string {
  const sommet = Math.max(2, Math.min(y1, y2) - 6 - Math.abs(x2 - x1) * 0.12);
  return `M${String(x1)} ${String(y1)} Q${String((x1 + x2) / 2)} ${String(sommet)} ${String(x2)} ${String(y2)}`;
}

export function Fils({ lianes, fait, depuis, vers }: {
  readonly lianes: readonly { readonly x: number; readonly bas: number }[];
  readonly fait: readonly PointDuLieu[];
  readonly depuis: PointDuLieu;
  readonly vers: readonly PointDuLieu[];
}): ReactElement {
  return (
    <svg className="chemin__fils" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lianes.map(({ x, bas }, rang) => {
        const trace = `M${String(x)} -2 C${String(x + 3)} ${String(bas * 0.3)} ${String(x - 3)} ${String(bas * 0.65)} ${String(x)} ${String(bas)}`;
        return <g key={rang} data-liane="oui"><path className="chemin__liane-bord" d={trace} /><path className="chemin__liane" d={trace} /></g>;
      })}
      {fait.slice(1).map((point, rang) => {
        const trace = arc(fait[rang] ?? point, point);
        return <g key={`fait-${String(rang)}`} data-trait-parcouru="oui"><path className="chemin__fil-bord" d={trace} /><path className="chemin__fil-fait" d={trace} /></g>;
      })}
      {vers.map((point, rang) => {
        const trace = arc(depuis, point);
        return <g key={`vers-${String(rang)}`} data-trait-actif="oui"><path className="chemin__fil-bord" d={trace} /><path className="chemin__fil" d={trace} /></g>;
      })}
    </svg>
  );
}

/** La lave que l'illustration du volcan n'a pas : une coulée qui descend du cratère et barre le passage. */
export function TraverseeDessinee(): ReactElement {
  return (
    <svg className="chemin__lave" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="chemin-lave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd24a" /><stop offset="0.45" stopColor="#ff8a2a" /><stop offset="1" stopColor="#e4481f" />
        </linearGradient>
      </defs>
      <path className="chemin__lave-bord" d="M65 15 C67 24 70 30 67 38 C78 46 84 60 82 74 C81 86 86 94 88 101 L12 101 C16 90 20 82 18 70 C17 56 30 46 58 39 C62 32 61 24 64 15 Z" />
      <path fill="url(#chemin-lave)" d="M65 15 C67 24 70 30 67 38 C78 46 84 60 82 74 C81 86 86 94 88 101 L12 101 C16 90 20 82 18 70 C17 56 30 46 58 39 C62 32 61 24 64 15 Z" />
      <path className="chemin__lave-reflet" d="M30 60 C40 55 48 62 58 57 M24 78 C36 74 46 82 60 76 M40 92 C52 88 62 94 74 89 M62 46 C66 48 70 47 73 51" />
    </svg>
  );
}
