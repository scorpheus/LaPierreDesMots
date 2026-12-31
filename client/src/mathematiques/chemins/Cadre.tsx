/** Ce que les quatre écrans des chemins partagent : l'en-tête du français et le paysage qui se recolore. */
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { CodeChemin } from '@pierre/partage/mathematiques';
import { ROLE_QUESTION } from '../../activite/Question.js';
import { EnteteActivite } from '../../composants/activite/EnteteActivite.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { cheminDuPaysage, imagePaysage } from './dessins.js';

export function EnteteChemin({ vers, libelle, nom, surRetour, chemin, consigne, suivi, brancherRegle }: {
  readonly vers: 'carte' | 'vallee' | 'chemin'; readonly libelle: string; readonly nom: string; readonly surRetour: () => void;
  readonly chemin: CodeChemin | null; readonly consigne: string; readonly suivi?: ReactNode;
  readonly brancherRegle?: (noeud: HTMLElement | null) => void;
}): ReactElement {
  return (
    <EnteteActivite className="barre-consigne" destination={vers} libelleRetour={libelle} nomRetour={nom} surRetour={surRetour}
      {...(chemin === null ? {} : { decor: cheminDuPaysage(chemin) })}
      {...(brancherRegle === undefined ? {} : { brancherRegle })}
      progression={<div className="entete-suivi">{suivi}</div>}>
      <p className="activite-consigne-texte" {...ROLE_QUESTION}><TexteColore texte={consigne} /></p>
    </EnteteActivite>
  );
}

/** Le paysage gris reprend ses couleurs à mesure que l'enfant réussit : c'est la barre de progression. */
export const PaysageChemin = ({ chemin, part }: { readonly chemin: CodeChemin; readonly part: number }): ReactElement => <PaysageGris url={imagePaysage(chemin)} part={part} />;
export function PaysageGris({ url, part }: { readonly url: string; readonly part: number }): ReactElement {
  const image = { backgroundImage: `url("${url}")` };
  return (
    <div className="chemin-paysage" aria-hidden="true" data-part={part.toFixed(2)}>
      <div className="chemin-paysage__gris" style={image} />
      <div className="chemin-paysage__couleur" style={{ ...image, '--part': `${String(Math.round(part * 109))}%` } as CSSProperties} />
    </div>
  );
}

export const TRACE_ETOILE = 'm24 4 6.200 12.700 13.900 2-10 9.800 2.300 13.900L24 35.800l-12.400 6.600 2.300-13.900-10-9.800 13.900-2z';
/** `arrivee` : quand la première étoile gagnée se pose, puis le temps entre deux. Sans elle, tout est déjà là. */
export function Etoiles({ nombre, arrivee }: { readonly nombre: number; readonly arrivee?: { readonly debutMs: number; readonly pasMs: number } | undefined }): ReactElement {
  return (
    <span className="chemin-etoiles" role="img" aria-label={`${String(nombre)} étoile${nombre > 1 ? 's' : ''} sur 3`} data-etoiles={String(nombre)}>
      {[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 48 48" aria-hidden="true"
        {...(arrivee === undefined || i >= nombre ? {} : { className: 'chemin-etoile-arrive', style: { '--delai': `${String(arrivee.debutMs + i * arrivee.pasMs)}ms` } as CSSProperties })}><path d={TRACE_ETOILE}
        fill={i < nombre ? 'var(--soleil)' : '#ffffffcc'} stroke="var(--trait)" strokeWidth="3.500" strokeLinejoin="round" /></svg>)}
    </span>
  );
}
