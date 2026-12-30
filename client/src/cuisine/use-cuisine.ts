/** L'état de la cuisine tenu par le port. Un geste non confirmé reste en attente et repart avec la même clé. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Horloge } from '@pierre/partage';
import type { EtatCuisine, PortApiCuisine, PoserGesteCuisine } from '@pierre/partage/cuisine';

type SansSuivi<C> = C extends unknown ? Omit<C, 'profilId' | 'cleGeste'> : never;
export type GesteVoulu = SansSuivi<PoserGesteCuisine>;
interface EnAttente { readonly commande: PoserGesteCuisine; readonly suite: (etat: EtatCuisine) => void }

export interface Cuisine {
  readonly etat: EtatCuisine | null;
  readonly probleme: 'lecture' | 'ecriture' | null;
  readonly occupee: boolean;
  /** `suite` ne part qu'une fois le geste gardé. Faux si un autre geste attend encore. */
  readonly poser: (geste: GesteVoulu, suite: (etat: EtatCuisine) => void) => boolean;
  readonly reessayer: () => void;
}

/** Jamais remis à zéro : revenir à la cuisine au même instant ne redonne pas une clé déjà servie. */
let ordreDesGestes = 0;

export function useCuisine(profilId: string, api: PortApiCuisine, horloge: Horloge): Cuisine {
  const [etat, fixerEtat] = useState<EtatCuisine | null>(null);
  const [probleme, fixerProbleme] = useState<Cuisine['probleme']>(null);
  const [occupee, fixerOccupee] = useState(false);
  const attente = useRef<EnAttente | null>(null);
  const envoi = useRef(false);
  const vivant = useRef(true);
  useEffect(() => { vivant.current = true; return () => { vivant.current = false; }; }, []);

  const lire = useCallback(async (): Promise<void> => {
    try {
      const lu = await api.lireCuisine(profilId);
      if (!vivant.current || attente.current !== null) return;
      fixerEtat(lu);
      fixerProbleme(null);
    } catch { if (vivant.current) fixerProbleme('lecture'); }
  }, [api, profilId]);
  useEffect(() => { void lire(); }, [lire]);

  const envoyer = useCallback(async (): Promise<void> => {
    const enAttente = attente.current;
    if (enAttente === null || envoi.current) return;
    envoi.current = true;
    try {
      const rendu = await api.poserGesteCuisine(enAttente.commande);
      attente.current = null;
      if (!vivant.current) return;
      fixerEtat(rendu);
      fixerProbleme(null);
      fixerOccupee(false);
      enAttente.suite(rendu);
    } catch { if (vivant.current) fixerProbleme('ecriture'); }
    finally { envoi.current = false; }
  }, [api]);

  const poser = useCallback((geste: GesteVoulu, suite: (etat: EtatCuisine) => void): boolean => {
    if (attente.current !== null) return false;
    ordreDesGestes += 1;
    attente.current = { commande: { ...geste, profilId, cleGeste: `cuisine:${profilId}:${String(horloge.maintenant())}:${String(ordreDesGestes)}` }, suite };
    fixerOccupee(true);
    void envoyer();
    return true;
  }, [envoyer, horloge, profilId]);

  const reessayer = useCallback(() => { void (attente.current === null ? lire() : envoyer()); }, [envoyer, lire]);
  return { etat, probleme, occupee, poser, reessayer };
}
