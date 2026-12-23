/**
 * Le butin du campement — ce que l'enfant rapporte de chaque région. Lot S5.
 *
 * ── LE DÉFAUT QUE CE FICHIER GARDE, ET IL ÉTAIT VISIBLE À L'ÉCRAN ────────────────────────────
 *
 * `contenu/monde/campement.json` déclare six objets rapportés, le serveur les sert depuis
 * toujours (`serveur/src/depots/monde.ts:503`) et `EcranCampement` n'en rendait **aucun**.
 * L'enfant terminait la Clairière, en rapportait le fanion, revenait au campement — et rien
 * n'avait changé. Le coffre, lui, en montrait six cases : six besaces grises identiques.
 *
 * Depuis T70 (23 déc. 2026), l'album du campement n'existe plus : l'objet gagné est posé sur le dessin
 * (`EcranCampement.test.tsx`), les six cases, vides comprises, sont au coffre (`EcranCoffre.test.tsx`).
 * Ce fichier garde la table des dessins, commune aux deux.
 *
 * Les données viennent du DISQUE. Un test qui fabriquerait ses six objets passerait le jour où
 * le fichier de contenu en déclarerait sept — c'est-à-dire le jour où il faudrait qu'il parle.
 */
import { cleanup, render } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { objetsDuDocument } from '@partage/monde/campement.js';
import { BESACE, DESSIN_BUTIN, DessinButin, dessinDuButin, estDessine } from '@client/monde/Butin';

import { RACINE_DEPOT, lireJson } from '../configuration/preparation.js';

const DECLARES = objetsDuDocument(lireJson('contenu/monde/campement.json'));

/**
 * Le plancher de population — une par région ouvrable, six au 2026-08-03.
 *
 * C'est un PLANCHER et non une égalité, pour la raison écrite en tête de fichier : le jour où
 * le contenu déclarera un septième objet, ce cas doit continuer d'exiger qu'il soit dessiné,
 * pas se plaindre qu'il existe. Ce qu'il interdit, c'est la disparition silencieuse.
 */
const OBJETS_RAPPORTES_MIN = 6;

afterEach(cleanup);

describe('chaque butin a son propre dessin', () => {
  it('dessine les SIX objets du fichier réel, sans qu’aucun ne retombe sur la besace', () => {
    const sansDessin = DECLARES.filter((objet) => !estDessine(String(objet.code)));
    const nbDessines = DECLARES.length - sansDessin.length;
    console.log(
      `[S5] ${String(DECLARES.length)} objet(s) déclaré(s) · ${String(nbDessines)} dessiné(s) · ` +
        `repli : ${sansDessin.map((objet) => String(objet.code)).join(', ') || 'aucun'}`
    );
    // LE PLANCHER DE POPULATION, ET IL N'EST PAS DÉCORATIF : sans lui, un `campement.json`
    // vidé de ses objets rendrait `sansDessin` vide, donc le cas VERT — à zéro objet dessiné.
    // Un test qui reste vert quand son sujet disparaît ne garde rien.
    expect(DECLARES.length, 'le campement ne déclare plus ses six objets rapportés').toBeGreaterThanOrEqual(
      OBJETS_RAPPORTES_MIN
    );
    // La FRACTION, pas seulement le numérateur : tous les déclarés sont dessinés.
    expect(nbDessines, 'des objets déclarés retombent sur la besace').toBe(DECLARES.length);
    expect(sansDessin.map((objet) => String(objet.code))).toEqual([]);
  });

  it('donne des SILHOUETTES distinctes : deux formes identiques ne se collectionnent pas (D44)', () => {
    const empreintes = DECLARES.map((objet) => dessinDuButin(String(objet.code)).asset);
    expect(new Set(empreintes).size).toBe(DECLARES.length);
  });

  it('garde un repli qui dessine, pour un objet que personne n’a prévu', () => {
    // Une récompense muette serait pire qu'une récompense laide : un objet ajouté au fichier
    // de contenu doit s'afficher, même sans ligne de code écrite pour lui.
    expect(dessinDuButin('un-objet-que-nul-na-declare')).toBe(BESACE);
    expect(BESACE.asset.length).toBeGreaterThan(0);
  });

  it('rend chaque objet avec une vraie image raster, jamais un SVG en ligne', () => {
    render(<>{DECLARES.map((objet) => <DessinButin key={String(objet.code)} code={String(objet.code)} />)}</>);
    const images = document.querySelectorAll<HTMLImageElement>('img.dessin-butin');
    expect(images).toHaveLength(DECLARES.length);
    expect(document.querySelectorAll('.dessin-butin svg, .dessin-butin path')).toHaveLength(0);
    for (const image of images) {
      expect(image.src).toMatch(/\.png$/u);
    }
  });

  it('livre tous les PNG déclarés avec transparence et au format 256 × 256', () => {
    for (const [code, dessin] of Object.entries(DESSIN_BUTIN)) {
      const chemin = join(RACINE_DEPOT, 'contenu', dessin.asset);
      expect(existsSync(chemin), code).toBe(true);
      const png = readFileSync(chemin);
      expect(png.readUInt32BE(16), `${code} largeur`).toBe(256);
      expect(png.readUInt32BE(20), `${code} hauteur`).toBe(256);
      expect(png[25], `${code} type de couleur PNG`).toBe(6);
    }
  });
});
