/**
 * Schéma JSON 2020-12 du bloc `jeu.contenu` pour le moteur `paires` — lot L2-E.
 *
 * Validation en deux temps (contrat v1 § 9.1) : l'enveloppe est validée par
 * `contenu/schemas/exercice.schema.json`, qui déclare `jeu.contenu` à `true` ; c'est CE
 * schéma-ci, publié par le moteur lui-même, qui valide le bloc.
 *
 * Deux cartes par valeur de `paire` : le schéma ne sait pas compter, `test:contenu` le fera.
 * Une paire orpheline rendrait l'exercice interminable — un état sans issue (test `singe`).
 */

import type { SchemaJson } from '../types.js';

/** Identifiant d'objet de contenu, même forme que partout ailleurs dans le dépôt. */
const ID = { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' } as const;
const ID_CONSIGNE = { type: 'string', pattern: '^c[0-9]+$' } as const;
const LIBELLE = { type: 'string', minLength: 1, maxLength: 80 } as const;
const TEXTE = { type: 'string', minLength: 3, maxLength: 200 } as const;
const MOTS_CLES = { type: 'array', minItems: 1, items: { type: 'string', minLength: 2 } } as const;

export const SCHEMA_CONTENU_PAIRES: SchemaJson = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'pierre:schemas/contenu-paires',
  type: 'object',
  additionalProperties: false,
  required: ['consignes', 'cartes', 'competence'],
  properties: {
    consignes: {
      type: 'array',
      minItems: 1,
      maxItems: 6,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'texte', 'forme', 'audio', 'aApparier', 'motsCles'],
        properties: {
          id: ID_CONSIGNE,
          texte: TEXTE,
          forme: { enum: ['imperative', 'affirmative'] },
          audio: { type: ['string', 'null'] },
          aApparier: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true, items: ID },
          motsCles: MOTS_CLES,
        },
      },
    },
    cartes: {
      type: 'array',
      minItems: 4,
      maxItems: 16,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'libelle', 'face', 'asset', 'paire'],
        properties: {
          id: ID,
          libelle: LIBELLE,
          face: { enum: ['mot', 'image'] },
          asset: { type: ['string', 'null'] },
          paire: ID,
        },
      },
    },
    competence: { type: 'string', minLength: 3 },
    // T85 : pourquoi deux cartes vont ensemble. Facultatif.
    lien: {
      type: 'object',
      additionalProperties: false,
      required: ['sorte'],
      properties: {
        sorte: { enum: ['rime', 'lettre', 'feminin', 'pluriel', 'contraire', 'groupe', 'place'] },
        phrases: {
          type: 'array',
          minItems: 1,
          maxItems: 8,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['paire', 'phrase'],
            // 40 caractères : la phrase s'écrit sur la ligne déjà réservée sous le plateau.
            properties: { paire: ID, phrase: { type: 'string', minLength: 3, maxLength: 40 } },
          },
        },
      },
    },
  },
};
