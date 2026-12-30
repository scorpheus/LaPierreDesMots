import { useState, type ReactElement } from 'react';

import type { CodeCompagnon } from '@pierre/partage';
import type { CodeEffet } from '@pierre/partage/cuisine';
import { urlAsset } from '../api/client.js';
import { PosesDeLAmi, saitBouger, type Geste } from './gestes/Gestes.js';
import { CouchesDePouvoir } from './pouvoirs/CouchesDePouvoir.js';

export interface ProprietesSpriteCompagnon {
  readonly code: CodeCompagnon;
  readonly assetStatique: string;
  readonly classe?: string;
  /** Le pouvoir d'une potion bue à la cuisine, s'il en porte un. */
  readonly pouvoir?: CodeEffet | undefined;
  /** Ce qu'il fait. Absent, ou sous un pouvoir qui épouse sa silhouette : le portrait fixe. */
  readonly geste?: Geste | undefined;
  /** Il fait son geste une fois, puis il attend. */
  readonly uneFois?: boolean;
  readonly rang?: number;
}

/** Le portrait fixe d'un ami, et ses gestes peints posés exactement dessus. */
export function SpriteCompagnon({
  code,
  assetStatique,
  classe = '',
  pouvoir,
  geste,
  uneFois = false,
  rang = 0
}: ProprietesSpriteCompagnon): ReactElement {
  const [prete, fixerPrete] = useState(false);
  const [fini, fixerFini] = useState(false);
  const anime = geste !== undefined && pouvoir === undefined && saitBouger(code) ? code : null;
  return (
    <span
      className={`compagnon-sprite compagnon-sprite--canonique ${classe}`.trim()}
      aria-hidden="true"
      data-compagnon-sprite={code}
      data-pouvoir={pouvoir}
      data-bouge={anime !== null && prete ? 'oui' : undefined}
    >
      <img
        src={urlAsset(assetStatique)}
        alt=""
        draggable={false}
        data-portrait-compagnon={String(code)}
        style={pouvoir === undefined ? { filter: classe.includes('grisaille') ? 'saturate(0)' : 'none' } : undefined}
      />
      {anime === null || geste === undefined ? null : (
        <PosesDeLAmi code={anime} geste={fini ? 'attend' : geste} uneFois={uneFois && !fini} rang={rang}
          surPrete={() => { fixerPrete(true); }} surFini={uneFois ? () => { fixerFini(true); } : undefined} />
      )}
      {pouvoir === undefined ? null : <CouchesDePouvoir effet={pouvoir} image={urlAsset(assetStatique)} />}
    </span>
  );
}
