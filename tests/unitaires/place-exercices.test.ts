/**
 * T84 — les six exercices « placer » ajoutés le 24 déc. 2026 (« Oui ajoute » du parent) : schémas, décor,
 * endroits, et la règle de rédaction que `test:contenu` ne connaît pas.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import type { Exercice, Habillage } from '@pierre/partage';
import { validerSceneSvg } from '@partage/contenu/validation';
import { SCHEMA_CONTENU_PLACE } from '@partage/moteurs/place/schema-contenu';
import { lieuDeZone } from '@partage/moteurs/place/explication';
import type { ContenuPlace } from '@partage/moteurs/place/types';
import { estAuLexique, estUnNomDuMonde } from '../../scripts/generer-phonologie.mjs';
import { lireJson } from '../configuration/preparation.js';

const B = 'contenu';
/** `ecole-02-place`, plus ancien, n'a pas ces phrases « Place … dans … » bâties sur les endroits. */
const chemins = readdirSync(`${B}/exercices`, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('-place-01.json')).map((f) => f.replace(/\\/gu, '/')).sort();
const ajv = new Ajv2020({ allErrors: true, strict: false });
const selon = (schema: object): ((donnee: unknown) => void) => {
  const juge = ajv.compile(schema);
  return (donnee) => { expect(juge(donnee) ? [] : juge.errors).toEqual([]); };
};
const validerExercice = selon(lireJson<object>('contenu/schemas/exercice.schema.json'));
const validerNoeud = selon(lireJson<object>('contenu/schemas/noeud.schema.json'));
const validerHabillage = selon(lireJson<object>('contenu/schemas/habillage.schema.json'));
const validerContenu = selon(SCHEMA_CONTENU_PLACE);
/** Hors de la liste CE1, mais dans la maquette choisie : « sur le tronc », « dans l’eau ». */
const DE_LA_MAQUETTE = new Set(['tronc', 'eau']);

describe('T84 — les six exercices « placer »', () => {
  it('un exercice par région', () => {
    expect(chemins.map((f) => f.split('/')[0]).sort()).toEqual(
      ['cite-des-histoires', 'clairiere', 'foret-muette', 'galeries', 'marais-jumeau', 'volcan']);
  });

  it.each(chemins)('%s', (chemin) => {
    const exercice = lireJson<Exercice>(`${B}/exercices/${chemin}`);
    const contenu = exercice.jeu.contenu as ContenuPlace;
    validerExercice(exercice);
    validerContenu(contenu);

    const noeudId = String(exercice.jeu.noeud);
    const noeud = lireJson<{ id: string; exercice: string; region: string; ordre: number; prerequis: string[] }>(`${B}/noeuds/${noeudId}.json`);
    validerNoeud(noeud);
    expect(noeud.exercice).toBe(exercice.id);
    expect(existsSync(`contenu/noeuds/${noeud.prerequis[0] ?? ''}.json`)).toBe(true);

    const region = chemin.split('/')[0] ?? '';
    const nom = String(exercice.jeu.habillage).split('.')[1] ?? '';
    const habillage = lireJson<Habillage>(`${B}/habillages/${region}/${nom}.habillage.json`);
    validerHabillage(habillage);
    expect(habillage.id).toBe(exercice.jeu.habillage);
    const svg = readFileSync(`${B}/${habillage.scene.fichier}`, 'utf8');
    expect(validerSceneSvg(svg, habillage).problemes).toEqual([]);
    const image = /href="\/api\/contenu\/assets\/([^"]+)"/u.exec(svg)?.[1] ?? '';
    expect(existsSync(`contenu/${image}`), image).toBe(true);
    for (const zone of contenu.zones) {
      const trace = new RegExp(`<path id="${zone.id}"[^>]* d="M([^"]+) Z"`, 'u').exec(svg)?.[1] ?? '';
      expect(trace.split(' L').map((p) => p.split(',').map(Number)), zone.id).toEqual(zone.polygone);
      // Un seul doigt, un seul endroit : les centres sont écartés de plus d'une prise.
      for (const autre of contenu.zones) {
        if (autre === zone) continue;
        expect(Math.hypot(zone.centroide[0] - autre.centroide[0], zone.centroide[1] - autre.centroide[1]), `${zone.id} et ${autre.id}`)
          .toBeGreaterThanOrEqual(120);
      }
    }

    // Chaque consigne dit exactement l'endroit et le dessin attendus, et un autre endroit la piège.
    for (const consigne of contenu.consignes) {
      const depot = consigne.depots[0];
      const zone = contenu.zones.find((z) => z.id === depot?.zone);
      const element = contenu.reserve.find((e) => e.id === depot?.element);
      if (zone === undefined || element === undefined) throw new Error('dépôt inconnu');
      expect(consigne.texte).toBe(`Place ${element.libelle} ${lieuDeZone(zone)}.`);
    }
    expect(new Set(contenu.consignes.map((c) => contenu.zones.find((z) => z.id === c.depots[0]?.zone)?.relation)).size).toBeGreaterThanOrEqual(3);
    const ancres = contenu.zones.map((z) => z.ancre);
    expect(new Set(ancres).size, 'deux endroits au moins ne diffèrent que par le petit mot').toBeLessThan(ancres.length);

    for (const element of contenu.reserve) {
      expect(existsSync(`contenu/${String(element.asset)}`), String(element.asset)).toBe(true);
      for (const zone of contenu.zones) {
        const [x, y] = zone.pose ?? [NaN, NaN];
        const [largeur, hauteur] = element.taille;
        const ou = `${element.id} ${zone.id}`;
        expect(x - largeur / 2, ou).toBeGreaterThanOrEqual(-10);
        expect(x + largeur / 2, ou).toBeLessThanOrEqual(970);
        expect(y - hauteur * (1 - (zone.cache ?? 0)), ou).toBeGreaterThanOrEqual(0);
      }
    }
    const textes = [exercice.titre, ...contenu.consignes.map((c) => c.texte), ...contenu.zones.map((z) => z.libelle), ...contenu.reserve.map((e) => e.libelle)];
    for (const mot of textes.join(' ').toLocaleLowerCase('fr-FR').match(/\p{L}+/gu) ?? []) {
      if (mot.length > 1 && !DE_LA_MAQUETTE.has(mot)) expect(estAuLexique(mot) || estUnNomDuMonde(mot), mot).toBe(true);
    }
  });
});
