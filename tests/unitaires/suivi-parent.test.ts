/**
 * Le suivi de la page des parents (T108, maquette validée le 31 décembre 2026).
 *
 * Chaque phrase de la page vient d'un de ces calculs. La règle commune : quand le journal ne
 * dit rien, le calcul ne dit rien non plus. Il n'invente ni durée, ni progrès, ni difficulté.
 */
import { describe, expect, it } from 'vitest';

import { DUREE_MAX_PARTIE_MS, calculerSuivi, motDeLEtape } from '@partage/parent/suivi';

import type { EtapeSuivie, FaitsSuivi, PartieSuivie, PierreSuivie } from '@partage/parent/suivi';

const MIN = 60_000;
const VIDE: FaitsSuivi = {
  aujourdhui: '2026-12-31', seuilAcquis: 0.9, parties: [], etapes: [], maitrises: [], regions: [], pierres: [], mots: () => null
};
const partie = (jour: string, plus: Partial<PartieSuivie> = {}): PartieSuivie =>
  ({ jour, dureeMs: 5 * MIN, noeud: 'clairiere-01', nbErreurs: 0, aide: false, ...plus });
const etape = (jour: string, plus: Partial<EtapeSuivie> = {}): EtapeSuivie =>
  ({ cle: `${jour}-${String(Math.abs(JSON.stringify(plus).length))}`, jour, noeud: 'clairiere-01', exercice: 'ex', identifiant: 'c1', moteur: 'tri',
    competence: 'gph.digramme.ou', nbErreurs: 0, latenceMs: null, ...plus });
const pierre = (jour: string, plus: Partial<PierreSuivie> = {}): PierreSuivie =>
  ({ jour, chemin: 'riviere', rang: 0, erreurs: 0, etoiles: 3, dureeMs: null, ...plus });
const fois = <T,>(n: number, faire: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => faire(i));

