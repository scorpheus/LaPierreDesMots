/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `eclair`, T81 (Docs/tableau-retours.md).
 *
 * L'écran allume les lettres qui changent dans les deux mots, celui de la question et celui que l'enfant a
 * touché. La phrase dit où regarder ; elle ne redit pas le bon mot.
 *
 * Fonction pure, hors de l'état et du journal : le rejeu ne la voit pas.
 */
import { normaliserTexte } from '../../texte.js';
import type { ContenuEclair, EtatEclair } from './types.js';

export interface MotCompare {
  readonly mot: string;
  /** Le morceau qui change, `[debut, fin[`. Vide (`debut === fin`) quand l'autre mot a seul une lettre de plus. */
  readonly allume: readonly [number, number];
}

export interface ExplicationEclair {
  readonly texte: string;
  /** Les deux mots dont on allume les lettres, ou `null` quand l'enfant cherchait un son, pas un mot. */
  readonly comparaison: { readonly lu: MotCompare; readonly touche: MotCompare } | null;
}

/** Ce qui reste d'un mot, une fois retirés le début et la fin qu'il partage avec l'autre. */
function comparer(lu: string, touche: string): NonNullable<ExplicationEclair['comparaison']> {
  let debut = 0;
  while (debut < Math.min(lu.length, touche.length) && lu[debut] === touche[debut]) debut += 1;
  let fin = 0;
  while (fin < Math.min(lu.length, touche.length) - debut && lu[lu.length - 1 - fin] === touche[touche.length - 1 - fin]) fin += 1;
  return {
    lu: { mot: lu, allume: [debut, lu.length - fin] },
    touche: { mot: touche, allume: [debut, touche.length - fin] },
  };
}

/** Ce que Gobi dit du dernier refus, ou `null` quand il n'y en a pas. */
export function expliquerRefusEclair(
  contenu: ContenuEclair,
  etat: Pick<EtatEclair, 'dernierRefus' | 'indexEtape'>,
): ExplicationEclair | null {
  const refus = etat.dernierRefus;
  if (refus === null) return null;
  const consigne = contenu.consignes[etat.indexEtape];
  const touchee = contenu.options.find((o) => o.id === refus.option);
  const attendue = contenu.options.find((o) => o.id === consigne?.reponse);
  // T88 : un mot déjà trouvé dort parfois encore dans le noir. Touché, c'est un mot faux comme un autre.
  if (refus.motif === 'option-inconnue' || consigne === undefined || touchee === undefined || touchee === attendue) {
    return { texte: 'Choisis une autre réponse.', comparaison: null };
  }

  // L'enfant cherche un SON du mot (« papa » → a, i ou o) : les deux textes ne se comparent pas.
  if (attendue?.libelle !== consigne.mot) {
    return {
      texte: normaliserTexte(consigne.mot).includes(normaliserTexte(touchee.libelle)) && consigne.mot.includes(touchee.libelle)
        ? `Relis « ${consigne.mot} » lettre par lettre.`
        : `Dans « ${consigne.mot} », il n’y a pas de ${touchee.libelle}.`,
      comparaison: null,
    };
  }

  const memeDebut = consigne.mot.at(0) === touchee.libelle.at(0);
  const memeFin = consigne.mot.at(-1) === touchee.libelle.at(-1);
  const ou = !memeDebut ? 'Regarde le début des deux mots.' : !memeFin ? 'Regarde la fin des deux mots.' : 'Regarde bien chaque lettre.';
  return { texte: `Ce n’est pas « ${touchee.libelle} ». ${ou}`, comparaison: comparer(consigne.mot, touchee.libelle) };
}
