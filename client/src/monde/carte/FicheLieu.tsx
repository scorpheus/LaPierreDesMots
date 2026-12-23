import { useState } from 'react';
import type { ReactElement } from 'react';
import type { CodeRegion, IdNoeud } from '@pierre/partage';
import { urlAsset } from '../../api/client.js';
import { PanneauCarte } from './PanneauCarte.js';
import { PierresDuLieu } from './PierresDuLieu.js';
import { nombreReussis } from './modele.js';
import type { DestinationRegion, LieuCarte } from './modele.js';
import { PictoJouer } from './pictos.js';
import { regionDansLaPhrase } from '../nom-region.js';

export interface ProprietesFicheLieu {
  readonly destination: DestinationRegion;
  /** Le lieu à finir d'abord, quand celui-ci est encore fermé. */
  readonly dAbord: LieuCarte | null;
  /** Tablette debout : la place est là, les ronds des exercices sont dans la fiche. */
  readonly grande: boolean;
  readonly portrait: ReactElement;
  readonly occupe: boolean;
  /** Un départ se prépare : on le dit sur le bouton. */
  readonly enDepart: boolean;
  readonly surChoisirCompagnon: () => void;
  readonly surJouer: (code: CodeRegion) => void;
  readonly surRevisiter: (code: CodeRegion, noeud: IdNoeud) => void;
  readonly surYAller: (code: CodeRegion) => void;
}

/** Une phrase, et toujours ce qu'il reste à faire, jamais ce qui a été manqué. */
function phraseDuLieu({ destination, dAbord }: Pick<ProprietesFicheLieu, 'destination' | 'dAbord'>, reussis: number): string {
  const { region, jouable, etoilesParNoeud } = destination;
  const reste = region.noeuds.length - reussis;
  if (!jouable) return dAbord === null ? 'Bientôt\u00A0!' : `Bientôt\u00A0! Finis d’abord ${regionDansLaPhrase(dAbord.libelle)}.`;
  if (reste <= 0) {
    return region.noeuds.every((noeud) => (etoilesParNoeud.get(String(noeud)) ?? 0) >= 3)
      ? 'Tout est réussi, et tu as toutes les étoiles\u00A0!' : 'Tout est réussi. Rejoue pour gagner des étoiles.';
  }
  const exercices = `${String(reste)} exercice${reste > 1 ? 's' : ''}`;
  // T59 : des exercices ajoutés à un lieu déjà en couleurs. Il n'y a plus rien à colorier.
  if (region.pourcentageColorie >= 1) return `Il reste ${exercices} à découvrir.`;
  return reussis === 0 ? 'Lis, et les couleurs reviennent.' : `Encore ${exercices} pour finir de colorier.`;
}

/** La fiche du lieu choisi, sous la carte : on touche « Jouer », et on joue. */
export function FicheLieu(proprietes: ProprietesFicheLieu): ReactElement {
  const { destination, dAbord, grande, portrait, occupe, enDepart, surChoisirCompagnon, surJouer, surRevisiter, surYAller } = proprietes;
  const { region, lieu, rang, jouable, etoilesParNoeud } = destination;
  const code = region.region;
  const [pierresOuvertes, fixerPierresOuvertes] = useState(false);
  const reussis = nombreReussis(region, destination.noeudsAcquis);
  const reste = Math.max(0, region.noeuds.length - reussis);
  const aJouer = jouable && region.noeuds.length > 0;
  const aAmeliorer = jouable && region.noeuds.some((noeud) => {
    const etoiles = etoilesParNoeud.get(String(noeud)) ?? 0;
    return etoiles > 0 && etoiles < 3;
  });
  const pierres = <PierresDuLieu destination={destination} occupe={occupe} surJouer={() => surJouer(code)} surRevisiter={surRevisiter} />;
  const boutonJouer = <button type="button" className="cible carte-bt carte-bt--or" data-depart={String(code)} data-etape={`${String(rang)}/${String(region.noeuds.length)}`}
    disabled={occupe} onClick={() => surJouer(code)}><PictoJouer /><span>{enDepart ? 'On prépare les sacs…' : 'Jouer'}</span></button>;

  return <section className="fiche-lieu" data-vue-region={String(code)} data-jouable={jouable ? 'oui' : 'non'} data-pierres={grande ? 'fiche' : 'panneau'}
    data-panneau={pierresOuvertes ? 'oui' : 'non'} aria-labelledby="titre-region">
    <div className="fiche-lieu__vue" aria-hidden="true" style={{ backgroundImage: `url("${urlAsset(`assets/decors/regions/${String(code)}.webp`)}")` }} />
    <h2 id="titre-region" className="titre fiche-lieu__nom">{lieu.libelle}</h2>
    <p className="fiche-lieu__dire" data-reste-a-faire={String(reste)} {...(jouable ? {} : { 'data-region-bientot': 'oui' })}>{phraseDuLieu({ destination, dAbord }, reussis)}</p>
    {grande ? pierres : null}
    <div className="fiche-lieu__actions">
      {!grande && aJouer && reussis > 0 ? <button type="button" className="cible carte-bt carte-bt--petit" data-mes-etoiles={String(code)} onClick={() => fixerPierresOuvertes(true)}>Mes étoiles</button> : null}
      {aJouer ? <button type="button" className="cible fiche-lieu__ami" data-ouvrir-compagnon="oui" aria-label="Choisir qui vient avec toi" onClick={surChoisirCompagnon}>{portrait}</button> : null}
      {!aJouer ? dAbord === null ? null : <button type="button" className="cible carte-bt carte-bt--or" data-y-aller={String(dAbord.code)} onClick={() => surYAller(dAbord.code)}>Y aller</button>
        : reste > 0 ? boutonJouer
          : <button type="button" className="cible carte-bt carte-bt--or" data-rejouer={String(code)} disabled={occupe} onClick={() => fixerPierresOuvertes(true)}><PictoJouer /><span>Rejouer</span></button>}
    </div>
    {!pierresOuvertes ? null : <PanneauCarte titre={lieu.libelle} surFermer={() => fixerPierresOuvertes(false)} repere={{ 'data-pierres-du-lieu': String(code) }}>
      {aAmeliorer ? <p data-ameliorer="oui">Touche un exercice déjà réussi pour gagner plus d’étoiles.</p> : null}
      {pierres}
      <div className="carte-feuille__rang">
        {reste > 0 ? null : boutonJouer}
        <button type="button" className="cible carte-bt" data-fermer-panneau="oui" onClick={() => fixerPierresOuvertes(false)}>Fermer</button>
      </div>
    </PanneauCarte>}
  </section>;
}
