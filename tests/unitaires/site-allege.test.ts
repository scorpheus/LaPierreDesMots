/** Le site publié pèse ce qu'il sert : ni voix collées dans le script de départ, ni notes de fabrication, ni PNG lourds. */
import { describe, expect, it } from 'vitest';
import { remplacerNoms, tableDesImagesAllegees } from '../../scripts/preparer-publication-pages.mjs';
import { incorporerLAsset, sansCommentaires } from '../../client/allegement-site.js';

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

describe('les images du site', () => {
  it('ne convertit que les PNG de `contenu/assets`, jamais un masque lu pixel par pixel', () => {
    const table = tableDesImagesAllegees({
      '../contenu/assets/decors/lac.png': { file: 'assets/lac-Ab1.png' },
      '../contenu/assets/decors/mer.webp': { file: 'assets/mer-Ab2.webp' },
      '../contenu/habillages/campement/chaudron-masque.png': { file: 'assets/chaudron-masque-Ab3.png' },
      'src/main.tsx': { file: 'assets/index-Ab4.js' },
    });
    expect([...table]).toEqual([['lac-Ab1.png', 'lac-Ab1.webp']]);
  });

  it('un même fichier émis sous deux noms source, dont un masque, reste en PNG', () => {
    const table = tableDesImagesAllegees({
      '../contenu/assets/a.png': { file: 'assets/a-Ab1.png' },
      '../contenu/habillages/b.png': { file: 'assets/a-Ab1.png' },
    });
    expect(table.size).toBe(0);
  });

  it('réécrit chaque nom, même quand l’un finit comme un autre', () => {
    const table = new Map([['on-A.png', 'on-A.webp'], ['ballon-A.png', 'ballon-A.webp']]);
    expect(remplacerNoms('url(/x/assets/ballon-A.png) "/x/assets/on-A.png" autre.png', table)).toBe('url(/x/assets/ballon-A.webp) "/x/assets/on-A.webp" autre.png');
  });
});
