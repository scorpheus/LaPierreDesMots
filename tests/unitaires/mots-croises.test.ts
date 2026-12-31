/** Les mots croisés (T105) et l'anglais (T106) : les grilles livrées, puis la règle du jeu. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { creerAlea } from '../../partage/src/alea.js';
import {
  GRILLES_VIDES, LETTRES_EN_TROP, PHRASES_GRILLE, TAILLES_GRILLE, bilanDe, caseSuivante, casesDuMot, creerPartieGrille, etoilesDe, garderGrille, jouerGrille, lettresDuMot, phraseDeGobi, prochaineGrille,
  type ActionGrille, type GrilleDuJeu, type GrilleMots, type PartieGrille,
} from '../../partage/src/mots-croises/index.js';
import { estAuLexique } from '../../scripts/generer-phonologie.mjs';

const lire = <T>(chemin: string): T => JSON.parse(readFileSync(`contenu/${chemin}`, 'utf8')) as T;
const GRILLES = lire<readonly GrilleDuJeu[]>('mots-croises/grilles.json');
const MOTS = lire<Record<string, { article: string; niveau: number; image: string }>>('mots-croises/mots.json');
const ANGLAIS = lire<{ mots: Record<string, { fr: string; image?: string; couleur?: string; nombre?: number }>; lecons: readonly { code: string; nom: string; decor: string; mots: readonly string[]; grille: GrilleMots }[] }>('anglais/lecons.json');
const alea = (graine = 7) => creerAlea(graine);
const jouer = (partie: PartieGrille, ...actions: readonly ActionGrille[]): PartieGrille => actions.reduce(jouerGrille, partie);
/** Touche la bonne lettre, ou une mauvaise. */
const lettre = (partie: PartieGrille, voulue: string): ActionGrille => ({ type: 'lettre', tuile: partie.tuiles.findIndex((t) => t.posee === null && t.lettre === voulue) });
function ecrire(partie: PartieGrille, mot = partie.grille.mots[partie.actif]!.mot): PartieGrille {
  let p = partie;
  while (!p.trouves.includes(mot)) p = jouerGrille(p, lettre(p, mot[caseSuivante(p)!]!));
  return p;
}

/** Relit la grille finie case par case, sans rien savoir de sa fabrication. */
function relire({ lignes, colonnes, mots }: GrilleMots): void {
  const table = Array.from({ length: lignes }, () => Array.from({ length: colonnes }, () => ' '));
  const dessins = mots.map((m) => [m.h ? m.l : m.l - 1, m.h ? m.c - 1 : m.c] as const);
  for (const m of mots) casesDuMot(m).forEach((k, i) => {
    const [l, c] = k.split(',').map(Number) as [number, number];
    expect(table[l]?.[c], `${m.mot} sort de la grille`).toBeDefined();
    expect([' ', m.mot[i]], m.mot).toContain(table[l]![c]);
    table[l]![c] = m.mot[i]!;
  });
  for (const [l, c] of dessins) expect(table[l]?.[c], 'un dessin a sa case, vide').toBe(' ');
  expect(new Set(dessins.map(String)).size).toBe(mots.length);
  const suites = [...table.map((ligne) => ligne.join('')), ...Array.from({ length: colonnes }, (_, c) => table.map((ligne) => ligne[c]).join(''))].flatMap((s) => s.split(' ').filter((x) => x.length > 1));
  expect(suites.sort()).toEqual(mots.map((m) => m.mot).sort());
}

