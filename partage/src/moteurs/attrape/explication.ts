/**
 * La phrase de Gobi après une mauvaise cible dans `attrape` — T81 (Docs/francais-t80-t85-2026-12-23.md).
 *
 * Fonction pure : ni l'état ni le journal ne la portent. La règle se lit dans la consigne écrite de
 * l'étape. Chaque affirmation sur les lettres est vérifiée sur le mot avant d'être dite ; à défaut,
 * la phrase reste simple et vraie. Le mot à attraper n'est jamais nommé.
 */
import type { ContenuAttrape, IdCibleAttrape, MotifRefusAttrape } from './types.js';

export interface CibleAExpliquer {
  readonly contenu: ContenuAttrape;
  readonly indexEtape: number;
  readonly cible: IdCibleAttrape | null;
  readonly motif: MotifRefusAttrape;
}

/** Rend `''` quand il n'y a rien à dire : un double toucher, une cible disparue. */
export function expliquerRefusAttrape({ contenu, indexEtape, cible, motif }: CibleAExpliquer): string {
  if (motif === 'cible-deja-attrapee' || motif === 'cible-inconnue') return '';
  const regle = contenu.consignes[indexEtape]?.texte ?? '';
  const mot = contenu.cibles.find((c) => c.id === cible)?.libelle;
  if (mot === undefined) return '';
  const lettres = mot.toLocaleLowerCase('fr-FR');
  const derniere = lettres.slice(-1);

  const lettreFinale = /finissent par une? (\p{L})\b/u.exec(regle)?.[1];
  if (lettreFinale !== undefined && derniere !== lettreFinale) {
    return `« ${mot} » finit par un ${derniere}. Regarde la dernière lettre.`;
  }
  const fin = /finissent par « (\p{L}+) »/u.exec(regle)?.[1];
  if (fin !== undefined && !lettres.endsWith(fin)) {
    return `« ${mot} » finit par un ${derniere}. Regarde la fin du mot.`;
  }
  const lettre = /qui ont une? (\p{L})\b/u.exec(regle)?.[1];
  if (lettre !== undefined && !lettres.includes(lettre)) {
    return `Il n’y a pas de ${lettre} dans « ${mot} ». Regarde la fin du mot.`;
  }
  // Le son ne se calcule pas : c'est le contenu qui dit que cette cible n'est pas à attraper ici.
  const son = /le son (\p{L}+) (?:comme dans|de) «/u.exec(regle)?.[1];
  if (son !== undefined) return `Lis « ${mot} ». Tu n’entends pas le son ${son}.`;
  if (/\bverbes?\b/u.test(regle)) return `« ${mot} » n’est pas un verbe. Cherche ce que tu fais.`;
  if (/avec le mot «/u.test(regle)) return `Ici, tu lis « ${mot} ». Regarde chaque lettre.`;
  return `Ici, tu lis « ${mot} ». Relis la phrase jaune.`;
}
