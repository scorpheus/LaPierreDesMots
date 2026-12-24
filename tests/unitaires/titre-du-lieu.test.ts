/** T88 — le titre du bandeau, lieu par lieu : court, sans mot d'atelier, et jamais vide pour un exercice livré. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TITRES_DU_LIEU, titreDuLieu } from '@client/scene-jeu/titre-du-lieu';

const exercices = readdirSync('contenu/exercices', { recursive: true }).map(String).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`contenu/exercices/${f}`, 'utf8')) as {
    id: string; jeu: { moteur: string; habillage: string; contenu: { consignes?: { texte?: string }[] } };
  });

describe('le titre du bandeau', () => {
  it('tient en 46 caractères, sans « éléments demandés » ni gauche ou droite', () => {
    expect(TITRES_DU_LIEU.length).toBeGreaterThan(30);
    for (const titre of TITRES_DU_LIEU) {
      expect(titre.length, titre).toBeLessThanOrEqual(46);
      expect(titre).toMatch(/[.!]$/u);
      expect(titre).not.toMatch(/éléments?|demandé|gauche|droite|épingle|\b(faux|erreur)\b/iu);
    }
  });

  it('chaque exercice livré a un titre', () => {
    expect(exercices.length).toBeGreaterThanOrEqual(132);
    for (const { id, jeu } of exercices) {
      const consigne = jeu.contenu.consignes?.[0]?.texte ?? 'repli';
      expect(titreDuLieu(jeu.moteur, jeu.habillage, id, consigne).trim(), id).not.toBe('');
    }
  });

  it('T47, T63, T83 — la phrase de l’exercice reste quand elle porte la règle', () => {
    expect(titreDuLieu('paires', 'foret.bestiaire', 'x', 'Relie le mot à son image.')).toBe('Relie le mot à son image.');
    expect(titreDuLieu('chrono', 'cite.pellicule', 'x', 'Range les phrases.')).toBe('Range les phrases dans l’ordre de l’histoire.');
    expect(titreDuLieu('phrase', 'clairiere.guirlande', 'x', 'Lis, cache, refais.')).toBe('Lis, cache, refais.');
  });
});
