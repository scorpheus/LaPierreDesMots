import type { ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import { PanneauCarte } from './PanneauCarte.js';
import { LIEUX_CARTE } from './modele.js';
import { PictoJouer, TroisEtoiles } from './pictos.js';
import type { EtapeDuTour } from './petit-tour.js';

export interface ProprietesPanneauPetitTour {
  readonly tour: readonly EtapeDuTour[];
  readonly occupe: boolean;
  readonly surPartir: () => void;
  readonly surFermer: () => void;
}

/** Le petit tour avant de partir : trois lieux, leurs étoiles, et un seul bouton. */
export function PanneauPetitTour({ tour, occupe, surPartir, surFermer }: ProprietesPanneauPetitTour): ReactElement {
  return <PanneauCarte titre="Le petit tour de Gobi" surFermer={surFermer} repere={{ 'data-petit-tour': 'oui' }}>
    <p>{tour.some(({ etoiles }) => etoiles < 3) ? 'Rejoue ces exercices avec Gobi\u00A0: il reste des étoiles à gagner\u00A0!' : 'Tu connais ces exercices. Rejoue-les avec Gobi\u00A0!'}</p>
    <ol className="petit-tour">
      {tour.map(({ noeud, region, etoiles }) => {
        const lieu = LIEUX_CARTE.find(({ code }) => code === region);
        return <li key={String(noeud)} data-etape-du-tour={String(noeud)}>
          <img src={urlAsset(lieu?.bouton ?? '')} alt="" />
          <span>{lieu?.libelle}</span>
          <span role="img" aria-label={`${String(etoiles)} ${etoiles > 1 ? 'étoiles' : 'étoile'} sur 3`}><TroisEtoiles nombre={etoiles} /></span>
        </li>;
      })}
    </ol>
    <div className="carte-feuille__rang">
      <button type="button" className="cible carte-bt carte-bt--or" data-partir-tour="oui" disabled={occupe} onClick={surPartir}><PictoJouer /><span>C’est parti&nbsp;!</span></button>
      <button type="button" className="cible carte-bt" data-fermer-panneau="oui" onClick={surFermer}>Fermer</button>
    </div>
  </PanneauCarte>;
}
