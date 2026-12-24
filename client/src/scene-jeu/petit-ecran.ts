/**
 * PETIT ÉCRAN — le seul endroit où la page peut défiler (contrat du socle § 3, S2). Une illustration 3:2 n'y
 * fait que 240 px de haut : les lieux y prennent un cadre plus haut (`plein`) et leurs places à eux.
 * La requête est celle de `activite/socle.css` : les deux doivent toujours dire la même chose.
 */
import { useSyncExternalStore } from 'react';

const PETIT_ECRAN = '(max-width: 600px), (max-height: 500px)';

/** Le cadre plein ne s'élargit pas au-delà (scene-jeu.css) : un téléphone couché garde des places serrées. */
export const LARGEUR_MAX_CADRE_PLEIN = 440;

const requete = (): MediaQueryList | null =>
  typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(PETIT_ECRAN) : null;

function ecouter(prevenir: () => void): () => void {
  const petit = requete();
  if (petit === null) return () => undefined;
  petit.addEventListener('change', prevenir);
  return () => { petit.removeEventListener('change', prevenir); };
}

export const usePetitEcran = (): boolean => useSyncExternalStore(ecouter, () => requete()?.matches ?? false);
