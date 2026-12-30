/**
 * Les gestes peints : quatre poses par bande, montrées l'une après l'autre (T55, planches du parent, 30 déc. 2026).
 * La bande se pose exactement sur le portrait fixe, qui reste dessous : tant qu'elle n'est pas chargée, ou pour un
 * ami sans planche, on voit le portrait. Le découpage et les places viennent de `scripts/sprites/decouper-planches-gemini.py`.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { urlAsset } from '../../api/client.js';
import { BANDES, TAILLES } from './bandes.gen.js';
import './gestes.css';

/** `mange`, `miam` et `grimace` sont trois moments de la même bande, « à table ». */
export type Geste = 'attend' | 'bravo' | 'cherche' | 'mange' | 'miam' | 'grimace';
type AmiAnime = keyof typeof BANDES;

export const saitBouger = (code: string): code is AmiAnime => Object.hasOwn(BANDES, code);
export const bandeDe = (code: AmiAnime, geste: Geste): string =>
  `assets/compagnons/gestes/${code}-${geste === 'mange' || geste === 'miam' || geste === 'grimace' ? 'table' : geste}.webp`;

/** À poser à côté du `<img>` du portrait. `surPrete` : la bande est là, le portrait peut s'effacer. */
export function PosesDeLAmi({ code, geste, uneFois = false, rang = 0, surPrete, surFini }: {
  readonly code: AmiAnime;
  readonly geste: Geste;
  /** Le geste se fait une fois et garde sa dernière pose ; sinon il recommence. */
  readonly uneFois?: boolean;
  /** Deux amis côte à côte ne clignent pas des yeux ensemble. */
  readonly rang?: number;
  readonly surPrete: () => void;
  readonly surFini?: (() => void) | undefined;
}): ReactElement {
  const { portrait, pose } = BANDES[code];
  return (
    <svg className="geste" viewBox={`0 0 ${String(portrait[0])} ${String(portrait[1])}`} data-geste={geste} data-une-fois={uneFois ? 'oui' : undefined}
      aria-hidden="true" focusable="false">
      <svg x={pose[0]} y={pose[1]} width={pose[2]} height={pose[3]} viewBox="0 0 100 100" preserveAspectRatio="none">
        <image href={urlAsset(bandeDe(code, geste))} width="400" height="100" preserveAspectRatio="none"
          style={{ animationDelay: geste === 'attend' ? `${String(-rang * 1370)}ms` : undefined }} onLoad={surPrete} onAnimationEnd={surFini} />
      </svg>
    </svg>
  );
}

/**
 * L'ami qui accompagne un exercice. Il ne bouge que quand quelque chose arrive : une bonne réponse, une aide.
 * Pendant que l'enfant lit, il se tient tranquille.
 */
export function AmiQuiAide({ code, asset, reussites, parle }: {
  readonly code: string;
  readonly asset: string;
  /** Les bonnes réponses de suite. */
  readonly reussites: number;
  /** Il donne une aide, ou explique une erreur. */
  readonly parle: boolean;
}): ReactElement {
  const avant = useRef(reussites);
  const [fete, fixerFete] = useState(0);
  const [prete, fixerPrete] = useState<string | null>(null);
  useEffect(() => {
    if (reussites !== avant.current) fixerFete(reussites > avant.current ? reussites : 0);
    avant.current = reussites;
  }, [reussites]);
  useEffect(() => { if (parle) fixerFete(0); }, [parle]);
  const geste: Geste | null = !saitBouger(code) ? null : fete > 0 ? 'bravo' : parle ? 'cherche' : null;
  const cle = geste === null ? null : `${geste}-${String(fete)}`;
  return (
    <span className="compagnon-portrait compagnon-portrait--aide" data-aideur={code} data-bouge={cle !== null && prete === cle ? 'oui' : undefined}>
      <img src={urlAsset(asset)} alt="" draggable={false} />
      {geste === null || !saitBouger(code) ? null : (
        <PosesDeLAmi key={cle} code={code} geste={geste} uneFois surPrete={() => { fixerPrete(cle); }}
          surFini={geste === 'bravo' ? () => { fixerFete(0); } : undefined} />
      )}
    </span>
  );
}

/** Un effet ou une petite bête : la même bande de quatre poses, dans un cadre à ses proportions. */
export function Vignette({ nom, className = '' }: { readonly nom: keyof typeof TAILLES; readonly className?: string }): ReactElement {
  const [largeur, hauteur] = TAILLES[nom];
  const dossier = nom === 'plouf' || nom === 'nuage' || nom === 'etoiles' || nom === 'vapeur' ? 'effets' : 'betes';
  return (
    <svg className={`vignette ${className}`.trim()} data-vignette={nom} viewBox="0 0 100 100" preserveAspectRatio="none"
      style={{ aspectRatio: `${String(largeur)} / ${String(hauteur)}` }} aria-hidden="true" focusable="false">
      <image href={urlAsset(`assets/${dossier}/${nom}.webp`)} width="400" height="100" preserveAspectRatio="none" />
    </svg>
  );
}
