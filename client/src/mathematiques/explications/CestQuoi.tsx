/** « C'est quoi ? » : le bouton, la page d'une technique et le carnet qui les réunit toutes. Ne coûte aucune étoile. */
import { useState, type ReactElement, type ReactNode } from 'react';
import { Panneau } from '../../composants/Panneau.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { NOTIONS, notionDe, type CodeNotion } from './notions.js';
import './explications.css';

export const NOM_DU_CARNET = 'C’est quoi ?';

export function BoutonCestQuoi({ surToucher }: { readonly surToucher: () => void }): ReactElement {
  return <button type="button" className="cible cest-quoi" data-cest-quoi="oui" onClick={surToucher}>{NOM_DU_CARNET}</button>;
}

/** Trois dessins, une phrase chacun, et un mot pour l'adulte. Le français et l'anglais s'en servent aussi. */
export function PageExplication({ nom, titre, etapes, grands, surFermer, children }: {
  readonly nom: string; readonly titre: string; readonly etapes: readonly { readonly dessin: ReactNode; readonly texte: string }[];
  readonly grands: string; readonly surFermer: () => void; readonly children?: ReactNode;
}): ReactElement {
  return (
    <Panneau nom={nom} titre={titre} surFermer={surFermer} taille="grand" className="explication">
      <ol className="explication-etapes" data-nombre={String(etapes.length)}>
        {etapes.map(({ dessin, texte }) => <li key={texte}>{dessin}<p><TexteColore texte={texte} /></p></li>)}
      </ol>
      <aside className="explication-grands"><h3>Pour les grands</h3><p>{grands}</p></aside>
      {children}
    </Panneau>
  );
}

/** `depart` : la technique de l'exercice en cours ; `null` ouvre le carnet. On passe de l'un à l'autre. */
export function CestQuoi({ depart, surFermer }: { readonly depart: CodeNotion | null; readonly surFermer: () => void }): ReactElement {
  const [code, fixerCode] = useState(depart);
  if (code === null) return (
    <Panneau nom="carnet-maths" titre={NOM_DU_CARNET} surFermer={surFermer} taille="grand" className="explication">
      <div className="explication-carnet">
        {NOTIONS.map((n) => (
          <button key={n.code} type="button" className="cible explication-porte" data-notion={n.code} onClick={() => { fixerCode(n.code); }}>
            <b aria-hidden="true">{n.signe}</b><span>{n.nom}</span>
          </button>
        ))}
      </div>
    </Panneau>
  );
  const { titre, etapes, grands } = notionDe(code);
  return (
    <PageExplication key={code} nom={`notion-${code}`} titre={titre} etapes={etapes} grands={grands} surFermer={surFermer}>
      <button type="button" className="cible explication-toutes" data-toutes="oui" onClick={() => { fixerCode(null); }}>Toutes les explications</button>
    </PageExplication>
  );
}
