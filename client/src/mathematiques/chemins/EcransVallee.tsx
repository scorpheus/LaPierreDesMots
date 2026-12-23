/** L'entrée de la Vallée, le chemin d'un lieu et la pierre finie. Les mots viennent de `phrases.ts`. */
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { CodeStadeGobi } from '@pierre/partage';
import {
  CHEMINS, ETOILES_PAR_CHEMIN, ETOILES_PAR_PIERRE, PHRASES_VALLEE, PIERRES_PAR_CHEMIN, aToutesLesEtoiles, cheminDe, etoilesDePierre, etoilesDuChemin,
  phraseResteEtoiles, pierreARejouer, pierreOuverte, pierresFiniesDe, prochainePierre,
  type CodeChemin, type PierreFinie,
} from '@pierre/partage/mathematiques';
import { urlAsset } from '../../api/client.js';
import { CadreSceneActivite } from '../../composants/activite/CadreSceneActivite.js';
import { assetDeStadeGobi } from '../../composants/Gobi.js';
import { useEtatJeu } from '../../etat/services.js';
import { EnteteChemin, Etoiles, PaysageChemin, TRACE_ETOILE } from './Cadre.js';
import { Couronne, imageChemin, serie } from './dessins.js';
import { Confettis, ETOILES_PIERRE, useSonsPierre } from './Fete.js';

interface Commun { readonly pierres: readonly PierreFinie[]; readonly stade: CodeStadeGobi; readonly message: ReactNode }

/** Six chemins, tous ouverts : l'enfant choisit. */
export function EntreeVallee({ pierres, stade, message, dernier, pret, surChoix, surRetour }: Commun & {
  /** Faux tant que la progression n'est pas lue : aucune carte ne répond dans le vide. */
  readonly pret: boolean;
  readonly dernier: CodeChemin; readonly surChoix: (chemin: CodeChemin) => void; readonly surRetour: () => void;
}): ReactElement {
  return (
    <main className="ecran-activite ecran-chemin" data-ecran="mathematiques" data-vue-maths="vallee">
      <EnteteChemin vers="carte" libelle="La carte" nom="Revenir à la carte" surRetour={surRetour} chemin={null}
        consigne={PHRASES_VALLEE.choisir} suivi={<p className="chemin-lieu">La Vallée des Nombres</p>} />
      <CadreSceneActivite>
        {message}
        <div className="chemin-portes">
          {CHEMINS.map((c) => { const faites = pierresFiniesDe(pierres, c.code), couronne = aToutesLesEtoiles(pierres, c.code); return (
            <button key={c.code} type="button" className="cible chemin-porte" data-chemin={c.code} disabled={!pret} onClick={() => { surChoix(c.code); }}
              aria-label={`${c.nom}. ${c.invitation}. ${String(faites)} pierre${faites > 1 ? 's' : ''} sur ${String(PIERRES_PAR_CHEMIN)}${couronne ? ', toutes les étoiles' : ''}`}>
              <span className="chemin-porte__vue" style={{ backgroundImage: `url("${imageChemin(c.code)}")` }}>
                <span className="chemin-porte__signe" aria-hidden="true">{c.signe}</span>
                {couronne ? <Couronne gagnee classe="chemin-porte__couronne" /> : null}
                {c.code === dernier ? <img src={urlAsset(assetDeStadeGobi(stade))} alt="" /> : null}
              </span>
              <b>{c.nom}</b><span className="chemin-porte__invitation">{c.invitation}</span>
              <span className="chemin-porte__pas" aria-hidden="true">{serie(PIERRES_PAR_CHEMIN, (i) => <i key={i} data-faite={i < faites ? 'oui' : 'non'} />)}</span>
            </button>); })}
        </div>
      </CadreSceneActivite>
    </main>
  );
}

/** Où se pose chaque pierre, en % de la scène : [debout x, y, couchée x, y]. */
const PLACES = [[62, 86, 13, 80], [27, 74, 28, 50], [66, 62, 44, 76], [30, 50, 59, 47], [68, 38, 74, 74], [38, 25, 89, 44]] as const;

