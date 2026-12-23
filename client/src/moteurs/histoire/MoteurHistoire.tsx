/**
 * `MoteurHistoire` — le composant hôte du moteur `histoire`. Lot L2-E, mise en scène portée
 * depuis `phrase` (R51/R52) après la lecture du décor par le père.
 *
 * Il ne décide de RIEN de la RÈGLE. Toute la règle vit dans `moteurHistoire` (paquet
 * `partage`) ; ce composant traduit un geste en `ActionHistoire`, fait battre l'horloge du
 * moteur, déclenche le retour sensoriel, et donne à voir l'état.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CE QUI A CHANGÉ, ET POURQUOI
 *
 * Le décor se RALLUME à mesure que les bonnes réponses sont trouvées (R52) ; la cascade de
 * recoloration se calcule toujours par `mise-en-scene.ts`. Les options, elles, ne sont PAS posées
 * sur le décor : E09 (retour du parent, 9 octobre 2026) — elles suivent la question, dans un bloc
 * question + réponses sous le récit. Dérogation à la décision D pour ce moteur, écrite dans
 * Docs/socle-questions-et-lecture-2026-10-09.md § 5.
 *
 * ── LE RÉCIT RESTE UN CHAMP DE LECTURE, JAMAIS SUR LE DÉCOR ANIMÉ ─────────────────────────────
 * « Le décor s'agite, le texte jamais » (v2 § 9.3). `contenu.recit` peut faire plusieurs
 * phrases : le poser sur une pastille flottante le rendrait illisible. Il s'affiche donc en
 * PANNEAU, sur fond parchemin opaque, EN HAUT — jamais animé, jamais exclusif. Le basculer
 * reste gratuit et sans limite (R15), et `moteurHistoire.creerEtat` pose `recitVisible: true`
 * dès le départ : le récit et les options doivent donc rester TAPABLES en même temps. Une
 * première version de ce lot avait fait du récit un panneau qui recouvrait et désactivait les
 * options — la recette l'a attrapé (« bonne réponse » restait bloquée tant que le récit était
 * ouvert, c'est-à-dire tout le temps par défaut). Le récit occupe donc le HAUT de la scène, et le décor
 * se replie dans ce qui reste.
 *
 * ── LA QUESTION N'EST PLUS RÉPÉTÉE ICI ────────────────────────────────────────────────────────
 * R49 : `EcranNoeud` affiche déjà `question.texte` dans sa barre de consigne — il lit
 * `jeu.contenu.questions[].texte`, une forme que ce moteur déclare explicitement (voir
 * `EcranNoeud.extraireEtapes`). La répéter ici faisait lire deux fois la même ligne à un enfant
 * qui déchiffre. **Ce n'est PAS le récit**, qui lui n'est affiché nulle part ailleurs et reste
 * donc ici, en entier.
 *
 * TROIS INVARIANTS DE RENDU, inchangés et opposables :
 *   - **aucun `data-etat="echec"` n'est émis ici, ni ailleurs** (R14) ;
 *   - **aucun rouge sur un refus** : la cible oscille, elle ne se colore pas ;
 *   - **toute cible fait au moins 64 px** — la classe `.cible` le pose, jamais un nombre recopié.
 */

