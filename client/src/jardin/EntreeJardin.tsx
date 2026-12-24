/** L'entrée du jardin au campement : le potager peint dans le dessin, son nom, et ce qui attend l'enfant. */
import type { ReactElement } from 'react';
import type { EtatJardin } from '@pierre/partage/jardin';
import { Goutte, Outil } from './outils.js';
import { PANCARTES } from '../monde/campement/decor.js';
import { mesuresDePancarte } from '../monde/campement/mesures.js';
import { gesteAttendu } from './textes.js';

export function EntreeJardin({ etat, surOuvrir }: { readonly etat: EtatJardin | null; readonly surOuvrir: () => void }): ReactElement {
  const attendus = (etat?.parcelles ?? []).map(gesteAttendu);
  const mure = attendus.includes('recolter'), soif = attendus.includes('arroser');
  const nom = `Le jardin${mure ? ', une plante est mûre' : ''}${soif ? ', une plante a soif' : ''}`;
  return (
    <button type="button" className="cible campement-jardin" data-vers="jardin" data-jardin-mure={mure ? 'oui' : 'non'} data-jardin-soif={soif ? 'oui' : 'non'} aria-label={nom} onClick={surOuvrir}
      style={mesuresDePancarte(PANCARTES.jardin)}>
      <span className="titre">Le jardin</span>
      <span className="campement-jardin__signes" aria-hidden="true">
        {mure ? <span className="campement-jardin__signe" data-signe="mure"><Outil code="recolter" /></span> : null}
        {soif ? <span className="campement-jardin__signe" data-signe="soif"><svg viewBox="0 0 100 100"><Goutte /></svg></span> : null}
      </span>
    </button>
  );
}
