/**
 * Les chemins de la Vallée : contenu et règles (Docs/chemins-maths-construction-2026-12-23.md).
 * Les réponses sont recalculées ICI, sans passer par `regleDe` (`oracle-chemins.ts`).
 */
import { describe, expect, it } from 'vitest';
import {
  CHEMINS, CODES_CHEMINS, CODES_LIEUX, ETOILES_PAR_CHEMIN, PIERRES_PAR_CHEMIN, aToutesLesEtoiles, cheminCourant, cheminOuvert, creerPartieChemin, nombreEnLettres, numeroDePierre, pierreOuverte, etoilesChemin, etoilesDuChemin,
  exerciceCourant, jouerChemin, pierreARejouer, prochainGeste, type PartieChemin, type PierreFinie,
} from '../../../partage/src/mathematiques/index.js';
import { coupesJustes, gestesJustes, grandsNombres, verifierNouveau, verifierReponse } from './oracle-chemins.js';

const TOUS = CHEMINS.flatMap((c) => c.pierres.flatMap((p, rang) => p.exercices.map((exercice, i) =>
  ({ nom: `${c.code} ${String(rang + 1)}.${String(i + 1)} ${exercice.type}`, exercice, pierre: p }))));
const toucher = (partie: PartieChemin, valeur: number): PartieChemin => jouerChemin(partie, { type: 'toucher', valeur });

