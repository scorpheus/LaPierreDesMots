/** Le paysage du jardin et ce qui y vit : deux nuages, deux papillons. */
import type { ReactElement } from 'react';
import { urlAsset } from '../api/client.js';
import { DECOR_JARDIN } from './images.js';

function Papillon({ rang, aile }: { readonly rang: number; readonly aile: string }): ReactElement {
  return (
    <svg className={`jardin-papillon jardin-papillon--${String(rang)}`} viewBox="-40 -34 80 68">
      <g stroke="#4a3722" strokeWidth="3" strokeLinejoin="round">
        <path className="jardin-aile" d="M-2 0C-10 -30 -38 -30 -34 -8C-32 4 -14 4 -2 0C-20 4 -28 18 -18 24C-8 28 -2 12 -2 0Z" fill={aile} />
        <path className="jardin-aile" d="M2 0C10 -30 38 -30 34 -8C32 4 14 4 2 0C20 4 28 18 18 24C8 28 2 12 2 0Z" fill={aile} />
        <path d="M0 -12V16M0 -12L-7 -22M0 -12L7 -22" fill="none" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function DecorJardin({ calme }: { readonly calme: boolean }): ReactElement {
  return (
    <div className="jardin-decor" aria-hidden="true">
      <div className="jardin-decor__image" style={{ backgroundImage: `url("${urlAsset(DECOR_JARDIN)}")` }} />
      {calme ? null : <><i className="jardin-nuage jardin-nuage--1" /><i className="jardin-nuage jardin-nuage--2" /></>}
      {calme ? null : <><Papillon rang={1} aile="#ff9ec0" /><Papillon rang={2} aile="#ffd65a" /></>}
    </div>
  );
}
