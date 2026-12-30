/** Les pouvoirs que les amis portent en ce moment, partout où on les voit. */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CodeConvive, CodeEffet, PouvoirActif } from '@pierre/partage/cuisine';
import { apiCuisine } from '../../api/client.js';

export type Pouvoirs = Readonly<Partial<Record<CodeConvive, CodeEffet>>>;
export const CLE_CUISINE = 'cuisine';
/** Une farce ne dure que dix minutes : on regarde de temps en temps si elle est finie. */
const REGARD_MS = 60_000;

export const parConvive = (pouvoirs: readonly PouvoirActif[]): Pouvoirs => Object.fromEntries(pouvoirs.map(({ convive, effet }) => [convive, effet]));

/** Une lecture manquée ne montre aucun pouvoir, et ne dérange personne. */
export function usePouvoirs(idProfil: string | null): Pouvoirs {
  const { data } = useQuery({
    queryKey: [CLE_CUISINE, idProfil],
    queryFn: () => {
      if (idProfil === null) throw new Error('Cuisine demandée sans profil choisi.');
      return apiCuisine.lireCuisine(idProfil);
    },
    enabled: idProfil !== null,
    refetchOnMount: 'always',
    refetchInterval: ({ state }) => (state.data?.pouvoirs.length ?? 0) > 0 ? REGARD_MS : false,
    retry: false,
  });
  return useMemo(() => parConvive(data?.pouvoirs ?? []), [data]);
}
