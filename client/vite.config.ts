// Configuration Vite du client — contrat technique v1 § 1.4, § 3.2 et § 7.3,
// prolongé par le contrat des features v2 § 4.7 (les 9 sous-chemins) — lot L2-B.
//
// Quatre responsabilités, et rien d'autre :
//   1. les NEUF alias vers les SOURCES de `@pierre/partage` (§ 4.7) — aucune construction
//      préalable n'est nécessaire, ni en dev, ni en test ;
//   2. le proxy `/api` vers le serveur Fastify, pour que le client dev parle au vrai serveur ;
//   3. le dossier de sortie choisi PAR MODE : `dist/` en production, `dist-test/` en mode test.
//      Les deux ne se croisent jamais (§ 7.3) : `verifier-bundle.mjs` inspecte le premier,
//      Playwright sert le second ;
//   4. `publicDir` pour les polices locales, chargées au premier vrai texte de lecture
//      (v2 § 9.3, D19).
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

import { departSansAttente, incorporerLAsset, retirerCommentaires } from './allegement-site.js';

/** Ports gelés par le contrat § 0. Écrits en clair : aucune lecture d'environnement ici. */
const PORT_SERVEUR = 8080;
const PORT_VITE = 5173;

const source = (chemin: string): string =>
  fileURLToPath(new URL(`../partage/src/${chemin}`, import.meta.url));

/**
 * L'ORDRE DES CLÉS COMPTE, et il devient critique à neuf entrées (contrat v2 § 4.7).
 *
 * Vite compare les alias chaîne par PRÉFIXE : `@pierre/partage` placé avant
 * `@pierre/partage/lecture` capturerait ce dernier et résoudrait
 * `partage/src/index.ts/lecture` — un import silencieusement faux, qui ne se verrait qu'à
 * l'exécution. Du plus spécifique au moins spécifique, donc, et le barillet nu EN DERNIER.
 *
 * ⚠ Les mêmes neuf entrées, dans le même ordre, vivent dans `vitest.config.ts`, possédé par
 * L2-D. Le contrat § 11 nomme cette duplication comme un risque et demande de la vérifier
 * DES DEUX CÔTÉS. Signalé au rapport de L2-B.
 */
const ALIAS_PARTAGE = {
  '@pierre/partage/validation': source('contenu/validation.ts'),
  '@pierre/partage/factices': source('fournisseurs/factices.ts'),
  '@pierre/partage/pedagogie': source('pedagogie/index.ts'),
  '@pierre/partage/miroir': source('pedagogie/miroir.ts'),
  '@pierre/partage/lecture': source('lecture/index.ts'),
  '@pierre/partage/recompenses': source('recompenses/index.ts'),
  '@pierre/partage/monde': source('monde/index.ts'),
  '@pierre/partage/parent': source('parent/index.ts'),
  // ── AJOUT N4 (contrat de finition v3) ─────────────────────────────────────────────────
  // Le § 4.4 confie à N4 `partage/src/ouverture/index.ts` avec pour rôle « sous-chemin
  // `@pierre/partage/ouverture` », mais n'attribue à AUCUN lot les trois fichiers où un
  // sous-chemin se déclare (`partage/package.json`, ce fichier, `vitest.config.ts`). Sans
  // cette ligne le sous-chemin n'existe pas et le livrable de N4 est creux. Signalé au
  // rapport de N4 comme omission du plan gelé — N2 (`/voix`) a le même besoin, et l'ajout
  // est purement additif, donc fusionnable.
  '@pierre/partage/ouverture': source('ouverture/index.ts'),
  // AJOUT N2 — même omission, même remède, et la note de N4 ci-dessus la prévoyait.
  // `@pierre/partage/voix` porte les VALEURS de N2 (`aUnClip`, `clipDe`, `SEUIL_QC`) : la
  // convention C1 leur interdit le barillet, donc sans cette ligne le client ne les résout
  // pas et `voix-fichier.ts` ne se lie pas.
  '@pierre/partage/voix': source('voix/index.ts'),
  // AJOUT portage Android — Docs/addendum-portage-android.md § 3. Résolu ici pour que
  // `client/src/base/adaptateur-capacitor-sqlite.ts` et `migrations-autonome.ts` (mode
  // autonome uniquement, Lot 3) compilent ; le mode LAN n'importe jamais ce sous-chemin, donc
  // sa présence ici n'entraîne rien dans le bundle du contrat § 3.1 tant que rien ne l'importe.
  '@pierre/partage/base/maths': source('base/services/api-mathematiques.ts'),
  '@pierre/partage/base': source('base/index.ts'),
  '@pierre/partage/mathematiques': source('mathematiques/index.ts'),
  '@pierre/partage/jardin': source('jardin/index.ts'),
  '@pierre/partage/cuisine': source('cuisine/index.ts'),
  '@pierre/partage/livre': source('livre/index.ts'),
  '@pierre/partage/mots-croises': source('mots-croises/index.ts'),
  '@pierre/partage/reprise-lecture': source('reprise-lecture/index.ts'),
  '@pierre/partage': source('index.ts')
};

