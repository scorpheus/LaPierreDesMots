/** Pour le parent : tout ce qu'une histoire peut raconter, et la lecture qui reprend à n'importe quelle page. */
import { useMemo, useState, type ReactElement } from 'react';
import { cheminsVersPages, pageDe, type ChoixLivre, type HistoireLivre, type PageLivre, type PasLivre } from '@pierre/partage/livre';
import { Scene } from './Scene.js';
import { majuscule } from './textes.js';

/** « avec la loupe et sans le gant », pour dire une condition en français. */
function dire(h: HistoireLivre, si: string): string {
  return si.split('|').map((groupe) => groupe.split('&').map((brut) => {
    const non = brut.trim().startsWith('!'), nom = brut.trim().replace('!', '');
    if (nom.startsWith('vu:')) return `${non ? 'pas encore passé par' : 'déjà passé par'} la page ${String(pageDe(h, nom.slice(3)).numero)}`;
    if (nom.startsWith('laisse:')) return `${non ? 'sans avoir laissé' : 'après avoir laissé'} ${h.memoire[nom.slice(7)]?.nom ?? nom}`;
    const chose = h.memoire[nom];
    return chose?.genre === 'souvenir' ? `${non ? 'pas ' : ''}${chose.nom}` : `${non ? 'sans' : 'avec'} ${chose?.nom ?? nom}`;
  }).join(' et ')).join(', ou ');
}

function Fiche({ h, p, surLire, surAller }: { readonly h: HistoireLivre; readonly p: PageLivre; readonly surLire: (() => void) | undefined; readonly surAller: (code: string) => void }): ReactElement {
  const suite = (cle: string, texte: string, { vers, si, gagne = [], perd = [] }: Omit<ChoixLivre, 'texte'>): ReactElement => <li key={cle}>
    {si === undefined ? null : <i>Seulement {dire(h, si)}. </i>}{texte}{' '}
    {[...gagne.map((x) => [x, 'On gagne'] as const), ...perd.map((x) => [x, 'On donne'] as const)].filter(([x]) => h.memoire[x]?.genre !== 'souvenir').map(([x, quoi]) => <b key={x}>{quoi} {h.memoire[x]?.nom}. </b>)}
    <button type="button" className="cible livre-doux" onClick={() => { surAller(vers); }}>Page {pageDe(h, vers).numero}</button>
  </li>;
  return (
    <article className="livre-fiche" id={`livre-page-${p.code}`} data-fiche={p.code}>
      <Scene image={p.image} />
      <h2>{p.numero}. {p.titre}</h2>
      {p.texte.map((l, rang) => <p key={rang}>{typeof l === 'string' ? l : <>{l.si === undefined ? null : <i>{majuscule(dire(h, l.si))} : </i>}{l.t}</>}</p>)}
      {p.fin === undefined ? null : <p><b>{p.fin.cachee === true ? 'Fin cachée' : 'Fin'} : {p.fin.nom}</b></p>}
      <ul>
        {p.enigme === undefined ? null : suite('e', `Énigme : ${p.enigme.question} Réponse : ${p.enigme.bonne}.`, p.enigme)}
        {(p.choix ?? []).map((c, rang) => suite(String(rang), c.texte, c))}
      </ul>
      {surLire === undefined ? null : <button type="button" className="cible livre-choisir" data-lire-ici={p.code} onClick={surLire}>Lire à partir d’ici</button>}
    </article>
  );
}

export function ToutesLesPages({ histoire: h, surLire, surFermer }: { readonly histoire: HistoireLivre; readonly surLire: (pas: readonly PasLivre[]) => void; readonly surFermer: () => void }): ReactElement {
  const [fins, fixerFins] = useState(false);
  const chemins = useMemo(() => cheminsVersPages(h), [h]);
  const aller = (code: string): void => {
    fixerFins(false);
    requestAnimationFrame(() => { document.getElementById(`livre-page-${code}`)?.scrollIntoView(); });
  };
  return (
    <main className="ecran-livre livre-pages" data-ecran="livre" data-vue="pages">
      <header className="livre-entete">
        <button type="button" className="cible" data-fermer-pages="oui" onClick={surFermer}><span aria-hidden="true">←</span> La couverture</button>
        <h1>{h.titre}</h1>
        <button type="button" className="cible" aria-pressed={fins} data-seulement-fins="oui" onClick={() => { fixerFins(!fins); }}>{fins ? 'Toutes les pages' : 'Seulement les fins'}</button>
      </header>
      <p className="livre-verite">Ce qui s’est vraiment passé : {h.verite}</p>
      <div className="livre-fiches">
        {h.pages.filter((p) => !fins || p.fin !== undefined).map((p) => {
          const pas = chemins.get(p.code);
          return <Fiche key={p.code} h={h} p={p} surAller={aller} surLire={pas === undefined ? undefined : () => { surLire(pas); }} />;
        })}
      </div>
    </main>
  );
}
