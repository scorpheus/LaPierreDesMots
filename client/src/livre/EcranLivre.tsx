/**
 * LE LIVRE DES HISTOIRES. Contrat : Docs/livre-des-histoires-2026-12-31.md.
 *
 * Chaque lieu fini ouvre son histoire. L'enfant est le héros : il lit, il choisit, et l'histoire s'en souvient.
 * Rien ne se rate : une fin trouvée se colle dans le livre, et on relit pour trouver les autres.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { EtatMonde, Profil } from '@pierre/partage';
import type { HistoireLivre, PasLivre, PortApiLivre } from '@pierre/partage/livre';
import { apiLivre, lireMonde } from '../api/client.js';
import { Panneau } from '../composants/Panneau.js';
import { ecranDiffere } from '../ecrans/ecrans-differes.js';
import { useEtatJeu } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { HISTOIRES, couvertureDe, estOuverte, finsDe, nomDuLieu } from './histoires.js';
import { FinsTrouvees, Lecture } from './Lecture.js';
import { Scene } from './Scene.js';
import { NIVEAUX, TEXTES_LIVRE, compteFins } from './textes.js';
import { useLivre } from './use-livre.js';
import './livre.css';

const ToutesLesPages = ecranDiffere(async () => (await import('./ToutesLesPages.js')).ToutesLesPages);

export interface ProprietesEcranLivre {
  readonly profil: Pick<Profil, 'id'>;
  readonly api?: PortApiLivre;
  /** Injecté par les tests ; chargé sinon. */
  readonly monde?: EtatMonde | null;
  /** L'essai du parent : toutes les histoires ouvertes, et toutes leurs pages à relire. */
  readonly pourParent?: boolean;
  readonly libelleRetour?: string;
  readonly surRetour: () => void;
}
type Vue = { readonly nom: 'rayon' } | { readonly nom: 'couverture' | 'pages'; readonly histoire: HistoireLivre }
  | { readonly nom: 'lecture'; readonly histoire: HistoireLivre; readonly depart: readonly PasLivre[]; readonly retour: Vue };
const RAYON: Vue = { nom: 'rayon' };

