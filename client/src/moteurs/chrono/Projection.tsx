/**
 * LE FILM SE REGARDE — T88. Les images de l'enfant passent l'une après l'autre sur le drap du théâtre
 * d'ombres, chacune avec sa phrase ; une histoire sans image se relit phrase par phrase, sans rien inventer.
 *
 * Rien n'attend : un toucher n'importe où, Entrée ou Espace passe à la suite. Une image mal placée coupe
 * le film là, `DUREE_ERREUR_MS`, et l'enfant reprend son montage (T89).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';

export const THEATRE = 'assets/decors/exercices/cite-theatre-ombres.png';

/** Le temps de lire une phrase au CE1 ; celui qui a fini plus tôt touche l'écran. */
const DUREE_MINIMALE_MS = 2300;
const DUREE_PAR_SIGNE_MS = 90;

export interface VueDuFilm {
  readonly id: string;
  readonly libelle: string;
  readonly asset: string | null;
  readonly juste: boolean;
}

export function Projection({ vues, total, surVue, surCoupe, surFin }: {
  /** Le film monté, dans l'ordre de l'enfant. La première image fausse l'arrête. */
  readonly vues: readonly VueDuFilm[];
  /** Les images de l'histoire : le compte annoncé ne dit pas où le film sera coupé. */
  readonly total: number;
  /** L'image `rang` arrive à l'écran. */
  readonly surVue: (rang: number) => void;
  readonly surCoupe: (rang: number) => void;
  readonly surFin: () => void;
}): ReactElement | null {
  const [rang, fixerRang] = useState(0);
  const vue = vues[rang];
  const coupee = vue?.juste === false;
  const ecran = useRef<HTMLButtonElement | null>(null);

  const rappels = useRef({ surVue, surCoupe, surFin });
  useEffect(() => { rappels.current = { surVue, surCoupe, surFin }; });

  const montree = useRef(-1);
  useEffect(() => {
    if (montree.current === rang) return;
    montree.current = rang;
    rappels.current.surVue(rang);
  }, [rang]);

  const suite = useCallback((): void => {
    if (coupee) rappels.current.surCoupe(rang);
    else if (rang + 1 >= vues.length) rappels.current.surFin();
    else fixerRang(rang + 1);
  }, [coupee, rang, vues.length]);

  const signes = vue?.libelle.length ?? 0;
  useEffect(() => {
    const duree = coupee ? DUREE_ERREUR_MS : Math.max(DUREE_MINIMALE_MS, signes * DUREE_PAR_SIGNE_MS);
    const minuterie = setTimeout(suite, duree);
    return () => { clearTimeout(minuterie); };
  }, [suite, coupee, signes]);

  useEffect(() => {
    ecran.current?.focus({ preventScroll: true });
    // Sur un téléphone, la page a pu défiler jusqu'aux cartes : l'écran du film vient sous les yeux.
    ecran.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  if (vue === undefined) return null;
  return (
    <button ref={ecran} type="button" className="chrono-projection" data-action="film-suite" data-vue={String(rang + 1)}
      data-coupe={coupee ? 'oui' : 'non'} data-recit={vue.asset === null ? 'phrases' : 'images'} onClick={suite}>
      <img className="chrono-theatre" src={urlAsset(THEATRE)} alt="" aria-hidden="true" draggable={false} />
      {vue.asset === null ? null : (
        <img key={vue.id} className="chrono-ecran" src={urlAsset(vue.asset)} alt="" aria-hidden="true" draggable={false} />
      )}
      <span className="chrono-sous-titre"><TexteColore texte={vue.libelle} /></span>
      <span className="chrono-film-suite" aria-hidden="true">{coupee ? 'Coupez !' : `${String(rang + 1)} sur ${String(total)} ▶`}</span>
    </button>
  );
}
