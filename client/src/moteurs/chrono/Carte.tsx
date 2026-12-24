/**
 * Une carte de l'histoire : une image et sa phrase, ou une phrase seule. On la touche, ou on la tire :
 * les deux gestes disent la même chose au moteur. Sous 8 px de déplacement, le geste reste un toucher.
 */
import type { ReactElement } from 'react';
import type { ContenuChrono } from '@pierre/partage';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { urlAsset } from '../../api/client.js';
import { useJetonGlissable } from '../commun/glisser.js';

export interface ProprietesCarte {
  readonly vignette: ContenuChrono['vignettes'][number];
  /** Rangée, ou posée dans le film : elle n'est plus à prendre. */
  readonly posee: boolean;
  readonly numero: string;
  /** Montrée par « Aide-moi ! ». */
  readonly aidee: boolean;
  /** Celle que l'enfant vient de mal ranger : bordée d'orange jusqu'au geste suivant (T81). */
  readonly refusee: boolean;
  readonly calme: boolean;
  readonly surTap: () => void;
}

export function Carte({ vignette, posee, numero, aidee, refusee, calme, surTap }: ProprietesCarte): ReactElement {
  const prise = useJetonGlissable(vignette.id, posee);
  return (
    <button
      {...prise.attributs}
      {...prise.ecouteurs}
      ref={prise.brancher}
      type="button"
      {...ROLE_REPONSE}
      className={`cible chrono-vignette${aidee ? ' aide-cible' : ''}${refusee && !calme ? ' oscillation' : ''}`}
      data-vignette={vignette.id}
      data-numero={numero}
      data-pose={posee ? 'oui' : 'non'}
      data-glisse={prise.enVol ? 'oui' : 'non'}
      data-refusee={refusee ? 'oui' : 'non'}
      hidden={posee}
      style={prise.style}
      onClick={surTap}
    >
      {vignette.asset === null ? null : (
        <img data-illustration-vignette="oui" src={urlAsset(String(vignette.asset))} alt="" aria-hidden="true" draggable={false} />
      )}
      <span><TexteColore texte={vignette.libelle} /></span>
    </button>
  );
}
