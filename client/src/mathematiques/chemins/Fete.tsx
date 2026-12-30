/**
 * LES FÊTES DES CHEMINS (T74 et T75, parent, 23 déc. 2026) : « faut une petite célébration. Il y a pas
 * le petit son qui va avec », et pour les six pierres « une petite célébration juste pour montrer que tu
 * as tout fait ».
 *
 *   - une pierre finie : le son de fin du français, puis ses étoiles une à une, chacune avec sa note ;
 *   - un chemin fini : les six pierres se comptent en montant, puis le grand son, Gobi et les confettis ;
 *   - ce qui se lit et ce qui se touche ne bouge pas, et tout répond dès la première image ;
 *   - animations coupées : le son d'arrivée seul, tout est déjà en place.
 */
import { useEffect, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import {
  ETOILES_PAR_CHEMIN, PHRASES_VALLEE, PIERRES_PAR_CHEMIN, cheminDe, etoilesDePierre, etoilesDuChemin, numeroDePierre, phraseJouerPierre, phraseResteEtoiles, pierreARejouer,
  type CodeChemin, type PierreFinie,
} from '@pierre/partage/mathematiques';
import { CadreSceneActivite } from '../../composants/activite/CadreSceneActivite.js';
import { useEtatJeu, useServices } from '../../etat/services.js';
import { PARTICULES_MAX } from '../../gamefeel/particules.js';
import { jouerEffet } from '../../services/audio-tone.js';
import { EnteteChemin, Etoiles, PaysageChemin, TRACE_ETOILE } from './Cadre.js';
import { Couronne, imageChemin, serie, variables } from './dessins.js';

/** L'arrivée des étoiles d'une pierre. Le dessin et le son lisent les mêmes délais. */
export const ETOILES_PIERRE = { debutMs: 450, pasMs: 300 } as const;
/** Sur la fête du chemin, les six pierres se comptent l'une après l'autre, puis vient le grand moment. */
const PIERRE_CHEMIN = { debutMs: 300, pasMs: 240, etoileMs: 60 } as const;
const GRAND_MOMENT_MS = PIERRE_CHEMIN.debutMs + PIERRES_PAR_CHEMIN * PIERRE_CHEMIN.pasMs + 150;
/** Chaque étoile sonne deux demi-tons plus haut : la fête monte, comme une série de bonnes réponses. */
const MONTEE = 2;

const programmer = (actions: readonly (readonly [delaiMs: number, action: () => void])[]): (() => void) => {
  const attentes = actions.map(([delaiMs, action]) => window.setTimeout(action, delaiMs));
  return () => { for (const attente of attentes) window.clearTimeout(attente); };
};

export function useSonsPierre(etoiles: number): void {
  const { audio } = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  useEffect(() => {
    jouerEffet(audio, 'fin-noeud');
    if (calme) return undefined;
    return programmer(serie(etoiles, (i) => [ETOILES_PIERRE.debutMs + i * ETOILES_PIERRE.pasMs, () => { jouerEffet(audio, 'etoile', { demiTons: i * MONTEE }); }] as const));
  }, [audio, calme, etoiles]);
}
function useSonsChemin(): void {
  const { audio, retour } = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  useEffect(() => {
    const grandSon = (): void => { void retour.palierFranchi('rare'); };
    if (calme) { grandSon(); return undefined; }
    return programmer([
      ...serie(PIERRES_PAR_CHEMIN, (i) => [PIERRE_CHEMIN.debutMs + i * PIERRE_CHEMIN.pasMs, () => { jouerEffet(audio, 'etoile', { demiTons: i * MONTEE }); }] as const),
      [GRAND_MOMENT_MS, grandSon],
    ]);
  }, [audio, calme, retour]);
}

const TEINTES = ['var(--soleil)', 'var(--lagon)', 'var(--menthe)', 'var(--framboise)'];
/** Une pluie légère, toujours la même : elle dépend du rang, pas du hasard. */
export function Confettis({ debutMs = 0, fois = 1 }: { readonly debutMs?: number; readonly fois?: number }): ReactElement {
  return (
    <div className="chemin-confettis" aria-hidden="true">
      {serie(PARTICULES_MAX, (i) => <i key={i} style={variables({
        '--x': `${String(3 + (i * 37) % 95)}%`, '--teinte': TEINTES[i % TEINTES.length]!, '--delai': `${String(debutMs + (i * 5) % 14 * 70)}ms`,
        '--duree': `${String(1700 + (i % 4) * 260)}ms`, '--vent': `${String((i % 5 - 2) * 26)}px`, '--tours': `${String((i % 2 === 0 ? 1 : -1) * (260 + i * 30))}deg`, '--fois': String(fois),
      })} />)}
    </div>
  );
}

/** Les six pierres sont finies, ou les dix-huit étoiles viennent d'être gagnées. */
export function CheminFini({ chemin, pierres, message, surContinuer, surVallee, surPierre }: {
  readonly chemin: CodeChemin; readonly pierres: readonly PierreFinie[]; readonly message: ReactNode;
  readonly surContinuer: () => void; readonly surVallee: () => void;
  /** Rejoue une pierre avec d'autres nombres. */
  readonly surPierre: (rang: number) => void;
}): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  useSonsChemin();
  const total = etoilesDuChemin(pierres, chemin), aRejouer = pierreARejouer(pierres, chemin), couronne = aRejouer === null;
  const grandMoment = { '--delai': `${String(GRAND_MOMENT_MS)}ms` } as CSSProperties;
  return (
    <main className="ecran-activite ecran-chemin" data-ecran="mathematiques" data-vue-maths="chemin-fini" data-chemin={chemin}
      data-etoiles-total={String(total)} data-couronne={couronne ? 'oui' : 'non'} data-animations={calme ? 'calmes' : 'vives'}>
      <EnteteChemin vers="chemin" libelle="Le chemin" nom="Revenir au chemin" surRetour={surContinuer} chemin={chemin}
        consigne={couronne ? PHRASES_VALLEE.toutesLesEtoiles : PHRASES_VALLEE.cheminFini} suivi={<p className="chemin-lieu">{cheminDe(chemin).nom}</p>} />
      <CadreSceneActivite decor={<PaysageChemin chemin={chemin} part={1} />}>
        {message}
        <section className="chemin-reussite chemin-fete">
          {calme ? null : <Confettis debutMs={GRAND_MOMENT_MS} fois={couronne ? 3 : 2} />}
          <ol className="chemin-fete__pierres">
            {serie(PIERRES_PAR_CHEMIN, (rang) => <li key={rang}><b>{numeroDePierre(chemin, rang)}</b>
              <Etoiles nombre={etoilesDePierre(pierres, chemin, rang)} arrivee={calme ? undefined : { debutMs: PIERRE_CHEMIN.debutMs + rang * PIERRE_CHEMIN.pasMs, pasMs: PIERRE_CHEMIN.etoileMs }} /></li>)}
          </ol>
          <div className="chemin-fete__milieu">
            <img className="chemin-gobi-saute" style={grandMoment} src={imageChemin('gobi-joie')} alt="Gobi est content" />
            <div>
              <span className={couronne ? 'chemin-couronne-arrive' : ''} style={grandMoment}><Couronne gagnee={couronne} /></span>
              <p className="chemin-fete__total" role="img" aria-label={`${String(total)} étoiles sur ${String(ETOILES_PAR_CHEMIN)}`}>
                {total} <svg viewBox="0 0 48 48" aria-hidden="true"><path d={TRACE_ETOILE} fill="var(--soleil)" stroke="var(--trait)" strokeWidth="4" strokeLinejoin="round" /></svg> sur {ETOILES_PAR_CHEMIN}
              </p>
            </div>
          </div>
          <p className="chemin-fete__phrase">{couronne ? PHRASES_VALLEE.autresNombres : phraseResteEtoiles(ETOILES_PAR_CHEMIN - total)}</p>
          <div className="chemin-reussite__suite">
            {couronne ? <>
              <button type="button" className="cible cible-primaire" onClick={surContinuer}>{PHRASES_VALLEE.jouerEncore}</button>
              <button type="button" className="cible" data-action="autre-chemin" onClick={surVallee}>{PHRASES_VALLEE.autreChemin}</button>
            </> : <>
              <button type="button" className="cible cible-primaire" data-action="pierre-a-rejouer" onClick={() => { surPierre(aRejouer); }}>{phraseJouerPierre(numeroDePierre(chemin, aRejouer))}</button>
              <button type="button" className="cible" onClick={surContinuer}>Continuer</button>
            </>}
          </div>
        </section>
      </CadreSceneActivite>
    </main>
  );
}
