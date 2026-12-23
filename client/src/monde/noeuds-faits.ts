import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Profil } from '@pierre/partage';

import { lireProgression } from '../api/client.js';

/** Les exercices déjà réussis du joueur : la même requête, et le même cache, que la carte. */
export function useNoeudsFaits(profil: Profil | null): ReadonlySet<string> {
  const requete = useQuery({
    queryKey: ['progression', profil === null ? null : String(profil.id)],
    queryFn: () => {
      if (profil === null) throw new Error('Progression demandée sans profil choisi.');
      return lireProgression(profil.id);
    },
    enabled: profil !== null
  });
  return useMemo(
    () => new Set((requete.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud))),
    [requete.data]
  );
}
