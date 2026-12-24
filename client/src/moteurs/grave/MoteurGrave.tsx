/**
 * `MoteurGrave` — « Réveille les dessins de pierre », T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Le dessin dort, gris, sur son socle. Le mot est sur la dalle, avec ses trous ; les lettres attendent devant.
 * L'enfant touche une lettre, ou la tire jusqu'au mot : la réponse est immédiate, aucun bouton ne valide. Le mot
 * complet réveille le dessin. Le mot entier n'est écrit nulle part avant : la devinette de la règle jaune et le
 * dessin disent lequel c'est. Un mot sans dessin garde la devinette, et le socle porte une pierre fermée.
 *
 * Il ne décide de RIEN de la règle : elle vit dans `moteurGrave` (`partage`). Une lettre va dans le premier trou
 * vide ; quand tous le sont, le réducteur passe de lui-même au mot suivant.
 *
 * Aucun `data-etat="echec"` (R14), aucune prise sous 64 px (R16), et le texte à lire ne bouge pas.
 */
import { useEffect, useMemo, useRef } from 'react';
import type { ReactElement } from 'react';

import { expliquerRefusGrave } from '@pierre/partage';
import type { ActionGrave, ContenuGrave, EtatGrave } from '@pierre/partage';

import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { LieuDuJeu, Place } from '../../scene-jeu/LieuDuJeu.js';
import { CibleDeDepot, ZoneDeGlisser, useJetonGlissable } from '../commun/glisser.js';
import { useDerniereAllumee } from '../commun/mise-en-scene.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import type { ProprietesMoteur } from '../types.js';
import { DessinDuMot, Souvenirs, aUnDessin, usePrechargerDessins } from '../../scene-jeu/DessinDuMot.js';
import { MotATrous } from './MotATrous.js';
import { PLACES_PETIT_ECRAN, lieuGrave } from './lieux.js';
import { usePetitEcran } from '../../scene-jeu/petit-ecran.js';
import { useRegionsRallumees, useReussite } from '../../scene-jeu/reussite.js';
import './grave.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** La largeur d'un dessin déjà réveillé, en pour cent du lieu. */
const LARGEUR_SOUVENIR = 9;

/** La zone d'accueil unique : le mot. C'est le premier trou vide qui reçoit la lettre. */
const ZONE_DU_MOT = 'mot-a-completer';

/** Une lettre, qui se touche et qui se tire : les deux gestes, une seule action. */
function LettreSaisissable({ cle, aidee, essayee, surTap }: {
  readonly cle: string;
  readonly aidee: boolean;
  readonly essayee: boolean;
  readonly surTap: (evenement: { clientX: number; clientY: number }) => void;
}): ReactElement {
  const prise = useJetonGlissable(cle);
  return (
    <button
      {...prise.attributs}
      {...prise.ecouteurs}
      ref={prise.brancher}
      type="button"
      {...ROLE_REPONSE}
      className={aidee ? 'cible grave-lettre aide-cible' : 'cible grave-lettre'}
      data-lettre={cle}
      data-essayee={essayee ? 'oui' : 'non'}
      data-glisse={prise.enVol ? 'oui' : 'non'}
      style={prise.style}
      onClick={surTap}
    >
      <TexteColore texte={cle} />
    </button>
  );
}