describe('le contenu des chemins', () => {
  it('neuf lieux, six suites : quinze chemins de six pierres, quatre exercices par pierre, d’une seule sorte', () => {
    expect(CHEMINS.map((c) => c.code)).toEqual([...CODES_CHEMINS]);
    expect(CODES_LIEUX).toHaveLength(9);
    expect(TOUS).toHaveLength(360);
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
    verifierNouveau(exercice);
    const partie = creerPartieChemin('riviere', 0, { type: exercice.type, exercices: [exercice] });
    expect(gestesJustes(exercice).reduce(toucher, partie)).toMatchObject({ terminee: true, erreurs: 0 });
  });

  it('les nombres restent au programme du CE1 : jamais plus de 1 000, hors centimes et grammes', () => {
    // Seule la dernière pierre du jardin entre au CE2 (jusqu'à 10 000), comme le programme proposé au parent.
    for (const { exercice, nom } of TOUS) for (const n of grandsNombres(exercice)) expect(n, nom).toBeLessThanOrEqual(nom.startsWith('jardin-suite 6.') ? 10_000 : 1000);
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
    for (let garde = 0; !partie.terminee && garde < 400; garde += 1) {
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

  it('T93 — ce qui est posé se reprend, une chose à la fois ou tout d’un coup, sans erreur', () => {
    const poses = (partie: PartieChemin, ...valeurs: readonly number[]): PartieChemin => valeurs.reduce(toucher, partie);
    for (const [chemin, rang, valeurs] of [['marche', 0, [200, 500]], ['marche', 2, [100, 200]], ['chantier', 2, [100, 500]]] as const) {
      const partie = poses(creerPartieChemin(chemin, rang), ...valeurs);
      expect(partie.poses).toEqual(valeurs);
      expect(jouerChemin(partie, { type: 'enlever', rang: 0 })).toMatchObject({ poses: [valeurs[1]], erreurs: 0, aideUtilisee: false, retour: null });
      expect(jouerChemin(partie, { type: 'tout-enlever' })).toMatchObject({ poses: [], index: 0, erreurs: 0, aideUtilisee: false, retour: null });
      expect(jouerChemin(partie, { type: 'enlever', rang: 5 })).toBe(partie);
    }
    const panier = toucher(creerPartieChemin('marche', 1), 2);
    expect(jouerChemin(panier, { type: 'enlever', rang: 0 }).poses).toEqual([]);
    // Rien à reprendre au départ, ni une fois l'exercice réussi, ni un chiffre juste déjà écrit.
    const debut = creerPartieChemin('marche', 0);
    expect(jouerChemin(debut, { type: 'tout-enlever' })).toBe(debut);
    const reussie = poses(debut, 500, 200, 100);
    expect(reussie.reussi).toBe(true);
    expect(jouerChemin(reussie, { type: 'tout-enlever' })).toBe(reussie);
    const chiffre = toucher(creerPartieChemin('riviere', 2), 1);
    expect(jouerChemin(chiffre, { type: 'tout-enlever' })).toBe(chiffre);
  });

  it('au panier, reprendre un objet le repose sans erreur ; une mauvaise paire se libère', () => {
    const un = toucher(creerPartieChemin('marche', 1), 2); // raisin, 8 €
    expect(toucher(un, 2)).toMatchObject({ poses: [], erreurs: 0, retour: null });
    // Le raisin ne mène à aucune paire : l'aide propose de le reprendre.
    expect(prochainGeste(exerciceCourant(un), un.poses)).toBe(2);
    expect(toucher(un, 0)).toMatchObject({ poses: [], erreurs: 1, retour: { type: 'refus', essai: [2, 0] } });
  });

  it('la scie accepte les deux coupes qui donnent un morceau de la bonne longueur, et elles seules', () => {
    for (const { exercice, nom } of TOUS) {
      if (exercice.type !== 'scie') continue;
      const debut = creerPartieChemin('chantier', 0, { type: 'scie', exercices: [exercice] });
      const acceptees = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((coupe) => coupe > exercice.debut && toucher(debut, coupe).reussi);
      expect(acceptees, nom).toEqual(coupesJustes(exercice));
      // L'aide n'en montre qu'une : celle qu'on compte depuis le bout de la planche.
      expect(prochainGeste(exercice, []), nom).toBe(exercice.debut + exercice.longueur);
    }
    // Le cas du parent : la planche va de 2 à 10, il faut 6 cm. On coupe à 8, ou à 4.
    const parent = creerPartieChemin('chantier', 0, { type: 'scie', exercices: [{ type: 'scie', debut: 2, longueur: 6 }] });
    expect(toucher(parent, 8)).toMatchObject({ reussi: true, erreurs: 0 });
    expect(toucher(parent, 4)).toMatchObject({ reussi: true, erreurs: 0 });
    expect(toucher(parent, 6)).toMatchObject({ reussi: false, erreurs: 1 });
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

describe('les nouvelles règles du jeu', () => {
  const seul = (chemin: 'formes' | 'village' | 'riviere-suite', rang: number, i = 0): PartieChemin => {
    const p = CHEMINS.find((c) => c.code === chemin)!.pierres[rang]!;
    return creerPartieChemin(chemin, rang, { type: p.type, exercices: [p.exercices[i]!] });
  };
  it('tout trouver se fait dans n’importe quel ordre, et une forme déjà trouvée ne compte pas deux fois', () => {
    const debut = seul('formes', 0), justes = gestesJustes(exerciceCourant(debut)), envers = [...justes].reverse();
    expect(envers.reduce(toucher, debut)).toMatchObject({ terminee: true, erreurs: 0 });
    const une = toucher(debut, justes[0]!);
    expect(toucher(une, justes[0]!)).toBe(une);
  });
  it('le dessin se refait dans un sens ou dans l’autre, sans changer de sens en route', () => {
    const debut = seul('formes', 2, 1), justes = gestesJustes(exerciceCourant(debut)), depart = justes.at(-1)!;
    const envers = [...justes.slice(0, -1).reverse(), depart];
    expect(envers.reduce(toucher, debut)).toMatchObject({ terminee: true, erreurs: 0 });
    expect(toucher(toucher(debut, envers[0]!), justes[0]!).erreurs).toBe(1);
  });
  it('Gobi accepte tout programme qui arrive, même plus long, et rien d’autre', () => {
    const debut = seul('village', 1); // tout droit : quatre fois « avance »
    expect([0, 0, 0, 0, 3].reduce(toucher, debut)).toMatchObject({ terminee: true, erreurs: 0 });
    expect([1, 2, 0, 0, 0, 0, 3].reduce(toucher, debut)).toMatchObject({ terminee: true, erreurs: 0 });
    const court = [0, 0, 3].reduce(toucher, debut);
    expect(court).toMatchObject({ reussi: false, erreurs: 1, poses: [0, 0] });
    // Une flèche posée se reprend sans erreur, et l'aide propose la bonne correction.
    const mur = [0, 1, 0].reduce(toucher, debut);
    expect(prochainGeste(exerciceCourant(mur), mur.poses)).toBe(12);
    expect(toucher(mur, 11)).toMatchObject({ poses: [0, 0], erreurs: 0 });
  });
  it('la soustraction demande de casser une dizaine seulement quand les unités manquent', () => {
    expect(gestesJustes(exerciceCourant(seul('riviere-suite', 0, 0)))).toEqual([3, 2]); // 48 − 25
    const casse = seul('riviere-suite', 0, 1); // 53 − 27
    expect(toucher(casse, 6).erreurs).toBe(1);
    expect([50, 6, 2].reduce(toucher, casse)).toMatchObject({ terminee: true, erreurs: 0 });
  });
  it('les nombres s’écrivent en lettres avec les traits d’union de l’école', () => {
    expect([16, 21, 71, 77, 80, 81, 91, 92, 99, 100, 200, 306, 581, 996, 1000].map(nombreEnLettres)).toEqual(['seize', 'vingt-et-un', 'soixante-et-onze', 'soixante-dix-sept', 'quatre-vingts',
      'quatre-vingt-un', 'quatre-vingt-onze', 'quatre-vingt-douze', 'quatre-vingt-dix-neuf', 'cent', 'deux-cents', 'trois-cent-six', 'cinq-cent-quatre-vingt-un', 'neuf-cent-quatre-vingt-seize', 'mille']);
  });
});

describe('la suite d’un lieu', () => {
  const finies = (chemin: PierreFinie['chemin'], n: number): readonly PierreFinie[] => Array.from({ length: n }, (_, rang) => ({ chemin, rang, etoiles: 1 }));
  it('s’ouvre quand les six premières pierres sont finies, et continue la numérotation', () => {
    expect(cheminOuvert(finies('marche', 5), 'marche-suite')).toBe(false);
    expect(pierreOuverte(finies('marche', 5), 'marche-suite', 0)).toBe(false);
    expect(cheminCourant(finies('marche', 5), 'marche')).toBe('marche');
    expect(pierreOuverte(finies('marche', 6), 'marche-suite', 0)).toBe(true);
    expect(pierreOuverte(finies('marche', 6), 'marche-suite', 1)).toBe(false);
    expect(cheminCourant(finies('marche', 6), 'marche')).toBe('marche-suite');
    expect(cheminCourant(finies('formes', 6), 'formes')).toBe('formes');
    expect([numeroDePierre('marche', 5), numeroDePierre('marche-suite', 0)]).toEqual([6, 7]);
  });
});

describe('les étoiles d’un chemin', () => {
  const chemin = (...etoiles: readonly number[]): readonly PierreFinie[] => etoiles.map((n, rang) => ({ chemin: 'jardin' as const, rang, etoiles: n }));
  it('se comptent sur dix-huit, chemin par chemin', () => {
    expect(ETOILES_PAR_CHEMIN).toBe(18);
    const pierres = [...chemin(3, 2, 1), { chemin: 'moulin' as const, rang: 0, etoiles: 3 }];
    expect(etoilesDuChemin(pierres, 'jardin')).toBe(6);
    expect(etoilesDuChemin(pierres, 'marche')).toBe(0);
  });
  it('la pierre à rejouer est la moins étoilée, la première en cas d’égalité', () => {
    expect(pierreARejouer(chemin(3, 2, 1, 3, 1, 2), 'jardin')).toBe(2);
    expect(pierreARejouer(chemin(3, 3, 3, 3, 3, 2), 'jardin')).toBe(5);
    expect(pierreARejouer(chemin(3, 3, 3, 3, 3, 3), 'jardin')).toBeNull();
    // L'ordre du carnet ne compte pas.
    expect(pierreARejouer([...chemin(3, 1, 1, 3, 3, 3)].reverse(), 'jardin')).toBe(1);
  });
  it('la couronne demande les dix-huit', () => {
    expect(aToutesLesEtoiles(chemin(3, 3, 3, 3, 3, 3), 'jardin')).toBe(true);
    expect(aToutesLesEtoiles(chemin(3, 3, 3, 3, 3, 2), 'jardin')).toBe(false);
    expect(aToutesLesEtoiles(chemin(3, 3, 3), 'jardin')).toBe(false);
  });
});
