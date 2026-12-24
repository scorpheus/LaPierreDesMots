/** Les outils du jardin, chacun dans un carré de 100. */
import type { ReactElement } from 'react';
import { urlAsset } from '../api/client.js';
import { imageOutil, type CodeOutil } from './images.js';

const T = { stroke: '#4a3722', strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

export function Outil({ code, className }: { readonly code: CodeOutil; readonly className?: string }): ReactElement {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-dessin-outil={code}>
      <image href={urlAsset(imageOutil(code))} width="100" height="100" />
    </svg>
  );
}
export function Goutte(): ReactElement {
  return <><path d="M50 8C64 32 78 46 78 64A28 28 0 0 1 22 64C22 46 36 32 50 8Z" fill="#48b2ec" {...T} strokeWidth="5" />
    <path d="M35 62C35 72 40 78 47 81" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.85" /></>;
}
