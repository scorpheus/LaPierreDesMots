/** Parent, 30 déc. 2026 : la bonne réponse ne reste jamais à la même place, et n'est pas toujours le nombre du milieu. */
import { describe, expect, it } from 'vitest';
import { creerAlea } from '../../../partage/src/alea.js';
import { CHEMINS, bienMelangee, pierresProposees, placeDeLaReponse, retirerPierre, tartesProposees, type ExerciceChemin } from '../../../partage/src/mathematiques/index.js';
import { gestesJustes } from './oracle-chemins.js';

/** Ce que l'écran montre, de gauche à droite : le geste de chaque réponse. */
function ecran(e: ExerciceChemin): readonly number[] | null {
  switch (e.type) {
    case 'pierres': return pierresProposees(e);
    case 'pont': case 'partage': case 'lire-heure': case 'voyage': return e.choix;
    case 'parts': return tartesProposees(e);
    case 'comparer': return e.choix.map((_, i) => i);
    case 'equerre': return e.angles.map((_, i) => i);
    default: return null;
  }
}
const PIERRES = CHEMINS.flatMap((c) => c.pierres.map((p, rang) => ({ chemin: c.code, rang, type: p.type, exercices: p.exercices }))).filter(({ exercices }) => ecran(exercices[0]!) !== null);
const compter = (l: readonly number[]): readonly number[] => [...new Set(l)].map((v) => l.filter((x) => x === v).length);
const lieux = (exercices: readonly ExerciceChemin[]): readonly number[] => exercices.map((e) => ecran(e)!.indexOf(gestesJustes(e)[0]!));

describe('la bonne réponse change de place', () => {
  it('concerne au moins dix-neuf pierres, dont « Partage les sacs »', () => {
    expect(PIERRES.length).toBeGreaterThanOrEqual(19);
    expect(PIERRES.filter(({ type }) => type === 'partage')).toHaveLength(3);
  });

  it.each(PIERRES)('$chemin, pierre $rang ($type) : trois places au moins en quatre calculs, tirés ou non', ({ chemin, rang, exercices }) => {
    const alea = creerAlea(700 + rang);
    for (const quatre of [exercices, ...Array.from({ length: 200 }, () => retirerPierre(chemin, rang, alea).exercices)]) {
      const places = lieux(quatre);
      expect(places, JSON.stringify(quatre)).not.toContain(-1);
      expect(compter(places).length, `${places.join(' ')} ${JSON.stringify(quatre)}`).toBeGreaterThanOrEqual(3);
      expect(quatre.map((e) => placeDeLaReponse(e)!.place)).toEqual(places);
    }
  });

  it.each(PIERRES.filter(({ type }) => ['pierres', 'pont', 'partage'].includes(type)))('$chemin, pierre $rang ($type) : le nombre du milieu n’est juste que deux fois sur quatre au plus', ({ chemin, rang, exercices }) => {
    const alea = creerAlea(900 + rang);
    for (const quatre of [exercices, ...Array.from({ length: 200 }, () => retirerPierre(chemin, rang, alea).exercices)]) {
      const milieu = quatre.filter((e) => [...ecran(e)!].sort((x, y) => x - y)[1] === gestesJustes(e)[0]);
      expect(milieu.length, JSON.stringify(quatre)).toBeLessThanOrEqual(2);
    }
  });

  it('les deux dessins d’une histoire sont justes chacun leur tour', () => {
    for (const { pierres } of CHEMINS) for (const { type, exercices } of pierres) if (type === 'histoire') expect(new Set(exercices.map((e) => placeDeLaReponse(e)!.place)).size).toBe(2);
  });

  it('reconnaît une pierre mal mélangée', () => {
    const partage = (choix: readonly number[], sacs: number): ExerciceChemin => ({ type: 'partage', total: 3 * sacs, charrettes: 3, choix });
    expect(bienMelangee([partage([5, 6, 7], 6), partage([4, 5, 6], 5), partage([7, 8, 9], 8), partage([3, 4, 5], 4)])).toBe(false);
    expect(bienMelangee([partage([6, 5, 7], 6), partage([4, 5, 6], 5), partage([7, 9, 8], 8), partage([3, 4, 5], 4)])).toBe(false);
  });
});
