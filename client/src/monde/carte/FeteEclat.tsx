import type { ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import { eclatDeRegion } from '../eclats.js';
import { regionDansLaPhrase } from '../nom-region.js';
import { PanneauCarte } from './PanneauCarte.js';
import { LIEUX_CARTE } from './modele.js';
import type { LieuCarte } from './modele.js';

const imageEclat = (code: string): string => urlAsset(eclatDeRegion(code).asset);

/** Quatorze Éclats qui tombent derrière la feuille. Des places fixes : rien n'est tiré au sort. */
function PluieDEclats(): ReactElement {
  return <div className="carte-pluie" aria-hidden="true">
    {Array.from({ length: 14 }, (_, rang) => <img key={rang} src={imageEclat(String(LIEUX_CARTE[rang % LIEUX_CARTE.length]!.code))} alt="" draggable={false}
      style={{ left: `${String((rang * 37) % 97)}%`, animationDelay: `${String(-rang * 0.43)}s`, animationDuration: `${String(2.8 + (rang % 4) * 0.5)}s` }} />)}
  </div>;
}

export interface ProprietesFeteEclat {
  readonly lieu: LieuCarte;
  readonly ami: Readonly<{ readonly libelle: string; readonly asset: string }> | null;
  /** Le lieu qui vient de s'ouvrir, s'il y en a un. */
  readonly ouvert: LieuCarte | null;
  readonly calme: boolean;
  readonly surPoser: () => void;
}

/** Un lieu est fini : l'enfant pose son Éclat, qui rejoint la Pierre. */
export function FeteEclat({ lieu, ami, ouvert, calme, surPoser }: ProprietesFeteEclat): ReactElement {
  return <PanneauCarte titre={lieu.rendu.replace(' !', '\u00A0!')} surFermer={surPoser} repere={{ 'data-fete-eclat': String(lieu.code) }} derriere={calme ? null : <PluieDEclats />}>
    <div className="carte-feuille__images" aria-hidden="true">
      <img src={imageEclat(String(lieu.code))} alt="" draggable={false} />
      {ami === null ? null : <img className="carte-feuille__ami" src={urlAsset(ami.asset)} alt="" draggable={false} />}
      <img src={urlAsset(lieu.objet.asset)} alt="" draggable={false} />
    </div>
    <p>Tu gagnes un Éclat pour la Pierre{ami === null ? ` et ${lieu.objet.nom} pour le campement.` : `, ${lieu.objet.nom} pour le campement, et ${ami.libelle} rejoint la bande.`}</p>
    {ouvert === null ? null : <p><strong>Un chemin s’ouvre&nbsp;: {regionDansLaPhrase(ouvert.libelle)}.</strong></p>}
    <button type="button" className="cible carte-bt carte-bt--or" data-poser-eclat={String(lieu.code)} onClick={surPoser}>Poser l’Éclat</button>
  </PanneauCarte>;
}

/** Les six Éclats sont posés : la fin de l'aventure. */
export function FeteFinale({ prenom, calme, surFermer }: { readonly prenom: string; readonly calme: boolean; readonly surFermer: () => void }): ReactElement {
  return <PanneauCarte titre={'La Pierre des Mots brille\u00A0!'} surFermer={surFermer} repere={{ 'data-fete-finale': 'oui' }} derriere={calme ? null : <PluieDEclats />}>
    <p>Tous les mots sont revenus. Le monde a retrouvé ses couleurs. Merci, {prenom}&nbsp;!</p>
    <div className="carte-feuille__images" aria-hidden="true">{LIEUX_CARTE.map((lieu) => <img key={String(lieu.code)} src={imageEclat(String(lieu.code))} alt="" draggable={false} />)}</div>
    <button type="button" className="cible carte-bt carte-bt--or" data-poser-eclat="tous" onClick={surFermer}>Voir le monde</button>
  </PanneauCarte>;
}
