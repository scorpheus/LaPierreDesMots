import type { ReactElement } from 'react';

import type { CodeCompagnon } from '@pierre/partage';
import type { CodeEffet } from '@pierre/partage/cuisine';
import { urlAsset } from '../api/client.js';
import { CouchesDePouvoir } from './pouvoirs/CouchesDePouvoir.js';

export interface ProprietesSpriteCompagnon {
  readonly code: CodeCompagnon;
  readonly assetStatique: string;
  readonly classe?: string;
  /** Le pouvoir d'une potion bue à la cuisine, s'il en porte un. */
  readonly pouvoir?: CodeEffet | undefined;
}

/** Portrait statique sur lequel l’atlas normalisé peut se poser sans déplacer l’ancre. */
export function SpriteCompagnon({
  code,
  assetStatique,
  classe = '',
  pouvoir
}: ProprietesSpriteCompagnon): ReactElement {
  return (
    <span
      className={`compagnon-sprite compagnon-sprite--canonique ${classe}`.trim()}
      aria-hidden="true"
      data-compagnon-sprite={code}
      data-pouvoir={pouvoir}
    >
      <img
        src={urlAsset(assetStatique)}
        alt=""
        draggable={false}
        data-portrait-compagnon={String(code)}
        style={pouvoir === undefined ? { filter: classe.includes('grisaille') ? 'saturate(0)' : 'none' } : undefined}
      />
      {pouvoir === undefined ? null : <CouchesDePouvoir effet={pouvoir} image={urlAsset(assetStatique)} />}
    </span>
  );
}
