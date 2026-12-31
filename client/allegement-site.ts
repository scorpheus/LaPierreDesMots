/** Ce que le site publié n'a pas à faire télécharger au départ. Réservé au build `--mode pwa`. */
import type { Plugin } from 'vite';

/**
 * Vite colle en base64 les fichiers de moins de 4 Ko : 298 clips de voix, 500 des 704 Ko du script de départ
 * (mesuré le 31 déc. 2026), alors que la voix est éteinte. Ils restent des fichiers. `undefined` : règle de Vite.
 */
export function incorporerLAsset(chemin: string): boolean | undefined {
  return chemin.endsWith('.opus') ? false : undefined;
}

/** `$commentaire` est destiné à l'agent, jamais à l'enfant : 30 Ko compressés de notes de fabrication. */
export function sansCommentaires(json: string): string {
  return JSON.stringify(JSON.parse(json, function (this: unknown, cle: string, valeur: unknown) {
    return cle === '$commentaire' ? undefined : valeur;
  }));
}

export function retirerCommentaires(): Plugin {
  return {
    name: 'pierre-sans-commentaires',
    enforce: 'pre',
    transform(code, id) {
      // Les référentiels demandés par URL (`?url`) ne passent pas ici : ce sont des fichiers, pas des modules.
      if (!/\/contenu\/.*\.json$/u.test(id.replaceAll('\\', '/'))) return null;
      return { code: sansCommentaires(code), map: null };
    },
  };
}
