/** Les règles du jardin (T48) : tout se rejoue depuis le journal des gestes. */
import { describe, expect, it } from 'vitest';
import {
  CODES_ESPECES, DUREE_STADE_MIN, NOMBRE_PARCELLES, etatDuJardin, gestePossible,
  type CodeEspece, type CodeGesteJardin, type EtatParcelle, type GesteJardin,
} from '@pierre/partage/jardin';
import { creerHorlogeFigee } from '@pierre/partage';

const DEBUT = '2026-12-23T10:00:00.000Z';
/** L'instant situé à `minutes` du début, en avant ou en arrière. */
function a(minutes: number): string {
  const horloge = creerHorlogeFigee('2026-12-23T00:00:00.000Z');
  horloge.avancer({ minutes: 600 + minutes });
  return String(horloge.maintenant());
}
let numero = 0;
const g = (minutes: number, geste: CodeGesteJardin, espece: CodeEspece | null = null, parcelle = 0): GesteJardin =>
  ({ cleGeste: `g${String(numero++)}`, parcelle, geste, espece, faitLe: a(minutes) });
const premiere = (gestes: readonly GesteJardin[], maintenant: number, graines = 3): EtatParcelle =>
  etatDuJardin(gestes, graines, a(maintenant)).parcelles[0]!;
/** Une partie entière de radis : cinq minutes par stade. */
const radis = (debut: number, parcelle = 0): readonly GesteJardin[] => [
  g(debut, 'becher', null, parcelle), g(debut, 'planter', 'radis', parcelle), g(debut, 'arroser', null, parcelle),
  g(debut + 5, 'arroser', null, parcelle), g(debut + 10, 'arroser', null, parcelle), g(debut + 15, 'recolter', null, parcelle),
];

describe('une partie entière', () => {
  it('commence en herbe, sur six parcelles, avec les quatre premières espèces', () => {
    const etat = etatDuJardin([], 3, DEBUT);
    expect(etat.parcelles).toHaveLength(NOMBRE_PARCELLES);
    expect(etat.parcelles[5]).toEqual({ parcelle: 5, terre: 'herbe', espece: null, stade: 0, soif: false, prochainStadeLe: null });
    expect(etat).toMatchObject({ graines: 3, recoltes: {}, especesOuvertes: ['radis', 'tulipe', 'carotte', 'marguerite'] });
  });

  it('va de l’herbe à la récolte, trois arrosages plus tard', () => {
    const gestes = radis(0);
    const apres = (n: number, minutes: number) => premiere(gestes.slice(0, n), minutes);
    expect(apres(1, 0)).toMatchObject({ terre: 'bechee', espece: null, soif: false });
    expect(apres(2, 0)).toMatchObject({ terre: 'plantee', espece: 'radis', stade: 0, soif: true, prochainStadeLe: null });
    expect(apres(3, 0)).toMatchObject({ stade: 0, soif: false, prochainStadeLe: a(5) });
    expect(apres(3, 4.9)).toMatchObject({ stade: 0, soif: false });
    expect(apres(3, 5)).toMatchObject({ stade: 1, soif: true, prochainStadeLe: null });
    expect(apres(4, 10)).toMatchObject({ stade: 2, soif: true });
    expect(apres(5, 15)).toMatchObject({ stade: 3, soif: false, prochainStadeLe: null });
    const fin = etatDuJardin(gestes, 3, a(15));
    expect(fin.parcelles[0]).toEqual({ parcelle: 0, terre: 'bechee', espece: null, stade: 0, soif: false, prochainStadeLe: null });
    expect(fin).toMatchObject({ graines: 2, recoltes: { radis: 1 } });
  });

  it('chaque espèce grandit à sa vitesse', () => {
    expect(DUREE_STADE_MIN).toEqual({ radis: 5, tulipe: 5, carotte: 10, marguerite: 10, salade: 20, tournesol: 20, tomate: 40, citrouille: 40 });
    const carotte = [g(0, 'becher'), g(0, 'planter', 'carotte'), g(0, 'arroser')];
    expect(premiere(carotte, 9.9).stade).toBe(0);
    expect(premiere(carotte, 10).stade).toBe(1);
  });
});

