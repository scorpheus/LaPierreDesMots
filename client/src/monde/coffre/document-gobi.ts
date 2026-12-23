import { useQuery } from '@tanstack/react-query';
import { formesDuDocument, stadesDuDocument } from '@pierre/partage/monde';
import type { CatalogueFormes, StadeGobi } from '@pierre/partage/monde';

import { urlAsset } from '../../api/client.js';

const VIDE = { catalogue: { formes: [] }, stades: [] } as const;

/**
 * Les lettres à gagner et les stades de Gobi, lus dans `contenu/monde/gobi-stades.json`.
 *
 * La clé de cache n'est pas `['monde', 'stades']` : l'écran de récompense y range un `StadeGobi[]`.
 * Deux formes de données sous une même clé ont déjà vidé l'étagère sans lever d'erreur.
 */
export function useDocumentGobi(): { readonly catalogue: CatalogueFormes; readonly stades: readonly StadeGobi[] } {
  const requete = useQuery({
    queryKey: ['monde', 'document-gobi'],
    queryFn: async () => {
      const reponse = await fetch(urlAsset('monde/gobi-stades.json'), { headers: { Accept: 'application/json' } });
      if (!reponse.ok) throw new Error(`Stades de Gobi introuvables (réponse ${String(reponse.status)}).`);
      const document = (await reponse.json()) as unknown;
      return { catalogue: { formes: formesDuDocument(document) }, stades: stadesDuDocument(document) };
    },
    retry: false,
    staleTime: Number.POSITIVE_INFINITY
  });
  return requete.data ?? VIDE;
}
