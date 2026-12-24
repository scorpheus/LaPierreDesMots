/**
 * Ce qui habille un mot à attraper et ce qui le reçoit — T88. Du dessin seulement : aucune règle, aucun geste,
 * et rien ici ne porte le mot (il reste immobile, sur parchemin, dans son bouton).
 */
import type { CSSProperties, ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import type { Habit, LieuAttrape } from './lieux.js';

/** Autour du bouton : la queue du poisson, les ailes, la tige, la traînée. Seul l'habit bouge. */
export function HabitDeCible({ habit, vivant, delai = 0 }: {
  readonly habit: Habit;
  readonly vivant: boolean;
  /** Décalage de l'animation, en ms, pour que tous ne bougent pas ensemble. */
  readonly delai?: number;
}): ReactElement {
  return (
    <span aria-hidden="true" className="attrape-habit" data-habit={habit} data-derive={vivant ? 'oui' : 'non'}
      style={{ '--habit-delai': `-${String(delai)}ms` } as CSSProperties}>
      {habit === 'poisson' ? (
        <>
          <svg className="attrape-queue" viewBox="0 0 40 60" preserveAspectRatio="none"><path d="M40 30 4 4C12 22 12 38 4 56Z" /></svg>
          <svg className="attrape-nageoire" viewBox="0 0 60 20" preserveAspectRatio="none"><path d="M4 20C14 2 34 0 56 6L48 20Z" /></svg>
        </>
      ) : habit === 'luciole' ? (
        [0, 1].map((cote) => (
          <svg key={cote} className="attrape-aile" data-cote={cote === 0 ? 'debut' : 'fin'} viewBox="0 0 44 60" preserveAspectRatio="none">
            <path d="M44 34C30 6 6 0 4 18 2 34 20 44 44 40Z" /><path d="M44 40C28 40 12 44 14 54 18 62 36 56 44 46Z" />
          </svg>
        ))
      ) : habit === 'feuille' ? (
        <>
          <svg className="attrape-tige" viewBox="0 0 40 40" preserveAspectRatio="none"><path d="M40 6C26 10 14 20 5 35" /></svg>
          <svg className="attrape-pointe" viewBox="0 0 30 40" preserveAspectRatio="none"><path d="M0 2C12 6 24 18 28 38 16 38 6 36 0 30Z" /></svg>
        </>
      ) : (
        <>
          <svg className="attrape-trainee" viewBox="0 0 60 40" preserveAspectRatio="none"><path d="M60 6 2 14 60 20ZM60 22 14 31 60 36Z" /></svg>
          <Etoile className="attrape-etoile" />
        </>
      )}
    </span>
  );
}

function Etoile({ className }: { readonly className: string }): ReactElement {
  return <svg aria-hidden="true" className={className} viewBox="0 0 48 48"><path d="M24 3 30 17 45 18.500 33.500 28 37 43 24 35 11 43 14.500 28 3 18.500 18 17Z" /></svg>;
}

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
        {genre === 'nid' ? <img src={urlAsset('assets/decoupes/nid-feuilles.webp')} alt="" draggable={false} />
          : genre === 'seau' ? (
            <svg viewBox="0 0 100 100">
              <path d="M16 34C18-4 82-4 84 34" fill="none" />
              <path d="M12 34H88L78 94H22Z" fill="#8fb7c9" /><path d="M17 62H83L81 74H19Z" fill="#5f8ea4" />
              <ellipse cx="50" cy="34" rx="38" ry="9" fill="#3f7fa6" />
            </svg>
          ) : (
            <svg viewBox="0 0 100 100">
              <path d="M34 16C34-2 66-2 66 16" fill="none" />
              <rect x="24" y="14" width="52" height="12" rx="4" fill="#7a5a2c" />
              <rect x="28" y="26" width="44" height="56" fill={mots.length === 0 ? '#fff3c4' : '#ffe45c'} className="attrape-verre" />
              <rect x="20" y="82" width="60" height="12" rx="4" fill="#7a5a2c" />
            </svg>
          )}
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
      <Etoile className="attrape-etoile-allumee" />
      <span>{libelle}</span>
    </span>
  );
}
