/**
 * Les huit espèces du jardin, dessinées. L'origine (0,0) d'une plante est le sol ; elle monte vers
 * les y négatifs, jusqu'à -180, et tient entre -100 et 100.
 */
import type { ReactElement, ReactNode } from 'react';
import type { CodeEspece, StadePlante } from '@pierre/partage/jardin';
import { urlAsset } from '../api/client.js';
import { IMAGES_ESPECES } from './images.js';

const BRUN = '#4a3722';
const VERT = '#5fa83a', VERT_CLAIR = '#8fcb4f', VERT_FONCE = '#3f8434';
const TERRE = '#7a4d2b';
const TRAIT = { stroke: BRUN, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const serie = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const ici = (x: number, y: number, angle = 0, taille = 1): string =>
  `translate(${String(x)} ${String(y)}) rotate(${String(angle)}) scale(${String(taille)})`;
const point = (angle: number, rayon: number): readonly [number, number] =>
  [Math.sin(angle * Math.PI / 180) * rayon, -Math.cos(angle * Math.PI / 180) * rayon];

// ── Les pièces ──
function Feuille({ x = 0, y = 0, l, w, a = 0, c = VERT, e = 3 }: { readonly e?: number; readonly x?: number; readonly y?: number; readonly l: number; readonly w: number; readonly a?: number; readonly c?: string }): ReactElement {
  const moitie = `C${String(w)} ${String(-l * 0.25)} ${String(w * 0.85)} ${String(-l * 0.8)} 0 ${String(-l)}`;
  return (
    <g transform={ici(x, y, a)}>
      <path d={`M0 0${moitie}C${String(-w * 0.85)} ${String(-l * 0.8)} ${String(-w)} ${String(-l * 0.25)} 0 0Z`} fill={c} {...TRAIT} strokeWidth={e} />
      <path d={`M0 0${moitie}Z`} fill="#17380f" opacity="0.16" />
      {e < 3 ? null : <path d={`M0 ${String(-l * 0.1)}V${String(-l * 0.78)}`} fill="none" stroke="#fdfbd0" strokeWidth="2" strokeLinecap="round" opacity="0.6" />}
    </g>
  );
}
function Tige({ d, e = 5, c = VERT_FONCE }: { readonly d: string; readonly e?: number; readonly c?: string }): ReactElement {
  return <g fill="none" strokeLinecap="round"><path d={d} stroke={BRUN} strokeWidth={e + 4} /><path d={d} stroke={c} strokeWidth={e} /></g>;
}
/** Un contour en vagues : feuille de salade, cœur de fleur. */
function vagues(n: number, r: number, creux: number): string {
  const pas = 360 / n;
  return serie(n, (i) => {
    const [x, y] = point(i * pas, r), [u, v] = point((i + 0.5) * pas, r * (1 + creux)), [s, t] = point((i + 1) * pas, r);
    return `${i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ''}Q${(u * 1.12).toFixed(1)} ${(v * 1.12).toFixed(1)} ${s.toFixed(1)} ${t.toFixed(1)}`;
  }).join('') + 'Z';
}
/** Le petit tas de terre au pied, qui cache le bas de la plante. */
function Motte({ x = 0, l = 26 }: { readonly x?: number; readonly l?: number }): ReactElement {
  return <path d={`M${String(x - l)} 9Q${String(x - l * 0.7)} -5 ${String(x)} -5T${String(x + l)} 9Z`} fill={TERRE} stroke="#5a3719" strokeWidth="2.5" strokeLinejoin="round" />;
}
/** Une feuille de carotte, fine comme une plume. */
function Fane({ x = 0, y = 0, h, a }: { readonly x?: number; readonly y?: number; readonly h: number; readonly a: number }): ReactElement {
  return (
    <g transform={ici(x, y, a)}>
      <Tige d={`M0 0V${String(-h)}`} e={2.5} c={VERT} />
      {serie(4, (i) => { const t = h * (0.36 + i * 0.17), l = h * (0.3 - i * 0.045); return <g key={i}>
        <Feuille y={-t} l={l} w={l * 0.36} a={-52} c={VERT_CLAIR} e={1.6} /><Feuille y={-t} l={l} w={l * 0.36} a={52} c={VERT} e={1.6} /></g>; })}
      <Feuille y={-h * 0.92} l={h * 0.26} w={h * 0.09} c={VERT_CLAIR} e={1.6} />
    </g>
  );
}
function Petales({ n, l, w, c, r = 0, decale = 0 }: { readonly n: number; readonly l: number; readonly w: number; readonly c: string; readonly r?: number; readonly decale?: number }): ReactElement {
  return <>{serie(n, (i) => { const a = i * 360 / n + decale, [x, y] = point(a, r); return <g key={i} transform={ici(x, y, a)}>
    <path d={`M0 0C${String(w)} ${String(-l * 0.3)} ${String(w)} ${String(-l * 0.9)} 0 ${String(-l)}C${String(-w)} ${String(-l * 0.9)} ${String(-w)} ${String(-l * 0.3)} 0 0Z`} fill={c} {...TRAIT} strokeWidth="2.5" /></g>; })}</>;
}
function FleurMarguerite({ t = 1 }: { readonly t?: number }): ReactElement {
  return <g transform={ici(0, 0, 0, t)}><Petales n={12} l={24} w={6.5} c="#fffdf6" r={6} /><circle r="10.5" fill="#ffc52e" {...TRAIT} strokeWidth="2.5" /><circle cx="-3" cy="-3" r="3" fill="#ffe58a" /></g>;
}
function FleurTulipe({ c, ombre }: { readonly c: string; readonly ombre: string }): ReactElement {
  return <g>
    <path d="M-20 -14C-27 -34 -22 -50 -17 -58L-7 -45L0 -62L7 -45L17 -58C22 -50 27 -34 20 -14C14 2 -14 2 -20 -14Z" fill={c} {...TRAIT} />
    <path d="M0 -62C-14 -44 -14 -16 0 -3C14 -16 14 -44 0 -62Z" fill={ombre} {...TRAIT} strokeWidth="2.5" />
    <path d="M-16 -44C-19 -34 -18 -24 -14 -16" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
  </g>;
}
function FleurTournesol(): ReactElement {
  return <g><Petales n={14} l={34} w={9} c="#f4a51c" r={18} decale={13} /><Petales n={14} l={30} w={9} c="#ffcf33" r={18} />
    <circle r="23" fill="#6d4320" {...TRAIT} /><circle r="14" fill="#8a5a2d" />
    {serie(8, (i) => { const [x, y] = point(i * 45, 17); return <circle key={i} cx={x} cy={y} r="2.2" fill="#3f2612" />; })}
    {serie(5, (i) => { const [x, y] = point(i * 72, 7.5); return <circle key={i} cx={x} cy={y} r="2" fill="#4d2f17" />; })}</g>;
}
function Tomate({ x, y, r, c = '#e5402d' }: { readonly x: number; readonly y: number; readonly r: number; readonly c?: string }): ReactElement {
  return <g transform={ici(x, y, 0, r / 18)}><path d="M0 -16C13 -21 21 -10 20 2C19 14 10 18 0 18S-19 14 -20 2C-21 -10 -13 -21 0 -16Z" fill={c} {...TRAIT} />
    <path d="M-13 -5C-13 -10 -10 -12 -7 -12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    <path d="M0 -15L-11 -18L-6 -11L-9 -5L0 -10L9 -5L6 -11L11 -18Z" fill={VERT_FONCE} stroke={BRUN} strokeWidth="2" strokeLinejoin="round" /><path d="M0 -15V-24" {...TRAIT} stroke={VERT_FONCE} strokeWidth="4" /></g>;
}
function Citrouille({ t = 1, c = '#f08a24', cote = '#d8701a' }: { readonly t?: number; readonly c?: string; readonly cote?: string }): ReactElement {
  return <g transform={ici(0, 0, 0, t)}>
    <ellipse cx="-40" cy="-36" rx="27" ry="33" fill={cote} {...TRAIT} /><ellipse cx="40" cy="-36" rx="27" ry="33" fill={cote} {...TRAIT} />
    <ellipse cx="-20" cy="-37" rx="27" ry="37" fill={c} {...TRAIT} /><ellipse cx="20" cy="-37" rx="27" ry="37" fill={c} {...TRAIT} />
    <ellipse cy="-38" rx="20" ry="39" fill={c} {...TRAIT} />
    <path d="M-36 -52C-41 -45 -42 -36 -40 -27M-8 -62C-11 -52 -11 -40 -10 -30" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.42" />
    <path d="M-7 -74C-6 -84 -4 -92 -14 -98L-3 -102C8 -95 8 -84 8 -74Z" fill={VERT_FONCE} {...TRAIT} /></g>;
}
/** Une feuille large, en cœur : citrouille et tournesol. */
function Large({ x, y, a, t, c = VERT }: { readonly x: number; readonly y: number; readonly a: number; readonly t: number; readonly c?: string }): ReactElement {
  return <g transform={ici(x, y, a, t)}><path d="M0 0C10 7 27 3 29 -12C31 -22 24 -27 25 -36C16 -37 12 -46 0 -54C-12 -46 -16 -37 -25 -36C-24 -27 -31 -22 -29 -12C-27 3 -10 7 0 0Z" fill={c} {...TRAIT} strokeWidth={3 / Math.max(t, 0.7)} />
    <path d="M0 -3V-42M0 -14L16 -24M0 -14L-16 -24" fill="none" stroke="#fdfbd0" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" /></g>;
}
/** Une branche de tomate : cinq petites feuilles. */
function Branche({ x, y, a, t = 1 }: { readonly x: number; readonly y: number; readonly a: number; readonly t?: number }): ReactElement {
  return <g transform={ici(x, y, a, t)}><Tige d="M0 0V-36" e={3} /><Feuille y={-14} l={22} w={8} a={-62} c={VERT_CLAIR} /><Feuille y={-14} l={22} w={8} a={62} />
    <Feuille y={-28} l={20} w={8} a={-48} /><Feuille y={-28} l={20} w={8} a={48} c={VERT_CLAIR} /><Feuille y={-34} l={24} w={9} /></g>;
}
function Salade({ t }: { readonly t: number }): ReactElement {
  return <g transform={ici(0, -30, 0, t)}>
    {[-74, 74, -42, 42].map((a) => { const [x, y] = point(a, 34); return <g key={a} transform={`translate(${x.toFixed(1)} ${(y * 0.6 + 6).toFixed(1)}) rotate(${String(a * 0.7)})`}>
      <path d={vagues(9, 27, 0.16)} fill={VERT} {...TRAIT} /><path d="M0 20V-14M0 6L11 -6M0 6L-11 -6" fill="none" stroke="#f2fbd0" strokeWidth="3" strokeLinecap="round" opacity="0.75" /></g>; })}
    <g transform="translate(0 -14)"><path d={vagues(11, 34, 0.14)} fill={VERT_CLAIR} {...TRAIT} /><path d="M0 28V-16M0 12L16 -6M0 12L-16 -6" fill="none" stroke="#fbffe0" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" /></g>
    <g transform="translate(0 4)"><path d={vagues(9, 21, 0.18)} fill="#c5e87c" {...TRAIT} /><path d="M0 16V-9M0 5L9 -5M0 5L-9 -5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" /></g>
  </g>;
}
function Radis({ x, y }: { readonly x: number; readonly y: number }): ReactElement {
  return <g transform={ici(x, y)}><path d="M0 24C-3 18 -9 17 -15 12C-26 2 -20 -18 0 -18S26 2 15 12C9 17 3 18 0 24Z" fill="#e23f74" {...TRAIT} />
    <path d="M-12 -4C-11 -9 -8 -11 -4 -12" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity="0.75" /></g>;
}
const trois = (f: (x: number, i: number) => ReactNode): ReactElement => <>{[-60, 60, 0].map((x, i) => <g key={x} transform={ici(x, i === 2 ? 6 : 0)}>{f(x, i)}</g>)}</>;

// ── Les espèces, stades 1, 2 et 3 ──
const COULEURS_TULIPE = [['#ef5148', '#d93a39'], ['#ff86ad', '#f0648f'], ['#ffc933', '#f2ae1c']] as const;
type Dessins = readonly [() => ReactElement, () => ReactElement, () => ReactElement];
const DESSINS: Readonly<Record<CodeEspece, Dessins>> = {
  radis: [
    () => trois(() => <><Feuille l={27} w={12} a={-42} c={VERT_CLAIR} /><Feuille l={27} w={12} a={42} c={VERT} /><Motte l={18} /></>),
    () => trois(() => <><Feuille l={50} w={15} a={-34} /><Feuille l={50} w={15} a={34} c={VERT_FONCE} /><Feuille l={60} w={16} c={VERT_CLAIR} /><path d="M-13 0C-13 -11 13 -11 13 0Z" fill="#ec6a94" {...TRAIT} /><Motte l={24} /></>),
    () => trois(() => <><Feuille y={-26} l={56} w={17} a={-36} /><Feuille y={-26} l={56} w={17} a={36} c={VERT_FONCE} /><Feuille y={-28} l={66} w={18} c={VERT_CLAIR} /><Radis x={0} y={-14} /><Motte l={28} /></>),
  ],
  tulipe: [
    () => trois(() => <><Feuille l={34} w={8} a={-14} c={VERT_CLAIR} /><Feuille l={26} w={8} a={16} /><Motte l={18} /></>),
    () => trois((_, i) => <><Tige d={`M0 0V${String(-58 - i * 8)}`} /><Feuille x={-2} l={52} w={11} a={-26} c={VERT_CLAIR} /><Feuille x={2} l={44} w={11} a={28} />
      <path d="M0 0C-13 -8 -11 -26 0 -34C11 -26 13 -8 0 0Z" transform={ici(0, -56 - i * 8)} fill="#a9d65f" {...TRAIT} /><path d="M0 0C-5 -5 -4 -12 0 -16C4 -12 5 -5 0 0Z" transform={ici(0, -74 - i * 8)} fill={COULEURS_TULIPE[i]?.[0] ?? '#ef5148'} /><Motte l={22} /></>),
    () => trois((_, i) => <><Tige d={`M0 0V${String(-74 - i * 11)}`} /><Feuille x={-2} l={66} w={13} a={-28} c={VERT_CLAIR} /><Feuille x={2} l={56} w={13} a={30} />
      <g transform={ici(0, -70 - i * 11)}><FleurTulipe c={COULEURS_TULIPE[i]?.[0] ?? '#ef5148'} ombre={COULEURS_TULIPE[i]?.[1] ?? '#d93a39'} /></g><Motte l={24} /></>),
  ],
  carotte: [
    () => trois(() => <><Fane h={34} a={-16} /><Fane h={28} a={20} /><Motte l={18} /></>),
    () => trois(() => <><Fane h={58} a={-26} /><Fane h={58} a={26} /><Fane h={70} a={0} /><Motte l={22} /></>),
    () => trois(() => <><Fane y={-24} h={62} a={-32} /><Fane y={-24} h={62} a={32} /><Fane y={-24} h={78} a={0} />
      <path d="M-20 -16C-22 -36 22 -36 20 -16L16 4H-16Z" fill="#f58220" {...TRAIT} /><path d="M-15 -12H-3M4 -5H14" fill="none" stroke="#b85a10" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M-12 -23C-8 -28 -3 -29 1 -29" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" /><Motte l={28} /></>),
  ],
  marguerite: [
    () => trois(() => <><Feuille l={24} w={9} a={-58} /><Feuille l={24} w={9} a={58} /><Feuille l={28} w={9} a={-18} c={VERT_CLAIR} /><Feuille l={26} w={9} a={20} c={VERT_CLAIR} /><Motte l={17} /></>),
    () => trois((_, i) => <><Tige d={`M0 0C-3 -20 4 -36 0 ${String(-56 - i * 6)}`} e={4} /><Feuille l={34} w={9} a={-52} /><Feuille l={34} w={9} a={52} c={VERT_CLAIR} /><Feuille y={-22} l={24} w={7} a={48} />
      <g transform={ici(0, -58 - i * 6)}><path d="M-11 2C-13 -14 -5 -20 0 -20S13 -14 11 2Z" fill="#fffdf6" {...TRAIT} /><path d="M-12 -3C-10 8 10 8 12 -3L5 -7L0 -2L-5 -7Z" fill={VERT} {...TRAIT} strokeWidth="2.5" /></g><Motte l={20} /></>),
    () => <>
      {[[-70, -62, 1], [70, -66, 1], [-34, -96, 1.08], [36, -104, 1.08]].map(([x = 0, y = 0]) => <Tige key={x} d={`M${String(x * 0.4)} 0Q${String(x * 0.6)} ${String(y * 0.5)} ${String(x)} ${String(y)}`} e={4} />)}
      <Tige d="M0 4V-60" e={4} />
      {[-66, 66, -40, 40, -16, 18].map((a, i) => <Feuille key={a} x={a * 0.35} l={42 + (i % 3) * 5} w={11} a={a} c={i % 2 === 0 ? VERT : VERT_CLAIR} />)}
      {[[-70, -62, 1], [70, -66, 1], [-34, -98, 1.08], [36, -106, 1.08], [0, -60, 1.18]].map(([x = 0, y = 0, t = 1]) => <g key={x} transform={ici(x, y)}><FleurMarguerite t={t} /></g>)}
      <Motte l={44} /></>,
  ],
  salade: [
    () => trois(() => <><g transform={ici(-9, -13, -28, 0.42)}><path d={vagues(9, 27, 0.16)} fill={VERT} {...TRAIT} strokeWidth="6" /></g><g transform={ici(9, -13, 28, 0.42)}><path d={vagues(9, 27, 0.16)} fill={VERT} {...TRAIT} strokeWidth="6" /></g>
      <g transform={ici(0, -17, 0, 0.48)}><path d={vagues(9, 27, 0.16)} fill="#c5e87c" {...TRAIT} strokeWidth="6" /></g><Motte l={18} /></>),
    () => <>{[-52, 52].map((x) => <g key={x} transform={ici(x, 4)}><Salade t={0.62} /><Motte l={34} /></g>)}</>,
    () => <>{[-48, 48].map((x) => <g key={x} transform={ici(x, 4)}><Salade t={0.88} /><Motte l={38} /></g>)}</>,
  ],
  tournesol: [
    () => <><Tige d="M0 0V-26" /><Feuille y={-22} l={34} w={14} a={-62} c={VERT_CLAIR} /><Feuille y={-22} l={34} w={14} a={62} /><Feuille y={-24} l={18} w={7} c={VERT_CLAIR} /><Motte l={24} /></>,
    () => <><Tige d="M0 0C-4 -30 4 -56 0 -88" e={7} /><Large x={-2} y={-22} a={-68} t={0.74} /><Large x={2} y={-38} a={66} t={0.74} c={VERT_CLAIR} /><Large x={-1} y={-58} a={-58} t={0.54} c={VERT_CLAIR} />
      <g transform={ici(0, -98)}><Petales n={9} l={26} w={8} c={VERT} r={6} /><Petales n={7} l={18} w={7} c="#ffcf33" r={4} decale={14} /><circle r="11" fill={VERT_CLAIR} {...TRAIT} /></g><Motte l={30} /></>,
    () => <><Tige d="M0 0C-5 -36 5 -72 0 -112" e={9} /><Large x={-3} y={-20} a={-72} t={1.02} /><Large x={3} y={-34} a={70} t={1.02} c={VERT_CLAIR} /><Large x={-2} y={-56} a={-62} t={0.78} c={VERT_CLAIR} /><Large x={2} y={-66} a={62} t={0.72} />
      <g transform={ici(0, -124)}><FleurTournesol /></g><Motte l={34} /></>,
  ],
  tomate: [
    () => <><Tige d="M0 0V-24" e={4} /><Branche x={0} y={-14} a={-46} t={0.66} /><Branche x={0} y={-14} a={46} t={0.66} /><Branche x={0} y={-20} a={0} t={0.62} /><Motte l={24} /></>,
    () => <><path d="M14 6V-120" stroke={BRUN} strokeWidth="11" strokeLinecap="round" /><path d="M14 6V-120" stroke="#c99554" strokeWidth="5" strokeLinecap="round" /><Tige d="M0 0C-4 -30 6 -56 2 -92" />
      <Branche x={0} y={-22} a={-66} /><Branche x={2} y={-34} a={66} /><Branche x={2} y={-56} a={-50} /><Branche x={3} y={-64} a={52} /><Branche x={2} y={-82} a={0} t={0.8} />
      {[[-30, -62], [34, -48], [-22, -24]].map(([x = 0, y = 0]) => <g key={x} transform={ici(x, y)}><Petales n={5} l={13} w={5} c="#ffd83d" /><circle r="4" fill="#f29f1b" /></g>)}<Motte l={30} /></>,
    () => <><path d="M14 6V-150" stroke={BRUN} strokeWidth="12" strokeLinecap="round" /><path d="M14 6V-150" stroke="#c99554" strokeWidth="6" strokeLinecap="round" /><Tige d="M0 0C-6 -40 10 -80 4 -124" e={6} />
      <Branche x={-1} y={-20} a={-72} t={1.2} /><Branche x={2} y={-28} a={72} t={1.2} /><Branche x={2} y={-58} a={-60} t={1.25} /><Branche x={4} y={-66} a={60} t={1.25} /><Branche x={4} y={-96} a={-40} t={1.1} /><Branche x={5} y={-100} a={42} t={1.1} /><Branche x={5} y={-114} a={2} />
      <Tomate x={-38} y={-32} r={18} /><Tomate x={40} y={-34} r={19} /><Tomate x={-26} y={-76} r={17} /><Tomate x={34} y={-84} r={16} /><Tomate x={2} y={-52} r={18} /><Tomate x={-8} y={-112} r={12} c="#f2953a" /><Motte l={34} /></>,
  ],
  citrouille: [
    () => <><Tige d="M0 0V-14" /><Large x={-2} y={-8} a={-48} t={0.68} c={VERT_CLAIR} /><Large x={2} y={-8} a={48} t={0.68} /><Motte l={24} /></>,
    () => <><Tige d="M-70 -4C-40 -26 34 -26 72 -6" /><Large x={-54} y={-12} a={-22} t={0.92} /><Large x={56} y={-12} a={20} t={0.92} /><Large x={-16} y={-16} a={-6} t={0.98} c={VERT_CLAIR} />
      <g transform={ici(24, -34)}><Petales n={5} l={26} w={11} c="#ffb52b" /><circle r="6" fill="#f0861c" /></g><g transform={ici(12, 6)}><Citrouille t={0.36} c="#a7cf58" cote="#8dba45" /></g><Motte x={-54} l={20} /></>,
    () => <><Tige d="M-84 -6C-50 -44 50 -44 86 -8" /><Large x={-70} y={-10} a={-34} t={1.06} /><Large x={72} y={-10} a={32} t={1.06} /><Large x={-44} y={-34} a={-14} t={0.96} c={VERT_CLAIR} /><Large x={46} y={-34} a={14} t={0.96} c={VERT_CLAIR} />
      <g transform={ici(0, 8)}><Citrouille t={1.08} /></g><path d="M-66 8Q0 20 66 8L58 14H-58Z" fill={TERRE} opacity="0.8" /></>,
  ],
};

/** La plante posée au sol. Le stade 0 est une graine sous sa motte. */
export function Plante({ espece, stade }: { readonly espece: CodeEspece; readonly stade: StadePlante }): ReactElement {
  if (stade === 0) return trois(() => <><ellipse cy="-5" rx="9" ry="7" fill="#e3bd78" {...TRAIT} /><Motte l={24} /></>);
  const image = IMAGES_ESPECES[espece]?.stades?.[stade - 1];
  if (image !== undefined) return <image href={urlAsset(image)} x="-100" y="-182" width="200" height="190" preserveAspectRatio="xMidYMax meet" />;
  return DESSINS[espece][stade - 1]?.() ?? <g />;
}

const RECOLTES: Readonly<Record<CodeEspece, () => ReactElement>> = {
  radis: () => <g transform={ici(50, 60, 0, 1.3)}><Feuille y={-15} l={32} w={10} a={-32} /><Feuille y={-15} l={32} w={10} a={32} c={VERT_FONCE} /><Feuille y={-16} l={34} w={10} c={VERT_CLAIR} /><Radis x={0} y={0} /></g>,
  tulipe: () => <g transform={ici(50, 96)}><Tige d="M0 0V-34" /><Feuille l={46} w={11} a={-36} c={VERT_CLAIR} /><Feuille l={40} w={11} a={38} /><g transform={ici(0, -32)}><FleurTulipe c="#ef5148" ombre="#d93a39" /></g></g>,
  carotte: () => <g transform={ici(50, 34)}><Fane h={28} a={-34} /><Fane h={28} a={34} /><Fane h={32} a={0} /><path d="M-17 4C-19 -10 19 -10 17 4C15 24 6 48 0 62C-6 48 -15 24 -17 4Z" fill="#f58220" {...TRAIT} /><path d="M-13 12H-3M3 22H11M-8 33H-1" fill="none" stroke="#b85a10" strokeWidth="2.5" strokeLinecap="round" /></g>,
  marguerite: () => <g transform={ici(50, 40, 0, 1.24)}><Tige d="M0 0V44" e={4} /><Feuille y={38} l={26} w={8} a={54} /><FleurMarguerite /></g>,
  salade: () => <g transform={ici(50, 82, 0, 0.72)}><Salade t={1.12} /></g>,
  tournesol: () => <g transform={ici(50, 50, 0, 0.88)}><FleurTournesol /></g>,
  tomate: () => <Tomate x={50} y={56} r={36} />,
  citrouille: () => <g transform={ici(50, 92, 0, 0.68)}><Citrouille t={1.02} /></g>,
};
/** Ce qu'on récolte, seul, dans un carré de 100. */
export function Recolte({ espece, className }: { readonly espece: CodeEspece; readonly className?: string }): ReactElement {
  const image = IMAGES_ESPECES[espece]?.recolte;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-espece={espece}>
      {image === undefined ? RECOLTES[espece]() : <image href={urlAsset(image)} x="2" y="2" width="96" height="96" />}
    </svg>
  );
}
