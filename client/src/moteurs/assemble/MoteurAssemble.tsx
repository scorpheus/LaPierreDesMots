/**
 * `MoteurAssemble` — « Les pierres qui parlent », T88 (Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * Une devinette, des syllabes à poser sur ce que le décor a dessiné pour elles : les socles de la grotte, les
 * perles du collier, les planches du ponton, les wagons, les cases de l'enseigne (`lieux.ts`). Mot juste : les
 * syllabes se rejoignent, la goutte tombe et la chose apparaît. Mot faux : le lieu secoue, la syllabe retombe,
 * l'enfant recommence tout de suite.
 *
 * Il ne décide de RIEN de la règle : elle vit dans `moteurAssemble` (`partage`). Toucher une syllabe la PREND,
 * sans rien juger ; toucher une place, ou y lâcher la syllabe, émet `poser` avec le rang de la place, dans
 * l'ordre que l'enfant veut (Docs/assemble-pose-par-case-2026-10-12.md).
 *
 * Aucun `data-etat="echec"` (R14), aucune prise sous 64 px (R16), et le texte à lire ne bouge pas.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { expliquerRefusAssemble } from '@pierre/partage';
import type { ActionAssemble, ContenuAssemble, EtatAssemble } from '@pierre/partage';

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
import { DessinDuMot, Souvenirs, aUnDessin } from '../../scene-jeu/DessinDuMot.js';
import { useRegionsRallumees, useReussite } from '../../scene-jeu/reussite.js';
import type { ProprietesMoteur } from '../types.js';
import { urlAsset } from '../../api/client.js';
import { ecartDesPlaces, lieuAssemble, remonteeDeLaPlace } from './lieux.js';
import './assemble.css';

/** Identifiant dnd-kit d'une place : le préfixe, puis son rang (base 0). */
const PREFIXE_CASE = 'case:';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** Les largeurs, en pour cent du lieu : la chose qui apparaît (jamais sous 100 px), puis la même gardée dans le décor. */
const LARGEUR_CHOSE = 'max(19%, 100px)';
const LARGEUR_SOUVENIR = 9;

/** La région que rallume le début déjà écrit d'un mot (T80), en plus de celles de ses syllabes. */
const cleDuDebut = (consigne: string): string => `debut:${consigne}`;

/** Une syllabe de la réserve : elle se touche et elle se tire. */
function SyllabeSaisissable({ cle, libelle, classes, placee, pris, surTap }: {
  readonly cle: string;
  readonly libelle: string;
  readonly classes: readonly string[];
  readonly placee: boolean;
  readonly pris: boolean;
  readonly surTap: () => void;
}): ReactElement {
  const prise = useJetonGlissable(cle, placee);
  return (
    <button
      {...prise.attributs}
      {...prise.ecouteurs}
      ref={prise.brancher}
      type="button"
      {...ROLE_REPONSE}
      className={classes.join(' ')}
      data-bloc={cle}
      data-pose={placee ? 'oui' : 'non'}
      data-pris={pris ? 'oui' : 'non'}
      aria-pressed={pris}
      data-glisse={prise.enVol ? 'oui' : 'non'}
      hidden={placee}
      style={prise.style}
      onClick={surTap}
    >
      <TexteColore texte={libelle} />
    </button>
  );
}

