/**
 * LE MOT À TROUS, posé sur la dalle : les lettres sues, et une case par trou. Un trou porte une lettre ou tout
 * un groupe (« eau », « ill »). Tous les trous ont la largeur de la plus longue réponse du clavier : une case
 * taillée pour « eau » donnerait la réponse, et la dalle changerait de taille à chaque essai.
 *
 * Les couleurs des syllabes (réglage du profil) sont celles du mot entier, coupées aux bords des trous.
 */
import type { ReactElement } from 'react';

import { decouperSyllabes } from '@pierre/partage/lecture';
import type { ContenuGrave } from '@pierre/partage';

import { useLexique } from '../../lecture/TexteSyllabe.js';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';

type ConsigneGrave = ContenuGrave['consignes'][number];

interface Morceau {
  readonly texte: string;
  readonly rang: number;
  readonly trou: string | null;
}

/** Le mot coupé là où change la syllabe, et autour de chaque trou. */
function morceler(consigne: Pick<ConsigneGrave, 'mot' | 'trous'>, rangs: readonly number[]): readonly Morceau[] {
  const lettres = [...consigne.mot];
  const morceaux: Morceau[] = [];
  let position = 0;
  while (position < lettres.length) {
    const debut = position;
    const trou = consigne.trous.find((t) => t.position === debut);
    let fin = debut + 1;
    if (trou !== undefined) fin = debut + [...trou.attendu].length;
    else while (fin < lettres.length && rangs[fin] === rangs[debut] && !consigne.trous.some((t) => t.position === fin)) fin += 1;
    morceaux.push({ texte: lettres.slice(debut, fin).join(''), rang: rangs[debut] ?? 0, trou: trou?.id ?? null });
    position = fin;
  }
  return morceaux;
}

export function MotATrous({ consigne, clavier, acquis, courant, essai }: {
  readonly consigne: ConsigneGrave;
  readonly clavier: readonly string[];
  readonly acquis: Readonly<Record<string, string>>;
  /** Le trou où ira la prochaine lettre : il se montre, surtout quand le mot en a plusieurs. */
  readonly courant: string | null;
  /** La lettre refusée, lue un instant dans son trou. */
  readonly essai: { readonly trou: string; readonly lettre: string } | null;
}): ReactElement {
  const reglages = useReglagesLecture();
  const lexique = useLexique();
  const largeur = `${String(Math.max(...clavier.map((touche) => [...touche].length)) * 0.62 + 0.45)}em`;
  const rangs = decouperSyllabes(consigne.mot, lexique).flatMap((segment) => [...segment.texte].map(() => segment.rang));
  return (
    <span className="texte-colore grave-mot" data-syllabes={reglages.colorationSyllabique ? 'oui' : 'non'} lang="fr">
      <span className="mot-lecture">
        {morceler(consigne, rangs).map((morceau, index) => {
          const cle = `${String(index)}-${morceau.trou ?? ''}`;
          const teinte = { 'data-syllabe': String(morceau.rang % 2) };
          if (morceau.trou === null) return <span key={cle} className="syllabe" {...teinte}>{morceau.texte}</span>;
          const essayee = essai?.trou === morceau.trou ? essai.lettre : null;
          const lettre = acquis[morceau.trou] ?? essayee;
          return (
            <span key={cle} className="syllabe grave-trou" style={{ minInlineSize: largeur }} {...teinte} data-trou={morceau.trou}
              data-etat-trou={essayee !== null ? 'essai' : lettre === null ? 'vide' : 'rempli'}
              data-courant={morceau.trou === courant ? 'oui' : 'non'}>
              {lettre ?? '_'.repeat([...morceau.texte].length)}
            </span>
          );
        })}
      </span>
    </span>
  );
}
