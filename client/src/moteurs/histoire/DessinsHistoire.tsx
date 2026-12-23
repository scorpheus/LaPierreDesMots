/**
 * Les dessins qui se posent dans le décor à chaque bonne réponse (T82, 23 décembre 2026) : le lapin
 * devant la porte, puis le lapin sur le tapis. Tout est déclaré dans l'exercice (`question.dessin`).
 *
 * La couche est par-dessus `SceneDecor`, jamais dans son cadre : le décor garde sa mesure. Elle
 * reprend la place exacte de l'image (contenue, centrée, trois de large pour deux de haut). Le même
 * dessin posé deux fois change de place : il n'y a jamais deux lapins.
 */
import type { ReactElement } from 'react';
import type { ContenuHistoire, EtatHistoire } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';

export function DessinsHistoire({ contenu, etat, animationsDesactivees }: {
  readonly contenu: ContenuHistoire;
  readonly etat: EtatHistoire;
  readonly animationsDesactivees: boolean;
}): ReactElement | null {
  const poses = new Map<string, NonNullable<ContenuHistoire['questions'][number]['dessin']>>();
  contenu.questions.forEach((question, i) => {
    if (question.dessin !== undefined && (etat.etapes[i]?.finMs ?? null) !== null) {
      poses.set(String(question.dessin.asset), question.dessin);
    }
  });
  if (poses.size === 0) return null;
  return (
    <div className="histoire__dessins" aria-hidden="true">
      <div className="histoire__dessins-cadre">
        {[...poses].map(([asset, dessin]) => (
          <img
            key={`${asset}-${String(dessin.x)}-${String(dessin.bas)}`}
            data-dessin-histoire={asset}
            data-animations={animationsDesactivees ? 'calmes' : 'vives'}
            src={urlAsset(asset)}
            alt=""
            draggable={false}
            style={{ left: `${String(dessin.x)}%`, bottom: `${String(100 - dessin.bas)}%`, width: `${String(dessin.largeur)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
