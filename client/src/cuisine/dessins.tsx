/** Les dessins de la cuisine : le chaudron, les plats, les potions, le livre et l'étagère. */
import { useId, type CSSProperties, type ReactElement } from 'react';
import type { Recette } from '@pierre/partage/cuisine';
import type { CodeEspece } from '@pierre/partage/jardin';
import { urlAsset } from '../api/client.js';
import { imageRecolte } from '../jardin/images.js';
import { mineDe, type FormePlat } from './textes.js';

const TRAIT = '#4a3322';

export function Ingredient({ espece, className }: { readonly espece: CodeEspece; readonly className?: string }): ReactElement {
  return <img className={className} src={urlAsset(imageRecolte(espece))} alt="" draggable={false} data-ingredient={espece} />;
}

/* ── Le chaudron : l'ouverture est une ellipse de centre (300, 158), le bouillon dedans. ── */
export const CADRE_CHAUDRON = { largeur: 600, hauteur: 470 } as const;
/** Où tourne le bout de la cuillère. */
export const TOUR_CUILLERE = { x: 300, y: 172, rx: 98, ry: 24 } as const;

const BULLES = [[196, 168, 12], [398, 162, 15], [262, 190, 9], [344, 188, 11], [300, 150, 8], [440, 180, 8]] as const;
const BRAISES = [[176, 0.8], [226, 1.05], [282, 1.25], [336, 1.15], [388, 1], [430, 0.75]] as const;

export function DessinChaudron({ couleur, vif }: { readonly couleur: string; readonly vif: boolean }): ReactElement {
  const id = useId();
  return (
    <svg className="chaudron-dessin" viewBox={`0 0 ${String(CADRE_CHAUDRON.largeur)} ${String(CADRE_CHAUDRON.hauteur)}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}f`} x1="0" x2="1"><stop offset="0" stopColor="#6a7083" /><stop offset=".3" stopColor="#4d5265" /><stop offset=".75" stopColor="#363a4a" /><stop offset="1" stopColor="#272a37" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="1"><stop offset="0" stopColor="#8a90a5" /><stop offset=".5" stopColor="#5d6377" /><stop offset="1" stopColor="#3a3f50" /></linearGradient>
        <radialGradient id={`${id}l`} cx=".5" cy=".5" r=".5"><stop offset=".55" stopColor="#ffb14a" stopOpacity=".75" /><stop offset="1" stopColor="#ff8a2a" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><ellipse cx="300" cy="172" rx="196" ry="50" /></clipPath>
      </defs>
      <ellipse cx="300" cy="420" rx="250" ry="46" fill={`url(#${id}l)`} />
      <ellipse cx="300" cy="446" rx="206" ry="16" fill="#2b1a10" opacity=".35" />
      <g stroke={TRAIT} strokeWidth="4" strokeLinejoin="round">
        <path d="M160 430L428 462L434 432L166 400Z" fill="#8f5f36" /><path d="M440 430L172 462L166 432L434 400Z" fill="#a8733f" />
        <ellipse cx="163" cy="415" rx="11" ry="15" fill="#e0b57e" /><ellipse cx="437" cy="415" rx="11" ry="15" fill="#e0b57e" />
      </g>
      {BRAISES.map(([x, t], rang) => (
        <g key={x} transform={`translate(${String(x)} 432) scale(${String(t)})`}><g className="chaudron-flamme" style={{ '--decale': `${String(-rang * 190)}ms` } as CSSProperties}>
          <path d="M0 0C-22-3-25-26-12-42C-9-33-5-32-2-28C-8-48 2-62 12-72C12-55 28-46 25-24C22-8 11 0 0 0Z" fill="#f4651c" />
          <path d="M1-2C-13-4-14-20-6-30C-3-24 1-23 3-20C2-34 7-42 12-49C12-38 21-32 18-18C16-8 9-1 1-2Z" fill="#ffa52f" /><path d="M3-3C-6-5-5-14 1-21C3-16 7-16 8-23C14-16 13-4 3-3Z" fill="#ffe57f" /></g></g>))}
      <g stroke={TRAIT} strokeWidth="5" strokeLinejoin="round">
        <path d="M150 336L120 408Q132 418 146 410L186 352Z" fill="#363a4a" /><path d="M450 336L480 408Q468 418 454 410L414 352Z" fill="#272a37" />
        <path d="M82 210Q34 214 40 262Q46 296 84 288" fill="none" stroke={TRAIT} strokeWidth="22" /><path d="M82 210Q34 214 40 262Q46 296 84 288" fill="none" stroke="#767c91" strokeWidth="12" />
        <path d="M518 210Q566 214 560 262Q554 296 516 288" fill="none" stroke={TRAIT} strokeWidth="22" /><path d="M518 210Q566 214 560 262Q554 296 516 288" fill="none" stroke="#454a5c" strokeWidth="12" />
        <path d="M92 170C38 296 128 382 300 382S562 296 508 170Z" fill={`url(#${id}f)`} />
        <path d="M118 236C108 290 138 330 184 350" fill="none" stroke="#9aa1b6" strokeWidth="11" strokeLinecap="round" opacity=".75" /><path d="M204 358C212 361 220 363 228 364" fill="none" stroke="#9aa1b6" strokeWidth="9" strokeLinecap="round" opacity=".6" />
        <ellipse cx="300" cy="164" rx="222" ry="66" fill={`url(#${id}b)`} />
        <ellipse cx="300" cy="170" rx="198" ry="52" fill="#20232e" />
      </g>
      <g clipPath={`url(#${id}c)`}>
        <ellipse className="chaudron-bouillon" cx="300" cy="180" rx="198" ry="48" style={{ fill: couleur }} />
        <ellipse cx="300" cy="196" rx="170" ry="30" fill="#fff" opacity=".16" />
        <path className="chaudron-remous" d="M160 178C196 158 250 156 288 168S384 184 436 168M214 200C256 190 304 196 338 202" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".42" />
      </g>
      {BULLES.slice(0, vif ? 6 : 3).map(([x, y, r], rang) => (
        <g key={x} transform={`translate(${String(x)} ${String(y)})`}><g className="chaudron-bulle" style={{ '--decale': `${String(-rang * 470)}ms` } as CSSProperties}>
          <circle r={r} style={{ fill: couleur }} stroke="#fff" strokeWidth="2.5" strokeOpacity=".85" /><circle cx={-r / 3} cy={-r / 3} r={r / 4} fill="#fff" /></g></g>))}
    </svg>
  );
}