describe('le temps', () => {
  it('une longue absence ne donne qu’un stade, et la plante attend sans rien perdre', () => {
    const gestes = [g(0, 'becher'), g(0, 'planter', 'radis'), g(0, 'arroser')];
    expect(premiere(gestes, 60 * 24 * 30)).toMatchObject({ terre: 'plantee', stade: 1, soif: true });
    expect(premiere(gestes.slice(0, 2), 60 * 24 * 30)).toMatchObject({ stade: 0, soif: true });
    expect(premiere([...gestes, g(60 * 24 * 30, 'arroser')], 60 * 24 * 60)).toMatchObject({ stade: 2, soif: true });
  });

  it('une horloge qui recule un peu laisse la plante boire, sans la faire maigrir', () => {
    const gestes = [g(0, 'becher'), g(0, 'planter', 'radis'), g(0, 'arroser')];
    expect(premiere(gestes, -1)).toMatchObject({ stade: 0, soif: false, prochainStadeLe: a(5) });
  });

  it('une horloge remise à l’heure après une grosse avance ne bloque pas la plante des années', () => {
    // Arrosé alors que la tablette se croyait dix heures plus tard.
    const avance = [g(599, 'becher'), g(599, 'planter', 'radis'), g(599, 'arroser')];
    expect(premiere(avance, 0)).toMatchObject({ stade: 1, soif: true });
    expect(premiere([...avance, g(0, 'arroser')], 1)).toMatchObject({ stade: 1, soif: false, prochainStadeLe: a(5) });
    expect(premiere([...avance, g(0, 'arroser')], 5)).toMatchObject({ stade: 2, soif: true });
  });

  it('une date illisible ne lève pas', () => {
    const gestes = [g(0, 'becher'), g(0, 'planter', 'radis'), { ...g(0, 'arroser'), faitLe: 'hier' }];
    expect(premiere(gestes, 0)).toMatchObject({ stade: 1, soif: true });
    expect(() => etatDuJardin(radis(0).slice(0, 3), 3, 'jamais')).not.toThrow();
  });
});

describe('les gestes impossibles sont ignorés', () => {
  it('herbe : ni planter, ni arroser, ni récolter', () => {
    for (const geste of [g(0, 'planter', 'radis'), g(0, 'arroser'), g(0, 'recolter')]) {
      expect(etatDuJardin([geste], 3, DEBUT)).toEqual(etatDuJardin([], 3, DEBUT));
    }
  });

  it('arroser une plante qui n’a pas soif ne repousse pas son stade', () => {
    const gestes = [g(0, 'becher'), g(0, 'planter', 'radis'), g(0, 'arroser'), g(4, 'arroser')];
    expect(premiere(gestes, 5)).toMatchObject({ stade: 1, soif: true });
    expect(premiere([...radis(0).slice(0, 5), g(15, 'arroser')], 16)).toMatchObject({ stade: 3, soif: false, prochainStadeLe: null });
  });

  it('bêcher ou replanter par-dessus une plante ne la touche pas', () => {
    const gestes = [g(0, 'becher'), g(0, 'planter', 'radis'), g(0, 'becher'), g(0, 'planter', 'tulipe'), g(0, 'recolter')];
    expect(etatDuJardin(gestes, 3, DEBUT)).toMatchObject({ graines: 2, recoltes: {}, parcelles: [{ espece: 'radis', stade: 0 }, {}, {}, {}, {}, {}] });
  });

  it('un geste réémis avec la même clé ne compte qu’une fois', () => {
    const gestes = [...radis(0), g(15, 'planter', 'radis')];
    const reemis = [...gestes, gestes[1]!, gestes[2]!, gestes[5]!];
    expect(etatDuJardin(reemis, 9, a(15))).toEqual(etatDuJardin(gestes, 9, a(15)));
  });

  it('parcelle hors du jardin, espèce absente ou inconnue : rien ne bouge, rien ne lève', () => {
    const gestes = [g(0, 'becher'), g(0, 'becher', null, 6), g(0, 'becher', null, -1), g(0, 'becher', null, 0.5),
      g(0, 'planter'), g(0, 'planter', 'rutabaga' as CodeEspece), g(0, 'danser' as CodeGesteJardin)];
    expect(etatDuJardin(gestes, 3, DEBUT)).toEqual(etatDuJardin(gestes.slice(0, 1), 3, DEBUT));
  });
});

