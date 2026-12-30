/** Une pierre qui se rejoue : d'autres nombres, même sorte, même niveau, toujours une réponse. */
import { describe, expect, it } from 'vitest';
import { creerAlea } from '../../../partage/src/alea.js';
import {
  CHEMINS, creerPartieChemin, exerciceCourant, jouerChemin, retirerPierre, type ExerciceChemin, type PierreChemin,
} from '../../../partage/src/mathematiques/index.js';
import { coupesJustes, gestesJustes, grandsNombres, verifierNouveau, verifierReponse } from './oracle-chemins.js';

const PIERRES = CHEMINS.flatMap((c) => c.pierres.map((modele, rang) => ({ chemin: c.code, rang, modele, type: modele.type })));
const TIRAGES = 300;
const tirages = (chemin: (typeof PIERRES)[number]['chemin'], rang: number): readonly PierreChemin[] => {
  const alea = creerAlea(1000 + rang);
  return Array.from({ length: TIRAGES }, () => retirerPierre(chemin, rang, alea));
};
/** Ce que les dessins savent montrer (`client/src/mathematiques/chemins/scenes/`). */
function verifierDessin(e: ExerciceChemin, nom: string): void {
  const dit = `${nom} ${JSON.stringify(e)}`;
  switch (e.type) {
    case 'pose': expect(e.a + e.b, dit).toBeLessThan(e.a >= 100 ? 1000 : 100); return;
    case 'pierre-vide': expect(e.signe === '+' ? e.a + e.b : e.a - e.b, dit).toBeGreaterThan(9); return;
    case 'porte': expect(e.a + e.b, dit).toBeLessThanOrEqual(18); return;
    case 'pont': expect(Math.min(...e.choix), dit).toBeGreaterThan(0); expect(e.a + Math.max(...e.choix), dit).toBeLessThanOrEqual((e.a + e.reste) * 1.17); return;
    case 'rendre': {
      expect(e.prix / e.donne, `l'objet garde sa place : ${dit}`).toBeGreaterThanOrEqual(0.3);
      if (e.donne === 5000) expect(gestesJustes(e), `une pièce de 1 € ne se verrait pas : ${dit}`).not.toContain(100);
      return;
    }
    case 'panier': {
      const prix = e.articles.map(([, p]) => p);
      expect(new Set(prix).size, dit).toBe(4);
      expect(prix.flatMap((p, i) => prix.slice(i + 1).map((q) => p + q)).filter((s) => s === e.budget), `une seule paire : ${dit}`).toHaveLength(1);
      return;
    }
    // Le matin reste avant 13 h ; la suite va jusqu'à 24 h, jamais au-delà.
    case 'lire-heure': for (const h of e.choix) { expect(h, dit).toBeGreaterThanOrEqual(60); expect(h, dit).toBeLessThan(nom.includes('suite') ? 1440 : 780); } return;
    case 'regler': case 'voyage': { const arrivee = e.instant + (e.type === 'voyage' ? e.duree : 0); expect(e.instant, dit).toBeGreaterThanOrEqual(60); expect(arrivee, dit).toBeLessThan(nom.includes('suite') ? 1440 : 780); return; }
    case 'graines': expect(e.centaines, dit).toBeLessThanOrEqual(4); expect(e.dizaines, dit).toBeLessThanOrEqual(14); expect(e.unites, dit).toBeLessThanOrEqual(9); return;
    case 'charrettes': expect(e.charrettes, dit).toBeLessThanOrEqual(nom.includes('suite') ? 8 : 6); expect(e.sacs, dit).toBeLessThanOrEqual(9); return;
    case 'partage': expect(e.charrettes, dit).toBeLessThanOrEqual(nom.includes('suite') ? 6 : 4); expect(e.total, dit).toBeLessThanOrEqual(42); expect(Math.min(...e.choix), dit).toBeGreaterThanOrEqual(2); return;
    case 'parts': for (const [p, t] of e.choix) { expect(p, dit).toBeLessThan(t); expect(t, dit).toBeLessThanOrEqual(10); } return;
    default: return;
  }
}

describe('rejouer une pierre', () => {
  it.each(PIERRES)('$chemin, pierre $rang ($type) : trois cents tirages tous jouables, au même niveau', ({ chemin, rang, modele }) => {
    for (const pierre of tirages(chemin, rang)) {
      expect(pierre.type).toBe(modele.type);
      expect(pierre.exercices.map((e) => e.type)).toEqual(modele.exercices.map((e) => e.type));
      expect(new Set(pierre.exercices.map((e) => JSON.stringify(e))).size).toBe(4);
      let partie = creerPartieChemin(chemin, rang, pierre);
      pierre.exercices.forEach((e, i) => {
        verifierReponse(e);
        verifierNouveau(e);
        for (const n of grandsNombres(e)) expect(n, JSON.stringify(e)).toBeLessThanOrEqual(chemin === 'jardin-suite' && rang === 5 ? 10_000 : 1000);
        verifierDessin(e, `${chemin} ${String(rang)}.${String(i)}`);
        expect(exerciceCourant(partie)).toBe(e);
        // À la scie, chaque coupe juste réussit aussi avec les nombres tirés ; les autres se refusent.
        if (e.type === 'scie') for (let coupe = e.debut + 1; coupe < 10; coupe += 1) {
          expect(jouerChemin(partie, { type: 'toucher', valeur: coupe }).reussi, `${String(coupe)} ${JSON.stringify(e)}`).toBe(coupesJustes(e).includes(coupe));
        }
        for (const valeur of gestesJustes(e)) partie = jouerChemin(partie, { type: 'toucher', valeur });
        expect(partie.reussi, JSON.stringify(e)).toBe(true);
        partie = jouerChemin(partie, { type: 'suivant' });
      });
      expect(partie).toMatchObject({ terminee: true, erreurs: 0 });
    }
  });

  it.each(PIERRES)('$chemin, pierre $rang ($type) : les nombres changent vraiment', ({ chemin, rang }) => {
    const vus = new Set(tirages(chemin, rang).map((p) => JSON.stringify(p.exercices)));
    expect(vus.size).toBeGreaterThan(TIRAGES / 2);
  });

  it('la même graine rend les mêmes calculs, et les calculs validés ne bougent pas', () => {
    const avant = JSON.stringify(CHEMINS);
    expect(retirerPierre('marche', 1, creerAlea(7))).toEqual(retirerPierre('marche', 1, creerAlea(7)));
    expect(JSON.stringify(CHEMINS)).toBe(avant);
  });
});
