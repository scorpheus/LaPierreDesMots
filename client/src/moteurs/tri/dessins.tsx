/**
 * Les petites choses dessinées du tri (T88) : des formes simples,
 * au trait de l'encre du jeu. Décor pur : rien ici ne se lit ni ne se touche.
 */
import type { ReactElement } from 'react';

import { urlAsset } from '../../api/client.js';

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

/** La caisse et le wagon sont peints. Ce sont des fonds, pas des `<img>` : du décor, rien à y reconnaître (contrat du socle, S4). Une caisse sur trois est plus claire ou plus foncée : le tas se compte. */
export function Caisse({ rang }: { readonly rang: number }): ReactElement {
  return <span className="tri-peint tri-peint--caisse" style={{ backgroundImage: `url("${urlAsset('assets/decoupes/caisse.webp')}")` }} data-teinte={String(rang % 3)} />;
}

export function Wagon(): ReactElement {
  return <span className="tri-peint tri-peint--wagon" style={{ backgroundImage: `url("${urlAsset('assets/decoupes/wagon.webp')}")` }} />;
}
