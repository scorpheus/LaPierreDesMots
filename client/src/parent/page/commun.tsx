/** Ce que les onglets de la page des parents partagent : temps écrits, images, barres, lieux. */
import type { ReactElement, ReactNode } from 'react';
import { CHEMINS, estUneSuite, lieuDuChemin, type Chemin, type CodeChemin } from '@pierre/partage/mathematiques';
import type { LieuSuivi } from '@pierre/partage/parent';
import { urlAsset } from '../../api/client.js';
import { notionDeLExercice, notionDe, type Notion } from '../../mathematiques/explications/notions.js';
import { LIEUX_CARTE } from '../../monde/carte/modele.js';

export interface ActionsPage {
  readonly prenom: string;
  /** L'enfant joue pour de vrai : sa partie compte. */
  readonly surJouer: (noeud: string) => void;
  readonly surJouerMaths: (chemin: CodeChemin) => void;
  readonly surExpliquer: (notion: Notion['code']) => void;
}

export const imageLieu = (region: string): string => urlAsset(`assets/decors/regions/${region}.webp`);
export const imageChemin = (chemin: CodeChemin): string => urlAsset(`assets/mathematiques/chemins/${lieuDuChemin(chemin)}.webp`);
export const nomLieu = (region: string): string => LIEUX_CARTE.find((l) => l.code === region)?.libelle ?? region;
export const cheminDe = (code: CodeChemin): Chemin => CHEMINS.find((c) => c.code === code)!;
export const CHEMINS_DE_BASE = CHEMINS.filter((c) => !estUneSuite(c.code));

/** La technique d'une étape de maths, ou la première qu'explique le chemin. */
export function notionDuChemin(code: CodeChemin, rang?: number): Notion | null {
  const { pierres } = cheminDe(code);
  for (const pierre of rang === undefined ? pierres : pierres.slice(rang, rang + 1)) {
    const notion = pierre.exercices[0] === undefined ? null : notionDeLExercice(pierre.exercices[0]);
    if (notion !== null) return notionDe(notion);
  }
  return null;
}

/** Une partie jouée ne s'écrit jamais « 0 min ». */
export const enMinutes = (ms: number): number => (ms <= 0 ? 0 : Math.max(1, Math.round(ms / 60_000)));
export const duree = (minutes: number): string =>
  minutes < 60 ? `${String(minutes)} min` : `${String(Math.floor(minutes / 60))} h ${String(minutes % 60).padStart(2, '0')}`;
export const nombre = (n: number, un: string, plusieurs = `${un}s`): string => `${String(n)} ${n > 1 ? plusieurs : un}`;
const UNE_DECIMALE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
export const enSecondes = (ms: number): string => UNE_DECIMALE.format(ms / 1000);
export const secondes = (ms: number): string => `${enSecondes(ms)} ${ms >= 2000 ? 'secondes' : 'seconde'}`;

export function Barre({ part, maths = false }: { readonly part: number; readonly maths?: boolean }): ReactElement {
  return <span className={maths ? 'pp-barre pp-barre--maths' : 'pp-barre'} aria-hidden="true"><i style={{ inlineSize: `${String(Math.round(part * 100))}%` }} /></span>;
}

export function Mots({ mots }: { readonly mots: readonly string[] }): ReactElement | null {
  return mots.length === 0 ? null : <ul className="pp-mots">{mots.map((mot) => <li key={mot}>{mot}</li>)}</ul>;
}

export function Lieux({ lieux }: { readonly lieux: readonly LieuSuivi[] }): ReactElement {
  return (
    <ul className="pp-lieux">
      {lieux.map(({ region, termines, total }) => (
        <li key={region} data-lieu-parent={region} data-commence={termines > 0 ? 'oui' : 'non'}>
          <img src={imageLieu(region)} alt="" loading="lazy" />
          <b>{nomLieu(region)}</b>
          <Barre part={total === 0 ? 0 : termines / total} />
          <span>{total > 0 && termines >= total ? 'Fini' : termines === 0 ? 'Pas encore' : `${nombre(termines, 'exercice')} sur ${String(total)}`}</span>
        </li>
      ))}
    </ul>
  );
}

export function Carte({ image, titre, texte, children }: { readonly image: string; readonly titre: string; readonly texte: string; readonly children: ReactNode }): ReactElement {
  return <article className="pp-carte"><img src={image} alt="" loading="lazy" /><div><h3>{titre}</h3><p>{texte}</p>{children}</div></article>;
}
