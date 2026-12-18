// L'exercice et ses 14 moteurs (avec le glisser) forment le plus gros morceau du jeu. Chargés à
// part, ils sortent du premier chargement (budget de 250 Ko gzip, v2 § 13.5 : 292 Ko mesurés le
// 30 oct. avant ce découpage), puis sont préchargés dès le premier écran (`RacineRouteur`).
// `lazyRouteComponent` fait attendre le module par le routeur avant d'afficher la route : aucun
// écran d'attente ne s'intercale entre la carte et l'exercice.
import { lazyRouteComponent } from '@tanstack/react-router';

export const EcranNoeud = lazyRouteComponent(async () => import('./EcranNoeud.js'), 'EcranNoeud');

/**
 * Rend la main quand l'exercice est prêt à s'afficher. Un échec (hors ligne sans cache) ne bloque
 * rien : le module sera redemandé à l'entrée du nœud.
 */
export async function prechargerEcranNoeud(): Promise<void> {
  await EcranNoeud.preload?.().catch(() => undefined);
}
