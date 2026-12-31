import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { CodeMoteur } from '@pierre/partage';
import type { CodeMoteurMaths } from '@pierre/partage/mathematiques';

import { useFenteRegle } from './RepereEtape.js';
import './socle.css';

/** Attributs `data-*` que les moteurs exposent aux tests et à l'aide de Gobi. */
type AttributsDonnees = { readonly [cle: `data-${string}`]: string | undefined };

export interface ProprietesDispositionMoteur
  extends AttributsDonnees, Pick<HTMLAttributes<HTMLDivElement>, 'aria-label' | 'role'> {
  /** Un moteur de lecture, ou un moteur de maths (`calcul`, Docs/maths-calcul-premier-jet-2026-10-09.md). */
  readonly moteur: CodeMoteur | CodeMoteurMaths | 'mots-croises' | 'anglais';
  /** Ce qu'on regarde et où l'on agit : le dessin, le plateau, la phrase. */
  readonly scene: ReactNode;
  /** La règle du moment (`RegleDuMoment`). Elle rejoint la consigne dans la plaque de l'en-tête (T94) ; sans en-tête, au-dessus de la scène. */
  readonly regle?: ReactNode;
  /** Vrai quand la « règle » est aussi ce qu'on touche (la phrase à refaire et ses cases) : elle reste près de la scène. */
  readonly regleSurPlace?: boolean;
  /** Ce qu'on prend : couleurs, mots, pièces. À côté de la scène si la place le permet. */
  readonly reserve?: ReactNode;
  /** Messages et retours, sous le reste. */
  readonly pied?: ReactNode;
  /**
   * Sur petit écran, où la page peut défiler : 'contenu' laisse la scène prendre la hauteur de
   * son contenu (grille de cartes, plateau de cases) au lieu de la hauteur fixe du socle.
   */
  readonly hauteurPetitEcran?: 'cadre' | 'contenu';
  /**
   * 'auto' : la réserve passe à côté de la scène quand la place est large.
   * 'empilee' : toujours dessous — pour une réserve en ligne (la phrase à reconstituer).
   */
  readonly disposition?: 'auto' | 'empilee';
}

/**
 * La disposition commune des moteurs (Docs/contrat-socle-activite.md § 4).
 * Elle occupe exactement le cadre de la scène ; ses tailles viennent de socle.css.
 */
export function DispositionMoteur({ moteur, scene, regle, regleSurPlace = false, reserve, pied, hauteurPetitEcran = 'cadre', disposition = 'auto', ...attributs }: ProprietesDispositionMoteur): ReactElement {
  const enTete = useFenteRegle();
  const fente = regleSurPlace ? undefined : enTete;
  const sansRegle = regle === undefined || regle === null;
  return (
    <div {...attributs} className="disposition-moteur" data-moteur={moteur} data-socle="oui"
      data-hauteur-petit-ecran={hauteurPetitEcran} data-disposition-socle={disposition}>
      {sansRegle || fente === null ? null
        : fente === undefined ? <div className="disposition-moteur__regle">{regle}</div>
          : createPortal(regle, fente)}
      <div className="disposition-moteur__scene">{scene}</div>
      {reserve === undefined ? null : <div className="disposition-moteur__reserve">{reserve}</div>}
      {pied === undefined ? null : <div className="disposition-moteur__pied">{pied}</div>}
    </div>
  );
}
