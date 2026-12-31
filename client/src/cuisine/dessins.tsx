/** Les dessins de la cuisine : le chaudron, les plats, les potions, le livre et l'étagère. */
import { useId, type CSSProperties, type ReactElement } from 'react';
import type { Recette } from '@pierre/partage/cuisine';
import type { CodeEspece } from '@pierre/partage/jardin';
import { urlAsset } from '../api/client.js';
import { imageRecolte } from '../jardin/images.js';
import { mineDe } from './textes.js';

const TRAIT = '#4a3322';

export function Ingredient({ espece, className }: { readonly espece: CodeEspece; readonly className?: string }): ReactElement {
  return <img className={className} src={urlAsset(imageRecolte(espece))} alt="" draggable={false} data-ingredient={espece} />;
}

/* ── Le chaudron : l'ouverture est une ellipse de centre (300, 172), le bouillon dedans. ── */
export const CADRE_CHAUDRON = { largeur: 600, hauteur: 470 } as const;
/** Où tourne le bout de la cuillère. */
export const TOUR_CUILLERE = { x: 300, y: 172, rx: 88, ry: 14 } as const;

const BULLES = [[206, 170, 9], [392, 166, 11], [262, 184, 7], [340, 182, 8], [300, 158, 6], [430, 174, 6]] as const;
/** Le feu peint du campement, derrière le chaudron puis devant : x, pied, taille. */
const FEUX = { derriere: [[150, 478, 1.02], [452, 478, 0.94]], devant: [[232, 492, 0.62], [300, 496, 0.74], [370, 492, 0.6]] } as const;

function Feu({ places }: { readonly places: readonly (readonly [number, number, number])[] }): ReactElement {
  return <>{places.map(([x, y, t], rang) => (
    <svg key={x} x={x - 128 * t} y={y - 244 * t} width={256 * t} height={256 * t} viewBox="0 0 256 256">
      <image className="chaudron-feu" href={urlAsset('assets/campement/animations/feu.png')} width="1024" height="512" style={{ '--decale': `${String(-rang * 310)}ms` } as CSSProperties} />
    </svg>))}</>;
}

/** Le chaudron peint. Son liquide est blanc sur l'image : la couleur s'y pose en gardant l'ombre du bord. */
export function DessinChaudron({ couleur, vif }: { readonly couleur: string; readonly vif: boolean }): ReactElement {
  const id = useId();
  return (
    <svg className="chaudron-dessin" viewBox={`0 0 ${String(CADRE_CHAUDRON.largeur)} ${String(CADRE_CHAUDRON.hauteur)}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}l`} cx=".5" cy=".5" r=".5"><stop offset=".45" stopColor="#ffb14a" stopOpacity=".7" /><stop offset="1" stopColor="#ff8a2a" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><ellipse cx="300" cy="172" rx="150" ry="30" /></clipPath>
      </defs>
      <ellipse cx="300" cy="440" rx="270" ry="62" fill={`url(#${id}l)`} />
      <Feu places={FEUX.derriere} />
      <image href={urlAsset('assets/cuisine/chaudron.webp')} x="77.9" y="102.9" width="444.200" height="381" />
      <Feu places={FEUX.devant} />
      <ellipse className="chaudron-bouillon" cx="300" cy="172" rx="153.500" ry="31.500" style={{ fill: couleur }} />
      <g clipPath={`url(#${id}c)`}>
        <path className="chaudron-remous" d="M192 170C220 160 262 158 292 165S364 175 404 165M236 184C268 178 304 182 330 186" fill="none" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" opacity=".5" />
      </g>
      {BULLES.slice(0, vif ? 6 : 3).map(([x, y, r], rang) => (
        <g key={x} transform={`translate(${String(x)} ${String(y)})`}><g className="chaudron-bulle" style={{ '--decale': `${String(-rang * 470)}ms` } as CSSProperties}>
          <circle r={r} style={{ fill: couleur }} stroke="#fff" strokeWidth="2" strokeOpacity=".85" /><circle cx={-r / 3} cy={-r / 3} r={r / 4} fill="#fff" /></g></g>))}
    </svg>
  );
}

/** La cuillère peinte, debout ; elle trempe en (0, 0), et son creux disparaît dans la soupe. */
export function DessinCuillere(): ReactElement {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={`${id}d`} x1="0" x2="0" y1="0" y2="1"><stop offset=".84" stopColor="#fff" /><stop offset=".9" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={id}><rect x="-40" y="-200" width="80" height="250" fill={`url(#${id}d)`} /></mask>
      </defs>
      <ellipse cy="14" rx="30" ry="7" fill="#fff" opacity=".4" />
      <image href={urlAsset('assets/cuisine/cuillere.webp')} x="-31" y="-172" width="62" height="246" mask={`url(#${id})`} transform="rotate(5)" />
    </g>
  );
}

/* ── Les plats et les potions ── */
/** Le plat peint de chaque recette sans pouvoir, et le bol fini. */
export const imageDuPlat = (code: string): string => `assets/cuisine/plats/${code}.webp`;

/** Une seule fiole peinte, au liquide blanc : chaque potion y met sa couleur. */
const Fiole = ({ couleur, farce }: { readonly couleur: string; readonly farce: boolean }): ReactElement => <>
  <image href={urlAsset('assets/cuisine/fiole.webp')} x="36" y="3" width="88" height="124.500" />
  <path className="fiole-liquide" d="M42 66Q80 60 118 66C121.500 74 121.500 89 118 95C114 104 106 114 98 117.500C88 118.800 72 118.800 62.500 117.500C54 114 46 104 42 95C38.500 89 38.500 74 42 66Z" fill={couleur} />
  <g className="plat-petille" fill="#fff" fillOpacity=".85"><circle cx="58" cy="100" r="4" /><circle cx="84" cy="108" r="5" /><circle cx="103" cy="97" r="3.500" /></g>
  {farce ? <path d="M80 97C70 89 78 79 86 83C94 87 88 97 80 95" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    : <path transform="translate(0 22)" d="M80 56L83.500 64L92 65L85.500 70.500L87.500 79L80 74.500L72.500 79L74.500 70.500L68 65L76.500 64Z" fill="#ffd84a" stroke={TRAIT} strokeWidth="2" strokeLinejoin="round" />}
</>;

/** Un plat ou une potion, dans un cadre de 160 × 130. */
export function DessinRecette({ recette, className }: { readonly recette: Recette; readonly className?: string }): ReactElement {
  return (
    <svg className={`plat ${className ?? ''}`.trim()} viewBox="0 0 160 130" aria-hidden="true" focusable="false" data-dessin-recette={recette.code}>
      {recette.effet === null ? <image href={urlAsset(imageDuPlat(recette.code))} x="4" width="152" height="130" preserveAspectRatio="xMidYMax meet" />
        : <Fiole couleur={mineDe(recette).couleur} farce={recette.sorte === 'farce'} />}
    </svg>
  );
}

const Objet = ({ nom }: { readonly nom: string }): ReactElement => <img src={urlAsset(`assets/mathematiques/chemins/${nom}.webp`)} alt="" draggable={false} />;
export const DessinLivre = (): ReactElement => <Objet nom="livre-recettes" />;
export const DessinEtagere = (): ReactElement => <Objet nom="etagere" />;