import { MessageStable } from '../../composants/MessageStable.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { CadreQuestion, ROLE_REPONSE } from '../../activite/Question.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { explicationHistoire, passagesARelire } from '@pierre/partage';
import type { ActionHistoire, ContenuHistoire, EtatHistoire } from '@pierre/partage';
import { ZoneDeLecture, styleDeLecture, useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { ProprietesMoteur } from '../types.js';
import {
  cadreJeuEtBornes,
  mesurerTexte,
  planifierCascade,
  regionsAllumeesDepuisAcquis,
  regionsColoriables,
  useDerniereAllumee,
  useMesureCadre,
} from '../commun/mise-en-scene.js';
import { coupuresPermises, decouperEnPages, motsDuRecit, texteDePage } from './pages-recit.js';
import type { DecoupageDuRecit } from './pages-recit.js';
import { DessinsHistoire } from './DessinsHistoire.js';
import './histoire.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/**
 * La place gardée dans le pied. Une mauvaise réponse a sa propre phrase, dite par Gobi (T81) ; le
 * pied ne l'écrit que si le moteur est monté seul. Les autres refus ne viennent jamais d'un doigt.
 */
const PLACE_DU_MESSAGE = ['On cherche une autre réponse.'] as const;

export function MoteurHistoire(
  proprietes: ProprietesMoteur<ContenuHistoire, EtatHistoire, ActionHistoire>,
): ReactElement {
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;

  // --- le battement ---------------------------------------------------------
  useEffect(() => {
    const identifiant = setInterval(() => {
      emettre({ type: 'battementHorloge' } as ActionHistoire);
    }, PERIODE_BATTEMENT_MS);
    return () => {
      clearInterval(identifiant);
    };
  }, [emettre]);

  // --- le retour sensoriel --------------------------------------------------
  const serie = useRef(0);
  const nbAcquis = Object.keys(etat.acquis).length;
  const precedents = useRef(nbAcquis);
  const marqueRefus = useRef(etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs);
  const origine = useRef<readonly [number, number]>([0, 0]);

  useEffect(() => {
    if (nbAcquis > precedents.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    precedents.current = nbAcquis;
  }, [nbAcquis, services]);

  useEffect(() => {
    const marque = etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs;
    if (marque !== 0 && marque !== marqueRefus.current) {
      serie.current = 0;
      services.retour.reinitialiserSerie();
      void services.retour.depotRefuse();
    }
    marqueRefus.current = marque;
  }, [etat.dernierRefus, services]);

  const noter = useCallback((evenement: { clientX: number; clientY: number }) => {
    origine.current = [evenement.clientX, evenement.clientY];
  }, []);

  const jouer = useCallback(
    (action: ActionHistoire, evenement: { clientX: number; clientY: number }) => {
      noter(evenement);
      emettre(action);
    },
    [emettre, noter],
  );

  const etape = etat.etapes[etat.indexEtape];
  const questionCourante = contenu.questions[etat.indexEtape];

  // --- la typographie de lecture ---------------------------------------------
  const reglages = useReglagesLecture();
  // Seules les variables de lecture descendent : les mots les lisent par la feuille de style.
  const variablesLecture = useMemo(
    () => Object.fromEntries(Object.entries(styleDeLecture(reglages)).filter(([cle]) => cle.startsWith('--'))),
    [reglages],
  );

  // --- la mesure du cadre -----------------------------------------------------
  const { racine, cadre } = useMesureCadre();
  const regimeCompact = cadre.largeur <= 700 || cadre.hauteur <= 520;

  // Le récit et les options restent tapables en même temps (R15). Le décor reçoit ce que la
  // scène lui laisse ; la cascade de recoloration se calcule sur le cadre entier de la scène.
  const { cadreJeu, bornes } = useMemo(() => cadreJeuEtBornes(cadre, 0), [cadre]);

  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const centroideParRegion = useMemo(
    () => new Map(regions.map((r) => [r.id, r.centroide] as const)),
    [regions],
  );

  const optionParId = useMemo(
    () => new Map(contenu.options.map((o) => [o.id, o] as const)),
    [contenu.options],
  );

  const mesurer = useCallback(
    (cle: string) => mesurerTexte(optionParId.get(cle)?.libelle ?? '', reglages),
    [optionParId, reglages],
  );

  // --- la dérivation : les options, en cascade par question --------------------
  const listesParEtape = useMemo(() => etat.etapes.map((e) => [...e.ordreAffichage]), [etat.etapes]);
  const plans = useMemo(
    () =>
      planifierCascade({
        habillage,
        listesParEtape,
        regions,
        cadre: cadreJeu,
        bornes,
        mesurer,
      }),
    [habillage, listesParEtape, regions, cadreJeu, bornes, mesurer],
  );

  const allumees = useMemo(
    () => regionsAllumeesDepuisAcquis(plans, etat.acquis, centroideParRegion),
    [plans, etat.acquis, centroideParRegion],
  );
  const derniere = useDerniereAllumee(allumees);

  // --- le récit long : le décor s'efface, puis le récit se lit en pages -------------------
  // Règle 1 du parent (Docs/regles-du-parent-exercices.md) : tout tient dans l'écran, un texte
  // n'est jamais rogné, on découpe avant de défiler. Tant que le récit tient au-dessus de la
  // question avec le décor dessous, rien ne change (les six histoires validées). S'il déborde,
  // le décor disparaît pendant que le récit est ouvert, et le récit se découpe en pages
  // mesurées (`pages-recit.ts`). « Cacher l'histoire » rend le décor.
  const panneauRecit = useRef<HTMLDivElement | null>(null);
  const fleche = useRef<HTMLButtonElement | null>(null);
  const mots = useMemo(() => motsDuRecit(contenu.recit), [contenu.recit]);
  const coupures = useMemo(() => coupuresPermises(mots), [mots]);

  // Une police qui finit de charger change la hauteur du texte : la décision se reprend.
  const [policesChargees, fixerPolicesChargees] = useState(0);
  useEffect(() => {
    const polices = typeof document === 'undefined' ? undefined : (document.fonts as FontFaceSet | undefined);
    if (polices === undefined) return undefined;
    let actif = true;
    const relancer = (): void => {
      if (actif) fixerPolicesChargees((n) => n + 1);
    };
    polices.addEventListener('loadingdone', relancer);
    void polices.ready.then(relancer);
    return () => {
      actif = false;
      polices.removeEventListener('loadingdone', relancer);
    };
  }, []);

  // La décision « récit long » vaut pour un cadre, un réglage de lecture et un état des polices.
  const cleMiseEnPage = `${String(cadre.largeur)}x${String(cadre.hauteur)}|${JSON.stringify(variablesLecture)}|${String(policesChargees)}|${contenu.recit}`;
  const [longue, fixerLongue] = useState<{ readonly cle: string; readonly source: HTMLElement } | null>(null);
  const recitLong = etat.recitVisible && longue !== null && longue.cle === cleMiseEnPage;

  // Le récit déborde-t-il de sa place, décor gardé ? Alors il passe en lecture longue. Le rendu
  // entier du récit est gardé (cloné) pour mesurer les pages.
  useLayoutEffect(() => {
    if (!etat.recitVisible || recitLong) return undefined;
    const panneau = panneauRecit.current;
    if (panneau === null) return undefined;
    const verifier = (): void => {
      if (panneau.scrollHeight <= panneau.clientHeight + 1) return;
      const source = panneau.querySelector<HTMLElement>('.zone-lecture');
      if (source !== null) fixerLongue({ cle: cleMiseEnPage, source: source.cloneNode(true) as HTMLElement });
    };
    verifier();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(verifier);
    observateur.observe(panneau);
    if (panneau.firstElementChild !== null) observateur.observe(panneau.firstElementChild);
    return () => {
      observateur.disconnect();
    };
  }, [etat.recitVisible, recitLong, cleMiseEnPage]);

  // Les pages : mesurées dans le panneau réel, reprises quand il change de taille (une question
  // plus haute à l'étape suivante, une rotation).
  const [decoupage, fixerDecoupage] = useState<(DecoupageDuRecit & { readonly cle: string }) | null>(null);
  useLayoutEffect(() => {
    if (!recitLong || longue === null) return undefined;
    const panneau = panneauRecit.current;
    if (panneau === null) return undefined;
    const mesurer = (): void => {
      const style = getComputedStyle(panneau);
      const px = (valeur: string): number => Number.parseFloat(valeur) || 0;
      const d = decouperEnPages({
        source: longue.source,
        hote: panneau,
        largeur: panneau.clientWidth - px(style.paddingLeft) - px(style.paddingRight),
        hauteur: panneau.clientHeight - px(style.paddingTop) - px(style.paddingBottom),
        largeurFleche: fleche.current?.offsetWidth ?? 64,
        ecart: px(style.columnGap),
        coupures,
      });
      fixerDecoupage((avant) =>
        avant !== null && avant.cle === longue.cle && avant.orientation === d.orientation
          && avant.bornes.join(',') === d.bornes.join(',')
          ? avant
          : { ...d, cle: longue.cle });
    };
    mesurer();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(panneau);
    return () => {
      observateur.disconnect();
    };
  }, [recitLong, longue, coupures]);

  // La page lue se repère par son premier mot : un nouveau découpage garde la même lecture.
  const [motDebut, fixerMotDebut] = useState(0);
  useEffect(() => {
    fixerMotDebut(0);
  }, [contenu.recit]);
  const decoupageValide = recitLong && decoupage !== null && longue !== null && decoupage.cle === longue.cle;
  const debutsDePage = decoupageValide ? decoupage.bornes : [0];
  let indexPage = 0;
  debutsDePage.forEach((borne, i) => {
    if (borne <= motDebut) indexPage = i;
  });
  const debutPage = debutsDePage[indexPage] ?? 0;
  const finPage = debutsDePage[indexPage + 1] ?? mots.length;
  const textePage = decoupageValide ? texteDePage(contenu.recit, mots, debutPage, finPage) : contenu.recit;
  const nbPages = debutsDePage.length;

  const etiquetteRefusee = etat.dernierRefus === null ? null : etat.dernierRefus.option;
  const marqueRefusCourante = etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs;

  // --- la phrase à relire (T82) -------------------------------------------------------------
  // Allumée dès la première erreur, ou quand Gobi aide, et jusqu'à la bonne réponse. Elle se déduit
  // de l'état : rien de neuf n'y est écrit, rien n'est compté.
  const passages = useMemo(() => passagesARelire(contenu.recit, questionCourante), [contenu.recit, questionCourante]);
  const relire = etat.termineMs === null && passages.length > 0
    && ((etape?.nbErreurs ?? 0) > 0 || etat.aide !== null);

  // `ZoneDeLecture` reste le seul à écrire du texte à lire : ses mots reçoivent un attribut, rien
  // ne change de place ni de forme. À chaque rendu, car une page tournée apporte d'autres mots.
  useLayoutEffect(() => {
    const zone = panneauRecit.current?.querySelector<HTMLElement>('.zone-lecture');
    if (zone === null || zone === undefined) return;
    const affiches = [...zone.querySelectorAll<HTMLElement>('.mot-lecture')];
    const passageDuMot = (rang: number): number => {
      const mot = mots[debutPage + rang];
      return !relire || mot === undefined ? -1 : passages.findIndex((p) => mot.debut >= p.debut && mot.fin <= p.fin);
    };
    affiches.forEach((element, rang) => {
      const passage = passageDuMot(rang);
      const allumer = (cible: Element | null, oui: boolean): void => {
        if (oui) cible?.setAttribute('data-a-relire', 'oui');
        else cible?.removeAttribute('data-a-relire');
      };
      allumer(element, passage >= 0);
      // L'espace qui suit s'allume aussi, à l'intérieur de la même phrase : une bande, pas des mots.
      const espace = element.nextElementSibling;
      if (espace !== null && !espace.classList.contains('mot-lecture')) {
        allumer(espace, passage >= 0 && passageDuMot(rang + 1) === passage);
      }
    });
  });

  // Dans un récit en pages, l'erreur ou l'appel à Gobi ouvre la page de la phrase. Jamais l'aide
  // venue toute seule : elle arrive pendant que l'enfant lit une autre page.
  const debutPassage = passages[0]?.debut;
  const aideAppelee = etape !== undefined && etape.aideDemandee !== 'aucune';
  useEffect(() => {
    if (debutPassage === undefined || (marqueRefusCourante === 0 && !aideAppelee)) return;
    const premier = mots.findIndex((mot) => mot.debut === debutPassage);
    if (premier >= 0) fixerMotDebut(premier);
  }, [marqueRefusCourante, aideAppelee, debutPassage, mots]);

  // --- ce que Gobi dit (T81) ----------------------------------------------------------------
  const reponseRefusee = etiquetteRefusee === null ? undefined : optionParId.get(etiquetteRefusee)?.libelle;
  const explication = reponseRefusee === undefined ? null
    : explicationHistoire(reponseRefusee, passages.length, etat.recitVisible);
  const ditParGobi = useExplicationRefus(explication, marqueRefusCourante);

  const scene = (
    <div ref={racine} className="histoire" style={variablesLecture as CSSProperties}>
      <div
        className="histoire__grille"
        data-recit-long={recitLong && etat.recitVisible ? 'oui' : undefined}
        data-recit-cache={etat.recitVisible ? undefined : 'oui'}
      >
      {/* ── LE RÉCIT — en haut de la scène, jamais sur le décor animé ──────────────────────
          Basculer est GRATUIT et sans limite (R15), et ne bloque JAMAIS les options. */}
      {etat.recitVisible && recitLong ? (
        <div
          ref={panneauRecit}
          data-plateau="recit"
          data-visible="oui"
          data-recit-long="oui"
          data-pages={String(nbPages)}
          data-page={String(indexPage + 1)}
          className="histoire__recit"
        >
          {/* La page ne bouge pas et ne s'anime pas : elle est remplacée d'un coup. */}
          <div className="histoire__page">
            <ZoneDeLecture
              key={debutPage}
              texte={textePage}
              motsCles={[]}
              etiquette={nbPages > 1
                ? `L’histoire : ${contenu.titre}, page ${String(indexPage + 1)} sur ${String(nbPages)}`
                : `L’histoire : ${contenu.titre}`}
            />
          </div>
          <div
            className="histoire__pages"
            role="group"
            aria-label={`Page ${String(indexPage + 1)} sur ${String(nbPages)}`}
            data-orientation={decoupageValide ? decoupage.orientation : 'colonne'}
            data-seule={nbPages <= 1 ? 'oui' : 'non'}
          >
            <button
              ref={fleche}
              type="button"
              data-action="page-avant"
              data-cachee={indexPage > 0 ? 'non' : 'oui'}
              className="cible histoire__tourner"
              aria-label="Page d’avant"
              tabIndex={indexPage > 0 ? undefined : -1}
              onClick={() => {
                fixerMotDebut(debutsDePage[indexPage - 1] ?? 0);
              }}
            >
              <FlechePage sens="avant" />
            </button>
            <button
              type="button"
              data-action="page-suivante"
              data-cachee={indexPage < nbPages - 1 ? 'non' : 'oui'}
              className="cible histoire__tourner"
              aria-label="Page suivante"
              tabIndex={indexPage < nbPages - 1 ? undefined : -1}
              onClick={() => {
                fixerMotDebut(debutsDePage[indexPage + 1] ?? debutPage);
              }}
            >
              <FlechePage sens="suivante" />
            </button>
          </div>
        </div>
      ) : etat.recitVisible ? (
        <div ref={panneauRecit} data-plateau="recit" data-visible="oui" className="histoire__recit">
          <ZoneDeLecture texte={contenu.recit} motsCles={[]} etiquette={`L’histoire : ${contenu.titre}`} />
        </div>
      ) : (
        // Élément présent même masqué : c'est ce qu'une recette observe pour vérifier le
        // basculement, exactement comme `[data-plateau="eclair"]` le fait pour `eclair`.
        <div data-plateau="recit" data-visible="non" hidden />
      )}

      {/* E09 / T19 : la question (thème question du socle) et ses réponses (thème réponse)
          forment UN bloc, juste sous le récit : on lit, on lit la question, on répond dessous.
          Les réponses ne sont plus dans la réserve à droite, loin de la question, ni posées sur
          le décor (dérogation à la décision D pour ce moteur : Docs/socle-questions-et-lecture-2026-10-09.md § 5). */}
      <div className="histoire__bloc-question">
        <CadreQuestion
          cle={etat.indexEtape}
          animationsDesactivees={animationsDesactivees}
          data-plateau="etape-histoire"
          className="regle-du-moment histoire__question"
          data-regle-du-moment="histoire"
          data-etape-courante={String(Math.min(etat.indexEtape + 1, etat.etapes.length))}
          data-etapes-total={String(etat.etapes.length)}
          aria-label={`Question actuelle : ${questionCourante?.texte ?? 'Réponds à la question.'}`}
        >
          <span data-cible-histoire="oui" className="histoire__lecture">
            <TexteColore texte={questionCourante?.texte ?? 'Réponds à la question.'} />
          </span>
        </CadreQuestion>

        {/* Les options sont toujours tapables — y compris pendant que le récit est ouvert :
            R15 dit « gratuit », pas « exclusif ». */}
        <div data-plateau="options" className="histoire__options">
          {(etape?.ordreAffichage ?? []).map((cle) => {
            const option = optionParId.get(cle);
            if (option === undefined) return null;
            const refusee = etiquetteRefusee === cle;
            const classes = ['cible', 'histoire__option'];
            if (!animationsDesactivees && refusee) classes.push('oscillation');
            if (etat.aide?.cible === cle) classes.push('aide-cible');
            return (
              <button
                key={refusee ? `${cle}-${String(marqueRefusCourante)}` : cle}
                type="button"
                {...ROLE_REPONSE}
                data-option={cle}
                className={classes.join(' ')}
                onClick={(evenement) => {
                  jouer({ type: 'repondre', option: cle }, evenement);
                }}
              >
                <TexteColore texte={option.libelle} />
              </button>
            );
          })}
        </div>
      </div>

      {/* ------------------------------------------------------------- le décor */}
      <div className="histoire__decor">
        <SceneDecor
          habillage={habillage}
          allumees={allumees}
          derniere={derniere}
          animationsDesactivees={animationsDesactivees}
          ajustement="contenir"
        />
        <DessinsHistoire contenu={contenu} etat={etat} animationsDesactivees={animationsDesactivees} />
      </div>
      </div>
    </div>
  );

  const pied = (
    <div data-plateau="controles" className="histoire__controles">
      <button
        type="button"
        data-action="recit"
        className="cible histoire__interface"
        onClick={() => {
          emettre({ type: 'basculerRecit' } as ActionHistoire);
        }}
      >
        {etat.recitVisible ? 'Cacher l’histoire' : 'Relire l’histoire'}
      </button>

      <p
        role="status"
        aria-live="polite"
        className="histoire__interface histoire__message"
        data-refus-texte={explication === null ? 'non' : 'oui'}
        data-animations={animationsDesactivees ? 'calmes' : 'vives'}
      >
        <MessageStable messages={PLACE_DU_MESSAGE}>
          {explication === null ? (etat.aide?.texte ?? '') : ditParGobi ? '' : explication}
        </MessageStable>
      </p>

      <p role="status" aria-live="polite" data-annonce="coloriage" className="sr-only">
        {derniere === null
          ? ''
          : `${regions.find((r) => r.id === derniere.id)?.libelle ?? derniere.id} reprend ses couleurs.`}
      </p>
    </div>
  );

  // Les deux contrôles (écouter, aide) sont portés par l'écran, pas par le moteur (R10).
  return (
    <DispositionMoteur
      moteur="histoire"
      // Sur petit écran, le récit ouvert et la question réclament leur hauteur : la page défile
      // plutôt que de laisser la scène déborder sur « Relire l'histoire ».
      hauteurPetitEcran="contenu"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      data-aide={etat.niveauAide}
      data-etape={etape === undefined ? '' : etape.identifiant}
      data-composition={regimeCompact ? 'compacte' : 'confort'}
      data-regions-allumees={String(allumees.length)}
      scene={scene}
      pied={pied}
    />
  );
}

/**
 * La flèche d'une page : dessinée, jamais un caractère que la tablette peindrait en émoji. Une
 * flèche à hampe, pas un triangle plein : le triangle se lit « lecture du son ».
 */
function FlechePage({ sens }: { readonly sens: 'avant' | 'suivante' }): ReactElement {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false">
      <path
        d={sens === 'suivante' ? 'M4 12 H19 M13 6 L19 12 L13 18' : 'M20 12 H5 M11 6 L5 12 L11 18'}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
