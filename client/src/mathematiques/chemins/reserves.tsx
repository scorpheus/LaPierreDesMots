/** Ce que l'enfant touche à côté de la scène : pavé, pièces, tuiles. Thème « réponse » du socle (T19). */
import type { ReactElement, ReactNode } from 'react';
import { PHRASES_VALLEE } from '@pierre/partage/mathematiques';
import { ROLE_REPONSE } from '../../activite/Question.js';

export interface ProprietesReserve { readonly cible: number | null; readonly toucher: (valeur: number) => void; readonly refuse: number | null }

export function BoutonReponse({ valeur, nom, cible, refuse, toucher, classe, juste = false, children, ...reste }: ProprietesReserve & {
  readonly valeur: number; readonly nom: string; readonly classe: string; readonly juste?: boolean; readonly children: ReactNode;
  readonly style?: React.CSSProperties; readonly 'data-pris'?: 'oui';
}): ReactElement {
  return (
    <button type="button" {...ROLE_REPONSE} {...reste} className={`cible chemin-reponse ${classe}${cible === valeur ? ' aide-cible' : ''}`}
      data-valeur={String(valeur)} data-refusee={refuse === valeur ? 'oui' : 'non'} data-juste={juste ? 'oui' : 'non'}
      aria-label={nom} onClick={() => { toucher(valeur); }}>
      {children}
    </button>
  );
}

const PAVE = [7, 8, 9, 4, 5, 6, 1, 2, 3, 0] as const;
export function Pave(p: ProprietesReserve): ReactElement {
  return (
    <div className="chemin-pave" role="group" aria-label="Les chiffres">
      {PAVE.map((n) => <BoutonReponse key={n} {...p} valeur={n} nom={`Chiffre ${String(n)}`} classe="chemin-touche">{n}</BoutonReponse>)}
    </div>
  );
}
/** Des réponses à choisir. `classe` règle leur taille dans `chemins.css`. */
export function Tuiles({ valeurs, nom, dessin, juste, classe = '', ...p }: ProprietesReserve & {
  readonly valeurs: readonly number[]; readonly nom: (v: number) => string; readonly dessin: (v: number) => ReactNode;
  readonly juste?: number | null; readonly classe?: string;
}): ReactElement {
  return (
    <div className={`chemin-tuiles ${classe}`}>
      {valeurs.map((v) => <BoutonReponse key={v} {...p} valeur={v} nom={nom(v)} classe="chemin-tuile" juste={juste === v}>{dessin(v)}</BoutonReponse>)}
    </div>
  );
}

/** « Enlève tout » : vider ce qui est posé pour refaire le calcul (T93). Sa place est toujours gardée : rien ne bouge quand il arrive. */
export function ToutEnlever({ actif, surTouche }: { readonly actif: boolean; readonly surTouche: () => void }): ReactElement {
  return (
    <button type="button" className="cible chemin-tout-enlever" data-tout-enlever={actif ? 'oui' : 'non'} disabled={!actif} onClick={surTouche}>
      <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 17a15 15 0 1 1-3 11M13 6v12h12" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {PHRASES_VALLEE.toutEnlever}
    </button>
  );
}
