/**
 * LIRE, CACHER, REFAIRE, PUIS VOIR — T83, 23 décembre 2026 (parent : « Oui, fais-le »).
 *
 * L'enfant lit la phrase, la cache avec « J'ai lu », la refait, peut la revoir autant qu'il veut,
 * puis regarde sa phrase finie, avec ses dessins dans le décor quand ils existent. Avant, le modèle
 * restait affiché au-dessus des mêmes morceaux : il suffisait de recopier.
 *
 * Tout se passe à l'écran : revoir la phrase n'émet aucune action, donc ne coûte aucune étoile et
 * n'entre pas au journal. Seuls les exercices qui portent `cacherLaPhrase` sont concernés.
 */
import type { ReactElement, ReactNode } from 'react';
import type { ContenuPhrase } from '@pierre/partage';

import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { urlAsset } from '../../api/client.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';

export type MomentDePhrase = 'lire' | 'refaire' | 'regarder';

type Tableau = NonNullable<ContenuPhrase['consignes'][number]['tableau']>;

/** Le temps de regarder la phrase finie avant la suivante : celui de la maquette choisie. */
export const DUREE_REGARD_MS = 2900;

/** Le temps où un mot mal posé reste dans sa case, pour que l'enfant voie ce qu'il a fait. */
export const DUREE_ESSAI_MS = DUREE_ERREUR_MS;

const montre = (visible: boolean): { readonly visibility: 'visible' | 'hidden' } => ({
  visibility: visible ? 'visible' : 'hidden',
});

/**
 * La place de la phrase, au-dessus du décor. Les trois contenus s'y superposent et gardent leur
 * place : cacher la phrase ne déplace rien à l'écran.
 */
export function PlaceDeLaPhrase({ moment, avecTableau, animationsDesactivees, surRevoir, children }: {
  readonly moment: MomentDePhrase;
  readonly avecTableau: boolean;
  readonly animationsDesactivees: boolean;
  readonly surRevoir: () => void;
  /** La phrase modèle, dans sa zone de lecture. */
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className="phrase-pile" data-moment-phrase={moment}>
      <div data-phrase-a-lire={moment === 'lire' ? 'visible' : 'cachee'} style={montre(moment === 'lire')}>
        {children}
      </div>
      <div className="phrase-pile__refaire" style={montre(moment === 'refaire')}>
        <RegleDuMoment moteur="phrase" cle="refaire" texte="Refais la phrase." animationsDesactivees />
        <button type="button" className="cible phrase-bouton" data-action="revoir-phrase" onClick={surRevoir}>
          Revoir la phrase
        </button>
      </div>
      <div style={montre(moment === 'regarder')}>
        <RegleDuMoment
          moteur="phrase-finie"
          cle={moment}
          texte={avecTableau ? 'Regarde ta phrase.' : 'Lis ta phrase.'}
          animationsDesactivees={animationsDesactivees}
        />
      </div>
    </div>
  );
}

/** Le bouton qui cache la phrase, à la place des mots qu'il fait apparaître. */
export function BoutonJaiLu({ designe, surLu }: { readonly designe: boolean; readonly surLu: () => void }): ReactElement {
  return (
    <div className="phrase-lue">
      <button
        type="button"
        className={designe ? 'cible phrase-bouton phrase-bouton--lu aide-cible' : 'cible phrase-bouton phrase-bouton--lu'}
        data-action="phrase-lue"
        onClick={surLu}
      >
        J’ai lu
      </button>
    </div>
  );
}

/** Ce que dit la phrase, dans le décor. Même cadrage que l'illustration : 960 × 640, entière. */
export function TableauDansLeDecor({ tableau, animationsDesactivees }: {
  readonly tableau: Tableau;
  readonly animationsDesactivees: boolean;
}): ReactElement {
  return (
    <svg
      className="phrase-tableau"
      data-tableau-phrase="oui"
      data-animations={animationsDesactivees ? 'calmes' : 'vives'}
      viewBox="0 0 960 640"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {tableau.nuit === true ? <rect className="phrase-tableau__nuit" x={-2000} y={-2000} width={4960} height={4640} /> : null}
      {tableau.dessins.map((dessin, rang) => (
        // La boîte est deux fois plus large que haute : le dessin garde ses proportions, calé en bas.
        <g key={rang} transform={`translate(${String(dessin.x)} ${String(dessin.y)}) scale(${dessin.miroir === true ? '-1' : '1'} 1)`}>
          <image
            className="phrase-tableau__dessin"
            href={urlAsset(dessin.asset)}
            x={-dessin.hauteur}
            y={-dessin.hauteur}
            width={2 * dessin.hauteur}
            height={dessin.hauteur}
            preserveAspectRatio="xMidYMax meet"
            style={{ animationDelay: `${String(rang * 350)}ms` }}
          />
        </g>
      ))}
    </svg>
  );
}
