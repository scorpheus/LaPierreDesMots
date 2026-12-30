/**
 * LA PHRASE PREND VIE — T88 (Docs/contrat-refonte-francais-2026-12-24.md), 24 décembre 2026.
 *
 * Une phrase, ses morceaux, et ce que chaque morceau change dans l'image. Ce sont des DONNÉES : une phrase
 * de plus est une entrée de plus, sans code. Garde : `tests/unitaires/phrase-mises-en-scene.test.ts`.
 *
 * Le vocabulaire :
 *   - un ACTEUR est un dessin posé par son pied sur l'illustration (pour cent, comme `Place`) ;
 *   - un EFFET fait quelque chose à un acteur (`['chat', 'entre']`), le déplace (`{ qui, vers }`) ou change
 *     le temps qu'il fait (`{ fond }`) ;
 *   - un petit mot (« Le », « un ») ANNONCE l'acteur : une lumière l'attend au sol, une par acteur, donc
 *     « Les » en allume plusieurs.
 *
 * Rien de faux : ce que l'image montre, la phrase le dit. Une question se joue dans une bulle de pensée, sous
 * un « ? » : on voit ce qui est demandé, jamais une réponse.
 */
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';

/** Ce que le ciel devient. Sans effet de fond, il fait jour. `couleurs` : le décor entier se réveille. */
export type FondDeScene = 'soir' | 'nuit' | 'pluie' | 'neige' | 'couleurs';
/** Des mouvements. `hop` et `remue` ne durent qu'un instant ; les autres continuent. */
export type Geste = 'hop' | 'remue' | 'danse' | 'ecoute' | 'tremble' | 'balance' | 'flotte' | 'brille';
/** La couleur d'un acteur tant qu'elle n'est pas dite : `ombre` (sa forme), `gris`, puis `couleur`. */
export type Aspect = 'ombre' | 'gris' | 'noir' | 'couleur';
export type Entree = 'nait' | 'ciel' | 'cote';

/** Les dessins simples du moteur, ce qui s'étire, brille ou ondule (`DessinsTraces.tsx`). */
export type NomDeTrace =
  | 'interrogation' | 'route' | 'eau' | 'confettis' | 'ondes' | 'petites-etoiles' | 'lumiere';

interface DessinImage {
  /** Chemin sous `contenu/`. */
  readonly image: string;
  /** Une partie seulement de l'image, en `clip-path`. */
  readonly decoupe?: string;
  /** Ce qui bouche le trou d'une découpe : fond CSS, puis sa boîte (x, y, largeur, hauteur) en pour cent. */
  readonly dessous?: { readonly fond: string; readonly boite: readonly [number, number, number, number] };
  /** Le papier blanc de l'image laisse voir ce qui est dessous (le ciel de la cour). */
  readonly fondu?: true;
}
export type Dessin = DessinImage | { readonly trace: NomDeTrace };

const CHAT = '35.5% 31%, 42% 35.8%, 50.5% 36.2%, 57.5% 32%, 59% 35%, 57.6% 42.5%, 58.8% 48%, 57% 54%, 65% 57%, 71% 64%, 73.6% 73%, 73.8% 82%, 76.8% 88%, 75% 93%, 66% 96.4%, 57% 96.2%, 50% 98.8%, 46% 97.5%, 46% 93.5%, 38% 92.5%, 37.2% 89%, 40.2% 86%, 38.5% 74%, 34.4% 66%, 34.2% 59%, 35.8% 55%, 32.4% 48%, 34.6% 40.5%, 33.6% 36%';
const VOITURE = '1.8% 82%, 3.8% 80.5%, 4% 76%, 8.5% 63.5%, 13% 59.5%, 20% 58%, 33% 58.5%, 38% 61.5%, 41.3% 68%, 43.5% 68%, 43% 71.5%, 49% 74%, 52% 76.4%, 53.5% 74.8%, 56.3% 76%, 56% 80%, 57.8% 86%, 57.4% 88.8%, 55% 90.5%, 53% 94.6%, 49% 94.4%, 46.5% 91.8%, 41.5% 92.5%, 39% 97.6%, 34.5% 97.8%, 31.6% 93.8%, 28.4% 93.6%, 28.6% 91%, 24% 91.6%, 20% 89.6%, 13% 89.4%, 11% 93.4%, 6.5% 93.4%, 4.8% 87%';
/** Le trou que laisse le ballon, entre les doigts de l'enfant. */
const BALLON = '27% 50.3%, 28.5% 46.8%, 34% 43.6%, 42% 42.1%, 50% 41.8%, 58% 42.1%, 66% 43.6%, 71.5% 46.8%, 73% 49.6%, 66.6% 50%, 66.4% 52%, 64.4% 53%, 64.6% 56%, 66.4% 57.6%, 67.4% 58.6%, 63% 61%, 56% 62.2%, 50% 62.5%, 44% 62.2%, 37% 61%, 32.8% 58.7%, 34.6% 57.6%, 36% 55.4%, 35.6% 53%, 33.8% 50.6%';
const D = 'assets/decoupes';