/** Une place du décor : elle reçoit le toucher, le clavier et la syllabe lâchée. */
function PlaceDeSyllabe({ rang, bloc, texte, essai, appelle, montree, remontee, surToucher }: {
  readonly rang: number;
  readonly bloc: string;
  /** La syllabe posée, ou `null` tant que la place est libre. */
  readonly texte: string | null;
  /** La syllabe refusée, montrée un instant. Elle ne remplit pas la place. */
  readonly essai: string | null;
  /** L'enfant tient une syllabe : les places libres se montrent. */
  readonly appelle: boolean;
  /** L'aide demandée désigne cette place. */
  readonly montree: boolean;
  readonly remontee: number;
  readonly surToucher: (rang: number, evenement: { clientX: number; clientY: number }) => void;
}): ReactElement {
  return (
    <CibleDeDepot id={`${PREFIXE_CASE}${String(rang)}`}>
      {(accueil) => (
        <span className="assemble-place" style={{ translate: `0 ${String(-remontee)}cqb` }}>
          <button
            ref={accueil.brancher}
            type="button"
            className="assemble-case"
            data-case={String(rang)}
            data-pleine={texte === null ? 'non' : 'oui'}
            data-appelle={appelle && texte === null ? 'oui' : 'non'}
            data-montree={montree ? 'oui' : 'non'}
            data-survolee={accueil.survolee ? 'oui' : 'non'}
            aria-label={texte === null ? `Place ${String(rang + 1)}, vide` : `Place ${String(rang + 1)} : ${texte}`}
            onClick={(evenement) => { surToucher(rang, evenement); }}
          >
            <span className="assemble-case__syllabe" data-fente={bloc} data-placee={texte === null ? 'non' : 'oui'}>
              {texte === null ? null : <TexteColore texte={texte} />}
            </span>
            {essai === null ? null : (
              <span className="assemble-essai" data-bloc-essaye="oui"><TexteColore texte={essai} /></span>
            )}
          </button>
        </span>
      )}
    </CibleDeDepot>
  );
}

