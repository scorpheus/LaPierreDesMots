/**
 * `MoteurPhrase` — LA PHRASE PREND VIE (T88, Docs/contrat-refonte-francais-2026-12-24.md, 24 décembre 2026).
 *
 * L'enfant remet les morceaux dans l'ordre, et chaque morceau bien posé change l'image : la nuit tombe, la
 * luciole arrive, elle danse, elle monte sur la branche. Un morceau mal posé ne change rien : le lieu secoue,
 * le mot revient, Gobi dit quoi regarder, on rejoue.
 *
 * Ce composant ne décide de rien. La règle vit dans `moteurPhrase` (paquet `partage`), ce que dit chaque
 * phrase dans `mises-en-scene.ts` ; ici, un geste devient une `ActionPhrase` et l'état se donne à voir.
 *
 * Décisions du parent tenues ici : la phrase est au-dessus du dessin (R60) ; une case garde sa place, vide ou
 * pleine (R59) ; toucher un mot le prend, toucher une case l'y pose, dans l'ordre qu'on veut (T21) ; l'erreur
 * se voit dans la case (T81) puis dure une demi-seconde (T89) ; lire, cacher, refaire, voir (T83) ; l'aide ne
 * désigne un mot que si l'enfant l'a demandée (R53).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { expliquerRefusPhrase } from '@pierre/partage';
import type { ActionPhrase, ContenuPhrase, EtatPhrase } from '@pierre/partage';

import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import { couleurDeRegion, regionsColoriables } from '../../habillages/emplacements.js';
import type { Boite } from '../../habillages/emplacements.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { ZoneDeLecture } from '../../lecture/ZoneDeLecture.js';
import { Fente, JetonEnVol, centreDuReceptacle } from '../commun/fentes.js';
import type { VolDuJeton } from '../commun/fentes.js';
import { CibleDeDepot, ZoneDeGlisser, useJetonGlissable } from '../commun/glisser.js';
import type { ProprietesMoteur } from '../types.js';
import { BoutonJaiLu, BoutonRevoir, DUREE_ESSAI_MS, DUREE_REGARD_MS, PhraseFinie, PlaceDeLaPhrase } from './PhraseCachee.js';
import type { MomentDePhrase } from './PhraseCachee.js';
import { SceneDeLaPhrase } from './SceneDeLaPhrase.js';
import { miseEnSceneDe, tableauDe } from './mises-en-scene.js';
import './phrase.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;
/** Identifiant dnd-kit d'une case de la phrase : le préfixe, puis son rang (base 0). */
const PREFIXE_CASE = 'case:';
/** Le vol du mot vers sa case. Le geste suivant l'interrompt. */
const DUREE_VOL_MS = 320;
/** Le plancher d'une case. Sa vraie largeur vient de son futur mot, mesuré par la feuille de style. */
const BOITE_DE_CASE: Boite = { largeur: 64, hauteur: 64 };
/** Ce que Gobi dit si l'enfant demande l'aide pendant qu'il lit : il n'y a encore aucun mot à prendre. */
const AIDE_PENDANT_LA_LECTURE = 'Lis tout, puis touche « J’ai lu ».';

/** T81 — la dernière pose refusée : le mot reste dans la case où l'enfant l'a mis, le temps de voir. */
interface EssaiDePose {
  readonly cle: string;
  readonly rang: number;
  readonly explication: string;
  /** Vrai tant que le mot est montré dans la case ; il revient ensuite dans la réserve. */
  readonly dansLaCase: boolean;
  readonly marque: number;
}

/**
 * Un mot à prendre, au doigt, à la souris ou au clavier. Composant et non `<button>` en ligne :
 * `useJetonGlissable` est un hook, chaque mot a sa propre prise.
 */
