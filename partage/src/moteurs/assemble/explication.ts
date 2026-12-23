/**
 * La phrase de Gobi après une mauvaise pose dans `assemble` — T81 (Docs/francais-t80-t85-2026-12-23.md).
 *
 * Fonction pure : ni l'état ni le journal ne la portent. Elle parle de la syllabe que l'enfant vient
 * de poser, ne dit jamais laquelle il fallait, et n'affirme que ce qui se lit dans le mot.
 */
import type { ContenuAssemble, IdBloc, MotifRefusAssemble } from './types.js';

export interface RefusAExpliquer {
  readonly contenu: ContenuAssemble;
  readonly indexEtape: number;
  /** Les blocs déjà rangés, tels que l'état les porte au moment du refus. */
  readonly acquis: Readonly<Record<string, string>>;
  readonly bloc: IdBloc | null;
  /** La case visée, base 0 ; `null` quand elle n'est plus connue (partie reprise). */
  readonly rangCase: number | null;
  readonly motif: MotifRefusAssemble;
}

const RELIRE = 'Relis la phrase jaune.';
const SANS_PRECISION = `Cherche une autre syllabe. ${RELIRE}`;

export function expliquerRefusAssemble(refus: RefusAExpliquer): string {
  if (refus.motif === 'case-occupee') return 'Il y a une syllabe ici. Cherche une autre place.';
  if (refus.motif === 'bloc-deja-pose') return 'Cette syllabe est dans le mot. Cherche une autre syllabe.';

  const consigne = refus.contenu.consignes[refus.indexEtape];
  const libelle = refus.contenu.blocs.find((bloc) => bloc.id === refus.bloc)?.libelle;
  const rang = refus.rangCase;
  if (consigne === undefined || libelle === undefined || rang === null) return SANS_PRECISION;

  // Le mot que l'enfant vient d'écrire, quand il n'y a plus d'autre case vide : il se relit.
  const ecrit = consigne.solution.map((id, i) =>
    i === rang ? libelle : refus.acquis[id] === undefined ? null : refus.contenu.blocs.find((b) => b.id === id)?.libelle ?? null);
  if (ecrit.every((syllabe) => syllabe !== null)) {
    const mot = `${consigne.debut ?? ''}${ecrit.join('')}`;
    return `Ici, tu lis « ${mot} ». ${consigne.debut === undefined ? RELIRE : 'Cherche une autre fin.'}`;
  }

  // Vrai à la lettre : un mot qui commencerait vraiment par ces lettres-là ne reçoit pas la phrase.
  if (rang === 0 && !consigne.mot.startsWith(libelle)) {
    return `Le mot ne commence pas par « ${libelle} ». ${RELIRE}`;
  }
  if (rang === consigne.solution.length - 1 && !consigne.mot.endsWith(libelle)) {
    return `Le mot ne finit pas par « ${libelle} ». ${RELIRE}`;
  }
  return `« ${libelle} » ne va pas à cette place. ${RELIRE}`;
}
