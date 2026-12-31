/**
 * Ce qui habille un mot à attraper et ce qui le reçoit — T88. Du dessin seulement : aucune règle, aucun geste,
 * et rien ici ne porte le mot (il reste immobile, sur parchemin, dans son bouton).
 */
import type { CSSProperties, ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import type { Habit, LieuAttrape } from './lieux.js';

const fond = (nom: string): string => `url("${urlAsset(`assets/decoupes/${nom}.webp`)}")`;

/** Autour du bouton : le poisson et la feuille l'entourent, la luciole et l'étoile s'y posent. Seul l'habit bouge. */
export function HabitDeCible({ habit, peint, vivant, delai = 0 }: {
  readonly habit: Habit;
  /** Le dessin de cet habit (`LieuAttrape.peints`). */
  readonly peint: string;
  readonly vivant: boolean;
  /** Décalage de l'animation, en ms, pour que tous ne bougent pas ensemble. */
  readonly delai?: number;
}): ReactElement {
  return (
    <span aria-hidden="true" className="attrape-habit" data-habit={habit} data-derive={vivant ? 'oui' : 'non'}
      style={{ '--habit-delai': `-${String(delai)}ms`, '--peint': fond(peint) } as CSSProperties} />
  );
}

const CONTENANTS: Readonly<Record<NonNullable<LieuAttrape['recolte']>, string>> = { nid: 'nid-feuilles', seau: 'seau', lanterne: 'bocal-lanterne' };

/** Le seau, la lanterne ou le nid, et les mots déjà pris. Hauteur fixe : la grille ne bouge jamais. */
export function Recolte({ genre, mots, arrivant, hauteur, animationsDesactivees }: {
  readonly genre: NonNullable<LieuAttrape['recolte']>;
  readonly mots: readonly { readonly id: string; readonly libelle: string }[];
  /** Le mot qui vole encore vers la récolte : son étiquette attend son arrivée. */
  readonly arrivant: string | null;
  readonly hauteur: number;
  readonly animationsDesactivees: boolean;
}): ReactElement {
  return (
    <div className="attrape-recolte" data-recolte={genre} style={{ blockSize: `${String(hauteur)}px` }}>
      <div className="attrape-contenant" aria-hidden="true"
        key={arrivant ?? 'calme'} data-recoit={arrivant === null || animationsDesactivees ? 'non' : 'oui'}>
        <img src={urlAsset(`assets/decoupes/${CONTENANTS[genre]}.webp`)} alt="" draggable={false} data-contenant={genre} data-plein={mots.length === 0 ? 'non' : 'oui'} />
      </div>
      <ul className="attrape-mots-pris" aria-label="Les mots attrapés">
        {mots.map((mot) => (
          <li key={mot.id} data-mot-pris={mot.id} data-arrive={mot.id === arrivant && !animationsDesactivees ? 'oui' : 'non'}>
            {mot.libelle}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** L'étoile attrapée reste dans le ciel, avec son mot, à la place qu'elle avait. */
export function EtoilePrise({ id, libelle, arrive }: {
  readonly id: string; readonly libelle: string; readonly arrive: boolean;
}): ReactElement {
  return (
    <span className="attrape-etoile-prise" data-mot-pris={id} data-arrive={arrive ? 'oui' : 'non'}>
      <span className="attrape-etoile-allumee" style={{ backgroundImage: fond('prise-etoile') }} />
      <span>{libelle}</span>
    </span>
  );
}