function EtiquetteSaisissable({ cle, mot, designee, secouee, placee, pris, surTap }: {
  readonly cle: string;
  readonly mot: string;
  readonly designee: boolean;
  readonly secouee: boolean;
  readonly placee: boolean;
  readonly pris: boolean;
  readonly surTap: (evenement: { clientX: number; clientY: number }) => void;
}): ReactElement {
  const prise = useJetonGlissable(cle, placee);
  const classes = ['cible', designee ? 'aide-cible' : '', secouee ? 'oscillation' : '', pris ? 'phrase-etiquette-prise' : ''];
  return (
    <button
      {...prise.attributs}
      {...prise.ecouteurs}
      ref={prise.brancher}
      type="button"
      {...ROLE_REPONSE}
      className={classes.filter((classe) => classe !== '').join(' ')}
      data-etiquette={cle}
      data-placee={placee ? 'oui' : 'non'}
      data-pris={pris ? 'oui' : 'non'}
      aria-pressed={pris}
      data-glisse={prise.enVol ? 'oui' : 'non'}
      hidden={placee}
      style={prise.style}
      onClick={surTap}
    >
      <TexteColore texte={mot} />
    </button>
  );
}

/** Une case de la phrase. Elle réserve la largeur de son mot (`data-gabarit`) : la remplir ne déplace rien. */
function CasePhrase({ rang, gabarit, vide, surToucher, essai, children }: {
  readonly rang: number;
  readonly gabarit: string;
  readonly vide: boolean;
  readonly surToucher: (rang: number) => void;
  /** Le mot refusé, montré par-dessus la case. Il ne la remplit pas : rien ne bouge autour. */
  readonly essai: string | null;
  readonly children: ReactElement;
}): ReactElement {
  const auClavier = vide ? {
    role: 'button', tabIndex: 0, 'aria-label': `Case ${String(rang + 1)}`,
    onKeyDown: (evenement: KeyboardEvent) => {
      if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
      evenement.preventDefault();
      surToucher(rang);
    },
  } : {};
  return (
    <CibleDeDepot id={`${PREFIXE_CASE}${String(rang)}`}>
      {(accueil) => (
        <span
          {...auClavier}
          ref={accueil.brancher}
          data-case={String(rang)}
          data-gabarit={gabarit}
          data-survolee={accueil.survolee ? 'oui' : 'non'}
          className="phrase-case"
          onClick={() => { surToucher(rang); }}
        >
          {children}
          {essai === null ? null : (
            <span className="phrase-essai" data-mot-essaye="oui"><TexteColore texte={essai} /></span>
          )}
        </span>
      )}
    </CibleDeDepot>
  );
}

