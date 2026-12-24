/**
 * LIRE, CACHER, REFAIRE, PUIS VOIR — T83 (parent : « Oui, fais-le »), repris au T88, 24 décembre 2026.
 *
 * L'enfant lit la phrase, la cache avec « J'ai lu », la refait, peut la revoir autant qu'il veut, puis la
 * regarde vivre. Tout se passe à l'écran : revoir la phrase n'émet aucune action, donc ne coûte aucune
 * étoile et n'entre pas au journal. Seuls les exercices qui portent `cacherLaPhrase` cachent la leur ; les
 * autres gardent le modèle au-dessus des cases.
 */
import type { ReactElement, ReactNode } from 'react';

import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';

export type MomentDePhrase = 'lire' | 'refaire' | 'regarder';

/** Le temps de lire la phrase finie et de la voir vivre. « La suite » passe avant : personne n'attend. */
export const DUREE_REGARD_MS = 2900;

/** Le temps où un mot mal posé reste dans sa case, pour que l'enfant voie ce qu'il a fait. */
export const DUREE_ESSAI_MS = DUREE_ERREUR_MS;

const montre = (visible: boolean): { readonly visibility: 'visible' | 'hidden' } => ({
  visibility: visible ? 'visible' : 'hidden',
});

/**
 * Au-dessus du dessin (R60). La phrase à lire et la phrase à refaire partagent la même place : la cacher ne
 * déplace rien. Sans `aCacher`, le modèle reste, et les cases viennent dessous.
 */
export function PlaceDeLaPhrase({ moment, aCacher, modele, children }: {
  readonly moment: MomentDePhrase;
  readonly aCacher: boolean;
  /** La phrase modèle, dans sa zone de lecture. */
  readonly modele: ReactNode;
  /** Les cases : la phrase qui se refait. */
  readonly children: ReactNode;
}): ReactElement {
  const lit = aCacher && moment === 'lire';
  return (
    <div className="phrase-haut" data-moment-phrase={moment} data-a-cacher={aCacher ? 'oui' : 'non'}>
      <div data-plateau="modele" className="modele-phrase-centre phrase-modele"
        data-phrase-a-lire={aCacher ? (lit ? 'visible' : 'cachee') : undefined} style={aCacher ? montre(lit) : undefined}>
        {modele}
      </div>
      <div className="phrase-construite" data-plateau="phrase" style={lit ? montre(false) : undefined}>
        {children}
      </div>
    </div>
  );
}

/** Revoir est gratuit et sans limite. Le bouton suit la dernière case, sur la même ligne s'il y tient. */
export function BoutonRevoir({ visible, surRevoir }: { readonly visible: boolean; readonly surRevoir: () => void }): ReactElement {
  return (
    <button type="button" className="cible phrase-bouton" data-action="revoir-phrase" onClick={surRevoir} style={montre(visible)}>
      Revoir la phrase
    </button>
  );
}

/** Le bouton qui cache la phrase, à la place des mots qu'il fait apparaître. */
export function BoutonJaiLu({ designe, surLu }: { readonly designe: boolean; readonly surLu: () => void }): ReactElement {
  return (
    <div className="phrase-par-dessus">
      <button
        type="button"
        className={designe ? 'cible phrase-bouton phrase-bouton--plein aide-cible' : 'cible phrase-bouton phrase-bouton--plein'}
        data-action="phrase-lue"
        onClick={surLu}
      >
        J’ai lu
      </button>
    </div>
  );
}

/** La phrase est finie : on la lit au-dessus du dessin qu'elle a fait, puis on passe à la suite. */
export function PhraseFinie({ cle, animationsDesactivees, surSuite }: {
  readonly cle: string | number;
  readonly animationsDesactivees: boolean;
  readonly surSuite: () => void;
}): ReactElement {
  return (
    <div className="phrase-par-dessus">
      <RegleDuMoment moteur="phrase-finie" cle={cle} texte="Lis toute la phrase." animationsDesactivees={animationsDesactivees} />
      <button type="button" className="cible phrase-bouton phrase-bouton--plein" data-action="phrase-suite" onClick={surSuite}>
        La suite
      </button>
    </div>
  );
}
