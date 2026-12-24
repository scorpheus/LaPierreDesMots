/**
 * Ce que la phrase fait à l'image (T88). Il montre un tableau déjà calculé (`tableauDe`) et ne connaît ni
 * phrase, ni règle. Rien ne s'y touche : les mots sont au-dessus et à côté.
 */
import type { CSSProperties, ReactElement } from 'react';

import { urlAsset } from '../../api/client.js';
import { LieuDuJeu, Place } from '../../scene-jeu/LieuDuJeu.js';
import { DessinTrace } from './DessinsTraces.js';
import { DESSINS } from './mises-en-scene.js';
import type { ActeurEnScene, Dessin, TableauDePhraseVivante } from './mises-en-scene.js';

/** Les ronds du nuage de pensée : centre et rayon, dans une boîte 300 × 200. */
const RONDS = [[78, 62, 44], [132, 46, 40], [186, 46, 40], [232, 74, 42], [244, 116, 38], [204, 146, 36], [150, 152, 36], [94, 148, 38], [56, 112, 40]] as const;

/** Une question ne raconte rien : elle se pense. Tout ce qu'elle nomme est dans ce nuage. */
function Bulle({ fonds }: { readonly fonds: TableauDePhraseVivante['fonds'] }): ReactElement {
  return (
    <svg className="phrase-bulle" data-bulle-question="oui" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
      <g stroke="#1b2440" strokeWidth={5}>
        {RONDS.map(([x, y, r]) => <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r={r} />)}
        <circle cx={278} cy={166} r={9} /><circle cx={291} cy={184} r={5} />
      </g>
      <g fill={fonds.includes('neige') ? '#cfe3f2' : '#fffaf0'}>
        {RONDS.map(([x, y, r]) => <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r={r} />)}
        <path d="M78 62L186 46L244 100L204 146L94 148L56 112z" />
        <circle cx={278} cy={166} r={9} /><circle cx={291} cy={184} r={5} />
      </g>
    </svg>
  );
}

function ImageDuDessin({ dessin }: { readonly dessin: Dessin }): ReactElement {
  if ('trace' in dessin) return <DessinTrace nom={dessin.trace} />;
  const { dessous } = dessin;
  return (
    <>
      {dessous === undefined ? null : (
        <span className="phrase-dessin__dessous" style={{
          background: dessous.fond, insetInlineStart: `${String(dessous.boite[0])}%`, insetBlockStart: `${String(dessous.boite[1])}%`,
          inlineSize: `${String(dessous.boite[2])}%`, blockSize: `${String(dessous.boite[3])}%`,
        }} />
      )}
      <img className="phrase-dessin__image" data-fondu={dessin.fondu === true ? 'oui' : undefined} src={urlAsset(dessin.image)} alt="" draggable={false}
        style={dessin.decoupe === undefined ? undefined : { clipPath: dessin.decoupe }} />
    </>
  );
}

function ActeurVisible({ acteur }: { readonly acteur: ActeurEnScene }): ReactElement {
  if (acteur.etat === 'attendu') {
    return (
      <Place point={acteur.point} largeur={acteur.largeur} ancre="pied" className="phrase-acteur" data-acteur={acteur.id} data-etat-acteur="attendu">
        <span className="phrase-attente lieu-nait" />
      </Place>
    );
  }
  return (
    <Place point={acteur.point} largeur={acteur.largeur} ancre="pied" className="phrase-acteur"
      data-acteur={acteur.id} data-etat-acteur="la" data-dessin={acteur.dessin} data-aspect={acteur.aspect} data-geste={acteur.geste ?? undefined}>
      <span className="phrase-entree" data-entree={acteur.entree}>
        <span className="phrase-geste">
          <span className="phrase-dessin" style={acteur.miroir ? { transform: 'scaleX(-1)' } satisfies CSSProperties : undefined}>
            <ImageDuDessin dessin={DESSINS[acteur.dessin]} />
          </span>
        </span>
      </span>
    </Place>
  );
}

export function SceneDeLaPhrase({ tableau, question, secousse, animationsDesactivees }: {
  readonly tableau: TableauDePhraseVivante;
  /** La phrase est une question : tout se joue dans la bulle. */
  readonly question: boolean;
  readonly secousse: number;
  readonly animationsDesactivees: boolean;
}): ReactElement {
  const bulle = question && tableau.acteurs.length + tableau.fonds.length > 0;
  return (
    <div className="phrase-vivante" data-scene-phrase="oui" data-question={question ? 'oui' : 'non'}
      data-animations={animationsDesactivees ? 'calmes' : 'vives'} aria-hidden="true">
      <LieuDuJeu secousse={secousse} animationsDesactivees={animationsDesactivees}>
        {/* L'ordre dit la profondeur : le ciel, les acteurs, puis ce qui tombe devant eux. */}
        {bulle ? <Bulle fonds={tableau.fonds} /> : tableau.fonds.map((fond) => <span key={fond} className="phrase-fond" data-fond={fond} />)}
        {tableau.acteurs.map((acteur) => <ActeurVisible key={`${acteur.id}-${acteur.etat}`} acteur={acteur} />)}
        {tableau.fonds.filter((fond) => fond === 'pluie' || fond === 'neige').map((fond) => (
          <span key={fond} className="phrase-chute" data-chute={fond} data-dans-la-bulle={bulle ? 'oui' : 'non'} />
        ))}
      </LieuDuJeu>
    </div>
  );
}