export function MoteurPhrase(
  proprietes: ProprietesMoteur<ContenuPhrase, EtatPhrase, ActionPhrase>,
): ReactElement {
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;

  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  // --- le retour sensoriel et le vol ----------------------------------------
  // La série est comptée ici : la note qui monte est un plaisir, pas une règle (v2 § 8, D26).
  const serie = useRef(0);
  const nbAcquis = Object.keys(etat.acquis).length;
  const precedents = useRef(nbAcquis);
  const marqueRefus = useRef(etat.dernierRefus?.instantMs ?? 0);
  const origine = useRef<readonly [number, number]>([0, 0]);
  const racine = useRef<HTMLDivElement | null>(null);
  const refFentes = useRef(new Map<string, HTMLElement | null>());
  const volVise = useRef<Omit<VolDuJeton, 'marque'> | null>(null);
  const [vol, fixerVol] = useState<VolDuJeton | null>(null);
  const marqueVol = useRef(0);

  /** Le mot tenu : une affaire d'écran, jamais du réducteur ni du journal (T21). */
  const [prisId, fixerPris] = useState<string | null>(null);
  useEffect(() => { fixerPris(null); }, [etat.indexEtape, nbAcquis]);

  useEffect(() => {
    if (nbAcquis > precedents.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
      const vise = volVise.current;
      if (vise !== null && !animationsDesactivees) {
        marqueVol.current += 1;
        fixerVol({ ...vise, marque: marqueVol.current });
      }
    }
    volVise.current = null;
    precedents.current = nbAcquis;
  }, [nbAcquis, services, animationsDesactivees]);

  useEffect(() => {
    if (vol === null) return undefined;
    const minuterie = setTimeout(() => {
      fixerVol((courant) => (courant?.marque === vol.marque ? null : courant));
    }, DUREE_VOL_MS);
    return () => { clearTimeout(minuterie); };
  }, [vol]);

  useEffect(() => {
    const marque = etat.dernierRefus?.instantMs ?? 0;
    if (marque !== 0 && marque !== marqueRefus.current) {
      serie.current = 0;
      services.retour.reinitialiserSerie();
      void services.retour.depotRefuse();
    }
    marqueRefus.current = marque;
  }, [etat.dernierRefus, services]);

  // --- lire, refaire, regarder ----------------------------------------------
  const aCacher = contenu.cacherLaPhrase === true;
  /** Le rang de la phrase finie qu'on regarde, avant la suivante ou avant la récompense. */
  const [regard, fixerRegard] = useState<number | null>(null);
  const [rangLu, fixerRangLu] = useState<number | null>(null);
  const [essai, fixerEssai] = useState<EssaiDePose | null>(null);
  const marqueEssai = useRef(0);
  const rangMontre = regard ?? etat.indexEtape;
  const moment: MomentDePhrase = regard !== null ? 'regarder' : aCacher && rangLu !== etat.indexEtape ? 'lire' : 'refaire';
  const motsCaches = moment === 'lire';

  useEffect(() => {
    if (regard === null) return undefined;
    const minuterie = setTimeout(() => { fixerRegard(null); }, DUREE_REGARD_MS);
    return () => { clearTimeout(minuterie); };
  }, [regard]);

  useEffect(() => {
    if (essai === null || !essai.dansLaCase) return undefined;
    const minuterie = setTimeout(() => {
      fixerEssai((courant) => (courant?.marque === essai.marque ? { ...courant, dansLaCase: false } : courant));
    }, DUREE_ESSAI_MS);
    return () => { clearTimeout(minuterie); };
  }, [essai]);

  // --- la phrase du moment --------------------------------------------------
  const motParId = useMemo(() => new Map(contenu.etiquettes.map((e) => [e.id, e.mot] as const)), [contenu]);
  const etape = etat.etapes[rangMontre];
  const consigne = contenu.consignes[rangMontre] ?? null;
  // L'état porte la solution : deux mots identiques (« la … la ») peuvent y avoir échangé leur case.
  const solution = useMemo(() => etape?.solution ?? consigne?.ordre ?? [], [etape, consigne]);
  const restants = solution.filter((id) => etat.acquis[id] === undefined);
  const mise = consigne === null ? null : miseEnSceneDe(consigne.phrase);

  const aideReclamee = etape !== undefined && etape.aideDemandee !== 'aucune';
  const cibleDeLAide = aideReclamee ? (etat.aide?.cible ?? null) : null;

  // T81 — Gobi parle du mot que l'enfant vient de poser ; pendant la lecture, l'aide dit de lire.
  const explication = motsCaches ? (aideReclamee ? AIDE_PENDANT_LA_LECTURE : null) : (essai?.explication ?? null);
  const gobiParle = useExplicationRefus(explication, essai?.marque ?? 0);
  const messageDeRefus = gobiParle ? '' : (explication ?? '');

  // --- l'image --------------------------------------------------------------
  const tableau = useMemo(() => {
    if (mise === null) return null;
    return tableauDe(mise, new Set(solution.flatMap((id, rang) => (etat.acquis[id] === undefined ? [] : [rang]))));
  }, [mise, solution, etat.acquis]);

  /** Un morceau posé, un peu de couleur dans le décor. Un acquis n'est jamais repris, la couleur non plus. */
  const allumees = useMemo<readonly RegionAllumee[]>(() => {
    const regions = regionsColoriables(habillage);
    const total = contenu.consignes.reduce((somme, c) => somme + c.ordre.length, 0);
    const reveille = contenu.consignes.some((c) => miseEnSceneDe(c.phrase)?.morceaux.some(([, ...effets], rang) =>
      effets.some((effet) => 'fond' in effet && effet.fond === 'couleurs') && etat.acquis[c.ordre[rang] ?? ''] !== undefined));
    const nombre = reveille ? regions.length : Math.round((regions.length * nbAcquis) / Math.max(1, total));
    return regions.slice(0, nombre).map(({ id, centroide }, rang) => ({ id, centroide, couleur: couleurDeRegion(habillage, rang) }));
  }, [habillage, contenu, etat.acquis, nbAcquis]);

  // --- les gestes -----------------------------------------------------------
  /** Poser un mot dans une case : le seul geste qui juge. Le toucher et le glisser aboutissent ici. */
  const poserDansLaCase = useCallback((cle: string, rang: number) => {
    if (regard !== null || motsCaches || etape === undefined || !etape.ordreAffichage.includes(cle)) return;
    const boite = racine.current;
    const fente = refFentes.current.get(String(rang)) ?? null;
    // Mesuré AVANT d'émettre : une fois rangé, le mot n'est plus à prendre.
    const depart = centreDuReceptacle(boite, boite?.querySelector(`[data-etiquette="${CSS.escape(cle)}"]`) ?? null);
    const arrivee = centreDuReceptacle(boite, fente);
    volVise.current = depart === null || arrivee === null ? null : { cle, texte: motParId.get(cle) ?? '', depart, arrivee };
    const cadre = fente?.getBoundingClientRect();
    if (cadre !== undefined) origine.current = [cadre.left + cadre.width / 2, cadre.top + cadre.height / 2];
    fixerVol(null);
    fixerPris(null);
    const refus = expliquerRefusPhrase(etat, cle, rang);
    marqueEssai.current += 1;
    fixerEssai(refus === null ? null : { cle, rang, explication: refus, dansLaCase: true, marque: marqueEssai.current });
    // Une phrase finie se regarde, quand il y a quelque chose à voir ou qu'elle était cachée.
    if (refus === null && (mise !== null || aCacher) && restants.length === 1 && etat.acquis[solution[rang] ?? ''] === undefined
      && motParId.get(solution[rang] ?? '') === motParId.get(cle)) fixerRegard(etat.indexEtape);
    emettre({ type: 'placer', etiquette: cle, case: rang });
  }, [regard, motsCaches, etape, motParId, etat, mise, aCacher, restants, solution, emettre]);

  const toucherUneCase = useCallback((rang: number) => {
    if (prisId !== null) poserDansLaCase(prisId, rang);
  }, [prisId, poserDansLaCase]);

  /** Toucher un mot le prend, ou le repose : aucun verdict, aucune action. */
  const toucherUneEtiquette = useCallback((cle: string) => {
    fixerEssai(null);
    fixerPris((courant) => (courant === cle ? null : cle));
  }, []);

  const deposerLEtiquette = useCallback((cle: string, cible: string) => {
    if (!cible.startsWith(PREFIXE_CASE)) return;
    const rang = Number(cible.slice(PREFIXE_CASE.length));
    if (Number.isInteger(rang)) poserDansLaCase(cle, rang);
  }, [poserDansLaCase]);

  const secousse = essai?.dansLaCase === true ? essai.marque : 0;

  return (
    <ZoneDeGlisser surDepot={deposerLEtiquette}>
      <DispositionMoteur
        moteur="phrase"
        data-habillage={habillage.id}
        data-moment={aCacher ? moment : undefined}
        data-termine={etat.termineMs === null ? 'non' : 'oui'}
        data-aide={etat.niveauAide}
        data-etape={etape?.identifiant ?? ''}
        data-regions-allumees={String(allumees.length)}
        data-mots-affiches={String(solution.length)}
        data-mot-tenu={prisId === null ? 'non' : 'oui'}
        // La récompense attend que la phrase finie ait été vue (`etat/finale.ts`).
        data-finale={regard === null ? 'vue' : 'en-cours'}
        regleSurPlace
        regle={
          <PlaceDeLaPhrase
            moment={moment}
            aCacher={aCacher}
            modele={
              <>
                <RepereEtape moteur="phrase" rang={rangMontre + 1} total={etat.etapes.length} animationsDesactivees={animationsDesactivees} />
                <ZoneDeLecture
                  question
                  texte={consigne?.phrase ?? ''}
                  motsCles={consigne?.motsCles ?? []}
                  etiquette={consigne === null ? 'La phrase à composer.' : `La phrase à lire : ${consigne.phrase}`}
                />
              </>
            }
          >
            {/* La ligne de cases EST la phrase qu'on refait (R59). */}
            <div className="phrase-fentes" data-fentes="phrase" data-restantes={String(restants.length)}>
              {solution.map((id, rang) => {
                const mot = motParId.get(id) ?? '';
                const placee = etat.acquis[id] !== undefined;
                const essaye = essai?.dansLaCase === true && essai.rang === rang ? (motParId.get(essai.cle) ?? null) : null;
                return (
                  <CasePhrase key={rang} rang={rang} gabarit={mot} vide={!placee} surToucher={toucherUneCase} essai={essaye}>
                    <Fente
                      cle={id}
                      texte={placee ? mot : null}
                      boite={BOITE_DE_CASE}
                      prochaine={!placee && cibleDeLAide === id}
                      brancher={(noeud) => { refFentes.current.set(String(rang), noeud); }}
                    />
                  </CasePhrase>
                );
              })}
              {aCacher ? (
                <BoutonRevoir visible={moment === 'refaire'} surRevoir={() => {
                  fixerPris(null);
                  fixerEssai(null);
                  fixerRangLu(null);
                }} />
              ) : null}
            </div>
          </PlaceDeLaPhrase>
        }
        scene={
          <div ref={(noeud) => { racine.current = noeud?.closest<HTMLDivElement>('.disposition-moteur') ?? null; }}
            className="phrase-decor" data-plateau="illustration-phrase">
            <SceneDecor habillage={habillage} allumees={allumees} derniere={null} animationsDesactivees={animationsDesactivees} ajustement="contenir" />
            {tableau === null ? null : (
              <SceneDeLaPhrase
                // Une phrase, une image neuve : rien ne glisse de l'une à l'autre.
                key={rangMontre}
                tableau={tableau}
                question={consigne?.phrase.endsWith('?') === true}
                secousse={secousse}
                animationsDesactivees={animationsDesactivees}
              />
            )}
          </div>
        }
        reserve={
          <div className="phrase-reserve">
            {motsCaches ? <BoutonJaiLu designe={aideReclamee} surLu={() => { fixerRangLu(etat.indexEtape); }} /> : null}
            {regard === null ? null : (
              <PhraseFinie cle={regard} animationsDesactivees={animationsDesactivees} surSuite={() => { fixerRegard(null); }} />
            )}
            <div className="phrase-mots" data-plateau="etiquettes" style={motsCaches || regard !== null ? { visibility: 'hidden' } : undefined}>
              {(etape?.ordreAffichage ?? []).map((cle) => {
                const placee = etat.acquis[cle] !== undefined;
                return (
                  // Un porteur et un bouton : l'oscillation anime `transform`, elle n'écrase rien (R54).
                  <span
                    key={cle}
                    className="phrase-porteur"
                    data-porte-etiquette={cle}
                    // Un mot rangé laisse sa place : les autres ne bougent pas sous le doigt.
                    data-rangee={placee ? 'oui' : 'non'}
                    data-gabarit={motParId.get(cle) ?? ''}
                    // Pendant l'essai, le mot est dans la case : sa place l'attend ici.
                    style={essai?.dansLaCase === true && essai.cle === cle ? { visibility: 'hidden' } : undefined}
                  >
                    <EtiquetteSaisissable
                      cle={cle}
                      mot={motParId.get(cle) ?? ''}
                      designee={cibleDeLAide === cle}
                      secouee={!animationsDesactivees && essai?.dansLaCase === false && essai.cle === cle}
                      placee={placee}
                      pris={prisId === cle}
                      surTap={(evenement) => {
                        origine.current = [evenement.clientX, evenement.clientY];
                        toucherUneEtiquette(cle);
                      }}
                    />
                  </span>
                );
              })}
            </div>
          </div>
        }
        pied={
          <>
            {/* Monté seul, sans Gobi, le moteur écrit lui-même ce qu'il faut regarder. */}
            <p className="phrase-message" role="status" aria-live="polite" data-refus-texte={messageDeRefus === '' ? 'non' : 'oui'}>
              {messageDeRefus}
            </p>
            {/* Le mot qui traverse va dans sa case (R59). Une copie, jamais l'élément réel. */}
            {vol === null ? null : (
              <div key={vol.marque} className="phrase-vol"><JetonEnVol vol={vol} dureeMs={DUREE_VOL_MS} /></div>
            )}
          </>
        }
      />
    </ZoneDeGlisser>
  );
}
