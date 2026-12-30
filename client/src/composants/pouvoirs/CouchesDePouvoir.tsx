/**
 * Le pouvoir d'une potion, posé sur le dessin d'un ami : une couche derrière, une peau qui épouse sa silhouette,
 * une couche devant. Le dessin lui-même ne change pas, et aucun des amis n'a besoin d'images à lui.
 */
import type { CSSProperties, ReactElement } from 'react';
import type { CodeEffet } from '@pierre/partage/cuisine';
import './pouvoirs.css';

const variables = (v: Readonly<Record<`--${string}`, string>>): CSSProperties => v as CSSProperties;
/** Un départ différent pour chaque élément, sans tirage au sort. */
const decalage = (rang: number, pas: number): CSSProperties => variables({ '--decale': `${String(-rang * pas)}ms` });

const FETE = ['#ff5f9e', '#2fa8e0', '#ffc93c', '#5cc46a', '#9a6bf0'] as const;
/** Des feux d'artifice loin au-dessus de l'ami : rien ne brûle près de lui (parent, 30 déc. 2026). */
const FeuxDArtifice = (): ReactElement => <>{([[10, 20, 1], [50, -6, 1.15], [92, 16, 0.95], [0, 66, 0.6], [101, 62, 0.65]] as const).map(([x, y, t], rang) => (
  <g key={x} transform={`translate(${String(x)} ${String(y)}) scale(${String(t)})`}>
    <g className="pouvoir-eclat" style={decalage(rang, 520)} stroke={FETE[rang]} strokeWidth="2.4" strokeLinecap="round">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <g key={a} transform={`rotate(${String(a)})`}><path d="M0-5V-13" /><circle cy="-18" r="1.7" fill={FETE[(rang + a / 45) % 5]} stroke="none" /></g>)}
    </g>
  </g>))}</>;
const Confettis = (): ReactElement => <>{[6, 19, 32, 46, 60, 72, 85, 96].map((x, rang) => (
  <g key={x} transform={`translate(${String(x)} 0)`}>
    <rect className="pouvoir-flocon" style={decalage(rang, 610)} x="-2.6" y="-1.7" width="5.2" height="3.4" rx=".8" fill={FETE[rang % 5]} stroke="#fff" strokeWidth=".6" />
  </g>))}</>;

const ECLAT = 'M0-9L2.2-2.2L9 0L2.2 2.2L0 9L-2.2 2.2L-9 0L-2.2-2.2Z';
function Eclats({ places, couleur }: { readonly places: readonly (readonly [number, number, number])[]; readonly couleur: string }): ReactElement {
  return <>{places.map(([x, y, t], rang) => (
    <g key={`${String(x)}-${String(y)}`} transform={`translate(${String(x)} ${String(y)}) scale(${String(t)})`}>
      <path className="pouvoir-eclat" style={decalage(rang, 430)} d={ECLAT} fill="#fff" stroke={couleur} strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  ))}</>;
}

const FLOCONS = [[8, 0.9], [26, 0.6], [44, 0.8], [62, 0.55], [79, 0.95], [94, 0.65]] as const;
/** La neige tombe et fait un petit tas : l'ami garde ses couleurs, il n'est jamais pris dans la glace. */
const Neige = (): ReactElement => <>
  <path d="M-4 131C-2 121 9 119 16 124C24 117 36 120 40 126C50 120 61 121 65 126C74 118 86 119 90 125C98 121 105 126 105 131Z" fill="#fff" stroke="#9fd3ee" strokeWidth="1.4" strokeLinejoin="round" />
  {FLOCONS.map(([x, t], rang) => (
    <g key={x} transform={`translate(${String(x)} 0) scale(${String(t)})`}>
      <g className="pouvoir-flocon" style={decalage(rang, 760)} stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5" stroke="#58b4e0" strokeWidth="4.4" /><path d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5" />
      </g>
    </g>))}
</>;