export const DESSINS = {
  chat: { image: `${D}/chat-gris-table.webp`, decoupe: `polygon(${CHAT})` },
  table: { image: `${D}/chat-gris-table.webp`, decoupe: `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${CHAT}, 35.5% 31%, 0% 0%)` },
  voiture: { image: `${D}/voiture-jaune-gare.webp`, decoupe: `polygon(${VOITURE})` },
  'voiture-et-gare': { image: `${D}/voiture-jaune-gare.webp` },
  enfant: {
    image: `${D}/enfant-ballon-rouge.webp`,
    decoupe: `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${BALLON}, 27% 50.3%, 0% 0%)`,
    dessous: { fond: 'repeating-linear-gradient(#fbf4e4 0 11%, #f2d383 11% 20%)', boite: [25, 41, 50, 22] },
  },
  'enfant-et-ballon': { image: `${D}/enfant-ballon-rouge.webp` },
  'ballon-tenu': { image: `${D}/enfant-ballon-rouge.webp`, decoupe: `polygon(${BALLON})` },
  abeille: { image: `${D}/abeille-fleur-rouge.webp`, decoupe: 'polygon(0% 0%, 100% 0%, 100% 38%, 45% 38%, 44% 42%, 0% 42%)' },
  'fleur-rouge': { image: `${D}/abeille-fleur-rouge.webp`, decoupe: 'polygon(0% 42%, 44% 42%, 45% 38%, 100% 38%, 100% 100%, 0% 100%)' },
  cle: { image: `${D}/cle-rouge.webp` },
  livre: { image: 'assets/coffre/objets/livre-cite.png' },
  filou: { image: 'assets/compagnons/filou.png' },
  'filou-lunettes': { image: `${D}/filou-lunettes.webp` },
  cour: {
    image: 'assets/cartes/cite/cour.png', decoupe: 'inset(9% 4% 27% 4%)', fondu: true,
    dessous: { fond: 'linear-gradient(#8cc6ee, #d5ebf8 50%, #ffffff 72%)', boite: [4, 9, 92, 64] },
  },
  marguerites: { image: 'assets/jardin/marguerite-3.webp' },
  tournesol: { image: 'assets/jardin/tournesol-3.webp' },
  tulipe: {
    image: 'assets/jardin/tulipe-3.webp',
    decoupe: 'polygon(58.5% 30%, 62% 20%, 69% 16.4%, 80% 15.6%, 91% 19%, 97% 24%, 94% 34%, 85% 41%, 74% 43.4%, 68.5% 43.5%, 64% 57%, 75% 50%, 92% 41.6%, 92.5% 45%, 80% 58%, 63% 67%, 80% 64.6%, 90% 69%, 99% 78.6%, 85% 77.5%, 75% 71.5%, 60% 84%, 57% 91%, 50% 91%, 50% 80%, 55% 72%, 57% 62%, 63% 46%, 60% 40%)',
  },
  gateau: { image: `${D}/gateau-fete.webp` },
  gobi: { image: 'assets/gobi/stades/stade-1.webp' },
  plume: { image: 'assets/compagnons/plume.png' },
  cadeau: { image: `${D}/cadeau.webp` },
  luciole: { image: `${D}/luciole-jaune.webp` },
  etoiles: { image: `${D}/etoiles.webp` },
  hibou: { image: `${D}/hibou-gris.webp` },
  renard: { image: `${D}/renard.webp` },
  orage: { image: `${D}/orage.webp` },
  noix: {
    image: `${D}/noix-champignons.webp`,
    decoupe: 'polygon(evenodd, 24% 44%, 23% 33%, 28% 25%, 34% 23%, 38% 29%, 43% 31%, 45% 36%, 42% 41%, 39% 45%, 40% 50%, 32% 50.5%, 25% 47%, 24% 44%, 50% 65%, 53% 60%, 57% 57%, 62% 55%, 68% 59%, 73% 66%, 72% 78%, 67% 84%, 59% 83%, 52% 76%, 50% 65%, 24% 44%)',
  },
  champignons: {
    image: `${D}/noix-champignons.webp`,
    decoupe: 'polygon(evenodd, 12% 31%, 12% 25%, 17% 18%, 22% 19%, 25.6% 24%, 24% 30%, 23% 38%, 18.5% 33%, 17% 30%, 12% 31%, 63% 26%, 66% 21%, 71% 20%, 75% 26%, 75% 31%, 70.5% 33%, 69.5% 37%, 65% 38%, 66% 31%, 63% 26%, 12% 31%, 35.5% 69%, 37% 64%, 45% 64%, 45.4% 69%, 49% 69.5%, 52.6% 74%, 52% 78%, 50.5% 79%, 51% 85%, 46.6% 85%, 46.4% 79.5%, 43% 76%, 40% 72%, 35.5% 69%, 12% 31%)',
  },
  'noix-champignons-feuilles': { image: `${D}/noix-champignons.webp` },
  ours: { image: `${D}/ours.webp` },
  'ours-dans-la-neige': { image: `${D}/ours-hiver.webp` },
  oiseau: { image: `${D}/oiseau.webp` },
  nid: { image: `${D}/nid-feuilles.webp` },
  sapin: { image: `${D}/sapin.webp` },
  arbres: { image: `${D}/arbres-automne.webp` },
  'maman-et-enfant': {
    image: 'assets/cartes/volcan/famille.png',
    decoupe: 'polygon(50% 28%, 51% 23%, 56% 20%, 60% 20%, 62% 18%, 66% 20%, 66% 24%, 64% 31%, 63% 35%, 67% 38%, 69.6% 50%, 68.6% 57%, 71% 68%, 73% 78%, 66% 81.4%, 65.6% 86%, 66.4% 91%, 60% 92.6%, 58% 90.6%, 55.6% 92.8%, 50.6% 93%, 45.4% 92.6%, 44.6% 90%, 46.6% 88%, 46.6% 82%, 44.8% 81%, 44.8% 58%, 45.4% 50%, 46% 46%, 50% 43.6%, 51% 38%, 55.4% 35%, 52.4% 32%)',
  },
  nenuphar: { image: 'assets/coffre/objets/nenuphar-marais.png' },
  grenouille: { image: `${D}/grenouille.webp` },
  canard: { image: `${D}/canard.webp` },
  poisson: { image: `${D}/poisson-orange.webp` },
  'oncle-tete': { image: `${D}/oncle-manteau.webp`, decoupe: 'polygon(24% 0%, 62% 0%, 62% 14%, 56% 19%, 50% 22%, 38% 22%, 31% 18%, 24% 14%)' },
  'oncle-manteau': {
    image: `${D}/oncle-manteau.webp`,
    decoupe: 'polygon(24% 0%, 62% 0%, 62% 14%, 57% 18%, 62% 22%, 72% 28%, 75% 32%, 80% 30%, 88% 34%, 95% 32%, 93% 40%, 82% 46%, 71% 43%, 71% 60%, 75% 79%, 60% 81%, 12% 78%, 15% 64%, 19% 61%, 15% 57.5%, 3% 57.5%, 2% 48%, 9% 29%, 20% 23%, 31% 18%, 24% 14%)',
  },
  oncle: { image: `${D}/oncle-manteau.webp` },
  interrogation: { trace: 'interrogation' },
  rat: { image: `${D}/rat.webp` },
  feu: { image: `${D}/feu.webp` },
  'feu-rouge': { image: `${D}/feu-rouge.webp` },
  route: { trace: 'route' },
  pont: { image: `${D}/pont.webp` },
  eau: { trace: 'eau' },
  porte: { image: `${D}/porte.webp` },
  chateau: { image: `${D}/chateau.webp` },
  confettis: { trace: 'confettis' },
  ondes: { trace: 'ondes' },
  lune: { image: `${D}/lune.webp` },
  'petites-etoiles': { trace: 'petites-etoiles' },
  gants: { image: `${D}/gants.webp` },
  boite: { image: `${D}/boite.webp` },
  lumiere: { trace: 'lumiere' },
} as const satisfies Readonly<Record<string, Dessin>>;

