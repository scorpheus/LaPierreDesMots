/** Le paysage du jardin et ce qui y vit : l'herbe au vent, deux nuages, deux papillons. */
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
const TOUFFES = [[2, 38, 1], [94, 40, 0.9], [34, 36, 0.7], [66, 35, 0.75], [1, 74, 1.3], [95, 78, 1.25], [33, 66, 0.8], [66, 67, 0.8]] as const;

export function DecorJardin({ calme }: { readonly calme: boolean }): ReactElement {
  return (
    <div className="jardin-decor" aria-hidden="true">
      <div className="jardin-decor__image" style={{ backgroundImage: `url("${urlAsset(DECOR_JARDIN.image)}")` }} />
      {calme ? null : <><i className="jardin-nuage jardin-nuage--1" /><i className="jardin-nuage jardin-nuage--2" /></>}
      {DECOR_JARDIN.pelouse ? (
        <div className="jardin-pelouse">
          <svg viewBox="0 0 1000 600" preserveAspectRatio="none">
            <path d="M0 46C150 4 330 0 500 22S850 54 1000 12V600H0Z" fill="#8cbf4f" /><path d="M0 46C150 4 330 0 500 22S850 54 1000 12" fill="none" stroke="#5f9136" strokeWidth="5" vectorEffect="non-scaling-stroke" />
            <path d="M0 240C220 190 420 250 620 222S900 190 1000 226V600H0Z" fill="#7fb545" /><path d="M0 440C260 400 480 460 700 424S920 410 1000 430V600H0Z" fill="#73aa3e" />
          </svg>
        </div>
      ) : null}
      {TOUFFES.map(([x, y, t]) => (
        <svg key={`${String(x)}-${String(y)}`} className="jardin-touffe" viewBox="0 0 80 60" style={{ left: `${String(x)}%`, top: `${String(y)}%`, scale: String(t) }}>
          <path className="jardin-vent" d="M22 58C20 38 12 26 4 20C20 22 28 32 31 44C30 26 34 12 42 2C48 16 48 30 46 44C51 30 60 22 74 20C64 30 58 42 56 58Z" fill="#5f9f35" stroke="#437a26" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      ))}
      {calme ? null : <><Papillon rang={1} aile="#ff9ec0" /><Papillon rang={2} aile="#ffd65a" /></>}
    </div>
  );
}
