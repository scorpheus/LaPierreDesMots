/**
 * `MoteurTri` — nourrir les grenouilles (T88, Docs/francais-refonte-proposition-2026-12-24.md).
 *
 * Un mot arrive, l'enfant choisit qui le reçoit. Il touche le receveur, ou tire le mot jusqu'à lui.
 * Juste : le mot est mangé, la bête grossit (ou un fruit tombe dans le panier, un livre se range, une
 * caisse se charge). Faux : le mot fait l'aller et retour, le lieu secoue une demi-seconde, ses lettres
 * utiles s'allument et Gobi dit quoi regarder (T81). L'enfant rejoue tout de suite.
 *
 * Aucune règle ici : tout vit dans `moteurTri` (paquet `partage`). Le mot à l'écran est le premier mot
 * restant de l'étape en cours, et les étapes sont déjà mélangées. Aucune condition par exercice ni par
 * décor : qui reçoit, et où, est une donnée (`lieux.ts`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { expliquerRefusTri } from '@pierre/partage';
import type { ActionTri, ContenuTri, EtatTri, ExplicationTri } from '@pierre/partage';

import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { urlAsset } from '../../api/client.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import { couleurDeRegion, regionsColoriables } from '../../habillages/emplacements.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { ZoneDeLecture } from '../../lecture/ZoneDeLecture.js';
import { LieuDuJeu, Place } from '../../scene-jeu/LieuDuJeu.js';
import { usePetitEcran } from '../../scene-jeu/petit-ecran.js';
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';
import { CibleDeDepot, ZoneDeGlisser, useJetonGlissable } from '../commun/glisser.js';
import { LettresAllumees } from '../commun/lettres-allumees.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import type { ProprietesMoteur } from '../types.js';
import { Caisse, Fruit, LivreRange, Wagon } from './dessins.js';
import { lieuDuTri, placesDuTri } from './lieux.js';
import type { LieuDuTri, Receveur } from './lieux.js';
import './tri.css';

type ElementTri = ContenuTri['elements'][number];
type ReceptacleTri = ContenuTri['receptacles'][number];
interface Depot { readonly element: string; readonly receptacle: string }
interface PointEcran { readonly clientX: number; readonly clientY: number }

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;
/** Le mot part dans la bouche ; le suivant arrive après. Même durée dans `tri.css`. */
const DUREE_AVALE_MS = 420;
/** De combien une bête grossit, son dernier mot mangé. */
const GROSSIT = 0.28;
/** Une règle courte (« le », « grande ») se centre sur son receveur ; une longue prend toute la colonne. */
const REGLE_COURTE = 12;
/** Le milieu du mot, sous le point où il arrive, en pour cent de la hauteur du lieu. */
const DEMI_MOT = 7;

