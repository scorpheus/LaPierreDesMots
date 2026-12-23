/**
 * T81 et T85 — pourquoi deux cartes vont ensemble, ou pas, pour tous les exercices de paires livrés
 * et toutes les mauvaises paires possibles (Docs/francais-t80-t85-2026-12-23.md).
 */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { explicationPaires, finDuMot, lienDeLaPaire, partieAllumee } from '@partage/moteurs/paires/explication';
import type { CartePaires, ContenuPaires } from '@partage/moteurs/paires/types';
import { estAuLexique, estUnNomDuMonde } from '../../scripts/generer-phonologie.mjs';
import { lireJson } from '../configuration/preparation.js';
import { MOTS_DE_GOBI } from '../configuration/mots-de-gobi.js';

const exercices = readdirSync('contenu/exercices', { recursive: true }).map(String)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, ...lireJson<{ titre: string; jeu: { moteur: string; noeud: string; contenu: ContenuPaires } }>(`contenu/exercices/${f.replaceAll('\\', '/')}`) }))
  .filter(({ jeu }) => jeu.moteur === 'paires')
  .map(({ f, titre, jeu }) => ({ f, titre, noeud: jeu.noeud, contenu: jeu.contenu }));

interface Refus { f: string; titre: string; contenu: ContenuPaires; a: CartePaires; b: CartePaires; phrase: string }
const refus: Refus[] = exercices.flatMap(({ f, titre, contenu }) => contenu.cartes.flatMap((a) =>
  contenu.cartes.filter((b) => b.paire !== a.paire).map((b) => ({ f, titre, contenu, a, b, phrase: explicationPaires(contenu, a, b) }))));
const de = (noeud: string): ContenuPaires => exercices.find((e) => e.noeud === noeud)!.contenu;
const partenaire = (c: ContenuPaires, carte: CartePaires): CartePaires => c.cartes.find((x) => x.paire === carte.paire && x.id !== carte.id)!;

function motsHors(phrase: string, titre: string, contenu: ContenuPaires): string[] {
  const siens = new Set([titre, ...contenu.consignes.map((c) => c.texte), ...contenu.cartes.map((c) => c.libelle)]
    .join(' ').toLowerCase().match(/\p{L}{2,}/gu));
  // « finit par oule » : la fin d'un mot de l'exercice, pas un mot.
  const fins = new Set(contenu.cartes.map((c) => finDuMot(c.libelle).toLowerCase()));
  return (phrase.toLowerCase().match(/\p{L}{2,}/gu) ?? []).filter((mot) => !estAuLexique(mot) && !estUnNomDuMonde(mot)
    && !MOTS_DE_GOBI.includes(mot) && !siens.has(mot) && !fins.has(mot));
}

describe('deux cartes qui ne vont pas ensemble', () => {
  it('ont toutes leur phrase : 60 caractères, mots permis, sans reproche', () => {
    expect(exercices.length).toBeGreaterThanOrEqual(14);
    expect(refus.length).toBeGreaterThan(1500);
    for (const { f, titre, contenu, phrase } of refus) {
      expect(phrase.length, `${f} : ${phrase}`).toBeLessThanOrEqual(60);
      expect(phrase, f).toMatch(/^[«\p{Lu}].*\.$/u);
      expect(phrase, f).not.toMatch(/\b(faux|fausse|raté|erreur)\b|undefined/iu);
      expect(motsHors(phrase, titre, contenu), phrase).toEqual([]);
    }
  });

  it('ne disent jamais la carte qui manque', () => {
    for (const { f, contenu, a, b, phrase } of refus) {
      for (const bonne of [partenaire(contenu, a), partenaire(contenu, b)]) {
        expect(phrase.includes(`« ${bonne.libelle} »`), `${f} : ${phrase}`).toBe(false);
      }
      // Une image se reconnaît, elle ne se nomme pas : la nommer donnerait son mot.
      for (const c of [a, b]) if (c.face === 'image') expect(phrase, f).not.toContain(c.libelle);
    }
  });

  it('disent vrai sur la fin des mots : deux fins différentes, lues dans les mots', () => {
    let vues = 0;
    for (const { a, b, phrase } of refus.filter((r) => r.phrase.includes('finit par'))) {
      const m = /^« (.+) » finit par (.+)\. « (.+) » finit par (.+)\.$/u.exec(phrase)!;
      expect([m[1], m[3]]).toEqual([a.libelle, b.libelle]);
      expect(a.libelle.endsWith(m[2]!) && b.libelle.endsWith(m[4]!), phrase).toBe(true);
      expect(m[2], phrase).not.toBe(m[4]);
      vues += 1;
    }
    expect(vues).toBeGreaterThan(100);
  });

  it('disent vrai sur les lettres, les mots et les groupes', () => {
    for (const { a, b, contenu, phrase } of refus) {
      const lettre = /deux mots avec (.)\. Cherche un (.)\./u.exec(phrase);
      if (lettre !== null) {
        expect([a.libelle[0], b.libelle[0]]).toEqual([lettre[1], lettre[1]]);
        expect(lettre[2]).toBe(partenaire(contenu, a).libelle[0]);
      }
      const n = /^« (.+) » et « (.+) », ce n’est pas le même mot\.$/u.exec(phrase);
      if (n !== null) expect(n[1], phrase).not.toBe(n[2]);
    }
    const [groupes, places] = [de('cite-des-histoires-30'), de('volcan-43')];
    const dit = (c: ContenuPaires, x: string, y: string): string =>
      explicationPaires(c, c.cartes.find((k) => k.libelle === x)!, c.cartes.find((k) => k.libelle === y)!);
    expect(dit(groupes, 'fleur', 'robe')).toBe('La robe n’est pas une fleur.');
    expect(dit(groupes, 'robe', 'fleur')).toBe('La robe n’est pas une fleur.');
    expect(dit(groupes, 'fleur', 'habit')).toBe('Une fleur n’est pas un habit.');
    expect(dit(groupes, 'rose', 'robe')).toBe('La rose et la robe ne vont pas ensemble.');
    expect(dit(places, 'gare', 'oiseau')).toBe('« gare », ce n’est pas la place de « oiseau ».');
    expect(dit(places, 'oiseau', 'gare')).toBe('« gare », ce n’est pas la place de « oiseau ».');
    expect(dit(de('galeries-45'), 'lapin', 'mouton')).toBe('« lapin » finit par in. « mouton » finit par on.');
  });
});

