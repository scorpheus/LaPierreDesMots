/** Les trois petits panneaux du jardin : choisir ses graines, regarder son panier, aller jouer. */
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { CODES_ESPECES, type CodeEspece, type EtatJardin } from '@pierre/partage/jardin';
import { TexteColore } from '../lecture/TexteColore.js';
import { Outil } from './outils.js';
import { Recolte } from './plantes.js';
import { CONSIGNES_JARDIN, NOMS_ESPECES, TEXTES_JARDIN } from './textes.js';

function Panneau({ nom, titre, surFermer, children }: { readonly nom: string; readonly titre: string; readonly surFermer: () => void; readonly children: ReactNode }): ReactElement {
  const cadre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const avant = document.activeElement;
    cadre.current?.focus();
    return () => { if (avant instanceof HTMLElement && avant.isConnected) avant.focus(); };
  }, []);
  return (
    <div className="jardin-voile" onClick={(e) => { if (e.target === e.currentTarget) surFermer(); }}>
      <div ref={cadre} className="jardin-panneau" role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} data-panneau={nom}
        onKeyDown={(e) => { if (e.key === 'Escape') surFermer(); }}>
        <p className="jardin-panneau__titre"><TexteColore texte={titre} /></p>
        <button type="button" className="cible jardin-panneau__fermer" aria-label="Fermer" onClick={surFermer}><span aria-hidden="true">✕</span></button>
        {children}
      </div>
    </div>
  );
}

export function ChoixDesGraines({ etat, surChoix, surFermer }: { readonly etat: EtatJardin; readonly surChoix: (espece: CodeEspece) => void; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="graines" titre={TEXTES_JARDIN.choix} surFermer={surFermer}>
      <div className="jardin-especes" data-nombre={String(etat.especesOuvertes.length)}>
        {etat.especesOuvertes.map((espece) => (
          <button key={espece} type="button" className="cible jardin-espece" data-choix-espece={espece} aria-label={NOMS_ESPECES[espece]} onClick={() => { surChoix(espece); }}>
            <Recolte espece={espece} /><span><TexteColore texte={NOMS_ESPECES[espece]} /></span>
          </button>
        ))}
      </div>
    </Panneau>
  );
}

/** Ce qui est récolté, et en silhouette ce qui reste à découvrir. */
export function PanierDesRecoltes({ etat, surFermer }: { readonly etat: EtatJardin; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="panier" titre={TEXTES_JARDIN.panier} surFermer={surFermer}>
      <ul className="jardin-especes" data-nombre={String(CODES_ESPECES.length)}>
        {CODES_ESPECES.map((espece) => {
          const nombre = etat.recoltes[espece] ?? 0, connue = nombre > 0 || etat.especesOuvertes.includes(espece);
          return (
            <li key={espece} className="jardin-espece" data-recolte={espece} data-nombre={String(nombre)} data-connue={connue ? 'oui' : 'non'}
              aria-label={connue ? `${NOMS_ESPECES[espece]} : ${String(nombre)}` : 'Une plante à découvrir'}>
              <Recolte espece={espece} />{connue ? <b className="jardin-pastille">{nombre}</b> : null}
              <span aria-hidden="true">{connue ? <TexteColore texte={NOMS_ESPECES[espece]} /> : '?'}</span>
            </li>
          );
        })}
      </ul>
    </Panneau>
  );
}

export function AllerJouer({ surJouer, surFermer }: { readonly surJouer: () => void; readonly surFermer: () => void }): ReactElement {
  return (
    <Panneau nom="jouer" titre={CONSIGNES_JARDIN.jouer} surFermer={surFermer}>
      <div className="jardin-jouer"><Outil code="planter" />
        <button type="button" className="cible cible-appel" onClick={surJouer}><span aria-hidden="true">🗺️</span><span>La carte</span></button></div>
    </Panneau>
  );
}
