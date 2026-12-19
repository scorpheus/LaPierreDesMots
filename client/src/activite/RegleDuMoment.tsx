/**
 * LA RÈGLE DU MOMENT, COMMUNE AUX MOTEURS — T30 (Docs/tableau-retours.md), 19 décembre 2026.
 *
 * Le parent, en regardant son enfant jouer : la cible de l'étape, écrite en petit dans la pastille
 * sous la consigne, n'était pas vue ; au coloriage, « la règle juste au-dessus des pastilles de
 * couleurs, ça marche bien, il l'a trouvé tout de suite ». La règle est donc grande, en jaune vif,
 * et collée à ce que l'enfant va toucher. La pastille de la barre ne garde que le rang de l'étape.
 *
 * Style : `.regle-du-moment` (questions.css).
 */
import type { ReactElement } from 'react';

import { TexteColore } from '../lecture/TexteColore.js';
import { CadreQuestion } from './Question.js';

export interface ProprietesRegleDuMoment {
  /** Le code du moteur, publié dans `data-regle-du-moment`. */
  readonly moteur: string;
  /** Ce qui identifie l'étape : quand elle change, le cadre s'allume. */
  readonly cle: string | number;
  readonly texte: string;
  readonly animationsDesactivees: boolean;
}

export function RegleDuMoment({ moteur, cle, texte, animationsDesactivees }: ProprietesRegleDuMoment): ReactElement {
  return (
    <CadreQuestion
      cle={cle}
      animationsDesactivees={animationsDesactivees}
      className="regle-du-moment"
      data-regle-du-moment={moteur}
      role="status"
      aria-live="polite"
    >
      <TexteColore texte={texte} />
    </CadreQuestion>
  );
}
