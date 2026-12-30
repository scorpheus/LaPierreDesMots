import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import type { Compagnon } from '@pierre/partage';
import type { CodeEffet } from '@pierre/partage/cuisine';

import { SpriteCompagnon } from '../../composants/SpriteCompagnon.js';

const PHRASES: Readonly<Record<string, string>> = {
  filou: 'Un renard très malin.',
  roc: 'Un grand ami de pierre.',
  nenu: 'Une grenouille qui écoute tout.',
  plume: 'Un oiseau courageux.',
  braise: 'Une salamandre qui essaie encore et encore.',
  bulle: 'Une amie qui adore les histoires.'
};

/** Un ami du campement, et l'invitation à partir avec lui. Le bouton, Échap ou un toucher à côté ferment. */
export function FicheAmi({ ami, avec, pouvoir, surChoisir, surFermer }: {
  readonly ami: Compagnon;
  readonly avec: boolean;
  readonly pouvoir?: CodeEffet | undefined;
  readonly surChoisir: () => void;
  readonly surFermer: () => void;
}): ReactElement {
  const fermer = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { fermer.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const ecouter = (evenement: KeyboardEvent): void => { if (evenement.key === 'Escape') surFermer(); };
    globalThis.document.addEventListener('keydown', ecouter);
    return () => { globalThis.document.removeEventListener('keydown', ecouter); };
  }, [surFermer]);
  const phrase = PHRASES[String(ami.code)];
  return (
    <div className="campement-voile" data-fiche-compagnon={String(ami.code)} onClick={surFermer}>
      <div className="campement-fiche" role="dialog" aria-modal="true" aria-label={ami.libelle}
        onClick={(evenement) => { evenement.stopPropagation(); }}>
        <SpriteCompagnon code={ami.code} assetStatique={String(ami.asset)} classe="campement-fiche__portrait" pouvoir={pouvoir} geste="bravo" uneFois />
        <h2 className="titre">{ami.libelle}</h2>
        {phrase === undefined ? null : <p>{phrase}</p>}
        <div className="campement-fiche__actions">
          {avec ? <p data-ami-choisi="oui">{ami.libelle} part avec toi.</p>
            : <button type="button" className="cible cible-appel" data-choisir-compagnon={String(ami.code)} onClick={surChoisir}>Viens avec moi !</button>}
          <button ref={fermer} type="button" className="cible" data-fermer-fiche="oui" onClick={surFermer}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