/** La cuillère, dessinée debout ; son bout trempe en (0, 0). */
export const DessinCuillere = (): ReactElement => (
  <g strokeLinecap="round">
    <ellipse cy="2" rx="30" ry="9" fill="#fff" opacity=".35" />
    <path d="M0 0L22-196" stroke={TRAIT} strokeWidth="25" /><path d="M0 0L22-196" stroke="#c08a50" strokeWidth="16" /><path d="M-3-8L18-190" stroke="#e6bb85" strokeWidth="5" />
    <circle cx="22" cy="-198" r="13" fill="#c08a50" stroke={TRAIT} strokeWidth="5" />
  </g>
);

/* ── Les plats ── */
interface Morceau { readonly espece: CodeEspece; readonly x: number; readonly y: number; readonly t: number; readonly a?: number }
const Pose = ({ espece, x, y, t, a = 0 }: Morceau): ReactElement => (
  <image href={urlAsset(imageRecolte(espece))} x={-t / 2} y={-t / 2} width={t} height={t} transform={`translate(${String(x)} ${String(y)}) rotate(${String(a)})`} />
);
const VAPEUR = <g className="plat-vapeur" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85"><path d="M58 30C52 22 64 16 58 7" /><path d="M80 26C74 18 86 11 80 2" /><path d="M102 30C96 22 108 16 102 7" /></g>;

/** Ce qui rend un plat drôle, posé dessus. */
const DROLERIES: Readonly<Record<string, ReactElement>> = {
  'salade-salade': <g stroke={TRAIT} strokeWidth="2.6"><circle cx="64" cy="42" r="11" fill="#a8cf5a" /><circle cx="96" cy="42" r="11" fill="#a8cf5a" /><circle cx="64" cy="41" r="6.5" fill="#fff" /><circle cx="96" cy="41" r="6.5" fill="#fff" /><circle cx="66" cy="42" r="2.6" fill="#1b2440" stroke="none" /><circle cx="94" cy="42" r="2.6" fill="#1b2440" stroke="none" /><path d="M66 61Q80 69 94 61" fill="none" strokeLinecap="round" /></g>,
  'radis-tomate': <g className="plat-vapeur" strokeLinejoin="round">{([[52, 36, .5], [80, 28, .62], [108, 36, .5]] as const).map(([x, y, t]) => (
    <g key={x} transform={`translate(${String(x)} ${String(y)}) scale(${String(t)})`}><path d="M0 0C-17-2-18-20-9-30C-7-24-4-22-2-20C-7-36 0-46 9-54C8-42 21-36 18-20C16-7 9 0 0 0Z" fill="#ff7a24" stroke="#b8330c" strokeWidth="4" /><path d="M2-3C-6-4-6-13 0-20C2-15 5-14 6-20C12-14 11-4 2-3Z" fill="#ffe375" /></g>))}</g>,
  'radis-citrouille': <g stroke={TRAIT} strokeWidth="2.8" strokeLinejoin="round"><path d="M98 20L120 28L113 60Q117 78 135 82Q142 92 131 97Q104 100 98 80Q94 66 98 20Z" fill="#fff5e2" /><path d="M97.500 30L118 38L116.500 46L97 38ZM96 50L114.500 56L113.500 64L96.500 59Z" fill="#e2554c" /><path d="M120 81Q130 80 135 84Q141 92 131 97Q121 97 120 81Z" fill="#e2554c" /></g>,
  'salade-citrouille': <g stroke={TRAIT} strokeWidth="2.4" strokeLinejoin="round"><path d="M58 60C48 40 62 26 82 26C82 44 74 58 58 60Z" fill="#8dbb4c" /><path d="M58 60C64 48 70 38 80 28" fill="none" /><path d="M96 58Q100 48 108 50Q114 54 108 60" fill="#6d5832" /></g>,
  'tomate-citrouille': <g className="plat-vapeur" fill="#dff5ff" fillOpacity=".75" stroke="#4aa3cf" strokeWidth="2.6"><circle cx="58" cy="26" r="13" /><circle cx="88" cy="14" r="10" /><circle cx="108" cy="34" r="8" /><g fill="#fff" fillOpacity="1" stroke="none"><circle cx="54" cy="21" r="3" /><circle cx="85" cy="11" r="2.600" /><circle cx="106" cy="31" r="2" /></g></g>,
};