export function EcranChemin({ chemin, pierres, stade, message, surPierre, surRetour }: Commun & {
  readonly chemin: CodeChemin; readonly surPierre: (rang: number) => void; readonly surRetour: () => void;
}): ReactElement {
  const suivante = prochainePierre(pierres, chemin), lieu = cheminDe(chemin), reste = ETOILES_PAR_CHEMIN - etoilesDuChemin(pierres, chemin);
  // Gobi attend près de la pierre à jouer ; le chemin fini, près de celle qui a le plus d'étoiles à prendre.
  const placeGobi = suivante ?? pierreARejouer(pierres, chemin) ?? PIERRES_PAR_CHEMIN - 1;
  return (
    <main className="ecran-activite ecran-chemin" data-ecran="mathematiques" data-vue-maths="chemin" data-chemin={chemin}>
      <EnteteChemin vers="vallee" libelle="La Vallée" nom="Revenir à la Vallée" surRetour={surRetour} chemin={chemin}
        consigne={suivante !== null ? PHRASES_VALLEE.jouer : reste > 0 ? `${phraseResteEtoiles(reste)} Choisis une pierre.` : PHRASES_VALLEE.fini} suivi={<p className="chemin-lieu">{lieu.nom}</p>} />
      <CadreSceneActivite decor={<PaysageChemin chemin={chemin} part={pierresFiniesDe(pierres, chemin) / PIERRES_PAR_CHEMIN} />}>
        {message}
        {suivante === null ? <Couronne gagnee={reste === 0} classe="chemin-pierres__couronne" /> : null}
        <ol className="chemin-pierres">
          {PLACES.map(([xd, yd, xc, yc], rang) => {
            const etoiles = etoilesDePierre(pierres, chemin, rang), etat = etoiles > 0 ? 'finie' : rang === suivante ? 'ici' : 'fermee';
            const gain = etat === 'finie' ? ETOILES_PAR_PIERRE - etoiles : 0;
            return (
              <li key={rang} style={{ '--xd': `${String(xd)}%`, '--yd': `${String(yd)}%`, '--xc': `${String(xc)}%`, '--yc': `${String(yc)}%`, '--cd': xd > 50 ? '-1' : '1', '--cc': xc > 50 ? '-1' : '1' } as CSSProperties}>
                {rang === placeGobi ? <img className="chemin-pierres__gobi" src={urlAsset(assetDeStadeGobi(stade))} alt="" /> : null}
                <button type="button" className="cible chemin-pierre" data-rang={String(rang)} data-etat={etat} disabled={!pierreOuverte(pierres, chemin, rang)}
                  aria-label={`Pierre ${String(rang + 1)}, ${etat === 'finie' ? `réussie${gain === 0 ? '' : `, il reste ${String(gain)} étoile${gain > 1 ? 's' : ''}`}` : etat === 'ici' ? 'à jouer' : 'fermée'}`}
                  onClick={() => { surPierre(rang); }}>{rang + 1}</button>
                {etoiles === 0 ? null : <Etoiles nombre={etoiles} />}
                {gain === 0 ? null : <span className="chemin-pierre__gain" aria-hidden="true">+{gain}<svg viewBox="0 0 48 48"><path d={TRACE_ETOILE} fill="var(--soleil)" stroke="var(--trait)" strokeWidth="4" strokeLinejoin="round" /></svg></span>}
              </li>
            );
          })}
        </ol>
      </CadreSceneActivite>
    </main>
  );
}

/** Toute pierre finie est une réussite : jamais moins d'une étoile, jamais un reproche. */
export function PierreReussie({ chemin, etoiles, message, surContinuer, surEncore }: {
  readonly chemin: CodeChemin; readonly etoiles: number; readonly message: ReactNode; readonly surContinuer: () => void;
  /** Rejoue la même pierre avec d'autres nombres. */
  readonly surEncore: () => void;
}): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  useSonsPierre(etoiles);
  return (
    <main className="ecran-activite ecran-chemin" data-ecran="mathematiques" data-vue-maths="reussite" data-chemin={chemin} data-animations={calme ? 'calmes' : 'vives'}>
      <EnteteChemin vers="chemin" libelle="Le chemin" nom="Revenir au chemin" surRetour={surContinuer} chemin={chemin}
        consigne={etoiles === 3 ? PHRASES_VALLEE.sansAide : PHRASES_VALLEE.bravo} suivi={<p className="chemin-lieu">{cheminDe(chemin).nom}</p>} />
      <CadreSceneActivite decor={<PaysageChemin chemin={chemin} part={1} />}>
        {message}
        <section className="chemin-reussite">
          {calme ? null : <Confettis />}
          <Etoiles nombre={etoiles} arrivee={calme ? undefined : ETOILES_PIERRE} />
          <img className="chemin-gobi-saute" src={imageChemin('gobi-joie')} alt="Gobi est content" />
          <div className="chemin-reussite__suite">
            <button type="button" className="cible cible-primaire" onClick={surContinuer}>Continuer</button>
            <button type="button" className="cible" data-action="encore" onClick={surEncore}>Encore une fois</button>
          </div>
        </section>
      </CadreSceneActivite>
    </main>
  );
}
