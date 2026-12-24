/**
 * T77 — rejouer ne permet plus de répondre par la PLACE.
 *
 * Le parent, 23 déc. 2026 : « revoir dans tous les exercices de français que ce soit bien
 * mélangé parce qu'il y a des patterns ». Q4 (`melange-des-reponses.test.ts`) garde la moyenne :
 * la bonne réponse n'est pas plus souvent en tête que le hasard. Il ne voit pas ce qu'un hasard
 * pur laisse à l'écran dans UNE partie : une paire côte à côte, des mots déjà rangés, trois
 * réponses de suite à la même place. Ici, chaque propriété se vérifie partie par partie, sur tous
 * les exercices livrés, et une dernière famille vérifie que la correction n'a pas fabriqué un
 * motif de plus.
 *
 * `eclair` n'est pas jugé ici : sa règle (« jamais deux fois le même rang ») est gardée par
 * `eclair-ordre-options.test.ts` et attend l'arbitrage du parent.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { creerAlea } from '@partage/alea';
import { preparerPlateauChemin } from '@partage/moteurs/chemin/plateau';
import type { CaseChemin, ContenuChemin, EtatChemin } from '@partage/moteurs/chemin/types';
import { obtenirMoteur } from '@partage/moteurs/registre';
import { composerCartesPaires } from '@client/moteurs/paires/composition';

import { horlogeDeTest, lireJson, RACINE_DEPOT } from '../configuration/preparation.js';

import type { CodeMoteur, Exercice, Habillage } from '@pierre/partage';

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- chaque moteur a sa forme d'état */
type Objet = Record<string, any>;

const PARTIES = 120;

const EXERCICES: readonly Exercice[] = readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices')).flatMap((region) =>
  readdirSync(join(RACINE_DEPOT, 'contenu', 'exercices', region))
    .filter((fichier) => fichier.endsWith('.json'))
    .map((fichier) => lireJson<Exercice>(`contenu/exercices/${region}/${fichier}`)));

const de = (...codes: readonly CodeMoteur[]): [string, Exercice][] =>
  EXERCICES.filter((e) => codes.includes(e.jeu.moteur)).map((e) => [e.id, e]);

function etatDe(exercice: Exercice, graine: number): Objet {
  return obtenirMoteur(exercice.jeu.moteur).creerEtat({
    contenu: exercice.jeu.contenu, habillage: {} as Habillage, alea: creerAlea(graine), horloge: horlogeDeTest(),
  }) as Objet;
}

interface Question { readonly affiche: readonly string[]; readonly solution: readonly string[] }

/** Ce que l'enfant voit à chaque question, dans l'ordre, et ce qu'il doit toucher. */
function questions(exercice: Exercice, graine: number): readonly Question[] {
  const contenu = exercice.jeu.contenu as unknown as Objet;
  const etat = etatDe(exercice, graine);
  return (etat['etapes'] as Objet[]).map((etape, i) => {
    if (exercice.jeu.moteur === 'histoire') return { affiche: etape['ordreAffichage'], solution: [contenu['questions'][i].reponse] };
    const consigne = contenu['consignes'][i] as Objet;
    if (exercice.jeu.moteur === 'grave') return { affiche: etape['ordreClavier'] ?? contenu['clavier'], solution: [consigne['trous'][0].attendu] };
    // `assemble` montre ses intrus parmi les blocs du mot : c'est cette liste-là que l'enfant lit.
    return { affiche: etape['ordreAvecIntrus'] ?? etape['ordreAffichage'], solution: consigne['ordre'] ?? consigne['solution'] };
  });
}

const rangs = (qs: readonly Question[]): number[] => qs.map((q) => q.affiche.indexOf(q.solution[0] ?? ''));

/** Les questions « oui / non » gardent leur ordre naturel : leur rang n'est pas tiré. */
function toutTire(exercice: Exercice): boolean {
  const options = ((exercice.jeu.contenu as unknown as Objet)['options'] ?? []) as Objet[];
  return !options.some((o) => o['libelle'] === 'oui');
}

describe('mots, blocs et images à remettre dans l’ordre', () => {
  it.each(de('phrase', 'chrono', 'assemble'))('%s : jamais déjà rangés, ni trois de suite', (_id, exercice) => {
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      for (const { affiche, solution } of questions(exercice, graine)) {
        // Deux morceaux n'ont que deux ordres : interdire le bon rendrait l'autre certain.
        if (solution.length < 3) continue;
        expect(affiche.filter((id) => solution.includes(id)), `graine ${String(graine)}`).not.toEqual([...solution]);
        if (solution.length < 4) continue;
        const suivants = affiche.map((id, i) => i > 0 && solution.indexOf(id) === solution.indexOf(affiche[i - 1] ?? '') + 1);
        expect(suivants.some((oui, i) => oui && suivants[i + 1] === true), `graine ${String(graine)} : ${affiche.join(' ')}`).toBe(false);
      }
    }
  });
});

