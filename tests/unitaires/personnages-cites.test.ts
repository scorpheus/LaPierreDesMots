/** T32 — un compagnon nommé dans un exercice se montre ; le mot commun homonyme, non. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { personnagesCites } from '@client/monde/personnages-cites';

import { RACINE_DEPOT } from '../configuration/preparation.js';

const lire = (chemin: string): unknown => JSON.parse(readFileSync(join(RACINE_DEPOT, chemin), 'utf8'));
const { compagnons } = lire('contenu/monde/compagnons.json') as { compagnons: { libelle: string; asset: string }[] };
const noms = (contenu: unknown): string[] => personnagesCites(contenu, compagnons).map((c) => c.libelle);

describe('personnagesCites', () => {
  it('montre Plume dans « La guirlande » qui parle de son cadeau', () => {
    const exercice = lire('contenu/exercices/clairiere/guirlande-phrase-lecture-01.json') as { jeu: { contenu: unknown } };
    expect(noms(exercice.jeu.contenu)).toEqual(['Plume']);
  });

  it('ne montre personne dans « Les paniers des noms » : ses noms propres sont connus de l’enfant', () => {
    const exercice = lire('contenu/exercices/clairiere/paniers-noms-tri-01.json') as { jeu: { contenu: unknown } };
    expect(noms(exercice.jeu.contenu)).toEqual([]);
  });

  it('ne confond pas le mot commun, le mot plus long et l’absence de contenu', () => {
    expect(noms({ t: 'une plume, la bulle, un roc, les Plumes' })).toEqual([]);
    expect(noms(undefined)).toEqual([]);
    expect(noms({ t: 'Est-ce que Nénu et Roc jouent ?' })).toEqual(['Roc', 'Nénu']);
  });
});