function Plat({ recette: r, forme, couleur }: { readonly recette: Recette; readonly forme: FormePlat; readonly couleur: string }): ReactElement {
  const id = useId();
  const [a, b] = [r.premier ?? r.second, r.second];
  if (forme === 'assiette') {
    return <><g stroke={TRAIT} strokeWidth="3.2"><ellipse cx="80" cy="102" rx="70" ry="24" fill="#cfe0ea" /><ellipse cx="80" cy="97" rx="70" ry="24" fill="#fbfdff" /><ellipse cx="80" cy="96" rx="50" ry="15" fill={couleur} strokeWidth="1.6" strokeOpacity=".5" /></g>
      <Pose espece={a} x={52} y={72} t={50} a={-24} /><Pose espece={b} x={108} y={72} t={50} a={22} /><Pose espece={a} x={80} y={58} t={56} /><Pose espece={b} x={66} y={86} t={40} a={-50} /><Pose espece={a} x={96} y={87} t={38} a={48} /></>;
  }
  if (forme === 'gateau') {
    return <><g stroke={TRAIT} strokeWidth="3.2" strokeLinejoin="round"><ellipse cx="80" cy="108" rx="68" ry="20" fill="#fbfdff" />
      <path d="M28 66V98C28 110 132 110 132 98V66Z" fill={couleur} /><path d="M28 80C28 92 132 92 132 80V88C132 100 28 100 28 88Z" fill="#fff3dc" strokeWidth="1.800" />
      <ellipse cx="80" cy="64" rx="52" ry="16" fill="#fff8ea" /><path d="M28 66C30 80 40 78 44 72C48 86 60 84 64 76C70 90 84 90 90 77C96 88 108 86 112 74C118 82 130 80 132 66" fill="#fff8ea" /></g><Pose espece={a} x={80} y={40} t={54} /></>;
  }
  const puree = forme === 'puree', drole = DROLERIES[r.code];
  return <>
    <defs><clipPath id={id}><path d="M0 -40H160V64C150 82 116 86 80 86S10 82 0 64Z" /></clipPath></defs>
    <g stroke={TRAIT} strokeWidth="3.2" strokeLinejoin="round"><path d="M12 62C14 100 40 122 80 122S146 100 148 62Z" fill="#c98d52" /><path d="M58 118H102L98 126H62Z" fill="#a86f3b" /><ellipse cx="80" cy="62" rx="68" ry="23" fill="#e6b57c" /></g>
    <ellipse cx="80" cy="65" rx="58" ry="17" fill={couleur} />
    {puree ? <g stroke={TRAIT} strokeWidth="2.600" strokeLinejoin="round"><path d="M28 66C28 48 46 48 50 40C56 26 100 24 108 40C114 48 132 48 132 66C124 84 36 84 28 66Z" fill={couleur} /><path d="M52 50C70 60 96 58 108 48M44 66C66 76 100 74 118 64" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" /></g> : null}
    <g clipPath={`url(#${id})`}>{puree ? (drole === undefined ? <Pose espece={b} x={80} y={30} t={44} a={14} /> : null)
      : <><Pose espece={a} x={48} y={58} t={44} a={-14} /><Pose espece={b} x={112} y={58} t={44} a={16} /></>}</g>
    {puree ? null : <path d="M24 70C34 84 126 84 136 70C128 82 108 84 80 84S32 82 24 70Z" fill={couleur} />}
    <path d="M26 86C32 98 44 106 56 109" fill="none" stroke="#f3cf9f" strokeWidth="5" strokeLinecap="round" />
    {drole ?? (puree ? null : VAPEUR)}
  </>;
}

const Fiole = ({ couleur, farce }: { readonly couleur: string; readonly farce: boolean }): ReactElement => <>
  <g stroke={TRAIT} strokeWidth="3.4" strokeLinejoin="round">
    <path d="M66 26V46C38 54 24 72 24 90C24 114 46 126 80 126S136 114 136 90C136 72 122 54 94 46V26Z" fill="#eefaff" fillOpacity=".92" />
    <path d="M62 8Q80 2 98 8L95 28H65Z" fill="#c58a50" /></g>
  <path d="M29 84C44 74 58 92 78 85S114 76 131 84C137 110 116 121 80 121S23 110 29 84Z" fill={couleur} />
  <path d="M29 84C44 74 58 92 78 85S114 76 131 84" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3.500" strokeLinecap="round" />
  <path d="M63 38C72 43 88 43 97 38" fill="none" stroke="#e8b83a" strokeWidth="5" strokeLinecap="round" />
  <g className="plat-petille" fill="#fff" fillOpacity=".85"><circle cx="56" cy="104" r="5" /><circle cx="84" cy="98" r="7" /><circle cx="106" cy="107" r="4.500" /></g>
  {farce ? <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M80 76C70 68 78 58 86 62C94 66 88 76 80 74" stroke={couleur} strokeWidth="4" /></g>
    : <path d="M80 56L83.500 64L92 65L85.500 70.500L87.500 79L80 74.500L72.500 79L74.500 70.500L68 65L76.500 64Z" fill="#ffd84a" stroke={TRAIT} strokeWidth="2" strokeLinejoin="round" />}
  <path d="M38 82C42 70 50 63 58 59" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
</>;

/** Un plat ou une potion, dans un cadre de 160 × 130. */
export function DessinRecette({ recette, className }: { readonly recette: Recette; readonly className?: string }): ReactElement {
  const { couleur, forme } = mineDe(recette);
  return (
    <svg className={`plat ${className ?? ''}`.trim()} viewBox="0 0 160 130" aria-hidden="true" focusable="false" data-dessin-recette={recette.code}>
      {recette.effet === null ? <Plat recette={recette} forme={forme ?? 'soupe'} couleur={couleur} /> : <Fiole couleur={couleur} farce={recette.sorte === 'farce'} />}
    </svg>
  );
}

export const DessinLivre = (): ReactElement => (
  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g stroke={TRAIT} strokeWidth="4" strokeLinejoin="round">
    <path d="M14 18Q34 8 50 20Q66 8 86 18V82Q66 72 50 84Q34 72 14 82Z" fill="#c4543c" /><path d="M20 20Q36 13 50 24V78Q36 68 20 75Z" fill="#fff6e3" /><path d="M80 20Q64 13 50 24V78Q64 68 80 75Z" fill="#fffdf6" /></g>
    <path d="M27 34Q36 31 43 35M27 46Q36 43 43 47M27 58Q36 55 43 59" fill="none" stroke="#c9a877" strokeWidth="3.500" strokeLinecap="round" /><path d="M57 46H75Q75 60 66 60T57 46Z" fill="#f0903a" stroke={TRAIT} strokeWidth="2.500" /><path d="M62 41Q59 37 63 33M70 41Q67 37 71 33" fill="none" stroke="#c9a877" strokeWidth="3" strokeLinecap="round" /></svg>
);
export const DessinEtagere = (): ReactElement => (
  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g stroke={TRAIT} strokeWidth="4" strokeLinejoin="round">
    <path d="M12 12H88V88H12Z" fill="#8a5a34" /><path d="M18 18H82V46H18ZM18 56H82V82H18Z" fill="#5b3820" /><path d="M8 46H92V56H8ZM8 82H92V92H8Z" fill="#c98d52" />
    <path d="M26 46V38Q26 32 31 31V25H39V31Q44 32 44 38V46Z" fill="#8adcff" strokeWidth="3" /><path d="M54 36H76Q75 46 65 46T54 36Z" fill="#f0903a" strokeWidth="3" /><path d="M26 71H50Q48 82 38 82T26 71Z" fill="#7ea83a" strokeWidth="3" />
    <path d="M59 82V75Q59 69 64 68V62H71V68Q76 69 76 75V82Z" fill="#f58cba" strokeWidth="3" /></g></svg>
);
