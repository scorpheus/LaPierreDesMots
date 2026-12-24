/**
 * La scène répond aux cordes tendues (T88). Rien ici ne se touche et rien ne se lit : ce sont des dessins,
 * posés sur l'illustration par `lieux.ts`. Les images du dépôt sont des fonds, pas des `<img>` : elles
 * décorent, elles ne portent aucune réponse à reconnaître (seuil de 96 px, contrat du socle § 3).
 */
import type { CSSProperties, ReactElement } from 'react';

import { urlAsset } from '../../api/client.js';
import { Place } from '../../scene-jeu/LieuDuJeu.js';
import type { LieuPaires, ReponsePaires } from './lieux.js';

/** Coquillage et géode manquent au dépôt : deux dessins simples, dont le CSS ouvre les moitiés. */
const DESSINS: Readonly<Partial<Record<ReponsePaires, ReactElement>>> = {
  coquillage: (
    <svg viewBox="0 0 100 90">
      <path className="paires-moitie" d="M10 58C10 78 30 86 50 86C70 86 90 78 90 58C78 66 22 66 10 58Z" fill="#f3c6a2" />
      <circle className="paires-tresor" cx="50" cy="56" r="13" fill="#fffdf6" />
      <path className="paires-moitie paires-moitie--haut" d="M50 56C22 56 8 40 10 26C22 4 78 4 90 26C92 40 78 56 50 56Z M50 54V12M50 54L28 16M50 54L72 16M50 54L14 28M50 54L86 28" fill="#f7a98f" />
    </svg>
  ),
  geode: (
    <svg viewBox="0 0 100 90">
      <path className="paires-tresor" d="M50 12L62 34L84 40L70 58L72 80L50 72L28 80L30 58L16 40L38 34Z" fill="#9c7cf0" />
      <path className="paires-moitie paires-moitie--gauche" d="M52 6C22 6 6 28 8 52C10 76 30 86 50 84L44 62L54 44L44 26Z" fill="#7c7a86" />
      <path className="paires-moitie paires-moitie--droite" d="M52 6C80 8 94 28 92 52C90 76 72 86 50 84L44 62L54 44L44 26Z" fill="#8d8b97" />
    </svg>
  ),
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