const PONCTUATION_CRITERE = /[.,;:!?«»"()…]/gu;
/** Au-delà, la graisse ne désignerait plus rien : la moitié du critère serait en gras. */
const MOTS_DISTINCTIFS_MAX = 2;

/**
 * T25 / E25 — deux critères qui ne diffèrent que d'une lettre se lisaient à l'identique : ce qui
 * DISTINGUE un receveur des autres passe en graisse, jamais en couleur ni en taille (T19). Un mot
 * distingue s'il manque à au moins un AUTRE critère. Rend, par receveur, les formes comparables que
 * `ZoneDeLecture` reçoit en `motsCles`.
 */
export function motsQuiDistinguent(criteres: readonly string[]): readonly (readonly string[])[] {
  const formes = criteres.map((critere) =>
    critere
      .split(/\s+/u)
      .map((mot) => mot.replace(PONCTUATION_CRITERE, '').toLocaleLowerCase('fr-FR'))
      .filter((mot) => mot !== ''),
  );
  return formes.map((mots, rang) => {
    const autres = formes.filter((_, j) => j !== rang).map((liste) => new Set(liste));
    const distinctifs = [...new Set(mots.filter((mot) => autres.some((liste) => !liste.has(mot))))];
    return distinctifs.length > MOTS_DISTINCTIFS_MAX ? [] : distinctifs;
  });
}

/** Le mot que l'enfant vient de ranger ICI, et son rang. Une partie reprise ne rejoue rien. */
function useMotRange(acquis: Readonly<Record<string, string>>): { readonly depot: Depot | null; readonly marque: number } {
  const ranges = Object.entries(acquis);
  const [suivi, fixerSuivi] = useState<{ nombre: number; depot: Depot | null; marque: number }>({ nombre: ranges.length, depot: null, marque: 0 });
  if (suivi.nombre !== ranges.length) {
    const dernier = ranges.at(-1);
    const avance = ranges.length > suivi.nombre && dernier !== undefined;
    fixerSuivi({ nombre: ranges.length, depot: avance ? { element: dernier[0], receptacle: dernier[1] } : null, marque: avance ? suivi.marque + 1 : 0 });
  }
  return suivi;
}

/** Le chemin du mot jusqu'à une bouche, en unités du lieu : aucune mesure. */
const chemin = (mot: PointDuLieu, bouche: PointDuLieu | undefined): CSSProperties =>
  bouche === undefined ? {} : ({
    '--tri-dx': `${String(bouche[0] - mot[0])}cqi`,
    '--tri-dy': `${String(bouche[1] - mot[1] - DEMI_MOT)}cqb`,
  } as CSSProperties);

const pair = (marque: number): 'non' | 'paire' | 'impaire' => (marque === 0 ? 'non' : marque % 2 === 0 ? 'paire' : 'impaire');

// ------------------------------------------------------------------ le mot qui arrive

function MotQuiArrive({ element, saisi, aide, livre, essaye, explication, onPrendre }: {
  readonly element: ElementTri;
  readonly saisi: boolean;
  readonly aide: boolean;
  readonly livre: boolean;
  /** Le mot vient d'être refusé. */
  readonly essaye: boolean;
  readonly explication: ExplicationTri | null;
  onPrendre(point: PointEcran): void;
}): ReactElement {
  const jeton = useJetonGlissable(element.id);
  return (
    <button
      ref={jeton.brancher}
      type="button"
      {...jeton.attributs}
      {...jeton.ecouteurs}
      {...ROLE_REPONSE}
      className={aide ? 'cible tri-mot aide-cible' : 'cible tri-mot'}
      style={jeton.style}
      data-element={element.id}
      data-saisi={saisi ? 'oui' : 'non'}
      data-range="non"
      data-livre={livre ? 'oui' : 'non'}
      data-mot-essaye={essaye ? 'oui' : undefined}
      aria-pressed={saisi}
      onClick={onPrendre}
    >
      {explication === null || explication.allumees.length === 0
        ? <TexteColore texte={element.libelle} />
        : <LettresAllumees mot={element.libelle} places={explication.allumees} />}
    </button>
  );
}

// ------------------------------------------------------------------ ce qui reçoit

const grossie = (largeur: number | string, fois: number): number | string =>
  typeof largeur === 'number' ? largeur * fois : `calc(${largeur} * ${String(fois)})`;

/** Le dessin du receveur, et ce que l'enfant y a déjà mis. */
function DessinReceveur({ receveur, gain, recus, attendus, venuIci, non, ordre }: {
  readonly receveur: Receveur;
  readonly gain: LieuDuTri['gain'];
  readonly recus: number;
  readonly attendus: number;
  /** Le rang du dernier mot arrivé ICI pendant la partie, zéro sinon. */
  readonly venuIci: number;
  readonly non: 'non' | 'paire' | 'impaire';
  readonly ordre: number;
}): ReactElement {
  const { dessin, pied, places } = receveur;
  const Gain = gain === 'fruit' ? Fruit : gain === 'livre' ? LivreRange : Caisse;
  const miam = venuIci === 0 ? undefined : 'tri-miam lieu-miam';
  return (
    <div className="tri-receveur" data-recus={String(recus)} data-non={non}>
      {places.slice(0, recus).map((point, rang) => (
        <Place key={`${String(point[0])}-${String(point[1])}`} point={point} ancre={gain === 'livre' ? 'pied' : 'milieu'}
          className={rang === recus - 1 && venuIci > 0 ? `tri-gain tri-gain--${gain} tri-gain--tombe` : `tri-gain tri-gain--${gain}`}>
          <Gain rang={rang + ordre} />
        </Place>
      ))}
      {dessin.type === 'dessine' ? null : (
        <Place point={pied} ancre="pied" largeur={grossie(dessin.largeur, dessin.type === 'bete' ? 1 + (GROSSIT * recus) / Math.max(1, attendus) : 1)}
          className={`tri-dessin tri-dessin--${dessin.type}`}>
          <span key={venuIci} className={miam}>
            {dessin.type === 'wagon' ? <Wagon /> : (
              <img src={urlAsset(dessin.image)} alt="" draggable={false} data-miroir={dessin.miroir === true ? 'oui' : 'non'} />
            )}
          </span>
        </Place>
      )}
    </div>
  );
}

function PanneauReceveur({ receptacle, receveur, motsDistinctifs, aide, saisi, ranges, onRecevoir }: {
  readonly receptacle: ReceptacleTri;
  readonly receveur: Receveur;
  readonly motsDistinctifs: readonly string[];
  readonly aide: boolean;
  readonly saisi: boolean;
  /** Les mots déjà rangés ici : dits aux lecteurs d'écran, le dessin les montre à sa façon. */
  readonly ranges: readonly ElementTri[];
  onRecevoir(point: PointEcran): void;
}): ReactElement {
  const [gauche, droite] = receveur.colonne;
  const aCote = receveur.regleACote;
  const style = {
    ...(aCote === undefined ? {} : {
      insetBlockStart: `${String(aCote.haut)}%`, '--tri-regle': `${String((100 * (aCote.gauche - gauche)) / (droite - gauche))}%`,
    }),
    insetInlineStart: `${String(gauche)}%`,
    inlineSize: `${String(droite - gauche)}%`,
    insetBlockEnd: `${String(100 - receveur.bas)}%`,
    '--tri-axe': `${String((100 * (receveur.pied[0] - gauche)) / (droite - gauche))}%`,
    '--tri-dessin': `${String(receveur.bas - receveur.basDeLaRegle)}cqb`,
  } as CSSProperties;
  return (
    <CibleDeDepot id={receptacle.id}>
      {({ brancher, survolee }) => (
        // Le receveur ENTIER reçoit, règle comprise (parent, 19 déc. 2026) : la prise du bouton le recouvre.
        <div ref={brancher} className={aide ? 'tri-panneau aide-cible' : 'tri-panneau'} style={style} data-regle-a-cote={aCote === undefined ? undefined : 'oui'}
          data-survol={survolee ? 'oui' : 'non'} data-regle={receptacle.critere.length <= REGLE_COURTE ? 'courte' : 'longue'}>
          {/* Hors du bouton : `ZoneDeLecture` peut monter le sien (guide de ligne). T19 : c'est ce qu'on DEMANDE. */}
          <ZoneDeLecture question texte={receptacle.critere} motsCles={motsDistinctifs} />
          <button type="button" data-receptacle={receptacle.id} data-attend={saisi ? 'oui' : 'non'}
            aria-label={`${receptacle.libelle}, ${receptacle.critere}`}
            // Le second appui d'un double toucher (`detail` 2) serait compté pour le mot suivant, pas encore lu.
            onClick={(appui) => {
              // Au doigt, le liseré ne reste pas sur le dernier touché : il semblerait montrer la réponse.
              if (appui.detail > 0) appui.currentTarget.blur();
              if (appui.detail < 2) onRecevoir(appui);
            }} />
          <span className="tri-ranges">
            {ranges.map((element) => <span key={element.id} data-mot-range={element.id}>{element.libelle}, </span>)}
          </span>
        </div>
      )}
    </CibleDeDepot>
  );
}

// ------------------------------------------------------------------ le moteur

export function MoteurTri({
  contenu, habillage, etat, emettre, services, animationsDesactivees,
}: ProprietesMoteur<ContenuTri, EtatTri, ActionTri>): ReactElement {
  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  const lieu = lieuDuTri(String(habillage.id));
  const { mot: lieuDuMot, receveurs, sol, plein } = placesDuTri(lieu, contenu.receptacles.length, usePetitEcran());
  const elements = useMemo(() => new Map(contenu.elements.map((e) => [e.id, e] as const)), [contenu]);
  const distinctifs = useMemo(() => motsQuiDistinguent(contenu.receptacles.map((r) => r.critere)), [contenu]);

  const etape = etat.etapes[etat.indexEtape];
  const fini = etat.termineMs !== null;
  const range = useMotRange(etat.acquis);
  const enRoute = useUnInstant(range.marque, DUREE_AVALE_MS) && !animationsDesactivees;

  // Le dernier mot aussi est acquis tout de suite ; la récompense attend sa scène (`etat/finale.ts`).
  const avale = enRoute ? range.depot : null;
  const mot = fini || avale !== null ? undefined : elements.get(etape?.restantes[0] ?? '');

  // --- l'erreur se voit, Gobi dit quoi regarder (T81) -------------------------
  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  const explication = refus === null ? null : expliquerRefusTri(etat);
  // Le « non » dure une demi-seconde (T89) ; les lettres allumées et la phrase restent jusqu'au geste suivant.
  const enErreur = useUnInstant(marque, DUREE_ERREUR_MS) && refus !== null;
  const gobiParle = useExplicationRefus(explication?.texte ?? null, marque);
  /** Vrai quand le dernier dépôt était un glisser : l'aller est déjà fait. */
  const [glisse, fixerGlisse] = useState(false);

  // --- le retour sensoriel ----------------------------------------------------
  const serie = useRef(0);
  const origine = useRef<readonly [number, number]>([0, 0]);
  const marques = useRef({ range: 0, refus: 0 });
  useEffect(() => {
    const avant = marques.current;
    marques.current = { range: range.marque, refus: marque };
    if (range.marque > avant.range) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    if (marque > avant.refus && refus !== null) {
      serie.current = 0;
      services.retour.reinitialiserSerie();
      void services.retour.depotRefuse();
    }
  }, [range.marque, marque, refus, services]);

  const recevoir = useCallback((receptacle: string, enGlissant: boolean, point?: PointEcran): void => {
    if (mot === undefined) return;
    if (point !== undefined) origine.current = [point.clientX, point.clientY];
    fixerGlisse(enGlissant);
    emettre({ type: 'deposer', element: mot.id, receptacle });
  }, [mot, emettre]);

  // --- le décor reprend ses couleurs à mesure ----------------------------------
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const nbRanges = Object.keys(etat.acquis).length;
  const allumees = useMemo<readonly RegionAllumee[]>(
    () => regions.slice(0, Math.ceil((regions.length * nbRanges) / Math.max(1, contenu.elements.length)))
      .map(({ id, centroide }, rang) => ({ id, centroide, couleur: couleurDeRegion(habillage, rang) })),
    [regions, nbRanges, contenu.elements.length, habillage],
  );

  const ordre = [...contenu.receptacles.entries()].flatMap(([rang, receptacle]) => {
    const receveur = receveurs[rang];
    return receveur === undefined ? [] : [{ rang, receptacle, receveur }];
  });
  const boucheDe = (id: string | null | undefined): PointDuLieu | undefined => ordre.find((r) => r.receptacle.id === id)?.receveur.bouche;
  // T42 : l'aide montre le mot ET celui qui le reçoit.
  const cibleAide = etat.aide?.cible ?? null;
  const receveurAide = cibleAide === null ? null : (elements.get(cibleAide)?.receptacleAttendu ?? null);

  return (
    <ZoneDeGlisser surDepot={(_element, receptacle) => { recevoir(receptacle, true); }}>
      <DispositionMoteur
        moteur="tri"
        hauteurPetitEcran="contenu"
        data-habillage={habillage.id}
        data-termine={fini ? 'oui' : 'non'}
        data-aide={etat.niveauAide}
        data-etape={etape === undefined ? '' : etape.identifiant}
        data-regions-allumees={String(allumees.length)}
        regle={
          <RegleDuMoment moteur="tri" cle="tri" animationsDesactivees={animationsDesactivees}
            texte={contenu.consignes[etat.indexEtape]?.texte ?? ''} />
        }
        scene={
          <div className="tri-cadre" data-animations={animationsDesactivees ? 'calmes' : 'vives'} data-receveurs={String(ordre.length)}
            data-plein={plein ? 'oui' : undefined}>
            <div className="tri-decor" data-sol={sol === undefined ? undefined : 'oui'} style={{ '--sol': sol } as CSSProperties}>
              <SceneDecor habillage={habillage} allumees={allumees} derniere={null}
                animationsDesactivees={animationsDesactivees} ajustement={plein && sol === undefined ? 'couvrir' : 'contenir'} />
            </div>
            <LieuDuJeu plein={plein} secousse={refus === null ? 0 : marque} animationsDesactivees={animationsDesactivees}>
              <div className="tri-dessins" data-fin={!fini ? 'non' : lieu.depart === true ? 'depart' : 'joie'} aria-hidden="true">
                {ordre.map(({ rang, receptacle, receveur }) => {
                  const recus = Object.values(etat.acquis).filter((r) => r === receptacle.id).length;
                  const dernierIci = range.depot?.receptacle === receptacle.id;
                  return (
                    <DessinReceveur key={receptacle.id} receveur={receveur} gain={lieu.gain} recus={recus} ordre={rang}
                      attendus={contenu.elements.filter((e) => e.receptacleAttendu === receptacle.id).length}
                      venuIci={dernierIci && !animationsDesactivees ? recus : 0}
                      non={enErreur && refus?.receptacle === receptacle.id && !animationsDesactivees ? pair(marque) : 'non'} />
                  );
                })}
              </div>

              <div className="tri-receveurs" data-plateau="receptacles">
                {ordre.map(({ rang, receptacle, receveur }) => (
                  <PanneauReceveur key={receptacle.id} receptacle={receptacle} receveur={receveur}
                    motsDistinctifs={distinctifs[rang] ?? []} aide={receveurAide === receptacle.id}
                    saisi={mot !== undefined && etat.elementSaisi === mot.id}
                    ranges={contenu.elements.filter((e) => etat.acquis[e.id] === receptacle.id)}
                    onRecevoir={(point) => { recevoir(receptacle.id, false, point); }} />
                ))}
              </div>

              <div className="tri-mots" data-plateau="elements" aria-live="polite"
                data-refus-texte={explication === null ? 'non' : 'oui'}>
                {mot === undefined ? null : (
                  <Place key={mot.id} point={lieuDuMot} className="tri-arrivee" data-porte-element={mot.id}>
                    <span
                      className={animationsDesactivees || range.marque === 0 ? 'tri-voyage' : 'tri-voyage lieu-nait'}
                      data-voyage={!enErreur || animationsDesactivees ? 'non' : `${glisse ? 'retour' : 'aller-retour'}-${pair(marque)}`}
                      style={chemin(lieuDuMot, boucheDe(refus?.receptacle))}
                    >
                      <MotQuiArrive element={mot} saisi={etat.elementSaisi === mot.id} aide={cibleAide === mot.id}
                        livre={lieu.motEnLivre === true} essaye={enErreur} explication={explication}
                        onPrendre={() => { emettre({ type: 'saisir', element: mot.id }); }} />
                    </span>
                  </Place>
                )}
                {avale === null ? null : (
                  <Place key={`avale-${avale.element}`} point={lieuDuMot} className="tri-arrivee tri-arrivee--avale">
                    <span className="tri-voyage" data-voyage={glisse ? 'avale-ici' : 'avale'} aria-hidden="true"
                      data-vol-du-mot={avale.element} style={chemin(lieuDuMot, boucheDe(avale.receptacle))}>
                      <span className="cible tri-mot" data-livre={lieu.motEnLivre === true ? 'oui' : 'non'}>
                        <TexteColore texte={elements.get(avale.element)?.libelle ?? ''} />
                      </span>
                    </span>
                  </Place>
                )}
              </div>
            </LieuDuJeu>
          </div>
        }
        // Gobi dit l'explication ; monté seul (galerie, tests), le moteur l'écrit lui-même.
        pied={explication === null || gobiParle ? undefined : (
          <p className="tri-message" data-message-tri="visible" role="status">{explication.texte}</p>
        )}
      />
    </ZoneDeGlisser>
  );
}
