import type { CSSProperties, ReactElement, ReactNode } from 'react';

import type { CodeRegion } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';

interface ProprietesEnteteActivite {
  readonly destination: 'carte' | 'campement' | 'vallee' | 'chemin' | 'cabane' | 'montgolfiere';
  readonly libelleRetour: string;
  readonly nomRetour: string;
  readonly surRetour: () => void;
  readonly children: ReactNode;
  readonly ecoute?: ReactNode;
  readonly progression?: ReactNode;
  readonly className?: string;
  /** T49 : la région de l'exercice, rappelée par son paysage derrière la consigne. */
  readonly region?: CodeRegion;
  /** Le paysage d'un chemin de la Vallée, à la même place : le chemin de l'image. */
  readonly decor?: string;
  /** T94 : reçoit la règle du moment, sous la consigne, dans la même plaque. */
  readonly brancherRegle?: (noeud: HTMLElement | null) => void;
}

/** La sortie et l'écoute entourent la consigne ; aucune commande ne recouvre la scène. */
export function EnteteActivite({
  destination,
  libelleRetour,
  nomRetour,
  surRetour,
  children,
  ecoute,
  progression,
  className = '',
  region,
  brancherRegle,
  decor = region === undefined ? undefined : `assets/decors/regions/${region}.webp`,
}: ProprietesEnteteActivite): ReactElement {
  return (
    <header
      className={`zone-lecture entete-activite ${className}`}
      data-decor-region={region ?? (decor === undefined ? undefined : 'vallee')}
      style={decor === undefined ? undefined : {
        '--decor-region': `url("${urlAsset(decor)}")`,
      } as CSSProperties}
    >
      <button
        type="button"
        className="cible activite-retour"
        data-vers={destination}
        aria-label={nomRetour}
        onClick={surRetour}
      >
        <span aria-hidden="true">←</span>
        <span>{libelleRetour}</span>
      </button>
      <div className="activite-consigne">
        {children}
        {brancherRegle === undefined ? null : <div ref={brancherRegle} className="fente-regle" data-fente-regle="oui" />}
      </div>
      {ecoute}
      {progression}
    </header>
  );
}