const BANDES = ['#ff6b6b', '#ff9f45', '#ffd93d', '#5cc46a', '#4aa8ee', '#9a6bf0'] as const;
const ArcEnCiel = (): ReactElement => <>{BANDES.map((couleur, rang) => (
  <path key={couleur} d={`M${String(-9 + rang * 4)} 92A${String(59 - rang * 4)} ${String(90 - rang * 4)} 0 0 1 ${String(109 - rang * 4)} 92`} fill="none" stroke={couleur} strokeWidth="4.4" />))}</>;
const Nuages = (): ReactElement => <>{[1, 99].map((x) => (
  <path key={x} transform={`translate(${String(x)} 96)`} d="M-15 7A7 7 0 0 1-12-6A10 10 0 0 1 6-9A8 8 0 0 1 14 7Z" fill="#fff" stroke="#9fc4e6" strokeWidth="1.4" strokeLinejoin="round" />))}</>;

const Bulles = (): ReactElement => <>{([[44, 5], [56, 3.6], [36, 3], [62, 4.4]] as const).map(([x, r], rang) => (
  <g key={x} transform={`translate(${String(x)} 40)`}><g className="pouvoir-bulle" style={decalage(rang, 520)}>
    <circle r={r} fill="#c9efff" fillOpacity="0.55" stroke="#4aa3cf" strokeWidth="1.2" /><circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.25} fill="#fff" />
  </g></g>))}</>;

/** Ce qui flotte derrière et devant chaque pouvoir. Une farce sans dessin joue seulement sur l'ami. */
const DERRIERE: Readonly<Partial<Record<CodeEffet, ReactElement>>> = {
  fete: <FeuxDArtifice />,
  arc: <ArcEnCiel />,
  ballon: <path d="M50 122C44 132 58 136 50 146" fill="none" stroke="#1b2440" strokeWidth="1.6" strokeLinecap="round" />,
};
const DEVANT: Readonly<Partial<Record<CodeEffet, ReactElement>>> = {
  fete: <Confettis />,
  neige: <Neige />,
  lumiere: <Eclats couleur="#d99a00" places={[[6, 26, 1], [95, 40, 1.2], [84, 6, 0.8], [2, 78, 0.8], [98, 92, 0.9]]} />,
  arc: <Nuages />,
  etoiles: <Eclats couleur="#6b4fd8" places={[[4, 30, 0.8], [97, 20, 1], [92, 74, 0.7], [6, 92, 0.9], [50, -3, 0.7]]} />,
  or: <Eclats couleur="#a87400" places={[[16, 22, 0.9], [84, 46, 1.1], [30, 88, 0.8], [76, 108, 0.7]]} />,
  hic: <Bulles />,
  envers: <Eclats couleur="#d99a00" places={[[20, 122, 0.8], [50, 128, 0.7], [80, 122, 0.8]]} />,
};
const PEAUX: Readonly<Partial<Record<CodeEffet, readonly string[]>>> = {
  lumiere: ['lueur'],
  etoiles: ['nuit', 'ciel'], or: ['or', 'reflet'], pois: ['pois'],
};

function Couche({ place, children }: { readonly place: 'derriere' | 'devant'; readonly children: ReactElement }): ReactElement {
  return <span className={`pouvoir-couche pouvoir-couche--${place}`}><svg viewBox="0 0 100 130" preserveAspectRatio="xMidYMax meet" focusable="false">{children}</svg></span>;
}

/** À poser à côté du `<img>` de l'ami, dans un parent qui porte `data-pouvoir`. `image` : la même adresse. */
export function CouchesDePouvoir({ effet, image }: { readonly effet: CodeEffet; readonly image: string }): ReactElement {
  const masque: CSSProperties = { maskImage: `url("${image}")`, WebkitMaskImage: `url("${image}")` };
  const derriere = DERRIERE[effet], devant = DEVANT[effet];
  return <>
    {effet === 'lumiere' ? <span className="pouvoir-couche pouvoir-couche--derriere"><i className="pouvoir-rayons" /></span> : null}
    {derriere === undefined ? null : <Couche place="derriere">{derriere}</Couche>}
    {(PEAUX[effet] ?? []).map((peau) => <span key={peau} className={`pouvoir-peau pouvoir-peau--${peau}`} style={masque} />)}
    {devant === undefined ? null : <Couche place="devant">{devant}</Couche>}
  </>;
}