describe('les sept derniers jours', () => {
  it('rend sept jours, le dernier est aujourd’hui, et range le temps par matière', () => {
    const { jours } = calculerSuivi({ ...VIDE,
      parties: [partie('2026-12-31'), partie('2026-12-31', { dureeMs: 2 * MIN }), partie('2026-12-24')],
      pierres: [pierre('2026-12-29', { dureeMs: 3 * MIN })] });
    expect(jours.map((j) => j.jour)).toEqual(
      ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
    expect(jours[6]).toEqual({ jour: '2026-12-31', francaisMs: 7 * MIN, mathsMs: 0, joue: true });
    expect(jours[4]).toEqual({ jour: '2026-12-29', francaisMs: 0, mathsMs: 3 * MIN, joue: true });
    expect(jours[0]!.joue).toBe(false);
  });

  it('passe le changement de mois et d’année', () => {
    expect(calculerSuivi({ ...VIDE, aujourdhui: '2027-01-02' }).jours[0]!.jour).toBe('2026-12-27');
  });

  it('une tablette laissée ouverte ne compte pas des heures', () => {
    const { jours } = calculerSuivi({ ...VIDE, parties: [partie('2026-12-31', { dureeMs: 5 * 60 * MIN })] });
    expect(jours[6]!.francaisMs).toBe(DUREE_MAX_PARTIE_MS);
  });

  it('une étape de maths d’avant la mesure compte comme jour joué, sans minute inventée', () => {
    const suivi = calculerSuivi({ ...VIDE, pierres: [pierre('2026-12-30')] });
    expect(suivi.jours[5]).toEqual({ jour: '2026-12-30', francaisMs: 0, mathsMs: 0, joue: true });
    expect(suivi.mathsSansDuree).toBe(true);
    expect(calculerSuivi({ ...VIDE, pierres: [pierre('2026-12-30', { dureeMs: MIN })] }).mathsSansDuree).toBe(false);
  });
});

describe('ce qui avance', () => {
  it('ne dit rien quand rien n’a été joué', () => {
    expect(calculerSuivi(VIDE).avance).toEqual([]);
  });

  it('annonce un lieu fini depuis peu, avec ses exercices et ceux faits sans aide', () => {
    const parties = [partie('2026-12-20'), partie('2026-12-28', { noeud: 'clairiere-02', aide: true }), partie('2026-12-29', { noeud: 'clairiere-02' })];
    const regions = [{ region: 'clairiere' as const, termines: 2, total: 2 }];
    expect(calculerSuivi({ ...VIDE, parties, regions }).avance)
      .toEqual([{ sorte: 'lieu-fini', region: 'clairiere', exercices: 2, sansAide: 1 }]);
    // Fini depuis plus d'un mois : ce n'est plus une nouvelle.
    expect(calculerSuivi({ ...VIDE, aujourdhui: '2027-03-01', parties, regions }).avance).toEqual([]);
    // Pas fini : aucune annonce.
    expect(calculerSuivi({ ...VIDE, parties, regions: [{ ...regions[0]!, total: 3 }] }).avance).toEqual([]);
  });

  it('annonce un son acquis depuis peu', () => {
    const m = { competence: 'gph.digramme.ou', p: 0.95, acquiseLe: '2026-12-27' };
    expect(calculerSuivi({ ...VIDE, maitrises: [m] }).avance).toEqual([{ sorte: 'son-acquis', competence: 'gph.digramme.ou' }]);
    expect(calculerSuivi({ ...VIDE, maitrises: [{ ...m, acquiseLe: '2026-09-01' }] }).avance).toEqual([]);
  });

  it('annonce un chemin de maths fini', () => {
    const pierres = fois(6, (rang) => pierre('2026-12-29', { rang, etoiles: rang === 0 ? 2 : 3 }));
    expect(calculerSuivi({ ...VIDE, pierres }).avance).toEqual([
      { sorte: 'chemin-fini', chemin: 'riviere', etoiles: 17 }, { sorte: 'sans-erreur', matiere: 'maths', reussis: 6, total: 6 }]);
    expect(calculerSuivi({ ...VIDE, pierres: pierres.slice(1) }).avance.filter((a) => a.sorte === 'chemin-fini')).toEqual([]);
  });

  it('dit que la lecture va plus vite seulement avec assez de mesures, et un vrai écart', () => {
    const mesures = (jour: string, ms: number, n: number) => fois(n, (i) =>
      etape(jour, { cle: `${jour}-${String(i)}`, moteur: 'eclair', latenceMs: ms }));
    const plus = (a: readonly EtapeSuivie[]) => calculerSuivi({ ...VIDE, etapes: a }).avance.filter((x) => x.sorte === 'plus-vite');
    expect(plus([...mesures('2026-11-10', 6000, 8), ...mesures('2026-12-10', 4000, 8)]))
      .toEqual([{ sorte: 'plus-vite', avantMs: 6000, maintenantMs: 4000 }]);
    expect(plus([...mesures('2026-11-10', 6000, 8), ...mesures('2026-12-10', 4000, 2)])).toEqual([]);
    expect(plus([...mesures('2026-11-10', 6000, 8), ...mesures('2026-12-10', 5900, 8)])).toEqual([]);
    expect(plus([...mesures('2026-11-10', 4000, 8), ...mesures('2026-12-10', 6000, 8)])).toEqual([]);
  });

  it('compte les exercices sans erreur de la semaine, trois lignes au plus', () => {
    const parties = fois(10, (i) => partie('2026-12-30', { nbErreurs: i < 2 ? 1 : 0 }));
    expect(calculerSuivi({ ...VIDE, parties }).avance).toEqual([{ sorte: 'sans-erreur', matiere: 'francais', reussis: 8, total: 10 }]);
    expect(calculerSuivi({ ...VIDE, parties: parties.slice(0, 3) }).avance).toEqual([]);
    const maitrises = ['gph.digramme.ou', 'gph.digramme.oi', 'gph.nasale.on', 'gph.nasale.an'].map((competence) =>
      ({ competence, p: 0.95, acquiseLe: '2026-12-27' }));
    expect(calculerSuivi({ ...VIDE, parties, maitrises }).avance).toHaveLength(3);
  });
});

describe('à revoir ensemble : une seule chose', () => {
  const erreur = (jour: string, i: number, plus: Partial<EtapeSuivie> = {}): EtapeSuivie =>
    etape(jour, { cle: `${jour}-${String(i)}-${plus.competence ?? ''}`, nbErreurs: 1, competence: 'gph.miroir.gauche-droite', noeud: 'marais-jumeau-03', ...plus });

  it('prend la compétence la plus ratée depuis deux semaines et compare les deux', () => {
    const etapes = [...fois(4, (i) => erreur('2026-12-30', i)), ...fois(6, (i) => erreur('2026-12-20', i)),
      ...fois(3, (i) => erreur('2026-12-30', i, { competence: 'gph.nasale.on' }))];
    expect(calculerSuivi({ ...VIDE, etapes }).aRevoir)
      .toEqual({ competence: 'gph.miroir.gauche-droite', semaine: 4, semaineAvant: 6, noeud: 'marais-jumeau-03', mots: [] });
  });

  it('se tait sous trois erreurs, et ne remonte pas les vieilles', () => {
    expect(calculerSuivi({ ...VIDE, etapes: fois(2, (i) => erreur('2026-12-30', i)) }).aRevoir).toBeNull();
    expect(calculerSuivi({ ...VIDE, etapes: fois(9, (i) => erreur('2026-12-01', i)) }).aRevoir).toBeNull();
  });

  it('n’accuse pas la consigne : suivre une consigne n’est pas une chose à revoir', () => {
    expect(calculerSuivi({ ...VIDE, etapes: fois(9, (i) => erreur('2026-12-30', i, { competence: 'comp.consigne.simple' })) }).aRevoir).toBeNull();
  });

  it('prend en maths l’étape la plus ratée du mois, selon sa dernière partie', () => {
    const pierres = [pierre('2026-12-20', { chemin: 'marche', rang: 2, erreurs: 5 }), pierre('2026-12-22', { chemin: 'moulin', rang: 1, erreurs: 3 })];
    expect(calculerSuivi({ ...VIDE, pierres }).mathsARevoir).toEqual({ chemin: 'marche', rang: 2, erreurs: 5 });
    // Rejouée sans faute depuis : elle n'est plus à revoir.
    expect(calculerSuivi({ ...VIDE, pierres: [...pierres, pierre('2026-12-28', { chemin: 'marche', rang: 2, erreurs: 0 })] }).mathsARevoir)
      .toEqual({ chemin: 'moulin', rang: 1, erreurs: 3 });
    expect(calculerSuivi(VIDE).mathsARevoir).toBeNull();
  });
});

describe('le français en détail', () => {
  it('range chaque son vu : acquis, presque, à revoir, en cours', () => {
    const m = (competence: string, p: number, acquiseLe: string | null = null) => ({ competence, p, acquiseLe });
    const etapes = fois(3, (i) => etape('2026-12-30', { cle: String(i), competence: 'gph.nasale.on', nbErreurs: 1, noeud: 'galeries-02' }));
    const { sons } = calculerSuivi({ ...VIDE, etapes, maitrises: [
      m('gph.digramme.ou', 0.95, '2026-10-01'), m('gph.digramme.oi', 0.92), m('gph.nasale.on', 0.4), m('syl.cv', 0.4)] });
    expect(sons.map((s) => [s.competence, s.etat])).toEqual([
      ['gph.digramme.ou', 'acquis'], ['gph.digramme.oi', 'presque'], ['gph.nasale.on', 'a-revoir'], ['syl.cv', 'en-cours']]);
    expect(sons[2]!.noeud).toBe('galeries-02');
    expect(sons[0]!.noeud).toBeNull();
  });

  it('un acquis reste acquis, même avec des erreurs récentes', () => {
    const etapes = fois(5, (i) => etape('2026-12-30', { cle: String(i), nbErreurs: 1 }));
    expect(calculerSuivi({ ...VIDE, etapes, maitrises: [{ competence: 'gph.digramme.ou', p: 0.5, acquiseLe: '2026-10-01' }] }).sons[0]!.etat).toBe('acquis');
  });

  it('donne le temps par mois, en médiane, sans mois trop pauvre ni jeu d’un autre genre', () => {
    const mesures = (jour: string, ms: readonly number[], moteur = 'eclair') =>
      ms.map((latenceMs, i) => etape(jour, { cle: `${jour}-${moteur}-${String(i)}`, moteur, latenceMs }));
    const { vitesse } = calculerSuivi({ ...VIDE, etapes: [
      ...mesures('2026-10-05', [9000, 8000, 7000, 60000, 8000]), ...mesures('2026-11-05', [5000]),
      ...mesures('2026-12-05', [4000, 4000, 5000, 3000, 4000]), ...mesures('2026-12-06', [90000, 90000], 'histoire')] });
    expect(vitesse).toEqual([{ mois: '2026-10', medianeMs: 8000, mesures: 5 }, { mois: '2026-12', medianeMs: 4000, mesures: 5 }]);
  });

  it('compte une étape une seule fois quand elle porte deux compétences', () => {
    const double = ['gph.digramme.ou', 'flu.mot.court'].flatMap((competence) => fois(4, (i) =>
      etape('2026-12-05', { cle: String(i), competence, moteur: 'eclair', latenceMs: 4000 })));
    expect(calculerSuivi({ ...VIDE, etapes: double }).vitesse).toEqual([]);
  });

  it('liste les mots encore ratés, et oublie ceux qui ont été réussis depuis', () => {
    const mots = (_: string, id: string) => ({ c1: 'loup', c2: 'soupe', c3: null })[id] ?? null;
    const { motsARevoir } = calculerSuivi({ ...VIDE, mots, etapes: [
      etape('2026-12-20', { cle: 'a', identifiant: 'c1', nbErreurs: 2 }), etape('2026-12-21', { cle: 'b', identifiant: 'c2', nbErreurs: 1 }),
      etape('2026-12-28', { cle: 'c', identifiant: 'c1', nbErreurs: 0 }), etape('2026-12-22', { cle: 'd', identifiant: 'c3', nbErreurs: 1 }),
      etape('2026-10-01', { cle: 'e', exercice: 'vieux', identifiant: 'c1', nbErreurs: 1 })] });
    expect(motsARevoir).toEqual(['soupe']);
  });
});

describe('le mot d’une étape', () => {
  const exercice = (contenu: unknown) => ({ jeu: { contenu } });
  it('lit le mot écrit, ou l’unique mot à attraper', () => {
    expect(motDeLEtape(exercice({ consignes: [{ id: 'c1', mot: 'moulin' }] }), 'c1')).toBe('moulin');
    const cibles = [{ id: 'a', libelle: 'bleu' }, { id: 'b', libelle: 'bleu' }, { id: 'c', libelle: 'vert' }];
    expect(motDeLEtape(exercice({ consignes: [{ id: 'c1', aAttraper: ['a', 'b'] }], cibles }), 'c1')).toBe('bleu');
    expect(motDeLEtape(exercice({ consignes: [{ id: 'c1', aAttraper: ['a', 'c'] }], cibles }), 'c1')).toBeNull();
  });
  it('ne devine rien quand l’étape n’a pas un mot à elle', () => {
    for (const e of [null, {}, exercice({}), exercice({ consignes: [{ id: 'c1', texte: 'Range.' }] })]) expect(motDeLEtape(e, 'c1')).toBeNull();
  });
});
