/** Les outils du jardin, chacun dans un carré de 100. */
import type { ReactElement } from 'react';
import { urlAsset } from '../api/client.js';
import { IMAGES_OUTILS, type CodeOutil } from './images.js';

const T = { stroke: '#4a3722', strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

const OUTILS: Readonly<Record<CodeOutil, () => ReactElement>> = {
  becher: () => (
    <g transform="rotate(32 50 50)">
      <path d="M45 18H55V60H45Z" fill="#c98f4c" {...T} /><path d="M34 6H66V18H34Z" fill="#dba45e" {...T} />
      <path d="M31 54H69V74C69 88 58 95 50 99C42 95 31 88 31 74Z" fill="#b9c7d3" {...T} /><path d="M39 61V76C39 81 42 85 45 87" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      <path d="M43 50H57V64H43Z" fill="#8fa1b0" {...T} />
    </g>
  ),
  planter: () => (
    <g>
      <path d="M20 26L26 14H74L80 26L84 92H16Z" fill="#f2d49b" {...T} /><path d="M26 14H74L80 26H20Z" fill="#d9a95f" {...T} />
      <circle cx="50" cy="56" r="21" fill="#fffaf0" {...T} strokeWidth="3" />
      <path d="M50 70V54M50 58C41 58 37 52 37 45C46 45 50 50 50 58ZM50 54C50 46 55 41 63 41C63 49 59 54 50 54Z" fill="#7cc04a" {...T} strokeWidth="3" />
      {[[30, 84], [44, 87], [58, 84], [71, 87]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="4.5" ry="3.3" fill="#8a5a2d" />)}
    </g>
  ),
  arroser: () => (
    <g>
      <path d="M30 42C30 16 66 14 68 42" fill="none" stroke="#4a3722" strokeWidth="11" strokeLinecap="round" /><path d="M30 42C30 16 66 14 68 42" fill="none" stroke="#6fb5dc" strokeWidth="5" strokeLinecap="round" />
      <path d="M66 70L88 34L95 38L72 84Z" fill="#4e9fce" {...T} /><path d="M80 29L99 40L95 46L76 35Z" fill="#8fd0ef" {...T} />
      <path d="M22 42H72L76 90H18Z" fill="#5cb0dc" {...T} /><path d="M22 42H72L73 53H21Z" fill="#8fd0ef" {...T} />
      <path d="M29 60L27 82" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
      <path d="M20 54C2 54 2 82 18 82" fill="none" stroke="#4a3722" strokeWidth="9" strokeLinecap="round" /><path d="M20 54C2 54 2 82 18 82" fill="none" stroke="#6fb5dc" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  ),
  recolter: () => (
    <g>
      <path d="M18 46C18 2 82 2 82 46" fill="none" stroke="#4a3722" strokeWidth="11" strokeLinecap="round" /><path d="M18 46C18 2 82 2 82 46" fill="none" stroke="#d99b4e" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 48H88L78 92H22Z" fill="#dba45e" {...T} />
      <path d="M17 62H83M20 77H80M32 50L36 90M50 50V90M68 50L64 90" fill="none" stroke="#a66c2c" strokeWidth="4" strokeLinecap="round" /><path d="M8 42H92V54H8Z" fill="#edbf7a" {...T} />
    </g>
  ),
};

export function Outil({ code, className }: { readonly code: CodeOutil; readonly className?: string }): ReactElement {
  const image = IMAGES_OUTILS[code];
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-dessin-outil={code}>
      {image === undefined ? OUTILS[code]() : <image href={urlAsset(image)} width="100" height="100" />}
    </svg>
  );
}
export function Goutte(): ReactElement {
  return <><path d="M50 8C64 32 78 46 78 64A28 28 0 0 1 22 64C22 46 36 32 50 8Z" fill="#48b2ec" {...T} strokeWidth="5" />
    <path d="M35 62C35 72 40 78 47 81" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.85" /></>;
}
