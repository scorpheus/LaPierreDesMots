import { useRef } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { EtatMaths, PortApiMaths } from '@pierre/partage/mathematiques';
import { apiMathematiques, urlAsset } from '../api/client.js';
import './collection-maths.css';

import { COLLECTIBLES_MATHS, type CollectibleMaths } from './collection.js';
type CategorieCollection = CollectibleMaths['categorie'];

export interface ProprietesCollectionMaths {
  readonly profilId: string | null;
  readonly emplacement: 'coffre' | 'campement';
  /** Injection étroite pour la recette : la collection ne crée aucun gain. */
  readonly api?: Pick<PortApiMaths, 'lireEtat'>;
}

const DessinCollectible = ({ forme }: { readonly forme: CollectibleMaths['forme'] }): ReactElement =>
  <img className="collection-maths-dessin" src={urlAsset(`assets/mathematiques/chemins/tresor-${forme}.webp`)} alt="" draggable={false} />;

function recompenseParId(recompenses: EtatMaths['recompenses']): ReadonlyMap<string, CategorieCollection> {
  return new Map<string, CategorieCollection>(recompenses.map((recompense) => [recompense.cadeauId, recompense.categorie] as const));
}

/** Les trouvailles déjà gagnées dans l'ancienne Vallée. Qui n'en a aucune ne voit rien. */
export function CollectionMaths({ profilId, emplacement, api = apiMathematiques }: ProprietesCollectionMaths): ReactElement | null {
  const dernierEtat = useRef<{ profilId: string; etat: EtatMaths } | null>(null);
  const requete = useQuery({
    queryKey: ['mathematiques', profilId],
    queryFn: async () => {
      if (profilId === null) throw new Error('Collection maths demandée sans profil.');
      const resultat = await api.lireEtat(profilId);
      if (!resultat.ok) throw new Error('Les trouvailles maths ne peuvent pas être lues.');
      dernierEtat.current = { profilId, etat: resultat.valeur };
      return resultat.valeur;
    },
    enabled: profilId !== null,
    refetchOnMount: 'always',
  });
  const etat = requete.data ?? (dernierEtat.current?.profilId === profilId ? dernierEtat.current.etat : null);
  const cadeaux = recompenseParId(etat?.recompenses ?? []);
  const pieces = COLLECTIBLES_MATHS.filter((piece) => cadeaux.get(piece.cadeauId) === piece.categorie
    && (emplacement === 'coffre' || piece.categorie === 'objet'));
  if (pieces.length === 0 && !requete.isError) return null;

  return <section className={`collection-maths collection-maths--${emplacement}`} data-testid={`collection-maths-${emplacement}`}
    aria-label={emplacement === 'coffre' ? 'Les trouvailles de maths' : 'L’étagère de maths'}>
    <header className="collection-maths-entete">
      <div><p className="collection-maths-surtitre">La Vallée des Nombres</p>
        <h2>{emplacement === 'coffre' ? 'Les trouvailles de maths' : 'L’étagère de maths'}</h2></div>
      <span aria-hidden="true" className="collection-maths-mini-compteur">{pieces.length}</span>
    </header>
    {requete.isError ? <p role="status">{etat === null ? 'La collection attend. Réessaie un peu plus tard.' : 'La collection reste visible. Elle se mettra à jour plus tard.'}</p> : null}
    {pieces.length > 0 ? <ul className="collection-maths-liste">
      {pieces.map((piece) => <li key={piece.cadeauId} data-collection-maths-piece={piece.cadeauId}>
        <DessinCollectible forme={piece.forme} />
        <div><strong>{piece.nom}</strong><small>{piece.provenance}</small></div>
      </li>)}
    </ul> : null}
  </section>;
}
