/**
 * Les huit espèces du jardin. L'origine (0,0) d'une plante est le sol ; elle monte vers les y
 * négatifs, jusqu'à -182, et tient entre -100 et 100. Le dessin peint porte son propre tas de terre.
 */
import type { ReactElement } from 'react';
import type { CodeEspece, StadePlante } from '@pierre/partage/jardin';
import { urlAsset } from '../api/client.js';
import { imageRecolte, imageStade } from './images.js';

/** La graine qui dort sous son petit tas de terre. */
function Graine(): ReactElement {
  return (
    <g strokeLinejoin="round">
      <ellipse cy="-5" rx="9" ry="7" fill="#e3bd78" stroke="#4a3722" strokeWidth="3" />
      <path d="M-24 9Q-17 -5 0 -5T24 9Z" fill="#7a4d2b" stroke="#5a3719" strokeWidth="2.5" />
    </g>
  );
}

/** La plante posée au sol. Le stade 0 : trois graines semées. */
export function Plante({ espece, stade }: { readonly espece: CodeEspece; readonly stade: StadePlante }): ReactElement {
  if (stade === 0) {
    return <>{([[-60, -22], [60, -22], [0, -12]] as const).map(([x, y]) => <g key={x} transform={`translate(${String(x)} ${String(y)})`}><Graine /></g>)}</>;
  }
  return <image href={urlAsset(imageStade(espece, stade))} x="-100" y="-182" width="200" height="196" preserveAspectRatio="xMidYMax meet" />;
}

/** Ce qu'on récolte, seul, dans un carré de 100. */
export function Recolte({ espece, className }: { readonly espece: CodeEspece; readonly className?: string }): ReactElement {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-espece={espece}>
      <image href={urlAsset(imageRecolte(espece))} x="2" y="2" width="96" height="96" />
    </svg>
  );
}
