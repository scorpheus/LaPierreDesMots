/**
 * L'état du jardin tenu par le port : lecture, gestes envoyés un par un, relecture quand une plante
 * doit grandir. Un geste non confirmé reste en attente et repart avec la même clé.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Horloge } from '@pierre/partage';
import type { CodeEspece, CodeGesteJardin, EtatJardin, PortApiJardin, PoserGesteJardin } from '@pierre/partage/jardin';

/** Au plus une minute entre deux regards : l'horloge de la tablette peut différer de celle du serveur. */
const REGARD_MAX_MS = 60_000;
/** Le stade est dû ici, mais le serveur ne l'a pas encore donné. */
const ENCORE_UN_PEU_MS = 5_000;

export interface Jardin {
  readonly etat: EtatJardin | null;
  readonly probleme: 'lecture' | 'ecriture' | null;
  /** Faux si un geste de cette parcelle attend déjà sa réponse. */
  readonly poser: (parcelle: number, geste: CodeGesteJardin, espece?: CodeEspece) => boolean;
  readonly reessayer: () => void;
}

/** Jamais remis à zéro : revenir au jardin au même instant ne redonne pas une clé déjà servie. */
let ordreDesGestes = 0;

function useCleDeGeste(profilId: string, horloge: Horloge): () => string {
  return useCallback(() => {
    ordreDesGestes += 1;
    return `jardin:${profilId}:${String(horloge.maintenant())}:${String(ordreDesGestes)}`;
  }, [profilId, horloge]);
}

export function useJardin(profilId: string, api: PortApiJardin, horloge: Horloge, surEtat: (avant: EtatJardin | null, apres: EtatJardin) => void): Jardin {
  const [etat, fixerEtat] = useState<EtatJardin | null>(null);
  const [probleme, fixerProbleme] = useState<Jardin['probleme']>(null);
  const [regard, fixerRegard] = useState(0);
  const courant = useRef<EtatJardin | null>(null);
  const attente = useRef<PoserGesteJardin[]>([]);
  const envoi = useRef(false);
  /** Compte les gestes : une lecture partie avant l'un d'eux est périmée à son arrivée. */
  const version = useRef(0);
  const vivant = useRef(true);
  const prevenir = useRef(surEtat);
  prevenir.current = surEtat;
  const cle = useCleDeGeste(profilId, horloge);

  useEffect(() => { vivant.current = true; return () => { vivant.current = false; }; }, []);

  const recevoir = useCallback((nouveau: EtatJardin): void => {
    if (!vivant.current) return;
    prevenir.current(courant.current, nouveau);
    courant.current = nouveau;
    fixerEtat(nouveau);
  }, []);

  const lire = useCallback(async (): Promise<void> => {
    const depart = version.current;
    try {
      const lu = await api.lireJardin(profilId);
      if (depart === version.current) recevoir(lu);
      fixerProbleme((p) => p === 'lecture' ? null : p);
    } catch {
      // Le jardin est déjà à l'écran : on regardera plus tard, sans déranger l'enfant.
      if (courant.current === null) fixerProbleme('lecture');
    } finally { fixerRegard((n) => n + 1); }
  }, [api, profilId, recevoir]);
  useEffect(() => { void lire(); }, [lire]);

  const envoyer = useCallback(async (): Promise<void> => {
    if (envoi.current) return;
    envoi.current = true;
    try {
      for (let commande = attente.current[0]; commande !== undefined; commande = attente.current[0]) {
        const rendu = await api.poserGesteJardin(commande);
        attente.current.shift();
        version.current += 1;
        recevoir(rendu);
      }
      fixerProbleme(null);
    } catch { fixerProbleme('ecriture'); }
    finally { envoi.current = false; }
  }, [api, recevoir]);

  const poser = useCallback((parcelle: number, geste: CodeGesteJardin, espece: CodeEspece | null = null): boolean => {
    const libre = attente.current.every((c) => c.parcelle !== parcelle);
    if (libre) {
      version.current += 1;
      attente.current.push({ profilId, cleGeste: cle(), parcelle, geste, espece });
    }
    void envoyer();
    return libre;
  }, [cle, envoyer, profilId]);

  // La prochaine plante à grandir fixe le prochain regard.
  useEffect(() => {
    const dates = (etat?.parcelles ?? []).flatMap((p) => p.prochainStadeLe === null ? [] : [Date.parse(p.prochainStadeLe)]);
    if (dates.length === 0) return undefined;
    const reste = Math.min(...dates) - horloge.maintenantMs();
    const attendre = window.setTimeout(() => { void lire(); }, reste <= 0 ? ENCORE_UN_PEU_MS : Math.min(reste + 100, REGARD_MAX_MS));
    return () => { window.clearTimeout(attendre); };
  }, [etat, regard, horloge, lire]);

  // La tablette se rallume : le jardin a pu changer entre-temps.
  useEffect(() => {
    const revoir = (): void => { if (document.visibilityState === 'visible') void lire(); };
    document.addEventListener('visibilitychange', revoir);
    return () => { document.removeEventListener('visibilitychange', revoir); };
  }, [lire]);

  const reessayer = useCallback(() => { void (attente.current.length > 0 ? envoyer() : lire()); }, [envoyer, lire]);
  return { etat, probleme, poser, reessayer };
}
