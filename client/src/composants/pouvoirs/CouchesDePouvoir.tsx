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

const FLAMMES = [[14, 1.02, 0], [32, 0.8, 1], [50, 1.18, 2], [68, 0.84, 3], [86, 1, 4]] as const;
function Flammes({ devant }: { readonly devant: boolean }): ReactElement {
  const taille = devant ? 0.42 : 1;
  return <>{FLAMMES.map(([x, t, rang]) => (
    <g key={x} transform={`translate(${String(devant ? 5 + x * 0.9 : x)} 129) scale(${String(t * taille)})`}>
      <g className="pouvoir-flamme" style={decalage(rang, 230)}>
        <path d="M0 0C-17-2-18-22-9-36C-7-29-4-27-2-24C-7-44 0-58 9-70C8-54 21-44 18-24C16-7 9 0 0 0Z" fill="#ff6a1f" />
        <path d="M1-1C-11-2-12-17-5-27C-3-21 0-19 2-17C0-31 4-40 9-47C9-36 17-29 14-17C12-6 8-1 1-1Z" fill="#ff9d2e" />
        <path d="M2-2C-5-3-5-12 0-19C2-14 5-13 6-20C11-14 11-3 2-2Z" fill="#ffe375" />
      </g>
    </g>
  ))}</>;
}

const ECLAT = 'M0-9L2.2-2.2L9 0L2.2 2.2L0 9L-2.2 2.2L-9 0L-2.2-2.2Z';
function Eclats({ places, couleur }: { readonly places: readonly (readonly [number, number, number])[]; readonly couleur: string }): ReactElement {
  return <>{places.map(([x, y, t], rang) => (
    <g key={`${String(x)}-${String(y)}`} transform={`translate(${String(x)} ${String(y)}) scale(${String(t)})`}>
      <path className="pouvoir-eclat" style={decalage(rang, 430)} d={ECLAT} fill="#fff" stroke={couleur} strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  ))}</>;
}

const FLOCONS = [[8, 0.9], [26, 0.6], [44, 0.8], [62, 0.55], [79, 0.95], [94, 0.65]] as const;
const Glace = (): ReactElement => <>
  {([[4, -14, 0.95], [16, 8, 0.7], [84, -8, 0.75], [96, 14, 1]] as const).map(([x, a, t]) => (
    <g key={x} transform={`translate(${String(x)} 130) rotate(${String(a)}) scale(${String(t)})`} stroke="#3f9ed0" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M-7 0L-6-20L0-30L6-20L7 0Z" fill="#c4eeff" /><path d="M-7 0L-6-20L0-30L0 0Z" fill="#f2fcff" />
    </g>))}
  {FLOCONS.map(([x, t], rang) => (
    <g key={x} transform={`translate(${String(x)} 0) scale(${String(t)})`}>
      <g className="pouvoir-flocon" style={decalage(rang, 760)} stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        <path d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5" stroke="#58b4e0" strokeWidth="4.4" /><path d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5" />
      </g>
    </g>))}
</>;

const ECLAIRS = ['M10 22L0 41L10 39L2 62', 'M92 14L101 33L91 33L99 56', 'M4 84L15 93L8 98L18 112', 'M98 78L88 90L96 93L86 108', 'M42 8L47-4L51 5L57-6'] as const;
const Eclairs = (): ReactElement => <>{ECLAIRS.map((d, rang) => (
  <g key={d} className="pouvoir-eclair" style={decalage(rang, 310)} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#2a62d8" strokeWidth="5.4" /><path d={d} stroke="#9fd0ff" strokeWidth="3" /><path d={d} stroke="#fff" strokeWidth="1.4" />
  </g>))}</>;

const Bulles = (): ReactElement => <>{([[44, 5], [56, 3.6], [36, 3], [62, 4.4]] as const).map(([x, r], rang) => (
  <g key={x} transform={`translate(${String(x)} 40)`}><g className="pouvoir-bulle" style={decalage(rang, 520)}>
    <circle r={r} fill="#c9efff" fillOpacity="0.55" stroke="#4aa3cf" strokeWidth="1.2" /><circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.25} fill="#fff" />
  </g></g>))}</>;

/** Ce qui flotte derrière et devant chaque pouvoir. Une farce sans dessin joue seulement sur l'ami. */
const DERRIERE: Readonly<Partial<Record<CodeEffet, ReactElement>>> = {
  feu: <Flammes devant={false} />,
  ballon: <path d="M50 122C44 132 58 136 50 146" fill="none" stroke="#1b2440" strokeWidth="1.6" strokeLinecap="round" />,
};
const DEVANT: Readonly<Partial<Record<CodeEffet, ReactElement>>> = {
  feu: <Flammes devant />,
  glace: <Glace />,
  lumiere: <Eclats couleur="#d99a00" places={[[6, 26, 1], [95, 40, 1.2], [84, 6, 0.8], [2, 78, 0.8], [98, 92, 0.9]]} />,
  eclair: <Eclairs />,
  etoiles: <Eclats couleur="#6b4fd8" places={[[4, 30, 0.8], [97, 20, 1], [92, 74, 0.7], [6, 92, 0.9], [50, -3, 0.7]]} />,
  or: <Eclats couleur="#a87400" places={[[16, 22, 0.9], [84, 46, 1.1], [30, 88, 0.8], [76, 108, 0.7]]} />,
  hic: <Bulles />,
  envers: <Eclats couleur="#d99a00" places={[[20, 122, 0.8], [50, 128, 0.7], [80, 122, 0.8]]} />,
};
const PEAUX: Readonly<Partial<Record<CodeEffet, readonly string[]>>> = {
  feu: ['braise'], glace: ['glace', 'givre'], lumiere: ['lueur'], eclair: ['lueur-bleue'],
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
