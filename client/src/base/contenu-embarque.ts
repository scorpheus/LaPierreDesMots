/** Le contenu structuré du jeu, embarqué au build. Chargé à la demande par `depot-contenu-autonome.ts`, jamais directement. */
import type { Exercice, Habillage, Noeud } from '@pierre/partage';

// ── contenu structuré : exercices, nœuds, habillages — indexés par `id`, pas par nom de fichier
const EXERCICES_BRUTS = import.meta.glob('../../../contenu/exercices/**/*.json', {
  import: 'default',
  eager: true
}) as Record<string, unknown>;

const NOEUDS_BRUTS = import.meta.glob('../../../contenu/noeuds/**/*.json', {
  import: 'default',
  eager: true
}) as Record<string, unknown>;

const HABILLAGES_BRUTS = import.meta.glob('../../../contenu/habillages/**/*.habillage.json', {
  import: 'default',
  eager: true
}) as Record<string, unknown>;

function identifiantDe(objet: unknown): string | null {
  if (typeof objet !== 'object' || objet === null) {
    return null;
  }
  const brut = (objet as { id?: unknown }).id;
  return typeof brut === 'string' && brut !== '' ? brut : null;
}

function indexerParId<T>(bruts: Record<string, unknown>): ReadonlyMap<string, T> {
  const index = new Map<string, T>();
  for (const objet of Object.values(bruts)) {
    const id = identifiantDe(objet);
    if (id !== null) {
      index.set(id, objet as T);
    }
  }
  return index;
}

export const INDEX_EXERCICES = indexerParId<Exercice>(EXERCICES_BRUTS);
export const INDEX_NOEUDS = indexerParId<Noeud>(NOEUDS_BRUTS);
export const INDEX_HABILLAGES = indexerParId<Habillage>(HABILLAGES_BRUTS);

/**
 * Paires (chemin relatif au dépôt, contenu brut), pour la galerie parent
 * (`catalogue-galerie-autonome.ts`) — seul autre consommateur qui a besoin du CHEMIN de chaque
 * fichier, pas seulement de son `id`. Réutilise les mêmes `import.meta.glob` que le reste de ce
 * module plutôt que d'en ouvrir un second : un second glob sur les mêmes fichiers dupliquerait
 * leur JSON dans le bundle.
 */
/**
 * Chemin bundlé → chemin relatif à la RACINE DU DÉPÔT (donc préfixé `contenu/`) : c'est la
 * forme que `EntreeGalerie.chemin` attend, et celle que la file de relecture stocke déjà
 * (`contenu/brouillons/…`).
 */
function versCheminRelatifAuDepot(cheminBundle: string): string {
  const marqueur = '/contenu/';
  const position = cheminBundle.indexOf(marqueur);
  return position === -1 ? cheminBundle : cheminBundle.slice(position + 1);
}

export function exercicesAvecChemin(): ReadonlyArray<{ readonly chemin: string; readonly objet: unknown }> {
  return Object.entries(EXERCICES_BRUTS).map(([chemin, objet]) => ({
    chemin: versCheminRelatifAuDepot(chemin),
    objet
  }));
}

export function noeudsAvecChemin(): ReadonlyArray<{ readonly chemin: string; readonly objet: unknown }> {
  return Object.entries(NOEUDS_BRUTS).map(([chemin, objet]) => ({
    chemin: versCheminRelatifAuDepot(chemin),
    objet
  }));
}
