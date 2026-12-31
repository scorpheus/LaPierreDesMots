/**
 * `DepotContenu` embarqué au build — mode autonome uniquement (Lot 4 du portage Android,
 * Docs/addendum-portage-android.md § 6bis). Symétrique de
 * `serveur/src/services/depot-contenu-disque.ts` : même interface `DepotContenu`
 * (`@pierre/partage`), mais le contenu est BUNDLÉ par Vite (`import.meta.glob`) au lieu d'être
 * lu sur `node:fs` à chaque requête — l'app autonome n'a pas de serveur qui lit un disque.
 *
 * Même règle qu'au dépôt disque : **le nom du fichier ne fait jamais autorité**, c'est le champ
 * `id` à l'intérieur du JSON qui identifie l'objet.
 *
 * `contenu/brouillons/` (relecture parent, geste d'auteur PC) et `contenu/schemas/` (JSON
 * Schema, outillage de build) ne sont jamais embarqués : aucune raison produit, et 7,29 Mo
 * embarqués sans eux reste largement dans le budget d'un APK.
 */

import type { Competence, DepotContenu } from '@pierre/partage';

import type * as ContenuEmbarque from './contenu-embarque.js';

import competencesBrut from '../../../contenu/referentiel/competences.json' with { type: 'json' };

// ── assets bruts : SVG et PNG, audio Opus, modèles de lettres — servis par leur URL bundlée
const ASSETS_URL = {
  ...(import.meta.glob('../../../contenu/habillages/**/*.svg', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  ...(import.meta.glob('../../../contenu/assets/**/*.svg', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  ...(import.meta.glob('../../../contenu/habillages/**/*.png', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  // Les décors illustrés (campement, puis cinq tableaux d'ouverture) sont des PNG validés.
  // Sans ce glob ils fonctionnent sur le serveur LAN, mais sont absents de l'APK autonome.
  ...(import.meta.glob('../../../contenu/assets/**/*.png', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  // Les quinze rendus raster de Gobi sont en WebP. Sans ce glob, le serveur LAN les sert,
  // mais la PWA retombe sur `/api/contenu/...` — une route absente de GitHub Pages — et le
  // personnage disparaît alors que tous les tests portant seulement sur SVG/PNG restent verts.
  ...(import.meta.glob('../../../contenu/assets/**/*.webp', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  ...(import.meta.glob('../../../contenu/audio/**/*.opus', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  ...(import.meta.glob('../../../contenu/audio/manifeste.json', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  ...(import.meta.glob('../../../contenu/modeles-lettres/**/*.json', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  // Les récompenses, le coffre et le campement lisent aussi ces référentiels par URL.
  // Les imports objets de `referentiels-autonome.ts` ne créent pas ces URL dans le port.
  ...(import.meta.glob('../../../contenu/monde/*.json', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>),
  // `referentiel/*.json` : lu comme OBJET par `referentiels-autonome.ts` (imports directs, pour
  // `port-local.ts`), et comme URL ICI — `client/src/etat/services.ts` fetch ce même fichier via
  // `urlAsset()` (contrat de port, § 5) pour les jauges de cascade. Mesuré sur émulateur (Lot 5,
  // Docs/addendum-portage-android.md § 6bis) : sans cette entrée, `urlAssetAutonome()` renvoyait
  // `null`, le fetch échouait (« Unable to open asset URL »), et les jauges restaient muettes en
  // silence — exactement la dégradation que `chargerSeuilsCascade()` prévoit pour un référentiel
  // ILLISIBLE, alors qu'ici il était seulement introuvable côté bundle.
  ...(import.meta.glob('../../../contenu/referentiel/*.json', {
    query: '?url',
    import: 'default',
    eager: true
  }) as Record<string, string>)
} satisfies Record<string, string>;

/**
 * Chemin bundlé → chemin RELATIF À `contenu/`, la forme que `urlAsset()`/`lireAsset()` attendent
 * (celle que le serveur sert derrière `/api/contenu/assets/*`).
 */
function versCheminRelatifAContenu(cheminBundle: string): string {
  const marqueur = '/contenu/';
  const position = cheminBundle.indexOf(marqueur);
  return position === -1 ? cheminBundle : cheminBundle.slice(position + marqueur.length);
}

const INDEX_ASSETS = new Map<string, string>(
  Object.entries(ASSETS_URL).map(([chemin, url]) => [versCheminRelatifAContenu(chemin), url])
);

/** L'URL bundlée d'un asset, pour `PortApiLocal.urlAsset()`. `null` si l'asset n'est pas embarqué. */
export function urlAssetAutonome(cheminRelatif: string): string | null {
  return INDEX_ASSETS.get(cheminRelatif.replace(/^\/+/u, '')) ?? null;
}

/**
 * Les exercices, les nœuds et les habillages arrivent dans leur propre morceau : le premier écran n'en lit rien,
 * et ils faisaient la moitié du script de départ (31 déc. 2026). Un échec réseau se retente à la demande suivante.
 */
let contenu: Promise<typeof ContenuEmbarque> | null = null;
export function chargerContenu(): Promise<typeof ContenuEmbarque> {
  contenu ??= import('./contenu-embarque.js').catch((cause: unknown) => { contenu = null; throw cause; });
  return contenu;
}

export function creerDepotContenuAutonome(): DepotContenu {
  return {
    chargerExercice: async (id) => (await chargerContenu()).INDEX_EXERCICES.get(id) ?? null,
    chargerNoeud: async (id) => (await chargerContenu()).INDEX_NOEUDS.get(id) ?? null,
    chargerHabillage: async (id) => (await chargerContenu()).INDEX_HABILLAGES.get(id) ?? null,
    listerNoeuds: async () => [...(await chargerContenu()).INDEX_NOEUDS.values()],
    listerExercices: async () => [...(await chargerContenu()).INDEX_EXERCICES.values()],
    listerCompetences: () =>
      Promise.resolve(Array.isArray(competencesBrut) ? (competencesBrut as readonly Competence[]) : []),
    async lireAsset(chemin: string): Promise<Uint8Array | null> {
      const url = urlAssetAutonome(chemin);
      if (url === null) {
        return null;
      }
      try {
        const reponse = await fetch(url);
        if (!reponse.ok) {
          return null;
        }
        return new Uint8Array(await reponse.arrayBuffer());
      } catch {
        return null;
      }
    }
  };
}
