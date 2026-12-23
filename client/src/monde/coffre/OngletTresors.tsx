import { useState } from 'react';
import type { ReactElement } from 'react';
import type { CodeRegion, EtatMonde, EtatRegion } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';
import { CollectionMaths } from '../../mathematiques/CollectionMaths.js';
import { dessinDuButin } from '../Butin.js';
import { LIEUX_CARTE, nombreReussis } from '../carte/modele.js';
import type { LieuCarte } from '../carte/modele.js';
import { eclatDeRegion } from '../eclats.js';

const lieuDe = (region: EtatRegion): LieuCarte | undefined => LIEUX_CARTE.find((lieu) => lieu.code === region.region);
const nomDe = (region: EtatRegion): string => lieuDe(region)?.libelle ?? String(region.region);
const gagnee = (region: EtatRegion): boolean => region.eclatObtenuLe !== null;

/** Une étagère par région : son Éclat et l'objet rapporté, en ombre tant qu'ils restent à gagner. */
export function OngletTresors({ monde, noeudsFaits, profilId, surVoir, surYAller }: {
  readonly monde: EtatMonde;
  readonly noeudsFaits: ReadonlySet<string>;
  readonly profilId: string | null;
  readonly surVoir: () => void;
  readonly surYAller: (region: CodeRegion) => void;
}): ReactElement | null {
  const [choisie, fixerChoisie] = useState<string | null>(null);
  const { regions } = monde.carte;
  const montree = regions.find((region) => String(region.region) === choisie) ?? regions.findLast(gagnee) ?? regions[0];
  if (montree === undefined) return null;

  const objetDe = (region: EtatRegion) => monde.campement.find((objet) => objet.region === region.region);
  const objet = objetDe(montree);
  const reste = Math.max(1, montree.noeuds.length - nombreReussis(montree, noeudsFaits));

  return (
    <>
      <ul className="coffre-etageres">
        {regions.map((region) => {
          const code = String(region.region);
          const obtenue = gagnee(region) ? 'oui' : 'non';
          const pose = objetDe(region);
          const objetObtenu = pose !== undefined && pose.placeLe !== null ? 'oui' : 'non';
          return (
            <li key={code}>
              <button type="button" className="cible coffre-etagere" data-etagere-region={code} data-obtenue={obtenue}
                aria-pressed={region === montree} onClick={() => { fixerChoisie(code); }}
                aria-label={`${nomDe(region)}, ${obtenue === 'oui' ? 'trésors gagnés' : 'trésors à gagner'}`}>
                <span className="coffre-etagere-fond" aria-hidden="true"
                  style={{ backgroundImage: `url("${urlAsset(`assets/decors/regions/${code}.webp`)}")` }} />
                <span className="coffre-etagere-pieces">
                  <img src={urlAsset(eclatDeRegion(code).asset)} alt="" draggable={false}
                    data-collection="eclat" data-piece={code} data-obtenue={obtenue} />
                  {pose === undefined ? null : (
                    <img src={urlAsset(dessinDuButin(String(pose.code)).asset)} alt="" draggable={false}
                      data-collection="objet" data-piece={String(pose.code)} data-obtenue={objetObtenu} />
                  )}
                </span>
                <b>{nomDe(region)}</b>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="coffre-detail coffre-detail--tresor" data-detail-tresor={String(montree.region)} aria-live="polite">
        {gagnee(montree) ? (
          <>
            <p>Tu as gagné l’Éclat{objet === undefined || objet.placeLe === null ? ''
              : ` et ${lieuDe(montree)?.objet.nom ?? objet.libelle}`}. Regarde au campement !</p>
            <button type="button" className="cible coffre-aller" data-tresor-vers="campement" onClick={surVoir}>Voir</button>
          </>
        ) : (
          <>
            <p>{montree.ouverte
              ? `Encore ${String(reste)} exercice${reste > 1 ? 's' : ''} pour gagner ces deux trésors.`
              : 'Ce chemin s’ouvrira bientôt.'}</p>
            <button type="button" className="cible cible-appel coffre-aller" data-tresor-vers="carte" onClick={() => { surYAller((montree.ouverte ? montree : regions.find((region) => region.ouverte && !gagnee(region)) ?? montree).region); }}>Y aller</button>
          </>
        )}
      </div>
      <div className="coffre-maths"><CollectionMaths profilId={profilId} emplacement="coffre" /></div>
    </>
  );
}
