/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `grave`, T81 (Docs/tableau-retours.md).
 *
 * La phrase montre le mot tel que l'enfant vient de l'écrire (« Cela fait « tapit ». ») et l'envoie
 * regarder le même endroit du mot modèle, affiché en haut de l'écran.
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
  const ou = trou.position === 0 ? 'En haut, regarde le début du mot.'
    : apres >= lettres.length ? 'En haut, regarde la fin du mot.'
      : 'En haut, regarde bien le mot.';
  return { texte: `Cela fait « ${ecrit} ». ${ou}`, trou: trou.id };
}
