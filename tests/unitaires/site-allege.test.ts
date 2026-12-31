/** Le site publié pèse ce qu'il sert : ni voix collées dans le script de départ, ni notes de fabrication, ni PNG lourds. */
import { describe, expect, it } from 'vitest';
import { imagesAAlleger, remplacerNoms } from '../../scripts/preparer-publication-pages.mjs';
import { incorporerLAsset, ouvrirSansAttente, sansCommentaires } from '../../client/allegement-site.js';

describe('le script de départ', () => {
  it('n’incorpore jamais une voix, et laisse Vite décider du reste', () => {
    expect(incorporerLAsset('C:/depot/contenu/audio/mots/lune.opus')).toBe(false);
    expect(incorporerLAsset('C:/depot/contenu/assets/gobi/repos.svg')).toBeUndefined();
  });

  it('retire les notes de fabrication à toute profondeur, et rien d’autre', () => {
    const source = { $schema: 's', $commentaire: ['long'], id: 'x', items: [{ $commentaire: 'n', mot: 'lune', reponses: [1, null] }] };
    expect(JSON.parse(sansCommentaires(JSON.stringify(source)))).toEqual({ $schema: 's', id: 'x', items: [{ mot: 'lune', reponses: [1, null] }] });
  });
});

describe('la page d’entrée', () => {
  const page = '<head>\n    <link rel="stylesheet" crossorigin href="/x/assets/style-A.css">\n  </head>\n  <body>\n    <div id="racine">attente</div>\n    <noscript>';
  const fichiers = ['assets/index-A.js', 'assets/port-local-B.js', 'assets/adaptateur-sqlite-wasm-C.js', 'assets/sqlite-wasm.worker-D.js', 'assets/sqlite3-E.wasm'];

  it('montre l’écran d’attente avant la feuille de style, et annonce les morceaux du départ', () => {
    const rendue = ouvrirSansAttente(page, '/x/', fichiers);
    expect(rendue.match(/rel="stylesheet"/gu)).toHaveLength(1);
    expect(rendue.indexOf('stylesheet')).toBeGreaterThan(rendue.indexOf('id="racine"'));
    for (const nom of fichiers.slice(1)) expect(rendue.slice(0, rendue.indexOf('</head>'))).toContain(`crossorigin href="/x/${nom}"`);
  });

  it('refuse un départ dont un morceau a changé de nom', () => {
    expect(() => ouvrirSansAttente(page, '/x/', ['assets/index-A.js'])).toThrow('port-local');
  });
});

describe('les images du site', () => {
  it('ne convertit que les PNG de `contenu/assets`, jamais un masque lu pixel par pixel', () => {
    const noms = imagesAAlleger({
      '../contenu/assets/decors/lac.png': { file: 'assets/lac-Ab1.png' },
      '../contenu/assets/decors/mer.webp': { file: 'assets/mer-Ab2.webp' },
      '../contenu/habillages/campement/chaudron-masque.png': { file: 'assets/chaudron-masque-Ab3.png' },
      'src/main.tsx': { file: 'assets/index-Ab4.js' },
    });
    expect(noms).toEqual(['lac-Ab1.png']);
  });

  it('un même fichier émis sous deux noms source, dont un masque, reste en PNG', () => {
    const noms = imagesAAlleger({
      '../contenu/assets/a.png': { file: 'assets/a-Ab1.png' },
      '../contenu/habillages/b.png': { file: 'assets/a-Ab1.png' },
    });
    expect(noms).toEqual([]);
  });

  it('réécrit chaque nom, même quand l’un finit comme un autre', () => {
    const table = new Map([['on-A.png', 'on-A.webp'], ['ballon-A.png', 'ballon-A.avif']]);
    expect(remplacerNoms('url(/x/assets/ballon-A.png) "/x/assets/on-A.png" autre.png', table)).toBe('url(/x/assets/ballon-A.avif) "/x/assets/on-A.webp" autre.png');
  });
});
