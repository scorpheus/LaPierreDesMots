/**
 * Les images peintes du jardin, reçues le 24 déc. 2026 (prompts : `Docs/prompts-images-gemini.md`).
 * `scripts/images/preparer-images-gemini.py` les détoure et coupe chaque planche en trois âges.
 */
import type { CodeEspece } from '@pierre/partage/jardin';

export type CodeOutil = 'becher' | 'planter' | 'arroser' | 'recolter';

/** Les stades 1, 2 et 3 : posés au sol en bas de l'image, centrés, à la même échelle. */
export const imageStade = (espece: CodeEspece, stade: 1 | 2 | 3): string => `assets/jardin/${espece}-${String(stade)}.webp`;

/** Ce qu'on met dans le panier : le choix des graines et la récolte. */
export const imageRecolte = (espece: CodeEspece): string => `assets/jardin/objet-${espece}.webp`;

export const imageOutil = (code: CodeOutil): string => `assets/jardin/outil-${code}.webp`;

/** Le bac : les planches sont au même pixel dans les quatre images, seule la terre change. */
export type TerreDuBac = 'herbe' | 'bechee' | 'seche' | 'arrosee';
export const TERRES: readonly TerreDuBac[] = ['herbe', 'bechee', 'seche', 'arrosee'];
export const imageBac = (terre: TerreDuBac): string => `assets/jardin/bac-${terre}.webp`;

export const DECOR_JARDIN = 'assets/jardin/jardin-campement.webp';
