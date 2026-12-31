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

/** Les morceaux que le départ demande toujours, mais en deuxième ou troisième vague : le port local, puis la base. */
const MORCEAUX_DU_DEPART = ['port-local', 'adaptateur-sqlite-wasm'];
/** Ce que le Worker de la base demande à son tour, en trois vagues : un document ne sait l'annoncer que par `fetch`. */
const FICHIERS_DE_LA_BASE = [/sqlite-wasm\.worker-[^/]+\.js$/u, /sqlite3-[^/]+\.wasm$/u];

/**
 * Le HTML annonce ces morceaux dès la première ligne, et la feuille de style passe après l'écran d'attente : en
 * tête de page, elle retient tout affichage. Les scripts l'attendent toujours, l'écran suivant est donc habillé.
 */
export function ouvrirSansAttente(html: string, base: string, fichiers: readonly string[]): string {
  const feuilles = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/gu) ?? [];
  const liens = MORCEAUX_DU_DEPART.map((nom) => {
    const fichier = fichiers.find((candidat) => new RegExp(`(?:^|/)${nom}-[^/]+\\.js$`, 'u').test(candidat));
    if (fichier === undefined) throw new Error(`Morceau du départ introuvable : ${nom}.`);
    return `    <link rel="modulepreload" crossorigin href="${base}${fichier}">\n`;
  });
  for (const motif of FICHIERS_DE_LA_BASE) {
    const fichier = fichiers.find((candidat) => motif.test(candidat));
    if (fichier === undefined) throw new Error(`Fichier de la base introuvable : ${motif.source}.`);
    liens.push(`    <link rel="preload" as="fetch" crossorigin href="${base}${fichier}">\n`);
  }
  const fin = html.search(/\s*<noscript>/u);
  if (fin === -1 || feuilles.length === 0) throw new Error('`index.html` ne porte plus la feuille de style ou le repli attendus.');
  const corps = `${html.slice(0, fin)}\n${feuilles.join('').trimEnd()}${html.slice(fin)}`;
  return feuilles.reduce((page, feuille) => page.replace(feuille, ''), corps).replace('  </head>', `${liens.join('')}  </head>`);
}

export function departSansAttente(base: string): Plugin {
  return {
    name: 'pierre-depart-sans-attente',
    transformIndexHtml: {
      order: 'post',
      handler: (html, { bundle }) => (bundle === undefined ? html : ouvrirSansAttente(html, base, Object.keys(bundle))),
    },
  };
}
