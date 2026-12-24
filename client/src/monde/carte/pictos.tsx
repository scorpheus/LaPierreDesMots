import type { ReactElement } from 'react';

const TRAIT = { fill: 'none', stroke: 'var(--trait)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** T68 : le triangle des ronds où l'on joue, et du bouton « Jouer ». */
export function PictoJouer({ sceau = false }: { readonly sceau?: boolean }): ReactElement {
  return <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" {...(sceau ? { 'data-sceau-jouer': 'oui' } : {})}>
    <path d="M11 6l23 14-23 14z" {...TRAIT} fill="var(--trait)" strokeWidth={4} />
  </svg>;
}

/** Trois étoiles : pleines si gagnées, en creux sinon. Jamais un reproche. */
export function TroisEtoiles({ nombre }: { readonly nombre: number }): ReactElement {
  return <svg className="pas-lieu__etoiles" viewBox="0 0 60 20" aria-hidden="true" focusable="false">
    {[0, 1, 2].map((rang) => <path
      key={rang}
      d="M0-9 2.6-3 9-2.6 4.2 1.6 5.8 8 0 4.6-5.8 8-4.2 1.6-9-2.6-2.6-3Z"
      transform={`translate(${String(10 + rang * 20)} 10)`}
      fill={rang < nombre ? 'var(--trait)' : 'var(--parchemin)'}
      stroke="var(--trait)" strokeWidth={1.5} strokeLinejoin="round"
    />)}
  </svg>;
}
