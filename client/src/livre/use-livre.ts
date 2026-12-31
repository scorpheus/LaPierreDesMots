/** Le livre tenu par le port. L'enfant tourne ses pages sans attendre ; la sauvegarde suit, une page à la fois. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { garder as appliquer, type EtatLivre, type GarderPage, type PortApiLivre } from '@pierre/partage/livre';

type Page = Omit<GarderPage, 'profilId'>;
export interface Livre {
  readonly etat: EtatLivre | null;
  readonly probleme: 'lecture' | 'ecriture' | null;
  readonly garder: (page: Page) => void;
  readonly reessayer: () => void;
}

export function useLivre(profilId: string, api: PortApiLivre): Livre {
  const [etat, fixerEtat] = useState<EtatLivre | null>(null);
  const [probleme, fixerProbleme] = useState<Livre['probleme']>(null);
  const file = useRef<Page[]>([]);
  const envoi = useRef(false);

  const lire = useCallback(async (): Promise<void> => {
    try { fixerEtat(await api.lireLivre(profilId)); fixerProbleme(null); } catch { fixerProbleme('lecture'); }
  }, [api, profilId]);
  useEffect(() => { void lire(); }, [lire]);

  const envoyer = useCallback(async (): Promise<void> => {
    if (envoi.current) return;
    envoi.current = true;
    try {
      for (let page = file.current[0]; page !== undefined; page = file.current[0]) {
        await api.garderPage({ ...page, profilId });
        file.current = file.current.filter((p) => p !== page);
      }
      fixerProbleme(null);
    } catch { fixerProbleme('ecriture'); }
    finally { envoi.current = false; }
  }, [api, profilId]);

  const garder = useCallback((page: Page): void => {
    fixerEtat((avant) => (avant === null ? avant : appliquer(avant, page)));
    // Une page remplacée avant d'être partie ne sert plus. Une fin trouvée part toujours.
    file.current = [...file.current.filter((p, rang) => (rang === 0 && envoi.current) || p.fin !== null || p.histoire !== page.histoire), page];
    void envoyer();
  }, [envoyer]);
  const reessayer = useCallback((): void => { void (file.current.length > 0 ? envoyer() : lire()); }, [envoyer, lire]);
  return { etat, probleme, garder, reessayer };
}
