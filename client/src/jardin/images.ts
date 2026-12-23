/**
 * Les images peintes du jardin (prompts : bac-a-sable/jardin-2026-12-23/prompts-gemini.md).
 * Tout est dessiné en SVG tant qu'une image manque : inscrire son fichier ici suffit à la montrer.
 */
import type { CodeEspece } from '@pierre/partage/jardin';

export type CodeOutil = 'becher' | 'planter' | 'arroser' | 'recolter';

export interface ImagesEspece {
  /** Les stades 1, 2 et 3, chacun posé au sol en bas de l'image, centré. */
  readonly stades?: readonly [string, string, string];
  /** Ce qu'on met dans le panier : le choix des graines et la récolte. */
  readonly recolte?: string;
}

/**
 * Exemple : `carotte: { recolte: 'assets/mathematiques/chemins/objet-carotte.webp' }`. Cette image existe,
 * comme celles de la salade et de la tomate ; elles attendent les cinq autres, pour un panier d'un seul style.
 */
export const IMAGES_ESPECES: Readonly<Partial<Record<CodeEspece, ImagesEspece>>> = {};

export const IMAGES_OUTILS: Readonly<Partial<Record<CodeOutil, string>>> = {};

/** `pelouse` : le jeu peint son herbe sur le bas de l'image. À couper quand le décor aura un sol calme. */
export const DECOR_JARDIN = { image: 'assets/mathematiques/chemins/jardin.webp', pelouse: true } as const;
