import type { ReactElement } from 'react';
import './lettres-allumees.css';

/** Un mot dont les morceaux `[debut, fin[` sont allumés (T81). */
export function LettresAllumees({ mot, places }: {
  readonly mot: string;
  readonly places: readonly (readonly [number, number])[];
}): ReactElement {
  return (
    <span>
      {places.map(([debut, fin], rang) => (
        <span key={debut}>
          {mot.slice(places[rang - 1]?.[1] ?? 0, debut)}
          {debut === fin ? null : <b className="lettre-allumee" data-lettre-allumee="oui">{mot.slice(debut, fin)}</b>}
        </span>
      ))}
      {mot.slice(places.at(-1)?.[1] ?? 0)}
    </span>
  );
}
