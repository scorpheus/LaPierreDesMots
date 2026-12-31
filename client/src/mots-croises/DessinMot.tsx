/** Ce que l'enfant regarde pour trouver le mot : une image peinte, une couleur ou un nombre de pommes. */
import type { ReactElement } from 'react';
import { urlAsset } from '../api/client.js';

export type Dessin = { readonly image: string } | { readonly couleur: string } | { readonly nombre: number };
/** Où se posent une à cinq pommes, comme sur un dé, dans un carré de 100. */
const PLACES: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[50, 50]], 2: [[27, 50], [73, 50]], 3: [[50, 27], [27, 72], [73, 72]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[22, 24], [78, 24], [50, 50], [22, 77], [78, 77]],
};
export const POMME = 'assets/decoupes/fruit-pomme.webp';

export function DessinMot({ dessin }: { readonly dessin: Dessin }): ReactElement {
  if ('image' in dessin) return <img className="dessin-mot" src={urlAsset(`assets/${dessin.image}`)} alt="" draggable={false} />;
  if ('couleur' in dessin) return (
    <svg className="dessin-mot" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 8c13-6 21 6 30 13 12 9 15 21 9 32-5 9 4 17-4 27-9 11-22 5-33 9-13 5-26 8-36-3-9-10 0-19-5-31-5-13 0-26 11-31 11-4 17-11 28-16Z" fill={dessin.couleur} stroke="var(--trait)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M30 34c5-9 13-12 21-13" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
  const cote = dessin.nombre === 1 ? 84 : dessin.nombre === 5 ? 38 : 46;
  return (
    <svg className="dessin-mot" viewBox="0 0 100 100" aria-hidden="true">
      {PLACES[dessin.nombre]!.map(([x, y]) => <image key={`${String(x)}-${String(y)}`} href={urlAsset(POMME)} x={x - cote / 2} y={y - cote / 2} width={cote} height={cote} />)}
    </svg>
  );
}
