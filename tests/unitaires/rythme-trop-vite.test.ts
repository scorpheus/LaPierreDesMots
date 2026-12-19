/** T50 — la pause « Trop vite ! » : deux erreurs données sans le temps de lire, jamais une réponse juste. */
import { describe, expect, it } from 'vitest';
import { creerRythme, noterGeste, noterReponse, reprendreRythme } from '@pierre/partage';

/** Joue une suite [secondes depuis la réponse précédente, 'juste' | 'faux', gestes] ; rend les pauses. */
function jouer(suite: ReadonlyArray<readonly [number, 'juste' | 'faux', number?]>): readonly (number | null)[] {
  let instant = 1_000_000;
  let rythme = creerRythme(instant);
  return suite.map(([secondes, issue, gestes = 1]) => {
    instant += secondes * 1000;
    for (let i = 0; i < gestes; i += 1) rythme = noterGeste(rythme);
    const suivant = noterReponse(rythme, { fausse: issue === 'faux', maintenantMs: instant });
    rythme = suivant.rythme;
    if (suivant.pauseMs !== null) {
      instant += suivant.pauseMs;
      rythme = reprendreRythme(rythme, instant);
    }
    return suivant.pauseMs;
  });
}

describe('T50 — « Trop vite ! »', () => {
  it('deux erreurs données en moins de deux secondes : une pause de 4 secondes', () => {
    expect(jouer([[1, 'faux'], [1, 'faux']])).toEqual([null, 4000]);
  });

  it('une réponse juste ne la déclenche jamais, même en rafale', () => {
    expect(jouer(Array.from({ length: 20 }, () => [0.1, 'juste'] as const)).every((p) => p === null)).toBe(true);
  });

  it('un lecteur lent qui se trompe sans cesse n’est jamais arrêté', () => {
    expect(jouer(Array.from({ length: 20 }, () => [4, 'faux'] as const)).every((p) => p === null)).toBe(true);
  });

  it('une seule erreur vite donnée ne suffit pas, ni deux erreurs éloignées', () => {
    expect(jouer([[1, 'faux'], [5, 'juste'], [5, 'juste'], [5, 'juste'], [1, 'faux']]).every((p) => p === null)).toBe(true);
  });

  it('prendre puis poser laisse une seconde de plus', () => {
    expect(jouer([[2.5, 'faux', 2], [2.5, 'faux', 2]])).toEqual([null, 4000]);
    expect(jouer([[2.5, 'faux'], [2.5, 'faux']])).toEqual([null, null]);
  });

  it('recommencer donne 6 puis 8 secondes, jamais plus, et une seule erreur suffit', () => {
    expect(jouer([[1, 'faux'], [1, 'faux'], [1, 'faux'], [1, 'faux'], [1, 'faux']])).toEqual([null, 4000, 6000, 8000, 8000]);
  });

  it('tapoter deux fois la même mauvaise réponse compte une seule fois', () => {
    const faux = (cle: string, maintenantMs: number) => ({ fausse: true, maintenantMs, cle });
    let pas = noterReponse(creerRythme(0), faux('lapin', 1000));
    for (const instant of [1200, 1400, 1600]) pas = noterReponse(pas.rythme, faux('lapin', instant));
    expect(pas.pauseMs).toBeNull();
    expect(noterReponse(pas.rythme, faux('vélo', 2200)).pauseMs).toBe(4000);
  });

  it('quatre réponses posées effacent la surveillance', () => {
    expect(jouer([[1, 'faux'], [1, 'faux'], [5, 'juste'], [5, 'faux'], [5, 'juste'], [5, 'juste'], [1, 'faux'], [1, 'faux']]))
      .toEqual([null, 4000, null, null, null, null, null, 4000]);
  });
});
