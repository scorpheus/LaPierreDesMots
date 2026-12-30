import { useState } from 'react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import type { PointInteraction } from '@pierre/partage';

import { noterVisitePointCampement, urlAsset } from '../../api/client.js';
import { useEtatJeu, useServices } from '../../etat/services.js';
import { direTexte } from '../../services/voix-navigateur.js';
import { animationDuPoint, classeAnimation } from '../animations-campement.js';
import { IMAGE_CAMPEMENT_COUCHE, IMAGE_CAMPEMENT_DEBOUT, IMAGE_MARMITE_COUCHE, IMAGE_MARMITE_DEBOUT, REPERE_COUCHE, REPERE_DEBOUT } from './decor.js';
import { mesures } from './mesures.js';
import { pointTouche } from './toucher.js';

interface Etincelles {
  readonly cle: number;
  readonly x: number;
  readonly y: number;
  readonly point: PointInteraction | null;
}

/**
 * Le dessin en plein écran. Un nom écrit veut dire « ici, il y a quelque chose » ; partout ailleurs, un
 * toucher fait des étincelles et n'ouvre rien (R11, R14). Les objets peints gardent leur mouvement, leur
 * son ou leur réplique, sans bouton caché sous le dessin.
 */
export function SceneCampement({ points, children }: {
  readonly points: readonly PointInteraction[];
  readonly children: ReactNode;
}): ReactElement {
  const services = useServices();
  const profil = useEtatJeu((etat) => etat.profil);
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const [etincelles, fixerEtincelles] = useState<Etincelles | null>(null);

  const toucher = (evenement: MouseEvent<HTMLDivElement>): void => {
    if ((evenement.target as Element).closest('button') !== null) return;
    const cadre = evenement.currentTarget.getBoundingClientRect();
    if (cadre.width === 0) return;
    const debout = cadre.height > cadre.width;
    const [largeur, hauteur] = debout ? REPERE_DEBOUT : REPERE_COUCHE;
    const x = (evenement.clientX - cadre.left) * largeur / cadre.width;
    const y = (evenement.clientY - cadre.top) * hauteur / cadre.height;
    const point = pointTouche(points, x, y, debout);
    fixerEtincelles((avant) => ({ cle: (avant?.cle ?? 0) + 1, x, y, point }));
    if (point === null) return;
    // Rien ici ne peut échouer aux yeux de l'enfant : un son muet ou un journal absent se taisent.
    if (profil !== null) void noterVisitePointCampement(profil.id, point.id).catch(() => undefined);
    if (point.reaction === 'replique') void direTexte(services.voix, point.libelle, point.replique, 'gobi');
    else void services.audio.jouerEffet('depot-correct', { volume: 0.4 }).catch(() => undefined);
  };

  return (
    <div className="campement-scene" data-scene="campement" data-points={String(points.length)}>
      <div className="campement-plan" data-interaction="libre" onClick={toucher}>
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet={urlAsset(IMAGE_CAMPEMENT_COUCHE)} />
          <img className="campement-decor" data-decor-campement="peint" src={urlAsset(IMAGE_CAMPEMENT_DEBOUT)} alt=""
            decoding="sync" fetchPriority="high" draggable={false} />
        </picture>
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet={urlAsset(IMAGE_MARMITE_COUCHE)} />
          <img className="campement-marmite" src={urlAsset(IMAGE_MARMITE_DEBOUT)} alt="" draggable={false} />
        </picture>
        <div className={calme ? 'campement-ambiant campement-ambiant--calme' : 'campement-ambiant'} aria-hidden="true">
          {(['feu', 'papillon'] as const).map((nom) => (
            <span key={nom} className={`campement-sprite campement-sprite--${nom}`} data-sprite-campement={nom}
              style={{ backgroundImage: `url("${urlAsset(`assets/campement/animations/${nom}.png`)}")` }} />
          ))}
        </div>
        {children}
        {etincelles === null ? null : (
          <span key={etincelles.cle} aria-hidden="true" data-effet-campement={etincelles.point?.id ?? 'herbe'}
            className={`campement-effet${calme || etincelles.point === null ? '' : ` ${classeAnimation(animationDuPoint(etincelles.point.id))}`}`}
            style={mesures({ x: etincelles.x, y: etincelles.y })}>
            {Array.from({ length: 6 }, (_, rang) => (
              <span key={rang} data-etincelle="oui" className="campement-etincelle"
                onAnimationEnd={rang === 5 && !calme ? () => { fixerEtincelles(null); } : undefined}>✦</span>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
