import { useEffect, useId, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';

export interface ProprietesPanneauCarte {
  readonly titre: string;
  readonly surFermer: () => void;
  readonly children: ReactNode;
  /** Un repère `data-*` propre au panneau. */
  readonly repere?: Readonly<Record<`data-${string}`, string>>;
  /** Ce qui bouge derrière la feuille (pluie d'Éclats). Jamais dedans : on y lit. */
  readonly derriere?: ReactNode;
}

/** Une feuille de parchemin posée sur la carte. Le doigt la ferme par son bouton, le clavier par Échap. */
export function PanneauCarte({ titre, surFermer, children, repere, derriere }: ProprietesPanneauCarte): ReactElement {
  const feuille = useRef<HTMLDivElement>(null);
  const idTitre = useId();
  useEffect(() => {
    const avant = document.activeElement;
    feuille.current?.focus({ preventScroll: true });
    return () => { if (avant instanceof HTMLElement && avant.isConnected) avant.focus({ preventScroll: true }); };
  }, []);
  return <div className="carte-voile" {...repere}>
    {derriere}
    <div ref={feuille} className="carte-feuille" role="dialog" aria-modal="true" aria-labelledby={idTitre} tabIndex={-1}
      onKeyDown={(evenement) => { if (evenement.key === 'Escape') { evenement.stopPropagation(); surFermer(); } }}>
      <h2 id={idTitre} className="titre">{titre}</h2>
      {children}
    </div>
  </div>;
}
