/**
 * APRÈS UNE ERREUR, GOBI DIT QUOI REGARDER — T81 (Docs/tableau-retours.md), 23 décembre 2026.
 *
 * Avant : le mot tremblait, une phrase toujours la même s'affichait en petit sous le jeu, et Gobi
 * répétait « Je peux t'aider ! ». Le parent a choisi la maquette où Gobi parle de la réponse que
 * l'enfant vient de donner (« Dans « midi », je lis un i. Il n'y a pas de a. »).
 *
 * Le moteur calcule la phrase (lui seul connaît la règle), l'écran du nœud la donne à Gobi. Un moteur
 * monté seul (galerie, tests de composant) reçoit `false` et garde sa phrase dans son pied.
 *
 * Ce n'est ni une aide ni un indice : rien n'est compté, et la bonne réponse n'est jamais donnée.
 */
import { createContext, useContext, useEffect } from 'react';
import type { ReactElement, ReactNode } from 'react';

type Recevoir = (texte: string | null) => void;

const ContexteExplication = createContext<Recevoir | null>(null);

/** Posé par l'écran autour du moteur. `recevoir` doit être stable (un `setState`). */
export function FournisseurExplicationRefus({ recevoir, children }: {
  readonly recevoir: Recevoir;
  readonly children: ReactNode;
}): ReactElement {
  return <ContexteExplication.Provider value={recevoir}>{children}</ContexteExplication.Provider>;
}

/**
 * Donne à Gobi la phrase du refus en cours, ou `null` quand il n'y en a pas (l'enfant a repris).
 *
 * @param marque l'instant du refus : la même erreur deux fois de suite est dite deux fois.
 * @returns vrai quand Gobi la dit : le moteur ne l'écrit alors pas une seconde fois dans son pied.
 */
export function useExplicationRefus(texte: string | null, marque: number): boolean {
  const recevoir = useContext(ContexteExplication);
  useEffect(() => {
    if (recevoir === null) return undefined;
    recevoir(texte === '' ? null : texte);
    return () => recevoir(null);
  }, [recevoir, texte, marque]);
  return recevoir !== null;
}
