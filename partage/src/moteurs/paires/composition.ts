/** L'ordre des cartes de `paires` sur le plateau. Règle commune : `../commun/melange.ts` (T77). */
import type { Alea } from '../../alea.js';
import { tirerSansMotif } from '../commun/index.js';
import type { CartePaires, ContenuPaires } from './types.js';

/** Les grilles que le plateau prend vraiment, du téléphone au grand écran. */
const COLONNES_POSSIBLES = [2, 3, 4, 5, 6] as const;

/**
 * Autant d'images que de mots : ils alternent, pour que les colonnes gardent leur forme. C'est ce
 * que `composerCartesPaires` (client) fait à l'écran ; l'ordre de l'état le fait déjà, sans quoi la
 * règle jugerait un plateau que l'enfant ne voit pas.
 */
function alternerFaces(cartes: readonly CartePaires[]): readonly CartePaires[] {
  const estImage = (carte: CartePaires): boolean => carte.face === 'image' && carte.asset !== null;
  const images = cartes.filter(estImage);
  const textes = cartes.filter((carte) => !estImage(carte));
  if (images.length !== textes.length) return cartes;
  return textes.flatMap((texte, i) => [texte, ...images.slice(i, i + 1)]);
}

/**
 * Les paires qui se touchent : côte à côte, jamais ; l'une sous l'autre, deux au plus par grille
 * possible. La grille dépend de l'écran et change quand on tourne la tablette, l'ordre non : exiger
 * moins ne laisserait que quelques distances possibles, et la distance trahirait la paire.
 */
function pairesQuiSeTouchent(cartes: readonly CartePaires[]): number {
  const aDistance = (ecart: number): number =>
    cartes.filter((carte, i) => i >= ecart && carte.paire === cartes[i - ecart]?.paire).length;
  // Côte à côte pèse plus que tout le reste : si rien ne convient, c'est ce motif-là qui part.
  return aDistance(1) * 100 + COLONNES_POSSIBLES.reduce((n, colonnes) => n + Math.max(0, aDistance(colonnes) - 2), 0);
}

export function tirerPlateauPaires(alea: Alea, contenu: ContenuPaires): readonly CartePaires[] {
  return tirerSansMotif(() => alternerFaces(alea.melanger(contenu.cartes)), pairesQuiSeTouchent);
}
