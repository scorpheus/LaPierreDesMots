/** Le livre : les règles, et toutes les histoires de `contenu/livre/`. Aucune page morte, aucune impasse, aucune image absente. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { creerAlea } from '@pierre/partage';
import {
  LIVRE_VIDE, chosesDe, cheminsVersPages, choixDe, debutDe, dernierChoix, derniere, enigmeDe, garder, lignesDe, pageDe, reculer, rejouer, suitesDe, suivre, vrai,
  type EtatLecture, type HistoireLivre,
} from '@pierre/partage/livre';

const DOSSIER = 'contenu/livre';
const HISTOIRES = readdirSync(DOSSIER).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${DOSSIER}/${f}`, 'utf8')) as HistoireLivre);
const page = (numero: number, code: string, plus: object): object => ({ numero, code, titre: code, texte: [code], image: { decor: 'x' }, ...plus });
const PETITE = {
  code: 'petite', niveau: 2, sac: 1, titre: 'Petite', accroche: '', lieu: 'clairiere', verite: '', depart: 'un',
  memoire: { lampe: { genre: 'objet', nom: 'la lampe' }, corde: { genre: 'objet', nom: 'la corde' } },
  pages: [
    page(1, 'un', { choix: [{ texte: 'a', vers: 'deux', gagne: ['lampe'] }, { texte: 'b', vers: 'deux' }] }),
    page(2, 'deux', { texte: ['toujours', { si: 'lampe', t: 'avec' }, { si: '!lampe', t: 'sans' }], choix: [{ texte: 'c', vers: 'trois', gagne: ['corde'] }] }),
    page(3, 'trois', { choix: [{ texte: 'd', vers: 'fin', si: 'laisse:lampe' }], enigme: { question: '?', reponses: ['x', 'y'], bonne: 'y', vers: 'fin', rate: '', aide: '' } }),
    page(4, 'fin', { fin: { nom: 'La fin', genre: 'tendre' } }),
  ],
} as unknown as HistoireLivre;

describe('les règles du livre', () => {
  it('lit les conditions', () => {
    const e: EtatLecture = { page: 'x', m: new Set(['a', 'laisse:b']), vu: new Set(['p']) };
    expect([undefined, 'a', '!a', 'a&!b', 'b|vu:p', 'laisse:b', '!vu:p'].map((si) => vrai(si, e))).toEqual([true, true, false, true, true, true, false]);
  });
  it('un sac plein demande ce qu’on laisse, et s’en souvient', () => {
    const l = rejouer(PETITE, ['0']);
    expect(lignesDe(PETITE, derniere(l))).toEqual(['toujours', 'avec']);
    expect(suivre(PETITE, derniere(l), '0')).toEqual({ plein: ['lampe', 'corde'] });
    const apres = derniere(rejouer(PETITE, ['0', '0-lampe']));
    expect(chosesDe(PETITE, apres, 'objet')).toEqual(['corde']);
    expect(choixDe(PETITE, apres).map((c) => c.choix.texte)).toEqual(['d']);
    expect(suivre(PETITE, derniere(rejouer(PETITE, ['1', '0'])), '0')).toBeNull();
  });
  it('recule, revient au dernier vrai choix, et s’arrête aux pas qui n’existent plus', () => {
    const l = rejouer(PETITE, ['1', '0', 'e', '7']);
    expect([l.pas, derniere(l).page]).toEqual([['1', '0', 'e'], 'fin']);
    expect(derniere(reculer(PETITE, l)).page).toBe('trois');
    expect(derniere(dernierChoix(PETITE, l)).page).toBe('un');
  });
  it('une fin trouvée le reste et enlève le marque-page', () => {
    const lu = garder(LIVRE_VIDE, { histoire: 'petite', pas: ['1'], fin: null });
    expect(lu.marquePages).toEqual({ petite: ['1'] });
    const fini = garder(lu, { histoire: 'petite', pas: ['1', '0', 'e'], fin: 'fin' });
    expect(fini).toEqual({ fins: { petite: ['fin'] }, marquePages: {} });
    expect(garder(fini, { histoire: 'petite', pas: [], fin: 'fin' })).toEqual(fini);
  });
});

describe.each(HISTOIRES.map((h) => [h.titre, h] as const))('« %s »', (_titre, h) => {
  it('atteint toutes ses pages, et chaque pas gardé les retrouve', () => {
    const chemins = cheminsVersPages(h);
    expect(h.pages.map((p) => p.code).filter((code) => !chemins.has(code))).toEqual([]);
    for (const [code, pas] of chemins) expect(derniere(rejouer(h, pas)).page).toBe(code);
  });
  it('trois cents lectures au hasard finissent toutes, sans sac trop plein', () => {
    const alea = creerAlea(7), fins = new Set<string>();
    for (let n = 0; n < 300; n += 1) {
      let e = debutDe(h), pas = 0;
      while (pageDe(h, e.page).fin === undefined) {
        const suites = suitesDe(h, e);
        expect(suites.length, `impasse à la page ${String(pageDe(h, e.page).numero)}`).toBeGreaterThan(0);
        expect(lignesDe(h, e).length).toBeGreaterThan(0);
        expect(chosesDe(h, e, 'objet').length).toBeLessThanOrEqual(h.sac ?? 99);
        e = alea.choisir(suites).etat;
        pas += 1;
        expect(pas).toBeLessThan(200);
      }
      fins.add(e.page);
    }
    expect(fins.size).toBeGreaterThanOrEqual(3);
  });
  it('chaque énigme a sa bonne réponse, et chaque image existe', () => {
    for (const p of h.pages) if (p.enigme !== undefined) expect(p.enigme.reponses).toContain(p.enigme.bonne);
    expect(enigmeDe(h, debutDe(h))).toBeNull();
    const images = [...h.pages.flatMap((p) => [p.image.decor, ...(p.image.decoupes ?? [])]), ...Object.values(h.memoire).flatMap((m) => (m.image === undefined ? [] : [m.image]))];
    expect([...new Set(images)].filter((i) => !existsSync(`contenu/assets/${i}`))).toEqual([]);
  });
});
