/** L'image d'une page, comme dans un livre animé : le décor, puis les personnages qui se lèvent. */
import type { CSSProperties, PointerEvent, ReactElement } from 'react';
import type { ImageLivre } from '@pierre/partage/livre';
import { urlAsset } from '../api/client.js';

/** Un ami se dessine plus grand qu'un objet posé près de lui. */
const HAUTEUR = (image: string): number => (/dame-hiver/u.test(image) ? 1.3 : /loup-|ours\b|vache/u.test(image) ? 1.1 : /compagnons|stades/u.test(image) ? 0.92 : 0.66);
export const imageLivre = (image: string): string => urlAsset(`assets/${image}`);

function sauter(e: PointerEvent<HTMLImageElement>): void {
  e.currentTarget.animate([{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-3deg)' }, { transform: 'scale(1.06, .9)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
}

export function Scene({ image, vivante = false, surToucher }: { readonly image: ImageLivre; readonly vivante?: boolean; readonly surToucher?: () => void }): ReactElement {
  return (
    <div className="livre-scene" data-vivante={vivante ? 'oui' : 'non'} aria-hidden="true">
      {image.entier === undefined ? null : <img className="livre-scene__reflet" src={imageLivre(image.decor)} alt="" draggable={false} {...(vivante ? {} : { loading: 'lazy' as const })} />}
      <img className="livre-scene__decor" data-entier={image.entier === undefined ? 'non' : 'oui'} src={imageLivre(image.decor)} alt="" draggable={false} {...(vivante ? {} : { loading: 'lazy' as const })} />
      {image.voile === undefined ? null : <div className="livre-voile" data-voile={image.voile} />}
      <div className="livre-scene__amis">
        {(image.decoupes ?? []).map((decoupe, rang) => (
          <img key={`${decoupe}-${String(rang)}`} src={imageLivre(decoupe)} alt="" draggable={false} data-decoupe={decoupe}
            style={{ '--h': `${String((image.poses?.[rang]?.h ?? HAUTEUR(decoupe)) * 100)}%`, '--rang': rang, ...(image.poses?.[rang]?.y === undefined ? {} : { insetBlockEnd: `${String(image.poses[rang].y * 100)}%` }), ...(image.poses?.[rang]?.l === undefined ? {} : { maxInlineSize: `${String(image.poses[rang].l * 100)}%` }) } as CSSProperties}
            {...(vivante ? { onPointerDown: (e: PointerEvent<HTMLImageElement>) => { sauter(e); surToucher?.(); } } : {})} />
        ))}
      </div>
    </div>
  );
}
