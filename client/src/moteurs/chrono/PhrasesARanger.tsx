/**
 * UNE HISTOIRE SANS IMAGE (T62, T87) : ce qui est rangé se relit en haut, dans l'ordre ; le reste est
 * dessous. Chaque phrase est jugée tout de suite, et la dernière lance la relecture sur le drap.
 */
import { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { TexteColore } from '../../lecture/TexteColore.js';
import { CibleDeDepot } from '../commun/glisser.js';

export const FRISE = 'frise-chrono';

export function PhrasesARanger({ racine, decor, ordre, libelle, rangees, brancherFente, cartes, dessus }: {
  readonly racine: RefObject<HTMLDivElement | null>;
  readonly decor: ReactNode;
  readonly ordre: readonly string[];
  readonly libelle: (id: string) => string;
  readonly rangees: number;
  readonly brancherFente: (id: string, noeud: HTMLElement | null) => void;
  readonly cartes: ReactNode;
  readonly dessus: ReactNode;
}): ReactElement {
  // Le filet : si tout ne tient pas, la scène défile et le dit ; aucun texte n'est rogné.
  const contenu = useRef<HTMLDivElement | null>(null);
  const [filet, fixerFilet] = useState(false);
  useEffect(() => {
    const scene = racine.current;
    if (scene === null || contenu.current === null || typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(() => { fixerFilet(scene.scrollHeight > scene.clientHeight + 1); });
    observateur.observe(scene); observateur.observe(contenu.current);
    return () => { observateur.disconnect(); };
  }, [racine]);

  return (
    <div ref={racine} className="chrono-scene" data-recit="phrases" data-filet-defilement={filet ? 'oui' : 'non'}>
      <div className="chrono-decor">{decor}</div>
      <div ref={contenu} className="chrono-pile">
        <div className="chrono-histoire" data-plateau="histoire">
          <CibleDeDepot id={FRISE}>{(accueil) => (
            <div ref={accueil.brancher} className="chrono-fentes" data-fentes="histoire"
              data-restantes={String(ordre.length - rangees)} data-survolee={accueil.survolee ? 'oui' : 'non'}>
              {ordre.map((id, index) => {
                const placee = index < rangees;
                const rang = String(index + 1);
                return (
                  <span key={id} ref={(noeud) => { brancherFente(id, noeud); }} className="chrono-fente" role="group"
                    data-fente={id} data-placee={placee ? 'oui' : 'non'} data-prochaine={index === rangees ? 'oui' : 'non'}
                    aria-label={placee ? `${rang}. ${libelle(id)}` : `Place ${rang}`}>
                    <span className={placee ? 'chrono-fente__rang' : 'chrono-fente__numero'} aria-hidden="true">{rang}</span>
                    {placee ? <span className="chrono-fente__phrase"><TexteColore texte={libelle(id)} /></span> : null}
                  </span>
                );
              })}
            </div>
          )}</CibleDeDepot>
        </div>
        <div className="chrono-vignettes" data-plateau="vignettes">{cartes}</div>
      </div>
      {dessus}
    </div>
  );
}