describe('les grilles livrées', () => {
  it('sont vingt par taille, toutes propres, et tiennent à l’écran', () => {
    expect(new Set(GRILLES.map((g) => g.code)).size).toBe(60);
    for (const taille of TAILLES_GRILLE) expect(GRILLES.filter((g) => g.taille === taille)).toHaveLength(20);
    for (const g of GRILLES) {
      relire(g);
      expect(g.mots).toHaveLength({ petite: 4, moyenne: 6, grande: 8 }[g.taille]);
      expect(g.lignes).toBeLessThanOrEqual(8); expect(g.colonnes).toBeLessThanOrEqual(9);
    }
  });
  it('n’emploient que des mots du CE1 qui ont leur dessin', () => {
    for (const { mot } of GRILLES.flatMap((g) => g.mots)) {
      expect(estAuLexique(mot), mot).toBe(true);
      expect(existsSync(`contenu/assets/${MOTS[mot]!.image}`), mot).toBe(true);
    }
  });
  it('les neuf leçons d’anglais ont leurs dessins, leur décor et une grille faite surtout de leurs mots', () => {
    const vus = new Set<string>();
    expect(ANGLAIS.lecons).toHaveLength(9);
    for (const { nom, decor, mots, grille } of ANGLAIS.lecons) {
      relire(grille);
      expect(existsSync(`contenu/assets/${decor}`), nom).toBe(true);
      for (const mot of mots) {
        vus.add(mot);
        const { fr, image, couleur, nombre } = ANGLAIS.mots[mot]!;
        expect(fr, mot).toMatch(/^\p{Ll}+$/u);
        expect([image, couleur, nombre].filter((x) => x !== undefined), mot).toHaveLength(1);
        if (image !== undefined) expect(existsSync(`contenu/assets/${image}`), mot).toBe(true);
      }
      // Un mot venu d'ailleurs a déjà été appris.
      expect(grille.mots.every((m) => vus.has(m.mot)), nom).toBe(true);
      expect(grille.mots.filter((m) => mots.includes(m.mot)).length, nom).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('une partie', () => {
  it('le plateau donne toujours de quoi écrire le mot, et ne le donne jamais tout écrit', () => {
    for (const g of GRILLES) for (const graine of [1, 2, 3]) {
      const enTrop = LETTRES_EN_TROP[g.taille], partie = creerPartieGrille(g, { alea: alea(graine), enTrop });
      partie.plateaux.forEach((lettres, i) => {
        const { mot } = g.mots[i]!;
        expect(lettres.length, mot).toBe(mot.length + enTrop);
        expect(lettres.join('')).not.toContain(mot);
      });
      let p = partie;
      while (!p.terminee) p = ecrire(p);
      expect(p).toMatchObject({ erreurs: 0, aideUtilisee: false });
      expect(p.trouves).toHaveLength(g.mots.length);
    }
  });
  const petite = GRILLES.find((g) => g.taille === 'petite')!;
  const neuve = () => creerPartieGrille(petite, { alea: alea(), enTrop: 0 });

  it('une erreur ne reprend que les lettres mal placées, et le mot se finit', () => {
    const depart = neuve(), { mot } = petite.mots[depart.actif]!;
    const melange = [mot[0]!, ...[...mot.slice(1)].reverse()];
    let p = depart;
    for (const x of melange) p = jouerGrille(p, lettre(p, x));
    expect(p.erreurs).toBe(1);
    expect(p.refusees).not.toContain(0);
    expect(p.retour).toMatchObject({ type: 'refus' });
    p = jouer(p, { type: 'corriger' });
    expect(lettresDuMot(p)[0]).toBe(mot[0]);
    expect(p.retour?.type, 'la phrase reste lisible').toBe('refus');
    expect(ecrire(p).trouves).toContain(mot);
  });
  it('toucher une lettre posée la reprend sans rien coûter', () => {
    const p = neuve(), { mot, l, c } = petite.mots[p.actif]!, posee = jouerGrille(p, lettre(p, mot[1]!));
    expect(lettresDuMot(posee)[0]).toBe(mot[1]);
    const reprise = jouer(posee, { type: 'case', l, c });
    expect(lettresDuMot(reprise)[0]).toBeNull();
    expect(jouer(posee, { type: 'effacer' }).tuiles).toEqual(reprise.tuiles);
    expect(reprise).toMatchObject({ erreurs: 0, aideUtilisee: false });
  });
  it('l’aide montre la lettre, puis la pose, et rend celle qui bloque', () => {
    let p = jouer(neuve(), { type: 'aide' });
    expect(p.tuiles[p.montree!]!.lettre).toBe(petite.mots[p.actif]!.mot[0]);
    p = jouer(p, { type: 'aide' });
    expect(caseSuivante(p)).toBe(1);
    for (let i = 0; i < 200 && !p.terminee; i += 1) p = jouer(p, { type: 'aide' });
    expect(p).toMatchObject({ terminee: true, aideUtilisee: true, erreurs: 0 });
    // Toutes les lettres au hasard, l'aide sort toujours l'enfant de là.
    let q = neuve();
    for (let i = 0; i < 400 && !q.terminee; i += 1) q = jouer(q, i % 4 === 0 ? { type: 'lettre', tuile: i % q.tuiles.length } : { type: 'aide' });
    expect(q.terminee).toBe(true);
  });
  it('le clavier écrit aussi, et « e » vaut « é » quand le plateau n’a que lui', () => {
    const grille: GrilleMots = { lignes: 1, colonnes: 5, mots: [{ mot: 'vélo', l: 0, c: 1, h: true }] };
    const p = [...'velo'].reduce((q, x) => jouerGrille(q, { type: 'clavier', lettre: x }), creerPartieGrille(grille, { alea: alea(), enTrop: 0 }));
    expect(p.terminee).toBe(true);
  });
  it('une grille commencée se retrouve, avec ses mots et son bilan', () => {
    const p = ecrire(neuve()), { finie, ...reprise } = bilanDe(p);
    expect(finie).toBe(false);
    expect(creerPartieGrille(petite, { alea: alea(9), enTrop: 0, reprise })).toMatchObject({ trouves: p.trouves, actif: p.actif, erreurs: 0 });
  });
  it('un croisement passe d’un mot à l’autre', () => {
    const p = neuve(), ailleurs = petite.mots.findIndex((_, i) => i !== p.actif), { l, c } = petite.mots[ailleurs]!;
    expect(jouer(p, { type: 'case', l, c }).actif).toBe(ailleurs);
    expect(jouer(p, { type: 'mot', rang: ailleurs }).actif).toBe(ailleurs);
  });
});

describe('d’une partie à l’autre', () => {
  const finir = (etat: typeof GRILLES_VIDES, grille: string, erreurs = 0) => garderGrille(etat, { grille, trouves: ['lune'], erreurs, aideUtilisee: false, finie: true });
  it('la meilleure note reste, et rejouer ne la reprend pas', () => {
    const etat = finir(finir(GRILLES_VIDES, 'petite-01'), 'petite-01', 4);
    expect(etoilesDe(etat, 'petite-01')).toBe(3);
    expect(etoilesDe(garderGrille(etat, { grille: 'petite-01', trouves: [], erreurs: 9, aideUtilisee: true, finie: false }), 'petite-01')).toBe(3);
  });
  it('propose la grille commencée, puis une neuve, puis la moins étoilée', () => {
    const trois = GRILLES.slice(0, 3), codes = trois.map((g) => g.code) as [string, string, string];
    expect(prochaineGrille(trois, GRILLES_VIDES).code).toBe(codes[0]);
    let etat = finir(GRILLES_VIDES, codes[0]);
    expect(prochaineGrille(trois, etat).code).toBe(codes[1]);
    expect(prochaineGrille(trois, garderGrille(etat, { grille: codes[2], trouves: [], erreurs: 0, aideUtilisee: false, finie: false })).code).toBe(codes[2]);
    etat = finir(finir(etat, codes[1], 1), codes[2]);
    expect(prochaineGrille(trois, etat).code).toBe(codes[1]);
    expect(prochaineGrille(trois, finir(etat, codes[1])).code, 'toutes à trois étoiles : la plus ancienne').toBe(codes[0]);
  });
});

describe('ce que dit Gobi', () => {
  it('reste aux mots du CE1, sans reproche', () => {
    const p = creerPartieGrille(GRILLES[0]!, { alea: alea(), enTrop: 0 });
    const textes = [...Object.values(PHRASES_GRILLE), phraseDeGobi(p, false), phraseDeGobi(jouer(p, { type: 'aide' }), true)];
    const hors = textes.flatMap((t) => t.replace(/\b\p{L}{1,2}’/giu, ' ').match(/\p{L}{2,}/gu) ?? []).filter((mot) => !estAuLexique(mot));
    // « anglais » n'est dit que dans la Montgolfière, où il est expliqué.
    expect([...new Set(hors.map((m) => m.toLowerCase()))].sort()).toEqual(['accent', 'anglais']);
    for (const t of textes) expect(t).not.toMatch(/\b(faux|fausse|erreur|mauvais|raté)\b/iu);
  });
});
