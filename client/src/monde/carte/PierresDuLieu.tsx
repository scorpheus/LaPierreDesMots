import type { ReactElement } from 'react';
import type { CodeRegion, IdNoeud } from '@pierre/partage';
import type { DestinationRegion } from './modele.js';
import { TroisEtoiles } from './pictos.js';

export interface ProprietesPierresDuLieu {
  readonly destination: DestinationRegion;
  readonly occupe: boolean;
  readonly surJouer: () => void;
  readonly surRevisiter: (code: CodeRegion, noeud: IdNoeud) => void;
}

/** Un rond par exercice du lieu : réussi, il se rejoue (T51) ; le prochain se joue ; les autres attendent. */
export function PierresDuLieu({ destination, occupe, surJouer, surRevisiter }: ProprietesPierresDuLieu): ReactElement {
  const { region, lieu, noeud, noeudsAcquis, etoilesParNoeud, jouable } = destination;
  return <ol className="pierres-lieu" aria-label={lieu.libelle}>
    {region.noeuds.map((etape, index) => {
      const numero = String(index + 1);
      const acquis = noeudsAcquis.has(String(etape));
      const etoiles = etoilesParNoeud.get(String(etape)) ?? 0;
      const suite = !acquis && jouable && noeud === etape;
      return <li key={String(etape)} data-lieu={String(etape)} data-etat-lieu={acquis ? 'acquis' : suite ? 'conseille' : 'a-decouvrir'}>
        {acquis && jouable ? <button type="button" className="cible pas-lieu" data-revisiter={String(etape)} data-etoiles={String(etoiles)} disabled={occupe}
          aria-label={`Exercice ${numero} : ${String(etoiles)} ${etoiles > 1 ? 'étoiles' : 'étoile'} sur 3`} onClick={() => surRevisiter(region.region, etape)}>
          <span aria-hidden="true">{numero}</span><TroisEtoiles nombre={etoiles} />
        </button> : suite ? <button type="button" className="cible pas-lieu" aria-label={`Jouer l’exercice ${numero}`} disabled={occupe} onClick={surJouer}>{numero}</button>
          : <span className="pas-lieu" aria-hidden="true">{numero}</span>}
      </li>;
    })}
  </ol>;
}
