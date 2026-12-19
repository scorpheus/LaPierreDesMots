import type { CheminAsset } from '@pierre/partage';

/** Un compagnon dont l'exercice parle : de quoi le montrer. */
export interface PersonnageCite {
  readonly libelle: string;
  readonly asset: CheminAsset;
}

/**
 * Les compagnons nommés dans le contenu d'un exercice — T32 (Docs/tableau-retours.md), retour du
 * parent du 19 décembre 2026 : « est-ce que Plume a un cadeau pour la fête de Gobi […] il ne sait
 * même pas qu'il existe Plume, il n'y a même pas un dessin de Plume ».
 *
 * La majuscule compte : « une plume » ou « la bulle » ne sont pas des personnages.
 */
export function personnagesCites<T extends PersonnageCite>(contenu: unknown, compagnons: readonly T[]): readonly T[] {
  const texte = JSON.stringify(contenu) ?? '';
  return compagnons.filter(({ libelle }) => new RegExp(`(?<!\\p{L})${libelle}(?!\\p{L})`, 'u').test(texte));
}
