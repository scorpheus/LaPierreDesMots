/** Ce que la Cabane et la Montgolfière partagent : le cadre d'une page, l'aperçu d'une grille, la fin. */
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CodeStadeGobi, Profil } from '@pierre/partage';
import type { GrilleMots } from '@pierre/partage/mots-croises';
import { ROLE_QUESTION } from '../activite/Question.js';
import { lireMonde, urlAsset } from '../api/client.js';
import { CadreSceneActivite } from '../composants/activite/CadreSceneActivite.js';
import { EnteteActivite } from '../composants/activite/EnteteActivite.js';
import { useEtatJeu } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { Etoiles, PaysageGris } from '../mathematiques/chemins/Cadre.js';
import { Confettis, ETOILES_PIERRE, useSonsPierre } from '../mathematiques/chemins/Fete.js';
import { BoutonCestQuoi } from '../mathematiques/explications/CestQuoi.js';
import type { Grilles } from './use-grilles.js';
import '../mathematiques/chemins/chemins.css';
import './mots-croises.css';

/** Le cadre d'un écran de ces deux lieux. Son nom s'écrit en toutes lettres : l'inventaire des écrans se lit dans le code. */
export function CadreMots({ ecran, ...reste }: ComponentProps<'main'> & { readonly ecran: Lieu['ecran'] } & { readonly [repere: `data-${string}`]: string }): ReactElement {
  return ecran === 'anglais'
    ? <main className="ecran-activite ecran-chemin" data-ecran="anglais" {...reste} />
    : <main className="ecran-activite ecran-chemin" data-ecran="mots-croises" {...reste} />;
}
export interface Lieu { readonly ecran: 'mots-croises' | 'anglais'; readonly vers: 'carte' | 'cabane' | 'montgolfiere'; readonly libelle: string; readonly decor: string; readonly surRetour: () => void; readonly surCestQuoi: () => void }

export function EnteteMots({ lieu, consigne, suivi, brancherRegle }: { readonly lieu: Lieu; readonly consigne: string; readonly suivi?: ReactNode; readonly brancherRegle?: (noeud: HTMLElement | null) => void }): ReactElement {
  return (
    <EnteteActivite className="barre-consigne" destination={lieu.vers} libelleRetour={lieu.libelle} nomRetour={lieu.libelle} surRetour={lieu.surRetour} decor={lieu.decor}
      {...(brancherRegle === undefined ? {} : { brancherRegle })} progression={<div className="entete-suivi">{suivi}<BoutonCestQuoi surToucher={lieu.surCestQuoi} /></div>}>
      <p className="activite-consigne-texte" {...ROLE_QUESTION}><TexteColore texte={consigne} /></p>
    </EnteteActivite>
  );
}

/** Une page sans Gobi : le choix d'une grille, le choix d'une leçon, la fin. */
export function PageMots({ lieu, vue, consigne, part, attente = false, children }: { readonly lieu: Lieu; readonly vue: string; readonly consigne: string; readonly part: number; readonly attente?: boolean; readonly children: ReactNode }): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  return (
    <CadreMots ecran={lieu.ecran} data-vue-mots={vue} data-animations={calme ? 'calmes' : 'vives'} aria-busy={attente ? 'true' : undefined}>
      <EnteteMots lieu={lieu} consigne={consigne} />
      <CadreSceneActivite decor={<PaysageGris url={urlAsset(lieu.decor)} part={part} />}>{children}</CadreSceneActivite>
    </CadreMots>
  );
}

export function MessageMots({ grilles: { probleme, reessayer } }: { readonly grilles: Grilles }): ReactElement | null {
  return probleme === null ? null : (
    <div className="chemin-message" role="alert">
      <p>{probleme === 'lecture' ? 'Les grilles ne s’ouvrent pas.' : 'Ta grille n’est pas gardée.'}</p>
      <button type="button" className="cible" onClick={reessayer}>Réessayer</button>
    </div>
  );
}

/** Gobi a la taille qu'il a partout ailleurs. Un essai du parent n'a pas de monde : il montre l'œuf. */
export function useStadeGobi(profil: Pick<Profil, 'id'>): CodeStadeGobi {
  return useQuery({ queryKey: ['monde', String(profil.id)], queryFn: () => lireMonde(profil.id) }).data?.gobi.stade ?? 'oeuf';
}

/** La forme de la grille qui attend, ses dessins à leur place. */
export function ApercuGrille({ grille, image }: { readonly grille: GrilleMots; readonly image: (mot: string) => string }): ReactElement {
  const cases = new Map(grille.mots.flatMap(({ mot, l, c, h }) => [...mot].map((_, i) => { const y = l + (h ? 0 : i), x = c + (h ? i : 0); return [`${String(y)},${String(x)}`, [x, y]] as const; })));
  return (
    <svg className="grille-apercu" viewBox={`0 0 ${String(grille.colonnes * 10)} ${String(grille.lignes * 10)}`} aria-hidden="true">
      {[...cases].map(([k, [x, y]]) => <rect key={k} x={x * 10 + 0.5} y={y * 10 + 0.5} width="9" height="9" rx="1.2" fill="#fffaf0" stroke="var(--trait)" strokeWidth=".9" />)}
      {grille.mots.map(({ mot, l, c, h }) => <image key={mot} href={urlAsset(`assets/${image(mot)}`)} x={(h ? c - 1 : c) * 10} y={(h ? l : l - 1) * 10} width="10" height="10" />)}
    </svg>
  );
}

/** Les mots écrits se relisent, chacun avec son dessin. Les étoiles arrivent une à une, comme partout. */
export function FinDeGrille({ lieu, etoiles, consigne, message, mots, children }: {
  readonly lieu: Lieu; readonly etoiles: number; readonly consigne: string; readonly message: ReactNode;
  readonly mots: readonly { readonly mot: string; readonly dessin: ReactNode; readonly dit: ReactNode }[]; readonly children: ReactNode;
}): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  useSonsPierre(etoiles);
  return (
    <PageMots lieu={lieu} vue="fin" consigne={consigne} part={1}>
      {message}
      <section className="chemin-reussite grille-fin" data-etoiles-gagnees={String(etoiles)}>
        {calme ? null : <Confettis />}
        <Etoiles nombre={etoiles} arrivee={calme ? undefined : ETOILES_PIERRE} />
        <ul className="grille-relire">{mots.map(({ mot, dessin, dit }) => <li key={mot}>{dessin}<span>{dit}</span></li>)}</ul>
        <div className="chemin-reussite__suite">{children}</div>
      </section>
    </PageMots>
  );
}
