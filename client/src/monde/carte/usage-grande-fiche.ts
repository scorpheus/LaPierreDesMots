import { useSyncExternalStore } from 'react';

/** Tablette debout : les ronds des exercices tiennent dans la fiche (dix par ligne, 64 px chacun). */
const REQUETE = '(orientation: portrait) and (min-width: 700px) and (min-height: 960px)';

function requete(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(REQUETE) : null;
}

export function useGrandeFiche(): boolean {
  return useSyncExternalStore(
    (prevenir) => {
      const media = requete();
      media?.addEventListener('change', prevenir);
      return () => media?.removeEventListener('change', prevenir);
    },
    () => requete()?.matches ?? false
  );
}