describe('assemble, les intrus', () => {
  const avecIntrus = de('assemble').filter(([, e]) => questions(e, 1).some((q) => q.affiche.length > q.solution.length));
  it('cinq exercices en montrent', () => { expect(avecIntrus).toHaveLength(5); });
  it.each(avecIntrus)('%s : l’intrus n’est pas toujours le dernier', (_id, exercice) => {
    let vus = 0; let derniers = 0; let part = 0;
    for (let graine = 1; graine <= 300; graine += 1) {
      for (const { affiche, solution } of questions(exercice, graine)) {
        if (affiche.length === solution.length) continue;
        vus += 1;
        part += 1 - solution.length / affiche.length;
        if (!solution.includes(affiche[affiche.length - 1] ?? '')) derniers += 1;
      }
    }
    // La part normale dépend du nombre d'intrus : un sur trois d'habitude, deux sur trois au choix de fin (T80).
    expect(Math.abs(derniers / vus - part / vus)).toBeLessThan(0.15);
  });
});

describe('d’une question à la suivante', () => {
  it.each(de('phrase', 'chrono', 'assemble', 'histoire', 'grave'))(
    '%s : ni trois fois de suite la même place, ni une alternance parfaite', (_id, exercice) => {
      for (let graine = 1; graine <= PARTIES; graine += 1) {
        const suite = rangs(questions(exercice, graine));
        suite.forEach((rang, i) => {
          if (i >= 2) expect(new Set([rang, suite[i - 1], suite[i - 2]]).size, `graine ${String(graine)} : ${suite.join(' ')}`).toBeGreaterThan(1);
        });
        if (suite.length < 4) continue;
        const alterne = suite[0] !== suite[1] && suite.every((rang, i) => i < 2 || rang === suite[i - 2]);
        expect(alterne, `graine ${String(graine)} : ${suite.join(' ')}`).toBe(false);
      }
    });

  it.each(de('histoire', 'grave').filter(([, e]) => toutTire(e)))(
    '%s : chaque place sert, et la même place deux fois de suite reste possible', (_id, exercice) => {
      const comptes = new Map<number, number>();
      let total = 0; let doublons = 0; let suivantes = 0; let attendu = 0;
      for (let graine = 1; graine <= 600; graine += 1) {
        const qs = questions(exercice, graine);
        const suite = rangs(qs);
        suite.forEach((rang, i) => {
          comptes.set(rang, (comptes.get(rang) ?? 0) + 1); total += 1;
          if (i === 0) return;
          suivantes += 1; attendu += 1 / (qs[i]?.affiche.length ?? 1);
          if (rang === suite[i - 1]) doublons += 1;
        });
      }
      const n = Math.max(...questions(exercice, 1).map((q) => q.affiche.length));
      for (let rang = 0; rang < n; rang += 1) {
        expect((comptes.get(rang) ?? 0) / total, `rang ${String(rang + 1)}`).toBeGreaterThan(0.6 / n);
      }
      // « Jamais deux fois la même place » serait un motif à son tour : on reste près du hasard.
      expect(doublons / suivantes).toBeGreaterThan(0.6 * (attendu / suivantes));
    });

  it.each(de('histoire').filter(([, e]) => !toutTire(e)))('%s : « oui » reste avant « non »', (_id, exercice) => {
    const options = new Map(((exercice.jeu.contenu as unknown as Objet)['options'] as Objet[]).map((o) => [o['id'] as string, o['libelle'] as string]));
    let vues = 0;
    for (let graine = 1; graine <= 20; graine += 1) {
      for (const { affiche } of questions(exercice, graine)) {
        const libelles = affiche.map((id) => options.get(id));
        if (!libelles.includes('oui')) continue;
        vues += 1;
        expect(libelles).toEqual(['oui', 'non']);
      }
    }
    expect(vues).toBeGreaterThan(0);
  });
});

describe('paires', () => {
  const affichees = (exercice: Exercice, graine: number): readonly Objet[] =>
    composerCartesPaires(etatDe(exercice, graine)['cartes'] as { face: string; asset: unknown; paire: string }[]).cartes;

  it.each(de('paires'))('%s : aucune paire côte à côte, deux au plus l’une sous l’autre', (_id, exercice) => {
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const paires = affichees(exercice, graine).map((carte) => carte['paire'] as string);
      const voisines = paires.filter((paire, i) => i > 0 && paire === paires[i - 1]);
      expect(voisines, `graine ${String(graine)}`).toEqual([]);
      for (const colonnes of [2, 3, 4, 5, 6]) {
        const dessous = paires.filter((paire, i) => i >= colonnes && paire === paires[i - colonnes]);
        expect(dessous.length, `graine ${String(graine)}, ${String(colonnes)} colonnes`).toBeLessThanOrEqual(2);
      }
    }
  });

  it.each(de('paires'))('%s : la distance entre les deux cartes ne trahit rien', (_id, exercice) => {
    const distances = new Map<number, number>(); let total = 0;
    for (let graine = 1; graine <= 400; graine += 1) {
      const paires = affichees(exercice, graine).map((carte) => carte['paire'] as string);
      paires.forEach((paire, i) => {
        const j = paires.indexOf(paire, i + 1);
        if (j < 0) return;
        distances.set(j - i, (distances.get(j - i) ?? 0) + 1); total += 1;
      });
    }
    expect(Math.max(...distances.values()) / total).toBeLessThan(0.4);
  });
});

