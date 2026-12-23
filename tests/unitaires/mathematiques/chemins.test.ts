/**
 * Les six chemins de la Vallée : contenu et règles (Docs/chemins-maths-construction-2026-12-23.md).
 * Les réponses sont recalculées ICI, sans passer par `regleDe` (`oracle-chemins.ts`).
 */
import { describe, expect, it } from 'vitest';
import {
  CHEMINS, CODES_CHEMINS, PIERRES_PAR_CHEMIN, creerPartieChemin, etoilesChemin, exerciceCourant, jouerChemin,
  prochainGeste, type PartieChemin,
} from '../../../partage/src/mathematiques/index.js';
import { gestesJustes, grandsNombres, verifierReponse } from './oracle-chemins.js';

const TOUS = CHEMINS.flatMap((c) => c.pierres.flatMap((p, rang) => p.exercices.map((exercice, i) =>
  ({ nom: `${c.code} ${String(rang + 1)}.${String(i + 1)} ${exercice.type}`, exercice, pierre: p }))));
const toucher = (partie: PartieChemin, valeur: number): PartieChemin => jouerChemin(partie, { type: 'toucher', valeur });

describe('le contenu des six chemins', () => {
  it('six chemins de six pierres, quatre exercices par pierre, d’une seule sorte', () => {
    expect(CHEMINS.map((c) => c.code)).toEqual([...CODES_CHEMINS]);
    expect(TOUS).toHaveLength(144);
    for (const c of CHEMINS) {
      expect(c.pierres).toHaveLength(PIERRES_PAR_CHEMIN);
      for (const p of c.pierres) {
        expect(p.exercices).toHaveLength(4);
        expect(new Set(p.exercices.map((e) => e.type))).toEqual(new Set([p.type]));
      }
    }
  });

  it.each(TOUS)('$nom : la réponse est proposée une seule fois', ({ exercice }) => {
    verifierReponse(exercice);
    const partie = creerPartieChemin('riviere', 0, { type: exercice.type, exercices: [exercice] });
    expect(gestesJustes(exercice).reduce(toucher, partie)).toMatchObject({ terminee: true, erreurs: 0 });
  });

  it('les nombres restent au programme du CE1 : jamais plus de 1 000, hors centimes et grammes', () => {
    for (const { exercice, nom } of TOUS) for (const n of grandsNombres(exercice)) expect(n, nom).toBeLessThanOrEqual(1000);
  });
});

describe('jouer une pierre', () => {
  const pierres = CHEMINS.flatMap((c) => c.pierres.map((_, rang) => ({ chemin: c.code, rang })));

  it.each(pierres)('$chemin, pierre $rang : les gestes justes finissent la pierre avec trois étoiles', ({ chemin, rang }) => {
    let partie = creerPartieChemin(chemin, rang);
    for (let i = 0; i < 4; i += 1) {
      expect(partie.index).toBe(i);
      for (const geste of gestesJustes(exerciceCourant(partie))) partie = toucher(partie, geste);
      expect(partie.reussi).toBe(true);
      if (i < 3) partie = jouerChemin(partie, { type: 'suivant' });
    }
    expect(partie.terminee).toBe(true);
    expect(partie.retour?.type).toBe('pierre-finie');
    expect(etoilesChemin(partie)).toBe(3);
  });

  it.each(pierres)('$chemin, pierre $rang : l’aide mène toujours à la réussite, et il reste une étoile', ({ chemin, rang }) => {
    let partie = creerPartieChemin(chemin, rang);
    for (let garde = 0; !partie.terminee && garde < 200; garde += 1) {
      partie = jouerChemin(partie, { type: 'aide' });
      if (partie.reussi) { partie = jouerChemin(partie, { type: 'suivant' }); continue; }
      partie = toucher(partie, prochainGeste(exerciceCourant(partie), partie.poses)!);
    }
    expect(partie.terminee).toBe(true);
    expect(etoilesChemin(partie)).toBe(2);
    expect(etoilesChemin({ aideUtilisee: true, erreurs: 40 })).toBe(1);
  });

  it('un geste refusé ne retire rien et ne fait pas avancer', () => {
    const debut = creerPartieChemin('riviere', 2); // 10 + 4
    const un = toucher(debut, 1);
    const refus = toucher(un, 9);
    expect(refus.poses).toEqual([1]);
    expect(refus.index).toBe(0);
    expect(refus.erreurs).toBe(1);
    expect(refus.retour).toMatchObject({ type: 'refus', valeur: 9, essai: [1, 9] });
    expect(toucher(refus, 4).reussi).toBe(true);
  });

  it('une somme dépassée se refuse, la monnaie déjà posée reste', () => {
    const partie = toucher(creerPartieChemin('marche', 0), 500); // 8 €
    const trop = toucher(partie, 500);
    expect(trop.poses).toEqual([500]);
    expect(trop.retour).toMatchObject({ type: 'refus', essai: [500, 500] });
    expect(prochainGeste(exerciceCourant(trop), trop.poses)).toBe(200);
  });

  it('au panier, reprendre un objet le repose sans erreur ; une mauvaise paire se libère', () => {
    const un = toucher(creerPartieChemin('marche', 1), 2); // raisin, 8 €
    expect(toucher(un, 2)).toMatchObject({ poses: [], erreurs: 0, retour: null });
    // Le raisin ne mène à aucune paire : l'aide propose de le reprendre.
    expect(prochainGeste(exerciceCourant(un), un.poses)).toBe(2);
    expect(toucher(un, 0)).toMatchObject({ poses: [], erreurs: 1, retour: { type: 'refus', essai: [2, 0] } });
  });

  it('ignore un geste impossible, un geste après la réussite et une suite trop tôt', () => {
    const partie = creerPartieChemin('marche', 0);
    expect(toucher(partie, 300)).toBe(partie);
    expect(toucher(partie, -1)).toBe(partie);
    expect(jouerChemin(partie, { type: 'suivant' })).toBe(partie);
    const reussie = toucher(creerPartieChemin('riviere', 0), 10);
    expect(toucher(reussie, 10)).toBe(reussie);
    expect(jouerChemin(reussie, { type: 'aide' })).toBe(reussie);
  });
});
