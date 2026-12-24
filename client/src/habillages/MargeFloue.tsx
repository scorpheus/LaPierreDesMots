/**
 * Les marges d'un décor montré en entier : la même image, agrandie et floue, pour que la scène soit
 * pleine sans rien couper de ce que nomme la consigne.
 *
 * Le flou est dessiné UNE fois, dans une toute petite toile que le navigateur agrandit. Un
 * `filter: blur()` se recalculerait à chaque mot qui bouge au-dessus.
 */
import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';

const LARGEUR = 96;
const HAUTEUR = 60;
/** Le dessin déborde de la toile : le flou n'a pas de bord clair. */
const DEBORD = 6;

export function MargeFloue({ image, grisaille }: {
  /** L'image du décor, déjà chargée. */
  readonly image: HTMLImageElement;
  readonly grisaille: number;
}): ReactElement {
  const toile = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const pinceau = toile.current?.getContext('2d') ?? null;
    if (pinceau === null) return;
    pinceau.filter = 'blur(2px)';
    pinceau.drawImage(image, -DEBORD, -DEBORD, LARGEUR + 2 * DEBORD, HAUTEUR + 2 * DEBORD);
  }, [image]);

  return (
    <canvas
      ref={toile}
      width={LARGEUR}
      height={HAUTEUR}
      aria-hidden="true"
      data-decor-marge=""
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        filter: `grayscale(${String(grisaille)})`,
      }}
    />
  );
}
