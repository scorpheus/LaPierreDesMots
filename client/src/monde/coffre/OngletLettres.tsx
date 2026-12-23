import { useState } from 'react';
import type { ReactElement } from 'react';
import type { CaseEtagere } from '@pierre/partage/monde';
import type { JaugePalier } from '@pierre/partage/recompenses';

import { urlAsset } from '../../api/client.js';
import { MOTS_DES_LETTRES, morceauxDuMot } from './mots-des-lettres.js';

function MotDeLaLettre({ mot }: { readonly mot: string }): ReactElement {
  return (
    <span className="coffre-mot" data-mot-de-lettre={mot.replace(/[[\]]/gu, '')}>
      {morceauxDuMot(mot).map((morceau, rang) => (morceau.lettre ? <u key={rang}>{morceau.texte}</u> : morceau.texte))}
    </span>
  );
}

function Detail({ une, suivante, jauge }: {
  readonly une: CaseEtagere;
  readonly suivante: boolean;
  readonly jauge: JaugePalier | null;
}): ReactElement {
  const lettre = String(une.grapheme);
  if (une.obtenue) {
    return (
      <>
        <img src={urlAsset(String(une.cristal))} alt="" draggable={false} />
        <div className="coffre-mots">
          {(MOTS_DES_LETTRES[lettre] ?? []).map((mot) => <MotDeLaLettre key={mot} mot={mot} />)}
        </div>
      </>
    );
  }
  // Les guillemets ne quittent jamais leur lettre en fin de ligne.
  const citee = <span className="coffre-lettre-citee">« {lettre} »</span>;
  if (!suivante || jauge === null) return <p>La lettre {citee} arrive plus tard.</p>;
  return (
    <>
      <div>
        <h2>Encore {jauge.restant} exercice{jauge.restant > 1 ? 's' : ''}</h2>
        <p>et la lettre {citee} est à toi.</p>
      </div>
      <div className="coffre-grains" aria-hidden="true">
        {Array.from({ length: jauge.requis }, (_, rang) => <i key={rang} data-plein={rang < jauge.acquis ? 'oui' : 'non'} />)}
      </div>
    </>
  );
}

/** Les vingt-cinq lettres : gagnée, elle se lit dans trois mots ; la suivante dit ce qui lui manque. */
export function OngletLettres({ cases, jauge }: {
  readonly cases: readonly CaseEtagere[];
  readonly jauge: JaugePalier | null;
}): ReactElement {
  const [choisie, fixerChoisie] = useState<string | null>(null);
  const suivante = cases.findIndex((une) => !une.obtenue);
  const derniereGagnee = cases.findLast((une) => une.obtenue);
  const montree = cases.find((une) => String(une.grapheme) === choisie) ?? derniereGagnee ?? cases[0];

  return (
    <>
      <ul className="coffre-lettres" data-cases-total={String(cases.length)}
        data-cases-obtenues={String(cases.filter((une) => une.obtenue).length)}>
        {cases.map((une, rang) => {
          const lettre = String(une.grapheme);
          const etat = une.obtenue ? 'gagnee' : rang === suivante ? 'suivante' : 'plus-tard';
          return (
            <li key={lettre}>
              <button type="button" className="cible coffre-lettre" data-case-etagere={lettre} data-etat-lettre={etat}
                data-obtenue={une.obtenue ? 'oui' : 'non'} aria-pressed={une === montree}
                aria-label={`La lettre ${lettre}, ${une.obtenue ? 'gagnée' : rang === suivante ? 'la prochaine' : 'plus tard'}`}
                onClick={() => { fixerChoisie(lettre); }}>
                <img src={urlAsset(String(une.cristal))} alt="" draggable={false} />
                {lettre}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="coffre-detail" data-detail-lettre={montree === undefined ? undefined : String(montree.grapheme)}
        aria-live="polite">
        {montree === undefined ? null
          : <Detail une={montree} suivante={cases[suivante] === montree} jauge={jauge} />}
      </div>
    </>
  );
}