const PROXY_API = {
  '/api': {
    target: `http://127.0.0.1:${PORT_SERVEUR}`,
    changeOrigin: false,
    ws: false
  }
};

/** Les règles de la Vallée et leur service : ils n'arrivent qu'avec la première question sur les maths. */
function estDeLaVallee(chemin: string): boolean {
  return chemin.includes('/partage/src/mathematiques/')
    || /\/partage\/src\/base\/services\/(?:api-mathematiques|chemins-maths)\.ts$/u.test(chemin);
}

function joindreBase(base: string, chemin: string): string {
  return `${base}${chemin.replace(/^\/+/, '')}`;
}

/**
 * Les chemins absolus du mode LAN ne doivent pas fuir dans le livrable Pages.
 *
 * Deux familles ne peuvent pas etre corrigees dans leurs sources sans casser le serveur LAN :
 * les WOFF2 de `public/` et les PNG references depuis les SVG d'habillage. Vite connait ici le
 * nom empreinte de chaque asset emis ; le remplacement est donc mesure sur le bundle, jamais
 * devine depuis un nom de fichier.
 */
function adapterCheminsPwa(base: string): Plugin {
  return {
    name: 'pierre-chemins-pwa',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const sortieParCheminContenu = new Map<string, string>();

      for (const sortie of Object.values(bundle)) {
        if (sortie.type !== 'asset') continue;
        const noms = [
          sortie.originalFileName,
          ...((sortie as typeof sortie & { originalFileNames?: readonly string[] }).originalFileNames ?? [])
        ];
        for (const nom of noms) {
          if (nom == null) continue;
          const normalise = `/${nom.replaceAll('\\', '/')}`;
          const marqueur = '/contenu/';
          const position = normalise.lastIndexOf(marqueur);
          if (position !== -1) {
            sortieParCheminContenu.set(
              normalise.slice(position + marqueur.length),
              joindreBase(base, sortie.fileName)
            );
          }
        }
      }

      const introuvables = new Set<string>();
      for (const sortie of Object.values(bundle)) {
        if (sortie.type === 'chunk') {
          // `client/src/lecture/polices.ts` fabrique aussi ces URL a l'execution. Le contrat
          // interdit de changer sa forme LAN ; seul le build PWA recoit donc le sous-chemin.
          sortie.code = sortie.code.replace(
            /(["'`])\/polices\//gu,
            `$1${joindreBase(base, 'polices/')}`
          );
          continue;
        }
        if (sortie.type !== 'asset') continue;
        let source = sortie.source;
        if (typeof source !== 'string') continue;

        if (sortie.fileName.endsWith('.css')) {
          source = source.replace(
            /url\((["']?)\/polices\//gu,
            `url($1${joindreBase(base, 'polices/')}`
          );
        }

        if (sortie.fileName.endsWith('.svg')) {
          source = source.replace(
            /(href|xlink:href)=(["'])\/api\/contenu\/assets\/([^"']+)\2/gu,
            (
              attributComplet: string,
              attribut: string,
              guillemet: string,
              cheminEncode: string
            ) => {
              let chemin = cheminEncode;
              try {
                chemin = decodeURIComponent(cheminEncode);
              } catch {
                // Le chemin brut sera signale comme introuvable plus bas.
              }
              const cible = sortieParCheminContenu.get(chemin);
              if (cible === undefined) {
                introuvables.add(chemin);
                return attributComplet;
              }
              return `${attribut}=${guillemet}${cible}${guillemet}`;
            }
          );
        }
        sortie.source = source;
      }

      if (introuvables.size > 0) {
        this.error(
          `Assets imbriques introuvables dans le build PWA : ${[...introuvables].sort().join(', ')}`
        );
      }
    }
  };
}

export default defineConfig(({ mode }) => {
  const estTest = mode === 'test';
  const estAutonome = mode === 'autonome';
  const estPwa = mode === 'pwa';
  const base = estPwa ? '/LaPierreDesMots/' : '/';

  return {
    // ═══════════════════════════════════════════════════════════════════════════════════════
    // CHEMINS ABSOLUS — corrigé à l'intégration de la campagne N. Mesuré, pas supposé.
    //
    // Cette ligne valait `'./'`, au motif que « le bundle est servi indifféremment depuis
    // Vite, depuis Fastify ou depuis un `file://` de dépannage ». Le motif est VOID et la
    // conséquence était un écran blanc sans issue :
    //
    //  1. le motif ne tenait déjà pas pour les polices : leurs URL locales sont absolues.
    //     Un `file://` ne les résolvait donc pas. On payait le prix d'une portabilité qui
    //     n'existait pas.
    //
    //  2. le prix, lui, était réel. Sous `base: './'`, `index.html` porte
    //     `src="./assets/index-*.js"`. Le navigateur le résout contre le RÉPERTOIRE de l'URL
    //     courante : à `/parent/dashboard`, cela donne `/parent/assets/index-*.js`. Le repli
    //     SPA de `serveur/src/statique.ts` répond alors `index.html` — mesuré :
    //
    //         $ curl -o /dev/null -w "%{http_code} %{content_type}" \
    //               http://127.0.0.1:8098/parent/assets/index-2mjMLhgT.js
    //         200 text/html; charset=utf-8            <-- du HTML là où le module est attendu
    //
    //     Le module ne se charge pas, React ne monte jamais, la page reste BLANCHE et n'offre
    //     aucune sortie. C'est la règle absolue « AUCUN ÉTAT SANS ISSUE » enfreinte sur la
    //     seule route de profondeur 2 du dépôt — `/parent/dashboard`, précisément l'écran que
    //     le père cherchait. Tout rechargement ou favori sur cette URL donnait un écran mort.
    //
    // `'/'` rend les chemins absolus : ils résolvent identiquement à toute profondeur d'URL.
    // Le service Fastify et le serveur Vite servent tous deux depuis la racine du site, donc
    // aucun des deux n'y perd quoi que ce soit.
    //
    // Gardé par `tests/e2e/parcours-profondeur-url.spec.ts`, qui recharge CHAQUE route de
    // `CHEMINS` par une vraie navigation et exige que l'application monte.
    // ═══════════════════════════════════════════════════════════════════════════════════════
    base,
    plugins: [
      react(),
      tailwind(),
      ...(estPwa ? [retirerCommentaires(), departSansAttente(base), adapterCheminsPwa(base)] : [])
    ],

    // Les cinq WOFF2 vivent dans `client/public/polices/` et sont copiés tels quels à la
    // racine du bundle : `/polices/andika-regular.woff2`. `prechargerPolice` charge Andika
    // dès la première `ZoneDeLecture`, au lieu de faire peser 18,9 Kio sur l'accueil qui ne
    // s'en sert pas. Les fichiers ne sont PAS versionnés — ils sont téléchargés à
    // l'installation par `scripts/telecharger-polices.mjs`, empreintes SHA-256 épinglées
    // (D9 : rien ne s'installe hors du dossier du projet).
    publicDir: 'public',

    resolve: { alias: ALIAS_PARTAGE },

    // Le Worker SQLite contient un import dynamique (configuration du VFS avant chargement du
    // WASM) : sa sortie doit donc rester en modules ES, seul format Rollup compatible avec ce
    // découpage.
    worker: { format: 'es' },

    // `host: true` : la tablette du LAN doit pouvoir joindre le serveur de développement.
    server: { port: PORT_VITE, strictPort: true, host: true, proxy: PROXY_API },
    preview: { port: PORT_VITE + 1, strictPort: true, host: true, proxy: PROXY_API },

    build: {
      // Trois sorties, qui ne se croisent JAMAIS (§ 7.3, prolongé par le portage Android) :
      // `dist/` (LAN, contrat § 7.3, `verifier-bundle.mjs` l'inspecte), `dist-test/` (Playwright),
      // `dist-autonome/` (Capacitor `webDir`, Lot 5 — Docs/addendum-portage-android.md § 6).
      outDir: estTest ? 'dist-test' : estAutonome ? 'dist-autonome' : estPwa ? 'dist-pwa' : 'dist',
      emptyOutDir: true,
      // La finalisation PWA emploie ce manifeste pour relier les images imbriquées dans les
      // SVG aux noms empreintés réellement émis par Vite.
      manifest: estPwa,
      ...(estPwa ? { assetsInlineLimit: incorporerLAsset } : {}),
      target: 'es2022',
      // Sources de débogage dans le build de test uniquement : elles ne doivent jamais
      // peser dans le budget de 250 Ko gzip mesuré sur `dist/` (§ 7.3).
      sourcemap: estTest,
      cssCodeSplit: false,
      // Les ports chargés dynamiquement partagent ces contrats avec les écrans.
      // Les garder hors de l'entrée évite un cycle d'évaluation avec son await.
      rollupOptions: {
        // Ces modules ne font que déclarer. Sans le dire, Rollup garde un `import` nu qui les ramène au départ.
        treeshake: { moduleSideEffects: (id) => !estDeLaVallee(id.replaceAll('\\', '/')) },
        output: {
          manualChunks(id) {
            const chemin = id.replaceAll('\\', '/');
            // La Vallée n'arrive qu'avec son premier écran : 20 Ko au démarrage sans servir (parent, 30 déc. 2026 : « trouve comment alléger aussi le départ »).
            if (estDeLaVallee(chemin)) return 'partage-vallee';
            if (chemin.includes('/partage/src/')) return 'partage';
            // La PWA partage aussi ces documents entre le port local et les écrans.
            if (chemin.includes('/contenu/monde/') || chemin.includes('/contenu/referentiel/')) {
              return 'referentiels';
            }
            return undefined;
          },
        },
      },
      // Le budget de 250 Ko gzip (§ 7.3) est un contrat du mode LAN. Le mode autonome embarque
      // `contenu/` (7,29 Mo) et le pont SQLite : lui appliquer la même alerte serait du bruit,
      // pas un garde-fou — `verifier-bundle.mjs` ne mesure d'ailleurs que `dist/`.
      chunkSizeWarningLimit: estAutonome || estPwa ? 8192 : 250
    },

    // Le montage de `window.__test` est gardé par `import.meta.env.MODE === 'test'` dans
    // `src/main.tsx`. Vite remplace ce littéral au build : en production la branche est
    // statiquement fausse et Rollup élimine le chunk dynamique (§ 7.2).
    define: {}
  };
});
