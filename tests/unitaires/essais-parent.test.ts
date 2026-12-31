/** T108 : essayer tout le jeu en avance, sans rien écrire, et les textes de la page des parents. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CODES_ESPECES } from '@pierre/partage/jardin';
import { CHEMINS, PIERRES_PAR_CHEMIN } from '@pierre/partage/mathematiques';
import { cheminsDEssai, cuisineDEssai, jardinDEssai } from '@client/parent/essais';
import { TEXTES_SONS } from '@client/parent/page/textes-sons';
import { RACINE_DEPOT, horlogeDeTest, lireJson } from '../configuration/preparation';

describe('les essais en mémoire', () => {
  it('le jardin ouvre les huit espèces, six plantes mûres, et répond aux gestes', async () => {
    const jardin = jardinDEssai(horlogeDeTest());
    const avant = await jardin.lireJardin('p');
    expect(avant.especesOuvertes).toEqual(CODES_ESPECES);
    expect(avant.parcelles.map((p) => p.stade)).toEqual(avant.parcelles.map(() => 3));
    const espece = avant.parcelles[0]!.espece!;
    const apres = await jardin.poserGesteJardin({ profilId: 'p', cleGeste: 'g', parcelle: 0, geste: 'recolter', espece: null });
    expect(apres.recoltes[espece]).toBe((avant.recoltes[espece] ?? 0) + 1);
    expect(apres.parcelles[0]!.terre).toBe('bechee');
    // Un autre essai repart de zéro : rien n'est gardé.
    expect(await jardinDEssai(horlogeDeTest()).lireJardin('p')).toEqual(avant);
  });

  it('la cuisine a de tout, et un plat cuisiné va sur l’étagère', async () => {
    const cuisine = cuisineDEssai(horlogeDeTest());
    const avant = await cuisine.lireCuisine('p');
    expect(Object.keys(avant.panier).sort()).toEqual([...CODES_ESPECES].sort());
    const apres = await cuisine.poserGesteCuisine({ profilId: 'p', cleGeste: 'g', geste: 'cuisiner', premier: 'carotte', second: 'tomate' });
    expect(Object.values(apres.etagere)).toEqual([1]);
    expect(apres.panier.carotte).toBeLessThan(avant.panier.carotte!);
  });

  it('les quinze chemins sont ouverts, et une étape rejouée garde ses étoiles', async () => {
    const maths = cheminsDEssai();
    const lu = await maths.lireChemins('p');
    expect(lu.ok && lu.valeur.pierres.length).toBe(CHEMINS.length * PIERRES_PAR_CHEMIN);
    const fini = await maths.finirPierre({ profilId: 'p', generationMaths: 0, chemin: 'moulin', rang: 2, erreurs: 0, aideUtilisee: false, cleGeste: 'g' });
    expect(fini.ok && fini.valeur.pierres.find((p) => p.chemin === 'moulin' && p.rang === 2)?.etoiles).toBe(3);
  });
});

describe('les textes de la page des parents', () => {
  const competences = lireJson<readonly { readonly code: string }[]>('contenu/referentiel/competences.json').map((c) => c.code);
  const dossier = join(RACINE_DEPOT, 'contenu', 'exercices');
  const exercices = readdirSync(dossier, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json')).map((f) => {
    const texte = readFileSync(join(dossier, f), 'utf8');
    return { texte: texte.replaceAll("'", '’').toLocaleLowerCase('fr'), competences: (JSON.parse(texte) as { competences: readonly string[] }).competences };
  });

  it('chaque compétence du jeu a un nom clair, une idée au prénom de l’enfant, et rien de trop', () => {
    expect(Object.keys(TEXTES_SONS).sort()).toEqual([...competences].sort());
    for (const [code, { idee }] of Object.entries(TEXTES_SONS)) expect(idee('Alma'), code).toContain('Alma');
  });

  it('chaque mot montré est vraiment dans un exercice de ce son', () => {
    const absents = Object.entries(TEXTES_SONS).flatMap(([code, { mots }]) => mots
      .filter((mot) => !exercices.some((e) => e.competences.includes(code) && new RegExp(`(?<!\\p{L})${mot.replaceAll("'", '’')}(?!\\p{L})`, 'u').test(e.texte)))
      .map((mot) => `${code} : ${mot}`));
    expect(absents).toEqual([]);
  });
});
