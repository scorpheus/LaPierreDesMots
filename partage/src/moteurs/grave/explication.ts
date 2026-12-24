/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `grave`, T81 (Docs/tableau-retours.md).
 *
 * La phrase montre le mot tel que l'enfant vient de l'écrire (« Cela fait « tapit ». ») et dit
 * quel endroit ne va pas. Depuis T88 le mot entier n'est plus écrit nulle part : la phrase ne le donne pas.
 *
 * Fonction pure, hors de l'état et du journal : le rejeu ne la voit pas.
 */
import type { ContenuGrave, EtatGrave } from './types.js';

export interface ExplicationGrave {
  readonly texte: string;
  /** Le trou où la lettre se pose un instant, ou `null` quand aucune lettre ne s'écrit. */
  readonly trou: string | null;
}

/** Ce que Gobi dit du dernier refus, ou `null` quand il n'y en a pas. */
export function expliquerRefusGrave(
  contenu: ContenuGrave,
  etat: Pick<EtatGrave, 'acquis' | 'dernierRefus' | 'indexEtape'>,
): ExplicationGrave | null {
  const refus = etat.dernierRefus;
  if (refus === null) return null;
  const consigne = contenu.consignes[etat.indexEtape];
  const trou = consigne?.trous.find((t) => etat.acquis[t.id] === undefined);
  if (refus.motif !== 'lettre-fausse' || consigne === undefined || trou === undefined) {
    return { texte: 'Choisis une autre lettre.', trou: null };
  }
  const lettres = [...consigne.mot];
  const apres = trou.position + [...trou.attendu].length;
  const ecrit = [...lettres.slice(0, trou.position), refus.lettre, ...lettres.slice(apres)].join('');
  const ou = trou.position === 0 ? 'Ce n’est pas le bon début.'
    : apres >= lettres.length ? 'Ce n’est pas la bonne fin.'
      : 'Ce n’est pas la bonne lettre.';
  return { texte: `Cela fait « ${ecrit} ». ${ou}`, trou: trou.id };
}
