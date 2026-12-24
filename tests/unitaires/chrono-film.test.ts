/** T88 — le montage du film (`chrono`) : ce que l'enfant pose avant que le moteur ne juge, et où. */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ContenuChrono, Exercice } from '@pierre/partage';
import { composerFilm, garderLeDebut, nombreAcquis, poserDansLeFilm, retirerDuFilm } from '../../client/src/moteurs/chrono/film.js';
import { LIEUX_DU_FILM, lieuDuFilm } from '../../client/src/moteurs/chrono/lieux.js';
import { lireJson } from '../configuration/preparation.js';

const ordre = ['a', 'b', 'c'];
const vide = { ordre, acquis: {}, places: {} };

describe('chrono — le montage', () => {
  it('une carte touchée prend la première case vide ; tirée, la case visée', () => {
    const places = poserDansLeFilm(vide, 'c', 2);
    expect(composerFilm({ ...vide, places })).toEqual([null, null, 'c']);
    expect(composerFilm({ ...vide, places: poserDansLeFilm({ ...vide, places }, 'b') })).toEqual(['b', null, 'c']);
  });

  it('une image posée sur une autre la renvoie à la réserve, et n’est jamais à deux endroits', () => {
    const places = poserDansLeFilm({ ...vide, places: { a: 0, b: 1 } }, 'b', 0);
    expect(composerFilm({ ...vide, places })).toEqual(['b', null, null]);
    expect(composerFilm({ ...vide, places: retirerDuFilm(places, 'b') })).toEqual([null, null, null]);
  });

  it('les images acquises tiennent le début : on ne pose rien dessus, on ne les déplace pas', () => {
    const montage = { ordre, acquis: { a: '1' }, places: { b: 0, c: 1 } };
    expect(nombreAcquis(montage)).toBe(1);
    expect(composerFilm(montage)).toEqual(['a', 'c', null]);
    expect(poserDansLeFilm(montage, 'b', 0)).toBe(montage.places);
    expect(poserDansLeFilm(montage, 'a')).toBe(montage.places);
  });

  it('un second toucher sur une carte déjà posée ne la déplace pas', () => {
    const places = { a: 0 };
    expect(poserDansLeFilm({ ...vide, places }, 'a')).toBe(places);
  });

  it('un film plein ne prend plus rien ; coupé, il garde ce qui précède la coupure', () => {
    const plein = { a: 0, c: 1, b: 2 };
    expect(poserDansLeFilm({ ...vide, places: plein }, 'd')).toBe(plein);
    expect(garderLeDebut(plein, 1)).toEqual({ a: 0 });
  });
});

describe('chrono — les cases du décor', () => {
  const livres = readdirSync('contenu/exercices', { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map((f) => lireJson<Exercice>(`contenu/exercices/${f}`).jeu)
    .filter((jeu) => String(jeu.moteur) === 'chrono');

  it('chaque histoire livrée en images a ses cases dessinées', () => {
    let images = 0;
    for (const jeu of livres) {
      const contenu = jeu.contenu as ContenuChrono;
      if (contenu.vignettes.every((v) => v.asset === null)) continue;
      images += 1;
      for (const { ordre: suite } of contenu.consignes) {
        expect(LIEUX_DU_FILM[String(jeu.habillage)]?.cases.length, String(jeu.habillage)).toBeGreaterThanOrEqual(suite.length);
      }
    }
    expect(images).toBeGreaterThanOrEqual(5);
  });

  it('les cases tiennent dans la partie utile du dessin, de gauche à droite, sans se recouvrir', () => {
    const lieux = [...Object.entries(LIEUX_DU_FILM), ['repli', lieuDuFilm('inconnu', 5)] as const];
    for (const [nom, lieu] of lieux) {
      const cases = [...lieu.cases, ...(lieu.fin === undefined ? [] : [lieu.fin])];
      for (const [rang, c] of cases.entries()) {
        expect(c.point[0] - c.largeur / 2, nom).toBeGreaterThanOrEqual(0);
        expect(c.point[0] + c.largeur / 2, nom).toBeLessThanOrEqual(100);
        expect(c.point[1] - c.hauteur / 2, nom).toBeGreaterThanOrEqual(lieu.utile[0]);
        expect(c.point[1] + c.hauteur / 2, nom).toBeLessThanOrEqual(lieu.utile[1]);
        const suivante = cases[rang + 1];
        if (suivante !== undefined) expect(c.point[0] + c.largeur / 2, nom).toBeLessThanOrEqual(suivante.point[0] - suivante.largeur / 2 + 0.5);
      }
    }
  });

  it('une histoire plus longue que les cases du décor reçoit une bande à sa taille', () => {
    expect(lieuDuFilm('cite.pellicule', 3).forme).toBe('vue');
    expect(lieuDuFilm('cite.pellicule', 5).cases).toHaveLength(5);
  });
});
