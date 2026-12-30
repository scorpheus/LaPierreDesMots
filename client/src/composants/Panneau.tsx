/** Un panneau posé sur l'écran. Le bouton, Échap ou un toucher à côté le ferment, et le doigt revient où il était. */
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { TexteColore } from '../lecture/TexteColore.js';
import './panneau.css';

export interface ProprietesPanneau {
  readonly nom: string;
  readonly titre: string;
  readonly surFermer: () => void;
  /** `grand` : une page à lire ou à feuilleter, qui peut défiler. */
  readonly taille?: 'petit' | 'grand';
  readonly className?: string;
  readonly children: ReactNode;
}

export function Panneau({ nom, titre, surFermer, taille = 'petit', className = '', children }: ProprietesPanneau): ReactElement {
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const avant = document.activeElement;
    cadre.current?.focus({ preventScroll: true });
    return () => { if (avant instanceof HTMLElement && avant.isConnected) avant.focus({ preventScroll: true }); };
  }, []);
  return (
    <div className="panneau-voile" onClick={(e) => { if (e.target === e.currentTarget) surFermer(); }}>
      <div ref={cadre} className={`panneau panneau--${taille} ${className}`.trim()} role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} data-panneau={nom}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); surFermer(); } }}>
        <h2 className="panneau__titre"><TexteColore texte={titre} /></h2>
        <button type="button" className="cible panneau__fermer" aria-label="Fermer" onClick={surFermer}><span aria-hidden="true">✕</span></button>
        <div className="panneau__contenu">{children}</div>
      </div>
    </div>
  );
}