describe('les graines et les espèces', () => {
  it('ne descendent jamais sous zéro, et rien de planté ne disparaît', () => {
    const gestes = [0, 1, 2, 3].flatMap((p) => [g(0, 'becher', null, p), g(0, 'planter', 'radis', p)]);
    const etat = etatDuJardin(gestes, 3, DEBUT);
    expect(etat.graines).toBe(0);
    expect(etat.parcelles.filter((p) => p.terre === 'plantee')).toHaveLength(4);
  });

  it('une espèce de plus toutes les deux récoltes, jusqu’aux huit', () => {
    const recoltes = (n: number) => Array.from({ length: n }, (_, i) => radis(i * 15)).flat();
    const ouvertes = (n: number) => etatDuJardin(recoltes(n), 30, a(n * 15)).especesOuvertes;
    expect(ouvertes(1)).toHaveLength(4);
    expect(ouvertes(2)).toEqual(CODES_ESPECES.slice(0, 5));
    expect(ouvertes(8)).toEqual(CODES_ESPECES);
    expect(ouvertes(12)).toEqual(CODES_ESPECES);
  });

  it('une espèce pas encore ouverte ne se plante pas', () => {
    expect(premiere([g(0, 'becher'), g(0, 'planter', 'salade')], 0)).toMatchObject({ terre: 'bechee', espece: null });
    const gestes = [...radis(0), ...radis(15).slice(1), g(30, 'planter', 'salade')];
    expect(premiere(gestes, 30)).toMatchObject({ terre: 'plantee', espece: 'salade' });
  });
});

describe('gestePossible', () => {
  const possible = (gestes: readonly GesteJardin[], minutes: number, geste: CodeGesteJardin, espece: CodeEspece | null = null, graines = 3) =>
    gestePossible(etatDuJardin(gestes, graines, a(minutes)), geste, 0, espece);

  it('suit la parcelle, d’un geste au suivant', () => {
    const gestes = radis(0);
    const attendus: readonly [number, number, readonly CodeGesteJardin[]][] = [
      [0, 0, ['becher']], [1, 0, ['planter']], [2, 0, ['arroser']], [3, 1, []], [3, 5, ['arroser']],
      [5, 14, []], [5, 15, ['recolter']], [6, 15, ['planter']],
    ];
    for (const [n, minutes, permis] of attendus) {
      const obtenus = (['becher', 'planter', 'arroser', 'recolter'] as const)
        .filter((geste) => possible(gestes.slice(0, n), minutes, geste, geste === 'planter' ? 'radis' : null));
      expect(obtenus, `après ${String(n)} gestes, minute ${String(minutes)}`).toEqual(permis);
    }
  });

  it('refuse de planter sans graine, sans espèce, ou une espèce fermée', () => {
    const terre = [g(0, 'becher')];
    expect(possible(terre, 0, 'planter', 'radis', 1)).toBe(true);
    expect(possible(terre, 0, 'planter', 'radis', 0)).toBe(false);
    expect(possible(terre, 0, 'planter', null)).toBe(false);
    expect(possible(terre, 0, 'planter', 'citrouille')).toBe(false);
  });

  it('refuse une parcelle qui n’existe pas', () => {
    for (const parcelle of [-1, 6, 0.5, Number.NaN]) {
      expect(gestePossible(etatDuJardin([], 3, DEBUT), 'becher', parcelle, null)).toBe(false);
    }
  });
});
