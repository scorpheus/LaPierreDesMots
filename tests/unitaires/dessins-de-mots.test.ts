/** Les images peintes reçues le 30 déc. 2026 : chacune existe, et montre le mot que l'enfant vient d'écrire. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { TERRES, imageBac } from '@client/jardin/images';
import { cheminDuPaysage } from '@client/mathematiques/chemins/dessins';
import { MOTS_DESSINES, aUnDessin, fichierDe } from '@client/scene-jeu/DessinDuMot';
import { CHEMINS } from '@pierre/partage/mathematiques';

import { RACINE_DEPOT } from '../configuration/preparation.js';

const existe = (asset: string): boolean => existsSync(path.join(RACINE_DEPOT, 'contenu', 'assets', asset.replace(/^assets\//u, '')));

describe('les images peintes', () => {
  it('le dessin de chaque mot est dans le dépôt', () => {
    const fichiers = MOTS_DESSINES.map(fichierDe).filter((f) => f !== null);
    expect(fichiers.length).toBeGreaterThan(35);
    expect(fichiers.filter((f) => !existe(f))).toEqual([]);
  });

  it('les mots illustrés le 30 décembre ont leur dessin, et « tu joues » n’en a pas', () => {
    for (const mot of ['bol', 'poule', 'noix', 'dos', 'barbe', 'tortue', 'moulin', 'papier', 'lavabo', 'domino', 'sirène', 'sardine',
      'serpent', 'moustique', 'mouton', 'savon', 'agneau', 'chemin', 'moto', 'vélo', 'télé', 'danse', 'balle', 'banc', 'bateau', 'bus',
      'cabane', 'chapeau', 'chat', 'drapeau', 'jupe', 'pic', 'pied', 'rideau', 'robe', 'tapis', 'toit', 'ville']) {
      expect(fichierDe(mot), mot).toMatch(/^assets\/decoupes\/.+\.webp$/u);
    }
    // L'exercice écrit le verbe jouer : le dessin des joues d'un visage tromperait l'enfant.
    expect(aUnDessin('joues')).toBe(false);
  });

  it('le bac du jardin a ses quatre terres, le train sa locomotive, son wagon et sa caisse', () => {
    const peints = [...TERRES.map(imageBac), ...['locomotive', 'wagon', 'caisse'].map((nom) => `assets/decoupes/${nom}.webp`)];
    expect(peints).toHaveLength(7);
    expect(peints.filter((f) => !existe(f))).toEqual([]);
  });

  it('chaque lieu des maths a son propre paysage', () => {
    const paysages = CHEMINS.map((c) => cheminDuPaysage(c.code));
    expect(paysages.filter((p) => !existe(p))).toEqual([]);
    expect(paysages.filter((p) => !p.startsWith('assets/mathematiques/chemins/'))).toEqual([]);
  });

  it('E23 relie chaque mot en b ou p à son image', () => {
    const dossier = path.join(RACINE_DEPOT, 'contenu', 'exercices', 'galeries');
    expect(readdirSync(dossier)).toContain('echos-paires-01.json');
    const { cartes, consignes } = (JSON.parse(readFileSync(path.join(dossier, 'echos-paires-01.json'), 'utf8')) as {
      jeu: { contenu: { cartes: { libelle: string; face: string; asset: string | null; paire: string }[]; consignes: { aApparier: string[] }[] } };
    }).jeu.contenu;
    expect(cartes.filter((c) => c.face === 'mot').map((c) => c.libelle)).toEqual(['bain', 'pain', 'boule', 'poule', 'bol', 'pot']);
    for (const mot of cartes.filter((c) => c.face === 'mot')) {
      const images = cartes.filter((c) => c.face === 'image' && c.paire === mot.paire);
      expect(images.length, mot.libelle).toBe(1);
      expect(images[0]!.libelle.endsWith(mot.libelle) && existe(images[0]!.asset!), mot.libelle).toBe(true);
    }
    // Les deux mots jumeaux sont demandés ensemble : lire la première lettre décide.
    expect(consignes.map((c) => c.aApparier)).toEqual([['paire-bain', 'paire-pain'], ['paire-boule', 'paire-poule'], ['paire-bol', 'paire-pot']]);
  });
});
