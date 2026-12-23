import type { ReactElement } from 'react';
import type { EtatGobi, StadeGobi } from '@pierre/partage/monde';
import { prochainStade } from '@pierre/partage/monde';

import { urlAsset } from '../../api/client.js';
import { assetDeStadeGobi, PortraitDeGobi } from '../../composants/Gobi.js';

/** « Encore 3 lettres et Gobi grandit ! » : la même phrase au coffre et au campement. */
export function phraseDeGobi(gobi: EtatGobi, stades: readonly StadeGobi[]): string {
  const suivant = prochainStade(gobi, stades);
  if (suivant === null) return 'Gobi est au plus haut !';
  const reste = Math.max(1, suivant.formesRestantes);
  return `Encore ${String(reste)} lettre${reste > 1 ? 's' : ''} et Gobi grandit !`;
}

/** Gobi aujourd'hui, et les dix Gobi : ceux qui viennent restent en ombre. */
export function OngletGobi({ gobi, stades }: {
  readonly gobi: EtatGobi;
  readonly stades: readonly StadeGobi[];
}): ReactElement {
  const rang = stades.find((stade) => stade.code === gobi.stade)?.rang ?? 1;
  return (
    <>
      <PortraitDeGobi stade={gobi.stade} alt="Gobi aujourd’hui" classe="coffre-gobi" />
      <h2>{stades.length === 0 ? null : phraseDeGobi(gobi, stades)}</h2>
      <ol className="coffre-stades">
        {stades.map((stade) => (
          <li key={stade.code} data-evolution-stade={stade.code} data-stade-acquis={stade.rang <= rang ? 'oui' : 'non'}
            data-stade-actuel={stade.rang === rang ? 'oui' : 'non'}
            aria-label={`Gobi ${String(stade.rang)} sur ${String(stades.length)}${stade.rang <= rang ? '' : ', à découvrir'}`}>
            <img src={urlAsset(assetDeStadeGobi(stade.code))} alt="" draggable={false} />
          </li>
        ))}
      </ol>
    </>
  );
}