export type NomDeDessin = keyof typeof DESSINS;

export interface Acteur {
  readonly dessin: NomDeDessin;
  /** Le milieu du pied. */
  readonly point: PointDuLieu;
  readonly largeur: number;
  readonly miroir?: boolean;
  readonly entree?: Entree;
  /** Où l'attendre, quand la boîte de l'image est plus grande que ce qu'on en montre. */
  readonly attente?: { readonly point: PointDuLieu; readonly largeur: number };
}

export type Fait = 'annonce' | 'entre' | 'sort' | Geste | Aspect;
export type Effet =
  | readonly [qui: string, ...faits: Fait[]]
  | { readonly qui: string; readonly vers?: PointDuLieu; readonly largeur?: number }
  | { readonly fond: FondDeScene };
export type Morceau = readonly [mots: string, ...effets: Effet[]];

export interface MiseEnScene {
  /** Du plus loin au plus près. */
  readonly acteurs: Readonly<Record<string, Acteur>>;
  /** Les morceaux de la phrase, dans l'ordre. */
  readonly morceaux: readonly Morceau[];
}

/** Le « ? » d'une question, en haut de la bulle. */
const QUESTION: Acteur = { dessin: 'interrogation', point: [84, 36], largeur: 11 };

export const MISES_EN_SCENE: Readonly<Record<string, MiseEnScene>> = {
  // ── La Clairière : la guirlande ───────────────────────────────────────────────────────────
  'Le chat est noir.': {
    acteurs: { chat: { dessin: 'chat', point: [48, 93], largeur: 52, attente: { point: [50, 92], largeur: 24 } } },
    morceaux: [['Le', ['chat', 'annonce']], ['chat', ['chat', 'entre', 'gris']], ['est', ['chat', 'hop']], ['noir.', ['chat', 'noir']]],
  },
  'Les fleurs sont roses.': {
    acteurs: {
      a: { dessin: 'tulipe', point: [30, 90], largeur: 27, attente: { point: [36, 88], largeur: 13 } },
      b: { dessin: 'tulipe', point: [48, 94], largeur: 30, attente: { point: [54, 91], largeur: 14 } },
      c: { dessin: 'tulipe', point: [68, 90], largeur: 26, attente: { point: [73, 88], largeur: 13 } },
    },
    morceaux: [
      ['Les', ['a', 'annonce'], ['b', 'annonce'], ['c', 'annonce']],
      ['fleurs', ['a', 'entre', 'gris'], ['b', 'entre', 'gris'], ['c', 'entre', 'gris']],
      ['sont', ['a', 'balance'], ['b', 'balance'], ['c', 'balance']],
      ['roses.', ['a', 'couleur'], ['b', 'couleur'], ['c', 'couleur']],
    ],
  },
  'Dans le jardin, une abeille danse sur la fleur rouge.': {
    acteurs: {
      marguerites: { dessin: 'marguerites', point: [32, 88], largeur: 20 },
      tournesol: { dessin: 'tournesol', point: [78, 86], largeur: 17 },
      fleur: { dessin: 'fleur-rouge', point: [55, 95], largeur: 23 },
      abeille: { dessin: 'abeille', point: [42, 104], largeur: 23, entree: 'cote', attente: { point: [42, 62], largeur: 18 } },
    },
    morceaux: [
      ['Dans le jardin,', ['marguerites', 'entre'], ['tournesol', 'entre']],
      ['une abeille', ['abeille', 'entre']],
      ['danse', ['abeille', 'danse']],
      ['sur la fleur rouge.', ['fleur', 'entre'], { qui: 'abeille', vers: [55, 96] }],
    ],
  },
  'Est-ce que le chat gris est sous la table de Gobi ?': {
    acteurs: {
      question: QUESTION,
      table: { dessin: 'table', point: [42, 86], largeur: 38 },
      chat: { dessin: 'chat', point: [42, 86], largeur: 38, attente: { point: [43, 85], largeur: 18 } },
      gobi: { dessin: 'gobi', point: [72, 88], largeur: 22 },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['le chat gris', ['chat', 'entre']],
      ['est', ['chat', 'hop']],
      ['sous la table', ['table', 'entre']],
      ['de Gobi ?', ['gobi', 'entre'], ['question', 'hop']],
    ],
  },
  'Il y a un gros gâteau pour la fête de Filou !': {
    acteurs: {
      confettis: { dessin: 'confettis', point: [50, 70], largeur: 84, entree: 'ciel' },
      filou: { dessin: 'filou', point: [31, 92], largeur: 23, entree: 'cote' },
      gateau: { dessin: 'gateau', point: [61, 93], largeur: 36 },
    },
    morceaux: [
      ['Il y a', ['gateau', 'annonce']],
      ['un gros gâteau', ['gateau', 'entre']],
      ['pour la fête', ['confettis', 'entre'], ['gateau', 'hop']],
      ['de Filou !', ['filou', 'entre', 'danse']],
    ],
  },
  'Le soir, une luciole jaune danse sur la branche de l’arbre.': {
    acteurs: {
      lumiere: { dessin: 'lumiere', point: [12, 66], largeur: 44 },
      luciole: { dessin: 'luciole', point: [52, 84], largeur: 24, entree: 'cote' },
    },
    morceaux: [
      ['Le soir,', { fond: 'soir' }],
      ['une luciole jaune', ['luciole', 'entre']],
      ['danse', ['luciole', 'danse']],
      ['sur la branche', { qui: 'luciole', vers: [22, 38], largeur: 17 }],
      ['de l’arbre.', ['lumiere', 'entre'], ['luciole', 'brille']],
    ],
  },
  'Est-ce que Plume a un cadeau pour la fête de Gobi ?': {
    acteurs: {
      question: QUESTION,
      confettis: { dessin: 'confettis', point: [48, 64], largeur: 62, entree: 'ciel' },
      plume: { dessin: 'plume', point: [27, 84], largeur: 19, entree: 'cote' },
      cadeau: { dessin: 'cadeau', point: [48, 86], largeur: 18 },
      gobi: { dessin: 'gobi', point: [70, 88], largeur: 25 },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['Plume a', ['plume', 'entre']],
      ['un cadeau', ['cadeau', 'entre']],
      ['pour la fête', ['confettis', 'entre']],
      ['de Gobi ?', ['gobi', 'entre'], ['question', 'hop']],
    ],
  },
  'Ce soir, le ciel est plein de belles étoiles !': {
    acteurs: {
      petites: { dessin: 'petites-etoiles', point: [50, 58], largeur: 96 },
      lune: { dessin: 'lune', point: [50, 32], largeur: 13, entree: 'ciel' },
      a: { dessin: 'etoiles', point: [33, 60], largeur: 20, entree: 'ciel' },
      b: { dessin: 'etoiles', point: [68, 62], largeur: 21, miroir: true, entree: 'ciel' },
      c: { dessin: 'etoiles', point: [50, 78], largeur: 17, entree: 'ciel' },
    },
    morceaux: [
      ['Ce soir,', { fond: 'soir' }],
      ['le ciel', { fond: 'nuit' }, ['lune', 'entre']],
      ['est plein', ['petites', 'entre']],
      ['de belles étoiles !', ['a', 'entre', 'brille'], ['b', 'entre', 'brille'], ['c', 'entre', 'brille']],
    ],
  },
  // ── La Forêt Muette : le message ──────────────────────────────────────────────────────────
  'Un ours est grand.': {
    acteurs: { ours: { dessin: 'ours', point: [60, 92], largeur: 22 } },
    morceaux: [['Un', ['ours', 'annonce']], ['ours', ['ours', 'entre']], ['est', ['ours', 'hop']], ['grand.', { qui: 'ours', vers: [60, 96], largeur: 54 }]],
  },
  'Les oiseaux sont noirs.': {
    acteurs: {
      a: { dessin: 'oiseau', point: [40, 90], largeur: 18, entree: 'ciel' },
      b: { dessin: 'oiseau', point: [61, 94], largeur: 20, entree: 'ciel' },
      c: { dessin: 'oiseau', point: [82, 88], largeur: 17, miroir: true, entree: 'ciel' },
    },
    morceaux: [
      ['Les', ['a', 'annonce'], ['b', 'annonce'], ['c', 'annonce']],
      ['oiseaux', ['a', 'entre', 'gris'], ['b', 'entre', 'gris'], ['c', 'entre', 'gris']],
      ['sont', ['a', 'hop'], ['b', 'hop'], ['c', 'hop']],
      ['noirs.', ['a', 'noir'], ['b', 'noir'], ['c', 'noir']],
    ],
  },
  'Mon chat est petit.': {
    acteurs: { chat: { dessin: 'chat', point: [58, 95], largeur: 72, attente: { point: [60, 93], largeur: 32 } } },
    morceaux: [['Mon', ['chat', 'annonce']], ['chat', ['chat', 'entre']], ['est', ['chat', 'hop']], ['petit.', { qui: 'chat', vers: [58, 92], largeur: 26 }]],
  },
  'Ton rat a un nid.': {
    acteurs: {
      nid: { dessin: 'nid', point: [70, 95], largeur: 36 },
      rat: { dessin: 'rat', point: [40, 93], largeur: 24, entree: 'cote' },
    },
    morceaux: [
      ['Ton', ['rat', 'annonce']],
      ['rat', ['rat', 'entre']],
      ['a', ['rat', 'hop']],
      ['un', ['nid', 'annonce']],
      ['nid.', ['nid', 'entre'], { qui: 'rat', vers: [69, 88], largeur: 25 }],
    ],
  },
  'La nuit, le hibou gris écoute les bruits de la forêt.': {
    acteurs: {
      a: { dessin: 'sapin', point: [90, 84], largeur: 26 },
      b: { dessin: 'sapin', point: [36, 82], largeur: 22 },
      hibou: { dessin: 'hibou', point: [60, 92], largeur: 19 },
      un: { dessin: 'ondes', point: [77, 54], largeur: 10 },
      deux: { dessin: 'ondes', point: [44, 52], largeur: 10, miroir: true },
    },
    morceaux: [
      ['La nuit,', { fond: 'nuit' }],
      ['le hibou gris', ['hibou', 'entre']],
      ['écoute', ['hibou', 'ecoute']],
      ['les bruits', ['un', 'entre', 'brille'], ['deux', 'entre', 'brille']],
      ['de la forêt.', ['a', 'entre', 'balance'], ['b', 'entre', 'balance']],
    ],
  },
  'Est-ce que les petits renards ont peur de l’orage ?': {
    acteurs: {
      question: QUESTION,
      orage: { dessin: 'orage', point: [50, 50], largeur: 34, entree: 'ciel' },
      a: { dessin: 'renard', point: [38, 88], largeur: 14 },
      b: { dessin: 'renard', point: [61, 88], largeur: 14, miroir: true },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['les petits renards', ['a', 'entre'], ['b', 'entre']],
      ['ont peur', ['a', 'tremble'], ['b', 'tremble']],
      ['de l’orage ?', ['orage', 'entre'], ['question', 'hop']],
    ],
  },
  'Il y a des noix et des champignons sous les feuilles !': {
    acteurs: {
      tout: { dessin: 'noix-champignons-feuilles', point: [62, 94], largeur: 50 },
      noix: { dessin: 'noix', point: [62, 94], largeur: 50 },
      champignons: { dessin: 'champignons', point: [62, 94], largeur: 50 },
    },
    morceaux: [
      ['Il y a', ['noix', 'annonce']],
      ['des noix', ['noix', 'entre']],
      ['et des champignons', ['champignons', 'entre']],
      ['sous les feuilles !', ['tout', 'entre']],
    ],
  },
  'Sous le sapin, deux renards ont un nid de feuilles.': {
    acteurs: {
      sapin: { dessin: 'sapin', point: [62, 84], largeur: 36 },
      a: { dessin: 'renard', point: [41, 93], largeur: 14, entree: 'cote' },
      b: { dessin: 'renard', point: [84, 93], largeur: 14, miroir: true, entree: 'cote' },
      nid: { dessin: 'nid', point: [62, 97], largeur: 24 },
    },
    morceaux: [
      ['Sous le sapin,', ['sapin', 'entre']],
      ['deux renards', ['a', 'entre'], ['b', 'entre']],
      ['ont un nid', ['nid', 'entre', 'gris'], ['a', 'hop'], ['b', 'hop']],
      ['de feuilles.', ['nid', 'couleur']],
    ],
  },
  'Est-ce que les ours ont froid dans la forêt en hiver ?': {
    acteurs: {
      question: QUESTION,
      s1: { dessin: 'sapin', point: [24, 78], largeur: 18 },
      s2: { dessin: 'sapin', point: [73, 76], largeur: 18 },
      a: { dessin: 'ours', point: [36, 87], largeur: 26 },
      b: { dessin: 'ours', point: [62, 87], largeur: 20, miroir: true },
      serres: { dessin: 'ours-dans-la-neige', point: [48, 89], largeur: 34 },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['les ours', ['a', 'entre'], ['b', 'entre']],
      ['ont froid', ['a', 'tremble'], ['b', 'tremble']],
      ['dans la forêt', ['s1', 'entre'], ['s2', 'entre']],
      ['en hiver ?', { fond: 'neige' }, ['a', 'sort'], ['b', 'sort'], ['serres', 'entre'], ['question', 'hop']],
    ],
  },
  'Les grands arbres de la forêt sont rouges et jaunes !': {
    acteurs: {
      fond1: { dessin: 'arbres', point: [38, 82], largeur: 26 },
      fond2: { dessin: 'arbres', point: [88, 81], largeur: 26, miroir: true },
      arbres: { dessin: 'arbres', point: [63, 96], largeur: 52 },
    },
    morceaux: [
      ['Les grands arbres', ['arbres', 'entre', 'gris']],
      ['de la forêt', ['fond1', 'entre', 'gris'], ['fond2', 'entre', 'gris']],
      ['sont', ['arbres', 'balance']],
      ['rouges et jaunes !', ['arbres', 'couleur'], ['fond1', 'couleur'], ['fond2', 'couleur']],
    ],
  },
  // ── Le Marais : les roseaux ───────────────────────────────────────────────────────────────
  'Le grand enfant danse.': {
    acteurs: { enfant: { dessin: 'enfant', point: [48, 92], largeur: 12 } },
    morceaux: [['Le', ['enfant', 'annonce']], ['grand', { qui: 'enfant', vers: [48, 97], largeur: 22 }], ['enfant', ['enfant', 'entre']], ['danse.', ['enfant', 'danse']]],
  },
  'Maman range les gants.': {
    acteurs: {
      maman: { dessin: 'maman-et-enfant', point: [30, 101], largeur: 62, attente: { point: [35, 95], largeur: 20 } },
      boite: { dessin: 'boite', point: [68, 96], largeur: 27 },
      gants: { dessin: 'gants', point: [68, 48], largeur: 17 },
    },
    morceaux: [
      ['Maman', ['maman', 'entre']],
      ['range', ['boite', 'entre'], ['maman', 'hop']],
      ['les', ['gants', 'annonce']],
      ['gants.', ['gants', 'entre'], { qui: 'gants', vers: [71, 84], largeur: 10 }],
    ],
  },
  'Sur un nénuphar, une grenouille verte écoute le gros canard.': {
    acteurs: {
      nenuphar: { dessin: 'nenuphar', point: [35, 100], largeur: 33 },
      grenouille: { dessin: 'grenouille', point: [35, 84], largeur: 21, miroir: true },
      ondes: { dessin: 'ondes', point: [54, 62], largeur: 9, miroir: true },
      canard: { dessin: 'canard', point: [71, 92], largeur: 29, entree: 'cote' },
    },
    morceaux: [
      ['Sur un nénuphar,', ['nenuphar', 'entre', 'flotte']],
      ['une grenouille', ['grenouille', 'entre', 'gris']],
      ['verte', ['grenouille', 'couleur']],
      ['écoute', ['grenouille', 'ecoute']],
      ['le gros canard.', ['canard', 'entre', 'flotte'], ['ondes', 'entre', 'brille']],
    ],
  },
  'Est-ce que le poisson orange est sous le pont du lac ?': {
    acteurs: {
      question: QUESTION,
      eau: { dessin: 'eau', point: [48, 88], largeur: 54 },
      poisson: { dessin: 'poisson', point: [46, 68], largeur: 24, entree: 'cote' },
      pont: { dessin: 'pont', point: [48, 60], largeur: 54 },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['le poisson', ['poisson', 'entre', 'gris']],
      ['orange', ['poisson', 'couleur']],
      ['est sous', { qui: 'poisson', vers: [46, 84] }],
      ['le pont', ['pont', 'entre']],
      ['du lac ?', ['eau', 'entre'], ['poisson', 'flotte'], ['question', 'hop']],
    ],
  },
  'Il y a un gros orage sur le lac ce soir !': {
    acteurs: { orage: { dessin: 'orage', point: [48, 44], largeur: 30, entree: 'ciel', attente: { point: [48, 40], largeur: 30 } } },
    morceaux: [
      ['Il y a', ['orage', 'annonce']],
      ['un gros orage', ['orage', 'entre'], { qui: 'orage', largeur: 46, vers: [48, 56] }],
      ['sur le lac', { qui: 'orage', vers: [48, 78], largeur: 46 }, { fond: 'pluie' }],
      ['ce soir !', { fond: 'nuit' }],
    ],
  },
  'Sous la pluie, un canard blanc danse sur le lac.': {
    acteurs: { canard: { dessin: 'canard', point: [36, 98], largeur: 34, entree: 'cote' } },
    morceaux: [
      ['Sous la pluie,', { fond: 'pluie' }],
      ['un canard blanc', ['canard', 'entre']],
      ['danse', ['canard', 'danse']],
      ['sur le lac.', { qui: 'canard', vers: [51, 88], largeur: 28 }],
    ],
  },
  'Est-ce que l’enfant a un ballon rond et rouge ?': {
    acteurs: {
      question: QUESTION,
      enfant: { dessin: 'enfant', point: [48, 90], largeur: 19 },
      ballon: { dessin: 'ballon-tenu', point: [48, 90], largeur: 19 },
    },
    morceaux: [
      ['Est-ce que', ['question', 'entre']],
      ['l’enfant', ['enfant', 'entre']],
      ['a un ballon', ['ballon', 'entre', 'gris']],
      ['rond et rouge ?', ['ballon', 'couleur'], ['question', 'hop']],
    ],
  },
  'En hiver, mon oncle a un grand manteau et des gants !': {
    acteurs: {
      ombre: { dessin: 'oncle', point: [48, 97], largeur: 27 },
      tete: { dessin: 'oncle-tete', point: [48, 97], largeur: 27 },
      manteau: { dessin: 'oncle-manteau', point: [48, 97], largeur: 27 },
      oncle: { dessin: 'oncle', point: [48, 97], largeur: 27 },
    },
    morceaux: [
      ['En hiver,', { fond: 'neige' }],
      ['mon oncle', ['ombre', 'entre', 'ombre'], ['tete', 'entre']],
      ['a un grand manteau', ['manteau', 'entre']],
      ['et des gants !', ['oncle', 'entre']],
    ],
  },
  // ── La Cité des Histoires : la bannière ───────────────────────────────────────────────────
  'Le feu est rouge.': {
    acteurs: {
      feu: { dessin: 'feu', point: [40, 96], largeur: 18 },
      rouge: { dessin: 'feu-rouge', point: [40, 96], largeur: 18 },
    },
    morceaux: [['Le', ['feu', 'annonce']], ['feu', ['feu', 'entre']], ['est', ['feu', 'hop']], ['rouge.', ['rouge', 'entre', 'brille']]],
  },
  'Les voitures sont sur la route.': {
    acteurs: {
      route: { dessin: 'route', point: [45, 100], largeur: 100 },
      a: { dessin: 'voiture', point: [40, 89], largeur: 58, entree: 'cote', attente: { point: [28, 84], largeur: 26 } },
      b: { dessin: 'voiture', point: [77, 97], largeur: 62, entree: 'cote', attente: { point: [64, 92], largeur: 28 } },
    },
    morceaux: [
      ['Les', ['a', 'annonce'], ['b', 'annonce']],
      ['voitures', ['a', 'entre'], ['b', 'entre']],
      ['sont', ['a', 'remue'], ['b', 'remue']],
      ['sur', ['a', 'hop'], ['b', 'hop']],
      ['la', ['route', 'annonce']],
      ['route.', ['route', 'entre'], ['a', 'flotte'], ['b', 'flotte']],
    ],
  },
  'Mon ami a un ballon.': {
    acteurs: {
      ami: { dessin: 'enfant', point: [38, 95], largeur: 22 },
      ballon: { dessin: 'ballon-tenu', point: [38, 95], largeur: 22, attente: { point: [38, 63], largeur: 12 } },
    },
    morceaux: [['Mon', ['ami', 'annonce']], ['ami', ['ami', 'entre']], ['a', ['ami', 'hop']], ['un', ['ballon', 'annonce']], ['ballon.', ['ballon', 'entre']]],
  },
  'La cour est grande.': {
    acteurs: { cour: { dessin: 'cour', point: [40, 92], largeur: 36, attente: { point: [40, 82], largeur: 32 } } },
    morceaux: [['La', ['cour', 'annonce']], ['cour', ['cour', 'entre']], ['est', ['cour', 'hop']], ['grande.', { qui: 'cour', vers: [50, 147], largeur: 110 }]],
  },
  'Hier, Gobi a joué avec Plume.': {
    acteurs: {
      gobi: { dessin: 'gobi', point: [36, 90], largeur: 27 },
      plume: { dessin: 'plume', point: [66, 88], largeur: 21, entree: 'cote' },
    },
    morceaux: [['Hier,', ['gobi', 'annonce']], ['Gobi', ['gobi', 'entre']], ['a joué', ['gobi', 'danse']], ['avec Plume.', ['plume', 'entre', 'danse']]],
  },
  'Hier soir, Filou a dansé sous les étoiles.': {
    acteurs: {
      petites: { dessin: 'petites-etoiles', point: [50, 58], largeur: 96 },
      filou: { dessin: 'filou', point: [50, 94], largeur: 25, entree: 'cote' },
    },
    morceaux: [['Hier soir,', { fond: 'soir' }], ['Filou', ['filou', 'entre']], ['a dansé', ['filou', 'danse']], ['sous les étoiles.', { fond: 'nuit' }, ['petites', 'entre', 'brille']]],
  },
  'Ce matin, Gobi et Plume ont marché sous la pluie.': {
    acteurs: {
      plume: { dessin: 'plume', point: [30, 90], largeur: 21, entree: 'cote' },
      gobi: { dessin: 'gobi', point: [52, 92], largeur: 25, entree: 'cote' },
    },
    morceaux: [
      ['Ce matin,', { fond: 'couleurs' }],
      ['Gobi et Plume', ['gobi', 'entre'], ['plume', 'entre']],
      ['ont marché', { qui: 'gobi', vers: [72, 92] }, { qui: 'plume', vers: [48, 90] }],
      ['sous la pluie.', { fond: 'pluie' }],
    ],
  },
  'Dans la ville, une voiture jaune est devant la gare.': {
    acteurs: {
      gare: { dessin: 'voiture-et-gare', point: [42, 96], largeur: 56 },
      voiture: { dessin: 'voiture', point: [42, 96], largeur: 56, entree: 'cote', attente: { point: [31, 94], largeur: 26 } },
    },
    morceaux: [
      ['Dans la ville,', { fond: 'couleurs' }],
      ['une voiture jaune', ['voiture', 'entre']],
      ['est', ['voiture', 'remue']],
      ['devant la gare.', ['gare', 'entre']],
    ],
  },
  'Qui a la clé rouge de la grande porte du château ?': {
    acteurs: {
      question: QUESTION,
      chateau: { dessin: 'chateau', point: [64, 88], largeur: 44 },
      porte: { dessin: 'porte', point: [64, 88], largeur: 17 },
      cle: { dessin: 'cle', point: [30, 72], largeur: 25 },
    },
    morceaux: [
      ['Qui a', ['question', 'entre']],
      ['la clé rouge', ['cle', 'entre', 'balance']],
      ['de la grande porte', ['porte', 'entre']],
      ['du château ?', ['chateau', 'entre'], ['question', 'hop']],
    ],
  },
  'Pour lire, mon ami Filou a des lunettes rondes et noires !': {
    acteurs: {
      livre: { dessin: 'livre', point: [60, 92], largeur: 24 },
      filou: { dessin: 'filou', point: [34, 94], largeur: 25, entree: 'cote' },
      lunettes: { dessin: 'filou-lunettes', point: [42, 95], largeur: 32 },
    },
    morceaux: [
      ['Pour lire,', ['livre', 'entre']],
      ['mon ami Filou', ['filou', 'entre']],
      ['a des lunettes', ['filou', 'sort'], ['livre', 'sort'], ['lunettes', 'entre']],
      ['rondes et noires !', { qui: 'lunettes', vers: [42, 116], largeur: 58 }],
    ],
  },
};