export function EcranLivre({ profil, api = apiLivre, monde: mondeInjecte = null, pourParent = false, libelleRetour = 'La carte', surRetour }: ProprietesEcranLivre): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const idProfil = String(profil.id);
  const { etat, probleme, garder, reessayer } = useLivre(idProfil, api);
  const requeteMonde = useQuery({ queryKey: ['monde', idProfil], queryFn: () => lireMonde(profil.id), enabled: mondeInjecte === null && !pourParent });
  const monde = mondeInjecte ?? requeteMonde.data ?? null;
  const [vue, fixerVue] = useState<Vue>(RAYON);
  useEffect(() => { if (pourParent) void ToutesLesPages.preload(); }, [pourParent]);
  const ouverte = (h: HistoireLivre): boolean => pourParent || estOuverte(h, monde) || (etat?.fins[h.code] ?? []).length > 0;
  const lire = (histoire: HistoireLivre, depart: readonly PasLivre[], retour: Vue = RAYON): void => { fixerVue({ nom: 'lecture', histoire, depart, retour }); };
  const message = probleme === null ? null : (
    <div className="livre-message" role="alert">
      <p>{probleme === 'lecture' ? TEXTES_LIVRE.panneLecture : TEXTES_LIVRE.panneEcriture}</p>
      <button type="button" className="cible" onClick={() => { reessayer(); if (requeteMonde.isError) void requeteMonde.refetch(); }}>Réessayer</button>
    </div>
  );

  if (vue.nom === 'lecture') {
    const { histoire, depart, retour } = vue;
    return <>
      <Lecture key={`${histoire.code}-${depart.join(' ')}`} histoire={histoire} depart={depart} finsTrouvees={etat?.fins[histoire.code] ?? []}
        surGarder={(pas, fin) => { garder({ histoire: histoire.code, pas, fin }); }} surFermer={() => { fixerVue(retour); }} />
      {message}
    </>;
  }
  if (vue.nom === 'pages') return <ToutesLesPages histoire={vue.histoire} surFermer={() => { fixerVue({ nom: 'couverture', histoire: vue.histoire }); }} surLire={(pas) => { lire(vue.histoire, pas, vue); }} />;

  const attente = etat === null || (!pourParent && monde === null);
  const consigne = attente ? '' : HISTOIRES.some(ouverte) ? TEXTES_LIVRE.choisir : TEXTES_LIVRE.aucune;
  const marque = vue.nom === 'couverture' ? etat?.marquePages[vue.histoire.code] ?? [] : [];
  return (
    <main className="ecran-livre livre-rayon" data-ecran="livre" data-animations={calme ? 'calmes' : 'vives'} aria-busy={attente && probleme === null ? 'true' : undefined}>
      <header className="livre-entete">
        <button type="button" className="cible" data-vers="carte" onClick={surRetour}><span aria-hidden="true">←</span> {libelleRetour}</button>
        <div><h1>{TEXTES_LIVRE.titre}</h1>{consigne === '' ? null : <p aria-live="polite"><TexteColore texte={consigne} /></p>}</div>
      </header>
      {message}
      {attente ? null : <ul className="livre-couvertures">
        {HISTOIRES.map((h) => {
          const libre = ouverte(h), trouvees = etat.fins[h.code]?.length ?? 0, enCours = etat.marquePages[h.code] !== undefined;
          return <li key={h.code}>
            <button type="button" className="cible livre-couverture" data-histoire={h.code} data-ouverte={libre ? 'oui' : 'non'} disabled={!libre} onClick={() => { fixerVue({ nom: 'couverture', histoire: h }); }}>
              {enCours && libre ? <span className="livre-ruban" aria-hidden="true" /> : null}
              <Scene image={couvertureDe(h).image} />
              <span className="livre-couverture__titre">{h.titre}</span>
              {libre ? <span className="livre-couverture__etat">{enCours ? 'Continue ta lecture' : compteFins(trouvees, finsDe(h).length)}</span>
                : <span className="livre-couverture__etat">Finis {nomDuLieu(h)}</span>}
            </button>
          </li>;
        })}
      </ul>}
      {vue.nom !== 'couverture' || etat === null ? null : <Panneau nom="couverture" titre={vue.histoire.titre} taille="grand" className="livre-ouverture" surFermer={() => { fixerVue(RAYON); }}>
        <div className="livre-ouverture__image"><Scene image={couvertureDe(vue.histoire).image} vivante /></div>
        <div className="livre-ouverture__mots">
          <p className="livre-niveau" data-niveau={String(vue.histoire.niveau)}>{NIVEAUX[vue.histoire.niveau]}</p>
          <p className="livre-dire"><TexteColore texte={vue.histoire.accroche} /></p>
          <div className="livre-choix">
            {marque.length === 0 ? null : <button type="button" className="cible livre-choisir" data-continuer="oui" onClick={() => { lire(vue.histoire, marque); }}>Je continue</button>}
            <button type="button" className={`cible ${marque.length === 0 ? 'livre-choisir' : 'livre-doux'}`} data-commencer="oui" onClick={() => { lire(vue.histoire, []); }}>{marque.length === 0 ? 'Je lis' : 'Je lis depuis le début'}</button>
            {!pourParent ? null : <button type="button" className="cible livre-doux" data-toutes-les-pages="oui" onClick={() => { fixerVue({ nom: 'pages', histoire: vue.histoire }); }}>Voir toutes les pages</button>}
          </div>
        </div>
        <FinsTrouvees histoire={vue.histoire} trouvees={etat.fins[vue.histoire.code] ?? []} />
      </Panneau>}
    </main>
  );
}
