/**
 * Les six chemins de la Vallée : contenu et règles (Docs/chemins-maths-construction-2026-12-23.md).
 * Les réponses sont recalculées ICI, sans passer par `regleDe` : l'oracle ne partage rien avec le jeu.
 */
import { describe, expect, it } from 'vitest';
import {
  CHEMINS, CODES_CHEMINS, PIERRES_PAR_CHEMIN, creerPartieChemin, etoilesChemin, exerciceCourant, jouerChemin,
  pierresProposees, prochainGeste, type ExerciceChemin, type PartieChemin,
} from '../../../partage/src/mathematiques/index.js';

const chiffres = (n: number): number[] => String(n).split('').map(Number);
function rendu(cible: number, valeurs: readonly number[]): number[] {
  const gestes: number[] = [];
  let reste = cible;
  for (const v of [...valeurs].sort((a, b) => b - a)) while (reste >= v) { gestes.push(v); reste -= v; }
  expect(reste, `on ne peut pas faire ${String(cible)} avec ${valeurs.join(', ')}`).toBe(0);
  return gestes;
}
/** L'oracle : les gestes d'un enfant qui sait. */
function gestesJustes(e: ExerciceChemin): number[] {
  switch (e.type) {
    case 'pierres': return [e.signe === '+' ? e.a + e.b : e.a - e.b];
    case 'pierre-vide': return chiffres(e.trou === 1 ? e.b : e.signe === '+' ? e.a + e.b : e.a - e.b);
    case 'pose': return chiffres(e.a + e.b).reverse();
    case 'pont': return [e.reste];
    case 'porte': return chiffres(e.a + e.b);
    case 'payer': return rendu(e.prix, e.pieces);
    case 'rendre': return rendu(e.donne - e.prix, e.pieces);
    case 'balance': return rendu(e.cible, e.poids);
    case 'panier': {
      const paires = e.articles.flatMap(([, p], i) => e.articles.slice(i + 1).map(([, q], k) => ({ gestes: [i, i + 1 + k], prix: p + q })))
        .filter(({ prix }) => prix === e.budget);
      expect(paires.length, 'une paire doit faire la somme').toBeGreaterThan(0);
      return paires[0]!.gestes;
    }
    case 'lire-heure': return [e.instant];
    case 'regler': return [Math.floor(e.instant / 60), e.instant % 60 === 0 ? 12 : (e.instant % 60) / 5];
    case 'voyage': return [e.duree];
    case 'graines': return chiffres(e.centaines * 100 + e.dizaines * 10 + e.unites);
    case 'pancartes': return [(e.cible - e.debut) / e.pas];
    case 'recoltes': return e.valeurs.map(([, n]) => n / e.pas);
    case 'charrettes': return chiffres(e.charrettes * e.sacs);
    case 'partage': return [e.total / e.charrettes];
    case 'parts': return [0];
    case 'scie': return [e.debut + e.longueur];
    case 'clous': {
      const [p, coin, q] = e.poses;
      // L'angle du coin posé au milieu est droit : c'est lui qui rend le quatrième clou unique.
      expect((p[0] - coin[0]) * (q[0] - coin[0]) + (p[1] - coin[1]) * (q[1] - coin[1])).toBe(0);
      const x = p[0] + q[0] - coin[0], y = p[1] + q[1] - coin[1];
      expect([x, y]).toEqual([...e.cible]);
      expect(x >= 0 && x <= 6 && y >= 0 && y <= 4).toBe(true);
      return [y * 7 + x];
    }
  }
}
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

  it.each(TOUS)('$nom : la réponse est proposée une seule fois', ({ exercice: e }) => {
    const [premier] = gestesJustes(e);
    if (e.type === 'pierres') {
      const propositions = pierresProposees(e);
      expect(new Set(propositions).size).toBe(3);
      expect(propositions).toContain(premier);
      expect(Math.min(...propositions)).toBeGreaterThanOrEqual(0);
    }
    if ('choix' in e && e.type !== 'parts') {
      expect(new Set(e.choix).size).toBe(e.choix.length);
      expect(e.choix).toContain(premier);
    }
    if (e.type === 'parts') {
      const [juste, ...autres] = e.choix.map(([p, t]) => p / t);
      expect(autres).not.toContain(juste);
      if (e.somme !== undefined) expect(e.somme[0] + e.somme[1]).toBe(e.choix[0]![0]);
      expect(Math.max(juste!, ...autres)).toBeLessThanOrEqual(1);
    }
    if (e.type === 'pancartes') { expect(premier! >= 0 && premier! <= 6).toBe(true); expect(e.vues).not.toContain(premier); }
    if (e.type === 'recoltes') for (const g of gestesJustes(e)) expect(Number.isInteger(g) && g >= 1 && g <= 6).toBe(true);
    if (e.type === 'scie') expect(e.debut + e.longueur).toBeLessThan(10);
  });

  it('les nombres restent au programme du CE1 : jamais plus de 1 000, hors centimes et grammes', () => {
    for (const { exercice: e, nom } of TOUS) {
      const grands = e.type === 'graines' ? [e.centaines * 100 + e.dizaines * 10 + e.unites]
        : e.type === 'pancartes' ? [e.debut, e.cible] : e.type === 'pose' ? [e.a + e.b]
        : e.type === 'recoltes' ? e.valeurs.map(([, n]) => n) : [];
      for (const n of grands) expect(n, nom).toBeLessThanOrEqual(1000);
    }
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