export function MoteurAssemble(
  { contenu, habillage, etat, emettre, services, animationsDesactivees }: ProprietesMoteur<ContenuAssemble, EtatAssemble, ActionAssemble>,
): ReactElement {
  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  const lieu = lieuAssemble(String(habillage.id));
  const { rang: rangMontre, enCours } = useReussite(etat.indexEtape, etat.termineMs !== null, animationsDesactivees);
  const { acquis } = etat;

  // --- le retour sensoriel --------------------------------------------------
  const serie = useRef(0);
  const nbAcquis = Object.keys(acquis).length;
  const precedents = useRef(nbAcquis);
  const origine = useRef<readonly [number, number]>([0, 0]);
  useEffect(() => {
    if (nbAcquis > precedents.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    precedents.current = nbAcquis;
  }, [nbAcquis, services]);

  // --- l'erreur : un « non » bref, et Gobi en parle jusqu'au geste suivant (T81, T89) ---------
  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  useEffect(() => {
    if (marque === 0) return;
    serie.current = 0;
    services.retour.reinitialiserSerie();
    void services.retour.depotRefuse();
  }, [marque, services]);
  const [pose, fixerPose] = useState<{ readonly bloc: string; readonly rang: number } | null>(null);
  /** Le dernier refus que l'enfant a déjà quitté en reprenant une syllabe. */
  const [refusQuitte, fixerRefusQuitte] = useState(0);
  const refusAMontrer = refus !== null && pose !== null && marque !== refusQuitte ? refus : null;
  const explication = refusAMontrer === null || pose === null ? null : expliquerRefusAssemble({
    contenu, indexEtape: etat.indexEtape, acquis: etat.acquis, bloc: pose.bloc, rangCase: pose.rang, motif: refusAMontrer.motif,
  });
  const ditParGobi = useExplicationRefus(explication, marque);
  const unInstant = useUnInstant(marque, DUREE_ERREUR_MS);
  const essai = unInstant && pose !== null && refusAMontrer !== null && refusAMontrer.motif !== 'case-occupee' ? pose : null;

  // --- la syllabe tenue : une sélection d'écran, jamais un acte journalisé ---------------------
  const [prisId, fixerPris] = useState<string | null>(null);

  const consigne = contenu.consignes[rangMontre] ?? null;
  const etape = etat.etapes[rangMontre];
  const solution = consigne?.solution ?? [];
  const libelleDe = useMemo(() => new Map(contenu.blocs.map((b) => [b.id, b.libelle] as const)), [contenu.blocs]);

  const poser = useCallback((bloc: string, rang: number, point: { clientX: number; clientY: number }) => {
    if (enCours) return;
    origine.current = [point.clientX, point.clientY];
    fixerPris(null);
    fixerRefusQuitte(marque);
    fixerPose({ bloc, rang });
    emettre({ type: 'poser', bloc, case: rang });
  }, [enCours, marque, emettre]);

  const prendre = (bloc: string): void => {
    fixerRefusQuitte(marque);
    fixerPris((courant) => (courant === bloc ? null : bloc));
  };

  // --- le décor reprend ses couleurs --------------------------------------------------------------
  const listes = useMemo(() => contenu.consignes.map((c, rang) => [
    ...(etat.etapes[rang]?.ordreAffichage ?? c.solution), ...(c.debut === undefined ? [] : [cleDuDebut(c.id)]),
  ]), [contenu.consignes, etat.etapes]);
  const acquisDuDecor = useMemo(() => ({
    ...acquis,
    // Le début déjà écrit s'allume avec la fin que l'enfant a trouvée.
    ...Object.fromEntries(contenu.consignes
      .filter((c) => c.debut !== undefined && c.solution.every((id) => acquis[id] !== undefined))
      .map((c) => [cleDuDebut(c.id), 'oui'])),
  }), [acquis, contenu.consignes]);
  const allumees = useRegionsRallumees(habillage, listes, acquisDuDecor);
  const derniere = useDerniereAllumee(allumees);

  /** L'aide ne désigne que si l'enfant l'a DEMANDÉE, jamais au palier automatique (R53). */
  const cibleDeLAide = etape === undefined || etape.aideDemandee === 'aucune' || enCours ? null : (etat.aide?.cible ?? null);
  const restantes = solution.filter((id) => acquis[id] === undefined);
  const nbPlaces = solution.length + (consigne?.debut === undefined ? 0 : 1);
  const ecart = ecartDesPlaces(lieu, nbPlaces);

  const scene = (
    <div className="assemble-scene" data-reussite={enCours ? 'oui' : 'non'}>
      <SceneDecor habillage={habillage} allumees={allumees} derniere={derniere}
        animationsDesactivees={animationsDesactivees} ajustement="contenir" />
      <LieuDuJeu secousse={marque} animationsDesactivees={animationsDesactivees}>
        <Souvenirs mots={contenu.consignes.slice(0, rangMontre).map((c) => c.mot)} places={lieu.souvenirs} largeur={LARGEUR_SOUVENIR} />
        <Place point={lieu.rangee} ordre={2} data-plateau="mot">
          <div
            className="assemble-rangee"
            data-fentes="mot"
            data-forme={lieu.forme}
            data-fusion={enCours ? 'oui' : 'non'}
            data-restantes={String(restantes.length)}
            data-sans-dessin={consigne === null || aUnDessin(consigne.mot) ? 'non' : 'oui'}
            style={{ '--pas': ecart.pas, '--largeur': ecart.largeur, '--hauteur': lieu.hauteur, ...(lieu.locomotive === true ? { '--wagon': `url("${urlAsset('assets/decoupes/wagon.webp')}")` } : {}) } as CSSProperties}
          >
            {lieu.locomotive === true ? <span className="assemble-locomotive" aria-hidden="true" style={{ backgroundImage: `url("${urlAsset('assets/decoupes/locomotive.webp')}")` }} /> : null}
            {consigne?.debut === undefined ? null : (
              <span className="assemble-place">
                <span className="assemble-case" data-pleine="oui" data-debut-du-mot="oui"><TexteColore texte={consigne.debut} /></span>
              </span>
            )}
            {solution.map((id, rang) => (
              <PlaceDeSyllabe
                key={`${consigne?.id ?? ''}-${id}`}
                rang={rang}
                bloc={id}
                texte={acquis[id] === undefined ? null : (libelleDe.get(id) ?? '')}
                essai={essai?.rang === rang ? (libelleDe.get(essai.bloc) ?? null) : null}
                appelle={prisId !== null}
                montree={cibleDeLAide === id}
                remontee={enCours ? 0 : remonteeDeLaPlace(lieu, rang + nbPlaces - solution.length, nbPlaces)}
                surToucher={(place, evenement) => { if (prisId !== null) poser(prisId, place, evenement); }}
              />
            ))}
          </div>
        </Place>
        {enCours ? (
          <Place point={lieu.effet.point} className={`assemble-effet assemble-effet--${lieu.effet.genre}`} ordre={3}
            data-effet={lieu.effet.genre} />
        ) : null}
        {/* La chose attend, invisible : son image est chargée quand le mot est juste (la réussite dure moins d'une
            seconde). Sans dessin, c'est le mot assemblé qui grandit (assemble.css) : jamais une image fausse. */}
        {consigne !== null && aUnDessin(consigne.mot) ? (
          <Place key={consigne.id} point={lieu.chose} ancre="pied" ordre={4} largeur={LARGEUR_CHOSE} className="assemble-chose"
            data-chose={enCours ? 'visible' : 'cachee'}>
            <span className={enCours ? 'lieu-nait' : undefined}><DessinDuMot mot={consigne.mot} vivant /></span>
          </Place>
        ) : null}
      </LieuDuJeu>
      {/* Ce que le décor ne dit pas aux lecteurs d'écran, le moteur le dit en clair. */}
      <p role="status" aria-live="polite" data-annonce="coloriage" className="assemble-pour-lecteur">
        {derniere === null ? '' : 'Le décor reprend ses couleurs.'}
      </p>
    </div>
  );

  const syllabes = etape?.ordreAvecIntrus ?? etape?.ordreAffichage ?? [];
  const reserve = (
    <div data-plateau="blocs" className="assemble-reserve">
      {syllabes.map((cle) => {
        const classes = ['cible', 'assemble-bloc'];
        if (cibleDeLAide === cle) classes.push('aide-cible');
        if (prisId === cle) classes.push('assemble-bloc--pris');
        if (essai?.bloc === cle) classes.push('assemble-bloc--essaye');
        return (
          <span key={cle} data-porte-bloc={cle} className="assemble-porte-bloc">
            <SyllabeSaisissable cle={cle} libelle={libelleDe.get(cle) ?? ''} classes={classes}
              placee={acquis[cle] !== undefined} pris={prisId === cle} surTap={() => { if (!enCours) prendre(cle); }} />
          </span>
        );
      })}
    </div>
  );

  return (
    <ZoneDeGlisser
      surDepot={(bloc, cible) => {
        if (!cible.startsWith(PREFIXE_CASE)) return;
        const place = document.querySelector(`[data-moteur="assemble"] [data-case="${cible.slice(PREFIXE_CASE.length)}"]`)?.getBoundingClientRect();
        poser(bloc, Number(cible.slice(PREFIXE_CASE.length)), {
          clientX: place === undefined ? 0 : place.left + place.width / 2,
          clientY: place === undefined ? 0 : place.top + place.height / 2,
        });
      }}
    >
      <DispositionMoteur
        moteur="assemble"
        disposition="empilee"
        data-habillage={habillage.id}
        data-termine={etat.termineMs === null ? 'non' : 'oui'}
        data-aide={etat.niveauAide}
        data-etape={etape?.identifiant ?? ''}
        data-regions-allumees={String(allumees.length)}
        // T80 : la phrase écrite pour l'exercice dit quel mot écrire.
        regle={consigne === null ? undefined : (
          <RegleDuMoment moteur="assemble" cle={rangMontre} texte={consigne.texte} animationsDesactivees={animationsDesactivees} />
        )}
        scene={scene}
        reserve={reserve}
        // Le repère va sous la consigne de l'écran (T10). Le refus : Gobi le dit ; sans lui, le pied l'écrit.
        pied={(
          <>
            <RepereEtape moteur="assemble" rang={rangMontre + 1} total={etat.etapes.length} animationsDesactivees={animationsDesactivees} />
            <p role="status" aria-live="polite" data-refus-texte={explication === null ? 'non' : 'oui'} data-message-refus="oui"
              className={ditParGobi ? 'assemble-pour-lecteur' : 'assemble-refus'}>
              {ditParGobi || explication === null ? '' : <TexteColore texte={explication} />}
            </p>
          </>
        )}
      />
    </ZoneDeGlisser>
  );
}
