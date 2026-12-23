/**
 * APRÈS UNE ERREUR, CE QUE GOBI DIT DE REGARDER — moteur `chrono`, T81 (Docs/tableau-retours.md).
 *
 * Une image refusée l'est toujours parce qu'une autre vient AVANT elle : c'est ce que dit la phrase.
 * « Avant cela, que fait Gobi ? » ne se dit que si c'est bien lui qui agit dans l'image attendue ;
 * une chose qui bouge (la pluie, le train) garde la phrase simple.
 *
 * Fonction pure, hors de l'état et du journal : le rejeu ne la voit pas.
 */
import type { ContenuChrono, EtatChrono } from './types.js';

/** Ce qui précède celui qui agit : « Puis il… », « Le matin, Gobi… », « Avec un outil, Roc… ». */
const REPERE_DE_TEMPS = /^(?:(?:Puis|Alors)\s+|(?:Ensuite|Le matin|Le soir|À midi|(?:Dans|Avec)\s[^,]+),\s+)/u;
/** Ceux qui agissent, dans les histoires livrées. Corpus fermé : hors d'ici, la phrase simple. */
const ACTEUR = /^(?:Gobi|Plume|Roc|Filou|Bulle|Papa|(?:Le|Un) (?:chien|cochon)|La (?:dame|fille))(?=\s)/u;

/** Celui qui agit dans la vignette de rang `rang`. « Il » et « elle » reprennent le dernier acteur nommé. */
function acteurDe(libelles: readonly string[], rang: number): string | null {
  const phrase = (libelles[rang] ?? '').replace(REPERE_DE_TEMPS, '');
  const nomme = ACTEUR.exec(phrase.charAt(0).toLocaleUpperCase('fr-FR') + phrase.slice(1))?.[0];
  if (nomme !== undefined) return /^\p{L}+$/u.test(nomme) ? nomme : nomme.toLocaleLowerCase('fr-FR').replace(/^un /u, 'le ');
  return rang > 0 && /^(?:il|elle)(?=\s)(?! y a\b)/iu.test(phrase) ? acteurDe(libelles, rang - 1) : null;
}

/** Ce que Gobi dit du dernier refus, ou `null` quand il n'y en a pas. */
export function expliquerRefusChrono(
  contenu: ContenuChrono,
  etat: Pick<EtatChrono, 'acquis' | 'dernierRefus' | 'indexEtape'>,
): string | null {
  const refus = etat.dernierRefus;
  if (refus === null) return null;
  const ordre = contenu.consignes[etat.indexEtape]?.ordre ?? [];
  const attendue = ordre.findIndex((id) => etat.acquis[id] === undefined);
  const vignettes = ordre.map((id) => contenu.vignettes.find((v) => v.id === id));
  const choisie = vignettes.find((v) => v?.id === refus.vignette);
  const quoi = vignettes.every((v) => v?.asset === null) ? 'phrase' : 'image';
  if (refus.motif !== 'vignette-hors-ordre' || attendue < 0 || choisie === undefined) return `Choisis une autre ${quoi}.`;

  if (attendue === 0) return 'L’histoire ne commence pas là. Cherche le début.';
  const libelles = vignettes.map((v) => v?.libelle ?? '');
  const acteur = acteurDe(libelles, attendue);
  // « Le soir » est écrit sur la carte : c'est l'indice que l'enfant a sous les yeux.
  const soir = choisie.libelle.startsWith('Le soir') ? 'Le soir vient après. ' : '';
  return acteur === null
    ? `${soir}Avant cela, il y a une autre ${quoi}.`
    : `${soir}Avant cela, que fait ${acteur} ?`;
}
