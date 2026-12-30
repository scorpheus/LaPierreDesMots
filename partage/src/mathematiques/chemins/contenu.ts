/**
 * Le contenu des chemins. Ici, les six premiers : celui de la maquette validée par le parent le 23 déc. 2026.
 * Montants en centimes, heures en minutes, longueurs en cm, poids en g. Programmes : CE1
 * (Docs/reference-programmes-ce1-ce2.md). Chaque exercice est rejoué par
 * tests/unitaires/mathematiques/chemins.test.ts, qui recalcule la réponse de son côté.
 */
import { CHEMINS_AJOUTES } from './contenu-suite.js';
import type { Chemin } from './types.js';

const SIX_PREMIERS: readonly Chemin[] = [
  {
    code: 'riviere', nom: 'La rivière', signe: '+ −', invitation: 'Ajoute et enlève',
    pierres: [
      { type: 'pierres', exercices: [
        { type: 'pierres', a: 6, signe: '+', b: 4, trou: 2 },
        { type: 'pierres', a: 8, signe: '+', b: 5, trou: 2 },
        { type: 'pierres', a: 7, signe: '+', b: 7, trou: 2 },
        { type: 'pierres', a: 9, signe: '+', b: 6, trou: 2 },
      ] },
      { type: 'pont', exercices: [
        { type: 'pont', a: 8, reste: 5, choix: [4, 6, 5] },
        { type: 'pont', a: 30, reste: 20, choix: [20, 10, 15] },
        { type: 'pont', a: 45, reste: 15, choix: [25, 15, 20] },
        { type: 'pont', a: 60, reste: 40, choix: [20, 30, 40] },
      ] },
      { type: 'pierre-vide', exercices: [
        { type: 'pierre-vide', a: 10, signe: '+', b: 4, trou: 2 },
        { type: 'pierre-vide', a: 9, signe: '+', b: 8, trou: 2 },
        { type: 'pierre-vide', a: 34, signe: '+', b: 20, trou: 2 },
        { type: 'pierre-vide', a: 65, signe: '-', b: 30, trou: 2 },
      ] },
      { type: 'porte', exercices: [
        { type: 'porte', a: 8, b: 5 },
        { type: 'porte', a: 9, b: 7 },
        { type: 'porte', a: 6, b: 8 },
        { type: 'porte', a: 9, b: 9 },
      ] },
      { type: 'pose', exercices: [
        { type: 'pose', a: 23, b: 14 },
        { type: 'pose', a: 38, b: 25 },
        { type: 'pose', a: 47, b: 36 },
        { type: 'pose', a: 56, b: 27 },
      ] },
      { type: 'pierres', exercices: [
        { type: 'pierres', a: 12, signe: '-', b: 4, trou: 2 },
        { type: 'pierres', a: 15, signe: '-', b: 7, trou: 2 },
        { type: 'pierres', a: 13, signe: '-', b: 5, trou: 2 },
        { type: 'pierres', a: 18, signe: '-', b: 9, trou: 2 },
      ] },
    ],
  },
  {
    code: 'marche', nom: 'Le marché', signe: '€', invitation: 'Paie et rends la monnaie',
    pierres: [
      { type: 'payer', exercices: [
        { type: 'payer', prix: 800, objet: 'pomme-panier', pieces: [2000, 1000, 500, 200, 100] },
        { type: 'payer', prix: 1200, objet: 'quille', pieces: [2000, 1000, 500, 200, 100] },
        { type: 'payer', prix: 2400, objet: 'salade', pieces: [2000, 1000, 500, 200, 100] },
        { type: 'payer', prix: 3700, objet: 'cartable', pieces: [2000, 1000, 500, 200, 100] },
      ] },
      { type: 'panier', exercices: [
        { type: 'panier', budget: 15, articles: [['citron', 6], ['pain', 9], ['raisin', 8], ['bille', 4]] },
        { type: 'panier', budget: 25, articles: [['tomate', 8], ['salade', 9], ['quille', 16], ['pain', 7]] },
        { type: 'panier', budget: 30, articles: [['cartable', 18], ['quille', 14], ['raisin', 12], ['citron', 9]] },
        { type: 'panier', budget: 50, articles: [['cartable', 35], ['quille', 25], ['salade', 20], ['bille', 15]] },
      ] },
      { type: 'rendre', exercices: [
        { type: 'rendre', donne: 1000, prix: 400, objet: 'citron', pieces: [500, 200, 100] },
        { type: 'rendre', donne: 2000, prix: 1300, objet: 'raisin', pieces: [500, 200, 100] },
        { type: 'rendre', donne: 2000, prix: 1200, objet: 'pain', pieces: [500, 200, 100] },
        { type: 'rendre', donne: 5000, prix: 3500, objet: 'cartable', pieces: [1000, 500, 200, 100] },
      ] },
      { type: 'payer', exercices: [
        { type: 'payer', prix: 120, objet: 'pain', pieces: [200, 100, 50, 20, 10] },
        { type: 'payer', prix: 50, objet: 'citron', pieces: [50, 20, 10] },
        { type: 'payer', prix: 270, objet: 'raisin', pieces: [200, 100, 50, 20, 10] },
        { type: 'payer', prix: 380, objet: 'pomme-panier', pieces: [200, 100, 50, 20, 10] },
      ] },
      { type: 'panier', exercices: [
        { type: 'panier', budget: 60, articles: [['cartable', 42], ['quille', 28], ['salade', 18], ['bille', 22]] },
        { type: 'panier', budget: 75, articles: [['cartable', 45], ['quille', 30], ['raisin', 25], ['pain', 35]] },
        { type: 'panier', budget: 100, articles: [['cartable', 65], ['quille', 45], ['tomate', 35], ['pain', 25]] },
        { type: 'panier', budget: 80, articles: [['cartable', 54], ['quille', 36], ['citron', 26], ['pain', 16]] },
      ] },
      { type: 'rendre', exercices: [
        { type: 'rendre', donne: 5000, prix: 2800, objet: 'quille', pieces: [1000, 500, 200, 100] },
        { type: 'rendre', donne: 2000, prix: 600, objet: 'tomate', pieces: [1000, 500, 200, 100] },
        { type: 'rendre', donne: 5000, prix: 3100, objet: 'cartable', pieces: [1000, 500, 200, 100] },
        { type: 'rendre', donne: 1000, prix: 300, objet: 'pain', pieces: [500, 200, 100] },
      ] },
    ],
  },
  {
    code: 'horloge', nom: 'L’horloge', signe: 'h', invitation: 'Lis l’heure',
    pierres: [
      { type: 'lire-heure', exercices: [
        { type: 'lire-heure', instant: 180, choix: [180, 720, 300] },
        { type: 'lire-heure', instant: 510, choix: [390, 480, 510] },
        { type: 'lire-heure', instant: 255, choix: [225, 255, 180] },
        { type: 'lire-heure', instant: 645, choix: [645, 555, 675] },
      ] },
      { type: 'regler', exercices: [
        { type: 'regler', instant: 420 },
        { type: 'regler', instant: 150 },
        { type: 'regler', instant: 495 },
        { type: 'regler', instant: 285 },
      ] },
      { type: 'voyage', exercices: [
        { type: 'voyage', instant: 480, duree: 30, choix: [15, 60, 30] },
        { type: 'voyage', instant: 600, duree: 15, choix: [45, 15, 30] },
        { type: 'voyage', instant: 150, duree: 60, choix: [60, 30, 15] },
        { type: 'voyage', instant: 495, duree: 30, choix: [45, 15, 30] },
      ] },
      { type: 'lire-heure', exercices: [
        { type: 'lire-heure', instant: 330, choix: [330, 390, 360] },
        { type: 'lire-heure', instant: 435, choix: [555, 420, 435] },
        { type: 'lire-heure', instant: 105, choix: [75, 105, 165] },
        { type: 'lire-heure', instant: 570, choix: [570, 630, 585] },
      ] },
      { type: 'regler', exercices: [
        { type: 'regler', instant: 690 },
        { type: 'regler', instant: 75 },
        { type: 'regler', instant: 345 },
        { type: 'regler', instant: 600 },
      ] },
      { type: 'voyage', exercices: [
        { type: 'voyage', instant: 525, duree: 45, choix: [30, 60, 45] },
        { type: 'voyage', instant: 330, duree: 45, choix: [30, 45, 60] },
        { type: 'voyage', instant: 645, duree: 30, choix: [30, 15, 45] },
        { type: 'voyage', instant: 195, duree: 60, choix: [45, 30, 60] },
      ] },
    ],
  },
  {
    code: 'jardin', nom: 'Le jardin', signe: '123', invitation: 'Range les grands nombres',
    pierres: [
      { type: 'graines', exercices: [
        { type: 'graines', centaines: 2, dizaines: 3, unites: 5 },
        { type: 'graines', centaines: 3, dizaines: 0, unites: 7 },
        { type: 'graines', centaines: 1, dizaines: 8, unites: 2 },
        { type: 'graines', centaines: 4, dizaines: 2, unites: 0 },
      ] },
      { type: 'pancartes', exercices: [
        { type: 'pancartes', debut: 230, pas: 10, vues: [0, 1, 4], cible: 250 },
        { type: 'pancartes', debut: 95, pas: 1, vues: [0, 2, 6], cible: 100 },
        { type: 'pancartes', debut: 300, pas: 100, vues: [0, 1], cible: 700 },
        { type: 'pancartes', debut: 460, pas: 10, vues: [0, 3, 6], cible: 500 },
      ] },
      { type: 'recoltes', exercices: [
        { type: 'recoltes', pas: 1, valeurs: [['tomate', 4], ['citron', 6], ['carotte', 3]] },
        { type: 'recoltes', pas: 1, valeurs: [['raisin', 5], ['salade', 2], ['tomate', 6]] },
        { type: 'recoltes', pas: 10, valeurs: [['carotte', 30], ['tomate', 50], ['citron', 20]] },
        { type: 'recoltes', pas: 10, valeurs: [['salade', 40], ['raisin', 60], ['carotte', 10]] },
      ] },
      { type: 'graines', exercices: [
        { type: 'graines', centaines: 1, dizaines: 13, unites: 5 },
        { type: 'graines', centaines: 2, dizaines: 11, unites: 4 },
        { type: 'graines', centaines: 3, dizaines: 10, unites: 6 },
        { type: 'graines', centaines: 1, dizaines: 12, unites: 0 },
      ] },
      { type: 'pancartes', exercices: [
        { type: 'pancartes', debut: 680, pas: 10, vues: [0, 2], cible: 710 },
        { type: 'pancartes', debut: 397, pas: 1, vues: [0, 6], cible: 401 },
        { type: 'pancartes', debut: 250, pas: 50, vues: [0, 2, 6], cible: 400 },
        { type: 'pancartes', debut: 975, pas: 5, vues: [0, 1], cible: 1000 },
      ] },
      { type: 'recoltes', exercices: [
        { type: 'recoltes', pas: 5, valeurs: [['tomate', 15], ['citron', 25], ['salade', 10]] },
        { type: 'recoltes', pas: 100, valeurs: [['carotte', 300], ['raisin', 500], ['tomate', 200]] },
        { type: 'recoltes', pas: 2, valeurs: [['citron', 8], ['salade', 12], ['raisin', 4]] },
        { type: 'recoltes', pas: 5, valeurs: [['carotte', 30], ['tomate', 5], ['citron', 20]] },
      ] },
    ],
  },
  {
    code: 'moulin', nom: 'Le moulin', signe: '×', invitation: 'Multiplie et partage',
    pierres: [
      { type: 'charrettes', exercices: [
        { type: 'charrettes', charrettes: 3, sacs: 4 },
        { type: 'charrettes', charrettes: 4, sacs: 5 },
        { type: 'charrettes', charrettes: 2, sacs: 8 },
        { type: 'charrettes', charrettes: 5, sacs: 3 },
      ] },
      { type: 'partage', exercices: [
        { type: 'partage', total: 18, charrettes: 3, choix: [5, 7, 6] },
        { type: 'partage', total: 20, charrettes: 4, choix: [5, 7, 6] },
        { type: 'partage', total: 24, charrettes: 3, choix: [6, 8, 7] },
        { type: 'partage', total: 16, charrettes: 4, choix: [4, 5, 6] },
      ] },
      { type: 'parts', exercices: [
        { type: 'parts', choix: [[3, 4], [1, 4], [3, 5]] },
        { type: 'parts', choix: [[1, 2], [1, 3], [2, 3]] },
        { type: 'parts', choix: [[2, 5], [2, 3], [3, 5]] },
        { type: 'parts', choix: [[5, 8], [5, 6], [3, 8]] },
      ] },
      { type: 'charrettes', exercices: [
        { type: 'charrettes', charrettes: 6, sacs: 5 },
        { type: 'charrettes', charrettes: 4, sacs: 7 },
        { type: 'charrettes', charrettes: 5, sacs: 8 },
        { type: 'charrettes', charrettes: 3, sacs: 9 },
      ] },
      { type: 'partage', exercices: [
        { type: 'partage', total: 28, charrettes: 4, choix: [5, 7, 6] },
        { type: 'partage', total: 27, charrettes: 3, choix: [9, 10, 8] },
        { type: 'partage', total: 32, charrettes: 4, choix: [10, 9, 8] },
        { type: 'partage', total: 21, charrettes: 3, choix: [9, 7, 8] },
      ] },
      { type: 'parts', exercices: [
        { type: 'parts', choix: [[3, 4], [2, 4], [3, 8]], somme: [1, 2] },
        { type: 'parts', choix: [[3, 5], [1, 5], [3, 10]], somme: [2, 1] },
        { type: 'parts', choix: [[2, 3], [1, 3], [2, 6]], somme: [1, 1] },
        { type: 'parts', choix: [[5, 6], [3, 6], [5, 8]], somme: [3, 2] },
      ] },
    ],
  },
  {
    code: 'chantier', nom: 'Le chantier', signe: 'cm', invitation: 'Mesure et pèse',
    pierres: [
      { type: 'scie', exercices: [
        { type: 'scie', debut: 0, longueur: 4 },
        { type: 'scie', debut: 0, longueur: 7 },
        { type: 'scie', debut: 0, longueur: 5 },
        { type: 'scie', debut: 2, longueur: 4 },
      ] },
      { type: 'clous', exercices: [
        { type: 'clous', poses: [[1, 1], [1, 3], [5, 3]], cible: [5, 1] },
        { type: 'clous', poses: [[2, 0], [5, 0], [5, 3]], cible: [2, 3] },
        { type: 'clous', poses: [[6, 1], [0, 1], [0, 2]], cible: [6, 2] },
        { type: 'clous', poses: [[3, 0], [1, 2], [3, 4]], cible: [5, 2] },
      ] },
      { type: 'balance', exercices: [
        { type: 'balance', cible: 700, poids: [500, 200, 100] },
        { type: 'balance', cible: 400, poids: [500, 200, 100] },
        { type: 'balance', cible: 1000, poids: [500, 200, 100] },
        { type: 'balance', cible: 850, poids: [500, 200, 100, 50] },
      ] },
      { type: 'scie', exercices: [
        { type: 'scie', debut: 3, longueur: 5 },
        { type: 'scie', debut: 1, longueur: 7 },
        { type: 'scie', debut: 2, longueur: 6 },
        { type: 'scie', debut: 4, longueur: 3 },
      ] },
      { type: 'clous', exercices: [
        { type: 'clous', poses: [[2, 0], [0, 2], [2, 4]], cible: [4, 2] },
        { type: 'clous', poses: [[1, 0], [0, 2], [4, 4]], cible: [5, 2] },
        { type: 'clous', poses: [[3, 0], [0, 3], [1, 4]], cible: [4, 1] },
        { type: 'clous', poses: [[2, 0], [1, 2], [5, 4]], cible: [6, 2] },
      ] },
      { type: 'balance', exercices: [
        { type: 'balance', cible: 2000, poids: [1000, 500, 200, 100] },
        { type: 'balance', cible: 1000, poids: [500, 200, 100] },
        { type: 'balance', cible: 1500, poids: [1000, 500, 200, 100] },
        { type: 'balance', cible: 950, poids: [500, 200, 100, 50] },
      ] },
    ],
  },
];

export const CHEMINS: readonly Chemin[] = [...SIX_PREMIERS, ...CHEMINS_AJOUTES];