describe('tri', () => {
  it.each(de('tri'))('%s : ni un panier après l’autre, ni un sur deux', (_id, exercice) => {
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const paniers = (etatDe(exercice, graine)['elements'] as Objet[]).map((e) => e['receptacleAttendu'] as string);
      const changements = paniers.filter((panier, i) => i > 0 && panier !== paniers[i - 1]).length;
      expect(changements + 1, `graine ${String(graine)}`).toBeGreaterThan(new Set(paniers).size);
      const cycle = new Set(paniers).size;
      expect(paniers.every((panier, i) => i < cycle || panier === paniers[i - cycle]), `graine ${String(graine)}`).toBe(false);
    }
  });
});

describe('chemin', () => {
  const direction = (a: CaseChemin, b: CaseChemin): string => {
    const [dx, dy] = [b.position[0] - a.position[0], b.position[1] - a.position[1]];
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'droite' : 'gauche') : dy > 0 ? 'bas' : 'haut';
  };

  it.each(de('chemin'))('%s : le plateau change d’une partie à l’autre et reste jouable', (_id, exercice) => {
    const contenu = exercice.jeu.contenu as unknown as ContenuChemin;
    const formes = new Set<string>();
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const etat = etatDe(exercice, graine) as unknown as EtatChemin;
      expect(etat.cases.map((c) => c.id).sort()).toEqual(contenu.cases.map((c) => c.id).sort());
      expect(etat.cases.map((c) => c.position)).toEqual(contenu.cases.map((c) => c.position));
      const parId = new Map(etat.cases.map((c) => [c.id, c]));
      for (const c of etat.cases) for (const v of c.voisines) expect(parId.get(v)?.voisines).toContain(c.id);
      formes.add(contenu.consignes.map((consigne, i) => {
        const suite = [consigne.depart, ...consigne.parcours];
        const montrees = new Map(preparerPlateauChemin({ ...contenu, cases: etat.cases }, i).cases.map((c) => [c.id, c]));
        const vues = new Set<string>();
        suite.slice(0, -1).forEach((id, pas) => {
          const choix = (montrees.get(id)?.voisines ?? []).filter((v) => !vues.has(v));
          vues.add(id);
          expect(choix, `graine ${String(graine)}, ${consigne.id}`).toContain(suite[pas + 1]);
          expect(choix.length, `graine ${String(graine)}, ${consigne.id} : un vrai choix à chaque pas`).toBeGreaterThanOrEqual(2);
        });
        return suite.map((id) => etat.cases.findIndex((c) => c.id === id)).join(',');
      }).join('|'));
    }
    expect(formes.size, 'dispositions du chemin').toBeGreaterThanOrEqual(8);
  });

  // Les deux plateaux en arbre partent tous du même mot, vers quatre branches : une fois la
  // branche choisie, leur dessin n'a qu'une suite possible. Seule la branche se tire.
  const enGrille = de('chemin').filter(([, e]) => {
    const { consignes } = e.jeu.contenu as unknown as ContenuChemin;
    return new Set(consignes.map((c) => c.depart)).size === consignes.length;
  });
  it.each(enGrille)('%s : aller toujours tout droit ne suffit plus', (_id, exercice) => {
    const contenu = exercice.jeu.contenu as unknown as ContenuChemin;
    for (let graine = 1; graine <= PARTIES; graine += 1) {
      const parId = new Map((etatDe(exercice, graine) as unknown as EtatChemin).cases.map((c) => [c.id, c]));
      const droits = contenu.consignes.filter((consigne) => {
        const suite = [consigne.depart, ...consigne.parcours].map((id) => parId.get(id) as CaseChemin);
        return new Set(suite.slice(1).map((c, i) => direction(suite[i] as CaseChemin, c))).size === 1;
      });
      expect(droits.length, `graine ${String(graine)}`).toBeLessThan(contenu.consignes.length);
    }
  });
});

describe('chaque partie a sa disposition, et une seule', () => {
  const MELANGES = de('phrase', 'chrono', 'assemble', 'histoire', 'grave', 'paires', 'tri', 'chemin');

  it('la population est complète : 97 exercices sur les 132 livrés', () => {
    // Les 35 autres : place 7, colorie 8 (`melange-ordres-de-plateau.test.ts`), attrape 8
    // (`MoteurAttrapeMelange.test.tsx`), éclair 9
    // (`eclair-ordre-options.test.ts`), tracé 2 et coloriage libre 1, où il n'y a rien à mélanger.
    expect(EXERCICES).toHaveLength(132);
    expect(MELANGES).toHaveLength(97);
  });

  it.each(MELANGES)('%s : même graine, même partie ; autre graine, autre partie', (_id, exercice) => {
    expect(etatDe(exercice, 7)).toEqual(etatDe(exercice, 7));
    const parties = new Set(Array.from({ length: 60 }, (_, i) => JSON.stringify(etatDe(exercice, i + 1))));
    expect(parties.size).toBeGreaterThanOrEqual(6);
  });
});
