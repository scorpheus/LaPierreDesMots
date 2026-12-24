/**
 * Ce qui sert à MONTRER une erreur (T81), pour les moteurs `tri`, `eclair`, `chrono`, `chemin`, `grave`.
 */
import { useEffect, useState } from 'react';

/**
 * Le temps où une erreur se montre, partout. Le parent, 24 déc. 2026 (T89) : « ça devrait juste être un non,
 * très vite […] les enfants ils veulent pas attendre, ils veulent recommencer ». La phrase de Gobi reste
 * écrite jusqu'au geste suivant : qui veut comprendre a tout son temps.
 */
export const DUREE_ERREUR_MS = 500;

/**
 * Le refus que l'enfant vient de provoquer ICI, et son rang. Un refus déjà là au montage (partie
 * reprise) ne compte pas. Un nouveau refus se reconnaît à son objet, jamais à son instant : la même
 * erreur deux fois de suite est deux erreurs.
 */
export function useRefusNouveau<T extends object>(refus: T | null): { readonly refus: T | null; readonly marque: number } {
  const [suivi, fixerSuivi] = useState<{ readonly refus: T | null; readonly marque: number }>({ refus, marque: 0 });
  if (suivi.refus !== refus) fixerSuivi({ refus, marque: refus === null ? suivi.marque : suivi.marque + 1 });
  return { refus: suivi.marque === 0 ? null : suivi.refus, marque: suivi.marque };
}

/** Vrai pendant `dureeMs` après chaque nouvelle `marque`. Zéro : rien à montrer. */
export function useUnInstant(marque: number, dureeMs: number): boolean {
  const [finie, fixerFinie] = useState(0);
  useEffect(() => {
    if (marque === 0) return undefined;
    const minuterie = setTimeout(() => { fixerFinie(marque); }, dureeMs);
    return () => { clearTimeout(minuterie); };
  }, [marque, dureeMs]);
  return marque !== 0 && finie !== marque;
}