export function MoteurGrave(
  { contenu, habillage, etat, emettre, services, animationsDesactivees }: ProprietesMoteur<ContenuGrave, EtatGrave, ActionGrave>,
): ReactElement {
  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  const lieu = lieuGrave(String(habillage.id));
  const petit = usePetitEcran();
  const places = petit ? PLACES_PETIT_ECRAN : lieu;
  const { rang: rangMontre, enCours } = useReussite(etat.indexEtape, etat.termineMs !== null, animationsDesactivees);
  const consigne = contenu.consignes[rangMontre] ?? null;
  const etape = etat.etapes[rangMontre];
  const trouCourant = enCours ? null : (consigne?.trous.find((trou) => etape?.restantes.includes(trou.id) === true) ?? null);

  /** L'aide ne désigne une lettre que si l'enfant l'a DEMANDÉE, jamais au palier automatique (R53). */
  const aideReclamee = etat.aide !== null && etape !== undefined && etape.aideDemandee !== 'aucune';

  // --- le retour sensoriel --------------------------------------------------
  const serie = useRef(0);
  const nbAcquis = Object.keys(etat.acquis).length;
  const precedents = useRef(nbAcquis);
  const origine = useRef<readonly [number, number]>([0, 0]);
  useEffect(() => {
    if (nbAcquis > precedents.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    precedents.current = nbAcquis;
  }, [nbAcquis, services]);

  // --- l'erreur : la lettre se lit dans son trou, puis le trou revient (T81, T89) --------------
  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  useEffect(() => {
    if (marque === 0) return;
    serie.current = 0;
    services.retour.reinitialiserSerie();
    void services.retour.depotRefuse();
  }, [marque, services]);
  const explication = refus === null ? null : expliquerRefusGrave(contenu, etat);
  const gobiParle = useExplicationRefus(explication?.texte ?? null, marque);
  const unInstant = useUnInstant(marque, DUREE_ERREUR_MS);
  const essai = unInstant && refus !== null && explication !== null && explication.trou !== null
    ? { trou: explication.trou, lettre: refus.lettre ?? '' } : null;

  const graver = (lettre: string, point: { clientX: number; clientY: number }): void => {
    if (enCours) return;
    origine.current = [point.clientX, point.clientY];
    emettre({ type: 'graver', lettre });
  };

  // --- le décor reprend ses couleurs --------------------------------------------------------------
  const listes = useMemo(() => contenu.consignes.map((c) => c.trous.map((t) => t.id)), [contenu.consignes]);
  const allumees = useRegionsRallumees(habillage, listes, etat.acquis);
  const derniere = useDerniereAllumee(allumees);
  usePrechargerDessins(useMemo(() => contenu.consignes.map((c) => c.mot), [contenu.consignes]));

  const mot = consigne?.mot ?? '';
  const scene = (
    <div className="grave-scene" data-zone-jeu="grave" data-matiere={lieu.matiere} data-reussite={enCours ? 'oui' : 'non'}>
      <SceneDecor habillage={habillage} allumees={allumees} derniere={derniere}
        animationsDesactivees={animationsDesactivees} ajustement={petit ? 'couvrir' : 'contenir'} />
      <LieuDuJeu secousse={marque} plein={petit} animationsDesactivees={animationsDesactivees}>
        <Souvenirs mots={contenu.consignes.slice(0, rangMontre).map((c) => c.mot)} places={lieu.souvenirs} largeur={LARGEUR_SOUVENIR} />
        {/* Le socle et ce qui y dort. Une clé par mot : le suivant ne se « rendort » pas sous les yeux. */}
        <Place key={mot} point={places.socle} largeur={places.largeur} ancre="pied" ordre={2} className="grave-socle"
          data-dormeur={aUnDessin(mot) ? 'dessin' : 'pierre-fermee'} data-reveille={enCours ? 'oui' : 'non'}>
          <span className={enCours ? 'grave-dormeur lieu-hop' : 'grave-dormeur'}>
            {aUnDessin(mot) ? <DessinDuMot mot={mot} vivant={enCours} />
              : <span className="grave-pierre-fermee" aria-hidden="true">{enCours ? '!' : '?'}</span>}
          </span>
        </Place>
        {/* Le mot reçoit la lettre tirée ; elle va dans le premier trou vide, comme une lettre touchée. */}
        <Place point={places.mot} ordre={3}>
          <CibleDeDepot id={ZONE_DU_MOT}>
            {(accueil) => (
              <div ref={accueil.brancher} className="grave-dalle" data-mot-central="oui" data-corps-minimal="48" role="group"
                aria-label="Le mot à compléter" data-essai={essai === null ? 'non' : 'oui'} data-reussi={enCours ? 'oui' : 'non'}
                data-survolee={accueil.survolee ? 'oui' : 'non'}>
                {consigne === null ? null : (
                  <MotATrous consigne={consigne} clavier={contenu.clavier} acquis={etat.acquis} courant={trouCourant?.id ?? null} essai={essai} />
                )}
              </div>
            )}
          </CibleDeDepot>
        </Place>
        <Place point={places.lettres} ordre={4}>
          <div data-plateau="clavier" className="grave-clavier">
            {(etape?.ordreClavier ?? contenu.clavier).map((cle) => (
              <LettreSaisissable key={cle} cle={cle} essayee={essai?.lettre === cle}
                aidee={aideReclamee && trouCourant?.attendu === cle}
                surTap={(evenement) => { graver(cle, evenement); }} />
            ))}
          </div>
        </Place>
      </LieuDuJeu>
      <p role="status" aria-live="polite" data-annonce="coloriage" className="grave-pour-lecteur">
        {derniere === null ? '' : 'Le décor reprend ses couleurs.'}
      </p>
    </div>
  );

  return (
    <ZoneDeGlisser
      surDepot={(lettre) => {
        // Même action que le toucher ; l'origine du retour est le mot, là où la lettre arrive.
        const boite = document.querySelector('[data-moteur="grave"] [data-mot-central]')?.getBoundingClientRect();
        graver(lettre, {
          clientX: boite === undefined ? 0 : boite.left + boite.width / 2,
          clientY: boite === undefined ? 0 : boite.top + boite.height / 2,
        });
      }}
    >
      <DispositionMoteur
        moteur="grave"
        data-habillage={habillage.id}
        data-termine={etat.termineMs === null ? 'non' : 'oui'}
        data-aide={etat.niveauAide}
        data-etape={etape?.identifiant ?? ''}
        data-regions-allumees={String(allumees.length)}
        regle={consigne === null ? undefined : (
          <RegleDuMoment moteur="grave" cle={rangMontre} texte={consigne.texte} animationsDesactivees={animationsDesactivees} />
        )}
        scene={scene}
        pied={(
          <>
            <RepereEtape moteur="grave" rang={rangMontre + 1} total={etat.etapes.length} animationsDesactivees={animationsDesactivees} />
            <p role="status" aria-live="polite" data-refus-texte={explication === null ? 'non' : 'oui'}
              className={gobiParle ? 'grave-pour-lecteur' : 'grave-refus'}>
              {gobiParle || explication === null ? '' : <TexteColore texte={explication.texte} />}
            </p>
          </>
        )}
      />
    </ZoneDeGlisser>
  );
}
