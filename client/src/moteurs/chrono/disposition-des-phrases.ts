/**
 * Combien de place une phrase de récit demande, et donc comment ranger les cartes de `chrono`.
 *
 * Décision du parent du 30 oct. (Docs/contrat-socle-activite.md § 12, point 3) : pas de largeur
 * de carte fixée en pixels, mais un RÉSULTAT — aucun mot coupé, aucun mot hors de sa carte, des
 * lignes d'au moins `CARACTERES_PAR_LIGNE` caractères (la dernière ligne exceptée). La carte plafonnée
 * à 15rem tassait « Une grande flaque apparaît… » en lignes de 7 caractères au corps 27.
 *
 * Le navigateur remplit chaque ligne mot à mot. `composerLignes` refait ce calcul : chaque carte reçoit
 * une largeur dont on sait que les lignes sont pleines, au lieu d'une largeur sûre pour toutes et trop
 * grande pour chacune (T88 : trois cartes côte à côte, et un grand dessin au-dessus).
 */

export const CARACTERES_PAR_LIGNE = 15;

/** La mesure du navigateur et celle de l'étalon peuvent différer d'un arrondi : on garde cette marge. */
export const MARGE_DE_MESURE = 2;

type Mesurer = (texte: string) => number;

/** Où une ligne peut finir : après un blanc ordinaire, après un trait d'union, à la fin. */
function coupures(phrase: string): number[] {
  return [...[...phrase.matchAll(/ +|-(?=[^ ])/gu)].map((m) => m.index + m[0].length), phrase.length];
}

/** Les lignes que le navigateur compose à cette largeur. */
export function composerLignes(phrase: string, largeur: number, mesurer: Mesurer): string[] {
  const texte = phrase.trim();
  const lignes: string[] = [];
  let debut = 0;
  while (debut < texte.length) {
    const possibles = coupures(texte).filter((fin) => fin > debut);
    const fin = possibles.filter((f) => mesurer(texte.slice(debut, f).trimEnd()) <= largeur).at(-1) ?? possibles[0]!;
    lignes.push(texte.slice(debut, fin).trimEnd());
    debut = fin;
  }
  return lignes;
}

/** Des lignes pleines, sans rien qui dépasse. */
function lisible(phrase: string, largeur: number, mesurer: Mesurer, lignesMax: number): boolean {
  const lignes = composerLignes(phrase, largeur, mesurer);
  return lignes.length <= lignesMax && lignes.every((l) => mesurer(l) <= largeur)
    && lignes.slice(0, -1).every((l) => l.length >= CARACTERES_PAR_LIGNE);
}

/** Les seules largeurs où la composition change : celles d'un morceau de la phrase. */
function largeursUtiles(phrase: string, mesurer: Mesurer): number[] {
  const texte = phrase.trim();
  const fins = coupures(texte);
  const morceaux = [0, ...fins].flatMap((debut) => fins.filter((f) => f > debut).map((f) => texte.slice(debut, f).trimEnd()));
  return [...new Set(morceaux.map((m) => Math.ceil(mesurer(m))))].sort((a, b) => a - b);
}

/** La plus petite largeur qui compose la phrase en `lignesMax` lignes pleines au plus. */
export function largeurMinimale(phrase: string, mesurer: Mesurer, lignesMax = Number.POSITIVE_INFINITY): number {
  const largeurs = largeursUtiles(phrase, mesurer);
  const trouvee = largeurs.find((l) => lisible(phrase, l, mesurer, lignesMax) && lisible(phrase, l + MARGE_DE_MESURE, mesurer, lignesMax));
  return (trouvee ?? largeurs.at(-1) ?? 0) + MARGE_DE_MESURE;
}

/** La plus grande largeur lisible sous ce plafond, ou `null` : la carte est trop étroite pour la phrase. */
export function largeurSousPlafond(phrase: string, plafond: number, mesurer: Mesurer): number | null {
  return [plafond, ...largeursUtiles(phrase, mesurer).reverse()]
    .find((l) => l <= plafond && lisible(phrase, l, mesurer, Number.POSITIVE_INFINITY)
      && lisible(phrase, l - MARGE_DE_MESURE, mesurer, Number.POSITIVE_INFINITY)) ?? null;
}

/**
 * Une colonne par carte, chacune à la largeur de sa phrase, avec le moins de lignes possible : des cartes
 * basses laissent un grand dessin. `null` quand elles ne tiennent pas côte à côte.
 */
export function largeursDesColonnes(phrases: readonly string[], disponible: number, mesurer: Mesurer): number[] | null {
  for (let lignes = 1; lignes <= 8; lignes += 1) {
    const largeurs = phrases.map((p) => largeurMinimale(p, mesurer, lignes));
    if (largeurs.reduce((a, b) => a + b, 0) <= disponible) return largeurs;
  }
  return null;
}

/**
 * `colonnes` : les cartes côte à côte, l'image au-dessus de sa phrase ;
 * `pile` : l'image à gauche de sa phrase, sur un ou deux rangs de cartes ou un rang par carte ;
 * `pile-serree` : la même, image carrée.
 */
export type DispositionChrono = 'colonnes' | 'pile' | 'pile-serree';

/** Ce que la scène laisse au dessin (T88) : sa hauteur entière, et la fenêtre qu'on en voit. */
export interface PlaceDuDecor {
  readonly hauteur: number;
  readonly fenetre: number;
  /** Ce qui passe au-dessus de la fenêtre, pour que les cases restent en vue. */
  readonly decalage: number;
}

/**
 * Le plus grand dessin 3:2 dont la partie utile (les cases) tient au-dessus des cartes. Le bas du dessin
 * — la table, le sol — passe sous les cartes au lieu de rétrécir les cases.
 */
export function placerLeDecor(m: {
  readonly largeur: number;
  /** Ce qui reste au-dessus des cartes. */
  readonly libre: number;
  readonly utile: readonly [haut: number, bas: number];
  readonly plafond: number;
}): PlaceDuDecor {
  const [haut, bas] = [m.utile[0] / 100, m.utile[1] / 100];
  const entiere = Math.min(m.largeur / 1.5, m.plafond);
  const hauteur = Math.floor(Math.min(entiere, m.libre / (bas - haut)));
  const fenetre = Math.floor(Math.min(hauteur, m.libre));
  return { hauteur, fenetre, decalage: Math.max(0, Math.ceil(hauteur * bas - fenetre)) };
}
