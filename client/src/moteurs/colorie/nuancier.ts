import { NUANCIER } from '@pierre/partage';
import type { CouleurColoriage } from '@pierre/partage';

/**
 * Les pots de couleur, toujours dans le même ordre : celui du nuancier du jeu (rouge, orange, jaune,
 * vert, bleu…). T77 : cinq coloriages sur huit rangeaient leurs pots dans l'ordre des consignes, et
 * toucher les pots de gauche à droite donnait la bonne couleur à tous les coups. Un ordre commun
 * plutôt qu'un tirage : la palette est un outil que l'enfant retrouve, pas une question.
 */
export function nuancierDansLOrdreCommun(couleurs: readonly CouleurColoriage[]): readonly CouleurColoriage[] {
  return (Object.keys(NUANCIER) as CouleurColoriage[]).filter((couleur) => couleurs.includes(couleur));
}
