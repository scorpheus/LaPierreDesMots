/** Les grilles tenues par le port. L'enfant joue sans attendre ; la sauvegarde suit, une grille à la fois. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { garderGrille, type EtatGrilles, type GarderGrille, type PortApiGrilles } from '@pierre/partage/mots-croises';

type Commande = Omit<GarderGrille, 'profilId'>;
export interface Grilles {
  readonly etat: EtatGrilles | null;
  readonly probleme: 'lecture' | 'ecriture' | null;
  readonly garder: (commande: Commande) => void;
  readonly reessayer: () => void;
}

export function useGrilles(profilId: string, api: PortApiGrilles): Grilles {
  const [etat, fixerEtat] = useState<EtatGrilles | null>(null);
  const [probleme, fixerProbleme] = useState<Grilles['probleme']>(null);
  const file = useRef<Commande[]>([]);
  const envoi = useRef(false);

  const lire = useCallback(async (): Promise<void> => {
    try { fixerEtat(await api.lireGrilles(profilId)); fixerProbleme(null); } catch { fixerProbleme('lecture'); }
  }, [api, profilId]);
  useEffect(() => { void lire(); }, [lire]);

  const envoyer = useCallback(async (): Promise<void> => {
    if (envoi.current) return;
    envoi.current = true;
    try {
      for (let commande = file.current[0]; commande !== undefined; commande = file.current[0]) {
        await api.garderGrille({ ...commande, profilId });
        file.current = file.current.filter((c) => c !== commande);
      }
      fixerProbleme(null);
    } catch { fixerProbleme('ecriture'); }
    finally { envoi.current = false; }
  }, [api, profilId]);

  const garder = useCallback((commande: Commande): void => {
    fixerEtat((avant) => (avant === null ? avant : garderGrille(avant, commande)));
    // Un état remplacé avant d'être parti ne sert plus. Une grille finie part toujours.
    file.current = [...file.current.filter((c, rang) => (rang === 0 && envoi.current) || c.finie || c.grille !== commande.grille), commande];
    void envoyer();
  }, [envoyer]);
  const reessayer = useCallback((): void => { void (file.current.length > 0 ? envoyer() : lire()); }, [envoyer, lire]);
  return { etat, probleme, garder, reessayer };
}