export const miseEnSceneDe = (phrase: string): MiseEnScene | null => MISES_EN_SCENE[phrase] ?? null;

// ── Le tableau d'un moment : fonction pure de la mise en scène et des morceaux posés ─────────

export interface ActeurEnScene {
  readonly id: string;
  readonly dessin: NomDeDessin;
  /** `attendu` : une lumière à sa place. `la` : il est dans l'image. */
  readonly etat: 'attendu' | 'la';
  readonly point: PointDuLieu;
  readonly largeur: number;
  readonly miroir: boolean;
  readonly entree: Entree;
  readonly geste: Geste | null;
  readonly aspect: Aspect;
}

export interface TableauDePhraseVivante {
  readonly fonds: readonly FondDeScene[];
  readonly acteurs: readonly ActeurEnScene[];
}

const GESTES: ReadonlySet<Fait> = new Set<Geste>(['hop', 'remue', 'danse', 'ecoute', 'tremble', 'balance', 'flotte', 'brille']);
const ASPECTS: ReadonlySet<Fait> = new Set<Aspect>(['ombre', 'gris', 'noir', 'couleur']);

/**
 * Ce que l'image montre quand les morceaux des cases `posees` sont en place. L'ordre de pose est libre (T21) :
 * les effets se lisent toujours dans l'ordre de la phrase, et un morceau dont l'acteur n'est pas encore là
 * (« danse » posé avant « une luciole ») allume la lumière qui l'attend.
 */
