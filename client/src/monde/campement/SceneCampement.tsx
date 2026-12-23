import { useState } from 'react';
import type { CSSProperties, MouseEvent, ReactElement, ReactNode } from 'react';
import type { PointInteraction } from '@pierre/partage';

import { noterVisitePointCampement, urlAsset } from '../../api/client.js';
import { useEtatJeu, useServices } from '../../etat/services.js';
import { direTexte } from '../../services/voix-navigateur.js';
import { animationDuPoint, classeAnimation } from '../animations-campement.js';
import { IMAGE_CAMPEMENT_COUCHE, IMAGE_CAMPEMENT_DEBOUT, POTAGER_POSE } from './decor.js';
import type { Place } from './decor.js';
import { pointTouche } from './toucher.js';

/** Les mesures du dessin passent à la feuille en variables : elle seule connaît l'échelle et le format. */
export function mesures(valeurs: Readonly<Record<string, number>>): CSSProperties {
  return Object.fromEntries(Object.entries(valeurs).map(([nom, valeur]) => [`--${nom}`, valeur])) as CSSProperties;
}

export function mesuresDePlace(place: Place): CSSProperties {
  return mesures({ xd: place.debout[0], yd: place.debout[1], xc: place.couche[0], yc: place.couche[1], h: place.hauteur });
}

/** Le lit de terre du jardin des maths et ses légumes, en attendant les images peintes. */
function Potager(): ReactElement {
  const terre = { backgroundImage: `url("${urlAsset('assets/mathematiques/chemins/jardin.webp')}")` };
  const legume = (nom: string, x: number): ReactElement => (
    <span key={`${nom}-${String(x)}`} className={`campement-potager__legume campement-potager__legume--${nom}`}
      style={{ ...mesures({ x }), backgroundImage: `url("${urlAsset(`assets/mathematiques/chemins/objet-${nom}.webp`)}")` }} />
  );
  return (
    <div className="campement-potager" data-potager="pose" aria-hidden="true">
      <span className="campement-potager__bac" style={terre} />
      {[100, 230, 360].map((x) => legume('salade', x))}
      {[500, 570, 640, 710].map((x) => legume('carotte', x))}
      <span className="campement-potager__bac campement-potager__bac--devant" style={terre} />
    </div>
  );
}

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
    const x = (evenement.clientX - cadre.left) * 1586 / cadre.width;
    const y = (evenement.clientY - cadre.top) * 992 / cadre.height;
    const point = pointTouche(points, x, y);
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
          <source media="(min-aspect-ratio: 3/2)" srcSet={urlAsset(IMAGE_CAMPEMENT_COUCHE)} />
          <img className="campement-decor" data-decor-campement="v6-raster" src={urlAsset(IMAGE_CAMPEMENT_DEBOUT)} alt=""
            decoding="sync" fetchPriority="high" draggable={false} />
        </picture>
        {POTAGER_POSE ? <Potager /> : null}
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
