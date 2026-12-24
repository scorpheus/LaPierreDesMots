/**
 * Ce qui vole après un geste — T88. Le bouton pris disparaît tout de suite ; l'envol est un dessin à part, posé
 * par-dessus, qui ne reçoit pas le doigt : l'enfant peut déjà toucher le mot suivant.
 */
import { useEffect, useRef, useState } from 'react';

/** Du toucher à la récolte. Sous une seconde, et avant la fin du jeu (1,1 s). */
export const DUREE_ENVOL_MS = 850;

export interface Envol {
  readonly cle: string;
  readonly cible: string;
  /** `pris` : la cible part vers la récolte. `manque` : la ligne descend et remonte à vide. */
  readonly issue: 'pris' | 'manque';
}

export function useEnvols(
  acquis: Readonly<Record<string, string>>,
  refus: { readonly cible: string | null; readonly marque: number },
  animationsDesactivees: boolean,
): readonly Envol[] {
  const [envols, fixerEnvols] = useState<readonly Envol[]>([]);
  // Une partie reprise montre sa récolte sans rejouer les envols ni la dernière erreur.
  const connus = useRef<ReadonlySet<string>>(new Set(Object.keys(acquis)));
  const marqueVue = useRef(refus.marque);
  const minuteries = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const nouveaux: Envol[] = Object.keys(acquis).filter((id) => !connus.current.has(id))
      .map((id) => ({ cle: `${id}-pris`, cible: id, issue: 'pris' }));
    connus.current = new Set(Object.keys(acquis));
    if (refus.marque !== marqueVue.current && refus.marque !== 0 && refus.cible !== null) {
      nouveaux.push({ cle: `${refus.cible}-${String(refus.marque)}`, cible: refus.cible, issue: 'manque' });
    }
    marqueVue.current = refus.marque;
    if (animationsDesactivees || nouveaux.length === 0) return;
    fixerEnvols((avant) => [...avant, ...nouveaux]);
    const minuterie = setTimeout(() => {
      minuteries.current.delete(minuterie);
      fixerEnvols((avant) => avant.filter((envol) => !nouveaux.includes(envol)));
    }, DUREE_ENVOL_MS);
    minuteries.current.add(minuterie);
  }, [acquis, refus.cible, refus.marque, animationsDesactivees]);

  useEffect(() => {
    const enCours = minuteries.current;
    return () => { for (const minuterie of enCours) clearTimeout(minuterie); };
  }, []);

  return envols;
}