export function tableauDe(mise: MiseEnScene, posees: ReadonlySet<number>): TableauDePhraseVivante {
  const fonds: FondDeScene[] = [];
  const suivis = new Map<string, { entre: boolean; sort: boolean; point?: PointDuLieu; largeur?: number; geste: Geste | null; aspect: Aspect }>();
  const suivre = (qui: string): NonNullable<ReturnType<typeof suivis.get>> => {
    const suivi = suivis.get(qui) ?? { entre: false, sort: false, geste: null, aspect: 'couleur' as Aspect };
    suivis.set(qui, suivi);
    return suivi;
  };
  mise.morceaux.forEach(([, ...effets], rang) => {
    if (!posees.has(rang)) return;
    for (const effet of effets) {
      if ('fond' in effet) fonds.push(effet.fond);
      else if ('qui' in effet) {
        const suivi = suivre(effet.qui);
        if (effet.vers !== undefined) suivi.point = effet.vers;
        if (effet.largeur !== undefined) suivi.largeur = effet.largeur;
      } else {
        const [qui, ...faits] = effet;
        const suivi = suivre(qui);
        for (const fait of faits) {
          if (fait === 'entre') suivi.entre = true;
          else if (fait === 'sort') suivi.sort = true;
          else if (GESTES.has(fait)) suivi.geste = fait as Geste;
          else if (ASPECTS.has(fait)) suivi.aspect = fait as Aspect;
        }
      }
    }
  });
  const acteurs = Object.entries(mise.acteurs).flatMap(([id, acteur]): ActeurEnScene[] => {
    const suivi = suivis.get(id);
    if (suivi === undefined || suivi.sort) return [];
    const attente = suivi.entre ? undefined : acteur.attente;
    return [{
      id, dessin: acteur.dessin, etat: suivi.entre ? 'la' : 'attendu',
      point: attente?.point ?? suivi.point ?? acteur.point, largeur: attente?.largeur ?? suivi.largeur ?? acteur.largeur,
      miroir: acteur.miroir === true, entree: acteur.entree ?? 'nait', geste: suivi.geste, aspect: suivi.aspect,
    }];
  });
  return { fonds, acteurs };
}
