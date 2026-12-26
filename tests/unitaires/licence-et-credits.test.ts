/**
 * LA LICENCE ET LES CRÉDITS (T92, 26 décembre 2026).
 *
 * Le jeu est gratuit hors commerce, et un usage commercial passe par son auteur. Le nom et la
 * licence sont écrits à quatre endroits (LICENSE, package.json, README, écrans) : ce test les tient
 * d'accord, et vérifie que chaque police distribuée garde sa mention de copyright.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { AUTEUR, LICENCE, PSEUDO } from '@client/credits';

const lire = (chemin: string): string => readFileSync(chemin, 'utf8').replaceAll('\r\n', '\n');

describe('licence du jeu', () => {
  it('LICENSE nomme l’auteur dans la mention que chaque copie doit garder', () => {
    const texte = lire('LICENSE');
    expect(texte).toMatch(new RegExp(`^Required Notice: Copyright 2026 ${AUTEUR} \\(${PSEUDO}\\)`, 'mu'));
    expect(texte).toContain('# PolyForm Noncommercial License 1.0.0');
    expect(texte).toContain('Any noncommercial purpose is a permitted purpose.');
    expect(texte).toContain('educational institution');
  });

  it('package.json, son verrou et le README annoncent la même licence et le même auteur', () => {
    const paquet = JSON.parse(lire('package.json')) as { license: string; author: string };
    const verrou = JSON.parse(lire('package-lock.json')) as { packages: Record<string, { license?: string }> };
    expect(paquet.license).toBe('PolyForm-Noncommercial-1.0.0');
    expect(verrou.packages['']?.license).toBe(paquet.license);
    expect(paquet.author).toContain(AUTEUR);
    const lisezMoi = lire('README.md');
    expect(lisezMoi).toContain(AUTEUR);
    expect(lisezMoi).toContain(LICENCE.nom);
    expect(lisezMoi).toContain(LICENCE.adresse);
  });

  it('chaque police distribuée garde sa mention de copyright et le texte de sa licence', () => {
    const texte = lire('client/public/polices/OFL.txt');
    const familles = [...lire('scripts/telecharger-polices.mjs').matchAll(/famille: "([^"]+)"/gu)].map((un) => un[1]);
    expect(familles.length).toBeGreaterThan(0);
    for (const famille of new Set(familles)) {
      expect(texte, String(famille)).toMatch(new RegExp(`^${String(famille)}\\n(?:.*\\n)?Copyright`, 'mu'));
    }
    expect(texte).toContain('SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007');
    expect(texte).toContain('THE FONT SOFTWARE IS PROVIDED "AS IS"');
  });
});
