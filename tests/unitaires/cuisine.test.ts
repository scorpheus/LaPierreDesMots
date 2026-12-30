/** Les règles de la cuisine : tout mélange donne une recette, et tout se rejoue depuis le journal. */
import { describe, expect, it } from 'vitest';
import { CODES_ESPECES, etatDuJardin, type CodeEspece } from '@pierre/partage/jardin';
import {
  CODES_CONVIVES, FLEURS, LEGUMES, PLAT_PREFERE, RECETTES, etatDeLaCuisine, gesteCuisinePossible, ingredientsPour, recetteDe, recetteDuCode,
  type CodeConvive, type GesteCuisine,
} from '@pierre/partage/cuisine';
import { creerHorlogeFigee } from '@pierre/partage';

function a(minutes: number): string {
  const horloge = creerHorlogeFigee('2026-12-30T00:00:00.000Z');
  horloge.avancer({ minutes: 600 + minutes });
  return String(horloge.maintenant());
}
let numero = 0;
const cle = (): string => `g${String(numero++)}`;
const cuisiner = (premier: CodeEspece, second: CodeEspece, minutes = 0): GesteCuisine => ({ geste: 'cuisiner', premier, second, cleGeste: cle(), faitLe: a(minutes) });
const donner = (recette: string, convive: CodeConvive, minutes = 0): GesteCuisine => ({ geste: 'donner', recette, convive, cleGeste: cle(), faitLe: a(minutes) });
const PLEIN = Object.fromEntries(CODES_ESPECES.map((e) => [e, 9]));

describe('les recettes', () => {
  it('range les huit plantes en fleurs et en légumes, sans reste', () => {
    expect([...FLEURS, ...LEGUMES].sort()).toEqual([...CODES_ESPECES].sort());
  });

  it('donne une recette à chaque mélange, le même dans les deux ordres, et toutes se trouvent', () => {
    const trouvees = new Set<string>();
    for (const x of CODES_ESPECES) for (const y of CODES_ESPECES) {
      const r = recetteDe(x, y);
      expect(r, `${x} et ${y}`).toBeDefined();
      expect(recetteDe(y, x)).toBe(r);
      const fleurs = [x, y].filter((e) => (FLEURS as readonly string[]).includes(e)).length;
      expect({ 0: ['plat', 'drole'], 1: ['farce'], 2: ['pouvoir'] }[fleurs], `${x} et ${y}`).toContain(r.sorte);
      expect(r.effet === null).toBe(fleurs === 0);
      trouvees.add(r.code);
    }
    expect([...trouvees].sort()).toEqual(RECETTES.map((r) => r.code).sort());
    expect(RECETTES).toHaveLength(26);
  });

  it('chaque ami a son plat préféré, un vrai plat, et aucun ne partage le sien', () => {
    const plats = CODES_CONVIVES.flatMap((ami) => PLAT_PREFERE[ami] ?? []);
    expect(plats).toHaveLength(CODES_CONVIVES.length - 1);
    expect(new Set(plats).size).toBe(plats.length);
    for (const plat of plats) expect(['plat', 'drole']).toContain(recetteDuCode(plat)?.sorte);
  });

  it('dit avec quoi se fait une recette, et seulement si tout est là', () => {
    const { premier } = recetteDe('radis', 'radis');
    expect(premier).toBe('radis');
    expect(ingredientsPour(recetteDe('radis', 'radis'), { radis: 1 })).toBeNull();
    expect(ingredientsPour(recetteDe('radis', 'radis'), { radis: 2 })).toEqual(['radis', 'radis']);
    expect(ingredientsPour(recetteDe('carotte', 'tulipe'), { carotte: 1 })).toBeNull();
    expect(ingredientsPour(recetteDe('carotte', 'tulipe'), { carotte: 1, tournesol: 1 })).toEqual(['tournesol', 'carotte']);
  });
});

describe('le journal de la cuisine', () => {
  it('prend au panier, pose sur l’étagère, puis donne', () => {
    const gestes = [cuisiner('carotte', 'tomate'), cuisiner('tomate', 'carotte')];
    expect(etatDeLaCuisine(gestes, { carotte: 3, tomate: 2 }, a(1))).toEqual({
      panier: { carotte: 1, tomate: 0 }, etagere: { 'carotte-tomate': 2 }, connues: ['carotte-tomate'], preferesTrouves: [], pouvoirs: [],
    });
    const servi = etatDeLaCuisine([...gestes, donner('carotte-tomate', 'plume')], { carotte: 3, tomate: 2 }, a(1));
    expect(servi).toMatchObject({ etagere: { 'carotte-tomate': 1 }, preferesTrouves: ['plume'], pouvoirs: [] });
    expect(etatDeLaCuisine([...gestes, donner('carotte-tomate', 'roc')], {}, a(1)).preferesTrouves).toEqual([]);
  });

  it('ignore une clé réémise et un plat qui n’est pas prêt', () => {
    const un = cuisiner('radis', 'radis');
    expect(etatDeLaCuisine([un, un], { radis: 4 }, a(0))).toMatchObject({ panier: { radis: 2 }, etagere: { 'radis-radis': 1 } });
    expect(etatDeLaCuisine([donner('radis-radis', 'roc')], {}, a(0))).toMatchObject({ etagere: {}, preferesTrouves: [] });
  });

  it('un beau pouvoir tient la journée, une farce dix minutes, et la dernière potion remplace l’autre', () => {
    const feu = [cuisiner('tulipe', 'tulipe'), donner('tulipe-tulipe', 'filou', 1)];
    const pouvoirs = (gestes: readonly GesteCuisine[], minutes: number) => etatDeLaCuisine(gestes, PLEIN, a(minutes)).pouvoirs;
    expect(pouvoirs(feu, 2)).toEqual([{ convive: 'filou', effet: 'fete', jusquA: a(721) }]);
    expect(pouvoirs(feu, 720.9)).toHaveLength(1);
    expect(pouvoirs(feu, 721)).toEqual([]);
    const hic = [...feu, cuisiner('tulipe', 'radis', 5), donner('farce-radis', 'filou', 5)];
    expect(pouvoirs(hic, 6)).toEqual([{ convive: 'filou', effet: 'hic', jusquA: a(15) }]);
    expect(pouvoirs(hic, 15)).toEqual([]);
    expect(pouvoirs([...hic, cuisiner('tulipe', 'tulipe', 5), donner('tulipe-tulipe', 'roc', 5)], 6).map((p) => p.convive)).toEqual(['filou', 'roc']);
  });

  it('une horloge remise en arrière ne garde pas un pouvoir pour toujours', () => {
    const gestes = [cuisiner('tulipe', 'radis', 900), donner('farce-radis', 'roc', 900)];
    expect(etatDeLaCuisine(gestes, PLEIN, a(0)).pouvoirs).toEqual([]);
  });

  it('ne cuisine que ce que le panier contient', () => {
    const etat = etatDeLaCuisine([], { radis: 1, carotte: 1 }, a(0));
    expect(gesteCuisinePossible(etat, { geste: 'cuisiner', premier: 'radis', second: 'carotte' })).toBe(true);
    expect(gesteCuisinePossible(etat, { geste: 'cuisiner', premier: 'radis', second: 'radis' })).toBe(false);
    expect(gesteCuisinePossible(etat, { geste: 'donner', recette: 'radis-radis', convive: 'gobi' })).toBe(false);
  });

  it('le panier du jardin montre ce qui reste après la cuisine', () => {
    expect(etatDuJardin([], 3, a(0), { radis: 2 }).panier).toEqual({});
  });
});
