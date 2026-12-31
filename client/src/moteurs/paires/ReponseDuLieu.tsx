/**
 * La scène répond aux cordes tendues (T88). Rien ici ne se touche et rien ne se lit : ce sont des dessins,
 * posés sur l'illustration par `lieux.ts`. Les images du dépôt sont des fonds, pas des `<img>` : elles
 * décorent, elles ne portent aucune réponse à reconnaître (seuil de 96 px, contrat du socle § 3).
 */
import type { CSSProperties, ReactElement } from 'react';

import { urlAsset } from '../../api/client.js';
import { Place } from '../../scene-jeu/LieuDuJeu.js';
import type { LieuPaires, ReponsePaires } from './lieux.js';

/** Fermé puis ouvert : deux dessins peints l'un sur l'autre, le CSS passe du premier au second. */
const Ouvrable = ({ ferme, ouvert }: { readonly ferme: string; readonly ouvert: string }): ReactElement => (
  <span className="paires-ouvrable">{[ferme, ouvert].map((nom, rang) => (
    <i key={nom} data-etat={rang === 0 ? 'ferme' : 'ouvert'} style={{ backgroundImage: `url("${urlAsset(`assets/decoupes/${nom}.webp`)}")` }} />))}</span>
);
const DESSINS: Readonly<Partial<Record<ReponsePaires, ReactElement>>> = {
  coquillage: <Ouvrable ferme="coquillage" ouvert="coquillage-ouvert" />,
  geode: <Ouvrable ferme="geode" ouvert="geode-ouverte" />,
  carte: <><i className="paires-dos" /><i className="paires-face">★</i></>,
};

export function ReponseDuLieu({ lieu, trouvees, total }: {
  readonly lieu: LieuPaires;
  readonly trouvees: number;
  readonly total: number;
}): ReactElement {
  const fond = (rang: number): CSSProperties | undefined => {
    const image = lieu.images?.[rang];
    return image === undefined ? undefined : { backgroundImage: `url("${urlAsset(image)}")` };
  };
  const [depart, arrivee] = lieu.places;
  if (lieu.reponse === 'traversee' && depart !== undefined && arrivee !== undefined) {
    const part = total === 0 ? 0 : trouvees / total;
    return (
      <Place point={[depart[0] + (arrivee[0] - depart[0]) * part, depart[1] + (arrivee[1] - depart[1]) * part]}
        largeur={lieu.largeur} ancre="pied" className="paires-reponse" data-reponse="traversee" data-ouverte="oui">
        <span className="paires-image" style={fond(0)} />
      </Place>
    );
  }
  return (
    <>
      {lieu.places.slice(0, total).map((point, rang) => (
        <Place key={point.join()} point={point} largeur={lieu.largeur} ancre={lieu.reponse === 'bete' ? 'pied' : 'milieu'}
          className="paires-reponse" data-reponse={lieu.reponse} data-ouverte={rang < trouvees ? 'oui' : 'non'}>
          {DESSINS[lieu.reponse] ?? <span className="paires-image" style={fond(rang)} />}
        </Place>
      ))}
    </>
  );
}
