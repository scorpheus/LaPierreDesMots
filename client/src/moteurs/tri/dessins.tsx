/**
 * Les petites choses dessinées du tri (T88) : aucune image du dépôt ne les donne. Des formes simples,
 * au trait de l'encre du jeu. Décor pur : rien ici ne se lit ni ne se touche.
 */
import type { ReactElement } from 'react';

const ENCRE = '#1B2440';
interface Dessin { readonly corps: string; readonly teinte: string }
const au = <T,>(liste: readonly [T, ...T[]], rang: number): T => liste[rang % liste.length] ?? liste[0];

const FRUITS: readonly [Dessin, ...Dessin[]] = [
  { corps: 'M20 12C8 8 3 18 6 27c2 7 8 10 14 8 6 2 12-1 14-8 3-9-2-19-14-15Z', teinte: '#D9382E' },
  { corps: 'M20 9c-5 0-6 5-7 9-1 3-6 5-6 11 0 5 5 8 13 8s13-3 13-8c0-6-5-8-6-11-1-4-2-9-7-9Z', teinte: '#A9C23A' },
  { corps: 'M20 11C11 9 6 16 7 24c1 7 7 12 13 12s12-5 13-12c1-8-4-15-13-13Z', teinte: '#6B3FA0' },
];

export function Fruit({ rang }: { readonly rang: number }): ReactElement {
  const { corps, teinte } = au(FRUITS, rang);
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 13C20 8 21 5 24 3" fill="none" stroke={ENCRE} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22 8c3-5 9-5 11-3-2 4-7 6-11 3Z" fill="#5FA641" stroke={ENCRE} strokeWidth="1.6" />
      <path d={corps} fill={teinte} stroke={ENCRE} strokeWidth="2" />
      <path d="M12 19c0-3 2-4 4-4" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const RELIURES: readonly [string, ...string[]] = ['#C8462F', '#2E7D8C', '#E2A72E', '#6B4C9A', '#4F8A3C'];

/** Un livre debout sur sa planche, vu par le dos. */
export function LivreRange({ rang }: { readonly rang: number }): ReactElement {
  return (
    <svg viewBox="0 0 24 64" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="61" rx="3" fill={au(RELIURES, rang)} stroke={ENCRE} strokeWidth="2.4" />
      <path d="M2 13h20M2 51h20" stroke="#FFE9B8" strokeWidth="3" />
    </svg>
  );
}

const CAISSES: readonly [string, ...string[]] = ['#D49A4E', '#B9793A', '#E0B060'];

export function Caisse({ rang }: { readonly rang: number }): ReactElement {
  return (
    <svg viewBox="0 0 40 34" aria-hidden="true">
      <rect x="1.5" y="1.5" width="37" height="31" rx="3" fill={au(CAISSES, rang)} stroke={ENCRE} strokeWidth="2.4" />
      <path d="M2 11h36M2 23h36M9 2v30M31 2v30" stroke={ENCRE} strokeOpacity="0.55" strokeWidth="1.8" />
    </svg>
  );
}

export function Wagon(): ReactElement {
  return (
    <svg viewBox="0 0 200 108" aria-hidden="true">
      <path d="M0 76h16M184 76h16" stroke={ENCRE} strokeWidth="7" strokeLinecap="round" />
      <path d="M8 10h184l-15 72H23Z" fill="#8C6B52" stroke={ENCRE} strokeWidth="4" strokeLinejoin="round" />
      <path d="M13 34h174M18 58h164" stroke={ENCRE} strokeOpacity="0.45" strokeWidth="2.5" />
      <path d="M4 6h192v12H4Z M46 18l9 64M154 18l-9 64" fill="#6E7F99" stroke={ENCRE} strokeWidth="4" strokeLinejoin="round" />
      {[52, 148].map((x) => (
        <g key={x}>
          <circle cx={x} cy="88" r="17" fill="#6E7F99" stroke={ENCRE} strokeWidth="4" />
          <circle cx={x} cy="88" r="5" fill={ENCRE} />
        </g>
      ))}
    </svg>
  );
}
