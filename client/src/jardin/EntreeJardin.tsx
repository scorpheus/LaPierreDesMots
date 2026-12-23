/** L'entrée du jardin au campement : un carré de terre en petit, et ce qui attend l'enfant. */
import type { ReactElement } from 'react';
import type { EtatJardin } from '@pierre/partage/jardin';
import { Goutte, Outil } from './outils.js';
import { Plante } from './plantes.js';
import { gesteAttendu } from './textes.js';

export function EntreeJardin({ etat, surOuvrir }: { readonly etat: EtatJardin | null; readonly surOuvrir: () => void }): ReactElement {
  const attendus = (etat?.parcelles ?? []).map(gesteAttendu);
  const mure = attendus.includes('recolter'), soif = attendus.includes('arroser');
  // La vraie plante la plus avancée ; un jardin tout neuf montre celles qui viendront.
  const belle = [...(etat?.parcelles ?? [])].sort((a, b) => b.stade - a.stade).find((p) => p.espece !== null);
  const nom = `Le jardin${mure ? ', une plante est mûre' : ''}${soif ? ', une plante a soif' : ''}`;
  return (
    <button type="button" className="cible campement-jardin" data-vers="jardin" data-jardin-mure={mure ? 'oui' : 'non'} data-jardin-soif={soif ? 'oui' : 'non'} aria-label={nom} onClick={surOuvrir}>
      <svg className="campement-jardin__vue" viewBox="-130 -186 260 226" aria-hidden="true" focusable="false">
        <path d="M-100 -26H100L122 24H-122Z" fill="#7f5230" stroke="#4a3722" strokeWidth="5" strokeLinejoin="round" />
        <Plante espece={belle?.espece ?? 'tulipe'} stade={belle?.stade ?? 3} />
        <rect x="-126" y="18" width="252" height="18" rx="5" fill="#d59a5a" stroke="#4a3722" strokeWidth="5" />
      </svg>
      <span className="titre">Le jardin</span>
      <span className="campement-jardin__signes" aria-hidden="true">
        {mure ? <span className="campement-jardin__signe" data-signe="mure"><Outil code="recolter" /></span> : null}
        {soif ? <span className="campement-jardin__signe" data-signe="soif"><svg viewBox="0 0 100 100"><Goutte /></svg></span> : null}
      </span>
    </button>
  );
}
