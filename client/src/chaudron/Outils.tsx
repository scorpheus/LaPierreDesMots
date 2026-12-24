import type { ReactElement, ReactNode } from 'react';
import type { CouleurColoriage } from '@pierre/partage';
import { hexDeCouleur } from '@pierre/partage';
import { COULEURS } from './dessins.js';

export type Outil = 'pot' | 'gros-pinceau' | 'petit-pinceau' | 'gomme';
export type Motif = CouleurColoriage | 'arc-en-ciel' | 'pois';

const PINCEAU = 'M30 4c3-2 7 1 5 5L22 26l-6-5zM14 23l6 5c0 7-6 9-15 8 4-3 2-11 9-13z';
const FORMES: Readonly<Record<Outil | 'retour' | 'loupe', string>> = {
  pot: 'M18 3 34 19 19 34a4 4 0 0 1-6 0L4 25a4 4 0 0 1 0-6zM35 24c4 5 3 9 0 9s-4-4 0-9z',
  'gros-pinceau': PINCEAU,
  'petit-pinceau': PINCEAU,
  gomme: 'M22 5 35 18 20 33h-9l-7-7a3 3 0 0 1 0-4zM13 14l13 13',
  loupe: 'M16 4a12 12 0 1 0 7 21l9 10 4-4-10-9A12 12 0 0 0 16 4zM16 11v10M11 16h10',
  retour: 'M16 6 5 16l11 10v-6c8 0 13 3 16 10 1-12-6-18-16-18z',
};

export const OUTILS: readonly { readonly code: Outil; readonly nom: string }[] = [
  { code: 'pot', nom: 'Remplir' },
  { code: 'gros-pinceau', nom: 'Gros pinceau' },
  { code: 'petit-pinceau', nom: 'Petit pinceau' },
  { code: 'gomme', nom: 'Gomme' },
];

export function DessinOutil({ code }: { readonly code: Outil | 'retour' | 'loupe' }): ReactElement {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={code === 'petit-pinceau' ? 'chaudron-outil__petit' : undefined}>
      <path d={FORMES[code]} fill="var(--parchemin)" stroke="var(--trait)" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

const NOMS_MOTIFS: Readonly<Record<string, string>> = { 'arc-en-ciel': 'arc-en-ciel', pois: 'à pois' };

export function Couleurs({ choisie, surChoix, children }: {
  readonly choisie: Motif;
  readonly surChoix: (motif: Motif) => void;
  /** Ce qui finit la dernière rangée. */
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className="chaudron-couleurs" role="group" aria-label="Les couleurs">
      {([...COULEURS, 'arc-en-ciel', 'pois'] as const).map((motif) => (
        <button key={motif} type="button" className="chaudron-couleur" data-couleur={motif} aria-pressed={choisie === motif}
          aria-label={NOMS_MOTIFS[motif] ?? motif}
          style={motif === 'arc-en-ciel' || motif === 'pois' ? undefined : { backgroundColor: hexDeCouleur(motif) }}
          onClick={() => { surChoix(motif); }} />
      ))}
      {children}
    </div>
  );
}
