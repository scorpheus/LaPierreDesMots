/**
 * LE DÉCOR PORTE LE JEU — T88 (Docs/francais-refonte-proposition-2026-12-24.md), 24 décembre 2026.
 *
 * Le parent : « il y a même des décors qui étaient prévus à mettre des choses dedans, qui pour l'instant
 * ne servent que de décor qui se colorie ». Une syllabe se pose donc sur le socle DESSINÉ, une image dans la
 * case DESSINÉE. Toutes les illustrations font 3:2 et `SceneDecor` (ajustement « contenir ») les montre
 * entières, centrées : ce calque occupe exactement le même rectangle, et ses enfants se placent en pour cent
 * de l'illustration (`Place`), quel que soit l'écran.
 *
 * Il ne mesure rien, ne connaît aucune règle et laisse passer le doigt : seuls ses enfants se touchent.
 */
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import './scene-jeu.css';

/** Un point de l'illustration, en pour cent de sa largeur et de sa hauteur. */
export type PointDuLieu = readonly [x: number, y: number];

export function LieuDuJeu({ children, secousse = 0, plein = false, animationsDesactivees }: {
  readonly children: ReactNode;
  /** Le rang de la dernière erreur : le lieu secoue une fois, « tutut » (T89). Zéro : jamais. */
  readonly secousse?: number;
  /** Petit écran : le calque prend toute la hauteur de la scène, au-delà de l'illustration. */
  readonly plein?: boolean;
  readonly animationsDesactivees: boolean;
}): ReactElement {
  return (
    <div className="lieu-du-jeu" data-lieu-du-jeu="oui">
      {/* Deux noms qui alternent relancent l'animation sans remonter ce que l'enfant tient. */}
      <div className="lieu-du-jeu__cadre" data-plein={plein ? 'oui' : undefined}
        data-secousse={secousse === 0 || animationsDesactivees ? 'non' : secousse % 2 === 0 ? 'paire' : 'impaire'}>
        {children}
      </div>
    </div>
  );
}

/** Pose son contenu sur le dessin. `ancre` : ce qui touche le point, le milieu ou le pied (un animal, un objet). */
export function Place({ point, largeur, ancre = 'milieu', ordre, className, children, ...donnees }: {
  readonly point: PointDuLieu;
  /** En pour cent de la largeur du lieu, ou une longueur CSS. Sans elle, le contenu garde sa taille. */
  readonly largeur?: number | string;
  readonly ancre?: 'milieu' | 'pied';
  readonly ordre?: number;
  readonly className?: string;
  readonly children?: ReactNode;
} & { readonly [cle: `data-${string}`]: string | undefined }): ReactElement {
  const style: CSSProperties = {
    insetInlineStart: `${String(point[0])}%`,
    insetBlockStart: `${String(point[1])}%`,
    ...(largeur === undefined ? {} : { inlineSize: typeof largeur === 'number' ? `${String(largeur)}%` : largeur }),
    ...(ordre === undefined ? {} : { zIndex: ordre }),
  };
  return (
    <div {...donnees} className={`place-du-lieu${className === undefined ? '' : ` ${className}`}`} data-ancre={ancre} style={style}>
      {children}
    </div>
  );
}