describe('deux cartes qui vont ensemble', () => {
  it('ont une phrase courte, sur la ligne déjà réservée', () => {
    for (const { f, titre, contenu } of exercices) for (const paire of new Set(contenu.cartes.map((c) => c.paire))) {
      const lien = lienDeLaPaire(contenu, paire);
      expect(lien.length, `${f} : ${lien}`).toBeLessThanOrEqual(40);
      expect(lien, f).toMatch(/\.$/u);
      expect(motsHors(lien, titre, contenu), lien).toEqual([]);
    }
    expect(lienDeLaPaire(de('galeries-45'), 'paire-lapin')).toBe('lapin, sapin : la même fin, in.');
  });

  it('riment vraiment, et avec aucune autre', () => {
    const rimes = exercices.filter((e) => e.contenu.lien?.sorte === 'rime');
    expect(rimes.length).toBeGreaterThan(0);
    for (const { contenu } of rimes) for (const a of contenu.cartes) for (const b of contenu.cartes) {
      expect(finDuMot(a.libelle) === finDuMot(b.libelle), `${a.libelle} / ${b.libelle}`).toBe(a.paire === b.paire);
    }
    expect(['lapin', 'mouton', 'gâteau', 'lune', 'vache', 'tapis'].map(finDuMot)).toEqual(['in', 'on', 'eau', 'une', 'ache', 'is']);
  });

  it('féminins : le même mot et un e ; pluriels et lettres : la partie commune s’allume', () => {
    for (const { contenu } of exercices) for (const a of contenu.cartes) {
      const b = partenaire(contenu, a);
      const partie = partieAllumee(contenu, a, b);
      const sorte = contenu.lien?.sorte;
      if (sorte === 'feminin') expect([a.libelle, b.libelle].sort()[1]).toBe(`${[a.libelle, b.libelle].sort()[0]!}e`);
      if (['rime', 'feminin', 'pluriel', 'lettre'].includes(sorte ?? '')) {
        const lue = partieAllumee(contenu, b, a)!;
        expect(partie![1], a.libelle).toBeGreaterThan(partie![0]);
        expect(a.libelle.slice(...partie!)).toBe(b.libelle.slice(...lue));
      } else expect(partie).toBeNull();
    }
    const c = de('foret-muette-42');
    const chevaux = c.cartes.find((k) => k.libelle === 'des chevaux')!;
    expect(chevaux.libelle.slice(...partieAllumee(c, chevaux, partenaire(c, chevaux))!)).toBe('cheva');
  });

  it('contraires, groupes et places : une phrase écrite par paire, avec les deux mots', () => {
    const ecrits = exercices.filter((e) => ['contraire', 'groupe', 'place'].includes(e.contenu.lien?.sorte ?? ''));
    expect(ecrits).toHaveLength(3);
    for (const { contenu } of ecrits) {
      const paires = [...new Set(contenu.cartes.map((c) => c.paire))].sort();
      expect(contenu.lien!.phrases!.map((p) => p.paire).sort()).toEqual(paires);
      for (const carte of contenu.cartes) {
        expect(lienDeLaPaire(contenu, carte.paire).toLowerCase()).toContain(carte.libelle);
      }
    }
  });

  it('chaque carte a un texte à elle : la première carte d’un refus se retrouve sans doute', () => {
    for (const { f, contenu } of exercices) {
      expect(new Set(contenu.cartes.map((c) => c.libelle)).size, f).toBe(contenu.cartes.length);
    }
  });
});
