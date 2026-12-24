/**
 * `MoteurHistoire` — le composant hôte du moteur `histoire`. Lot L2-E, mise en scène portée
 * depuis `phrase` (R51/R52) après la lecture du décor par le père.
 *
 * Il ne décide de RIEN de la RÈGLE. Toute la règle vit dans `moteurHistoire` (paquet
 * `partage`) ; ce composant traduit un geste en `ActionHistoire`, fait battre l'horloge du
 * moteur, déclenche le retour sensoriel, et donne à voir l'état.
 *
 * « L'HISTOIRE SE JOUE » (T88, 24 décembre 2026, maquette acceptée par le parent)
 *
 * L'enfant lit, la question vient, il choisit une réponse. Le parent a refusé qu'on touche la phrase :
 * « c'est pas très pratique parce que c'est pas la réponse à la question ». La bonne réponse se joue dans
 * le lieu (`DessinsHistoire.tsx`, `lieux.ts`), moins d'une seconde, puis la question suivante vient. Une
 * erreur allume en jaune la phrase à relire (T82), et l'enfant rejoue aussitôt.
 *
 * Le récit est un CHAMP DE LECTURE : panneau de parchemin en haut, jamais sur le décor, jamais animé
 * (v2 § 9.3). Le cacher ou le relire est gratuit (R15), et les réponses restent toujours touchables.
 *
 * INVARIANTS : aucun `data-etat="echec"` (R14), aucun rouge sur un refus, toute cible fait 64 px au moins
 * (classe `.cible`).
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
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import type { ProprietesMoteur } from '../types.js';
import {
  regionsColoriables,
  useDerniereAllumee,
  useMesureCadre,
} from '../commun/mise-en-scene.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import { coupuresPermises, decouperEnPages, motsDuRecit, texteDePage } from './pages-recit.js';
import type { DecoupageDuRecit } from './pages-recit.js';
import { DessinsHistoire } from './DessinsHistoire.js';
import './histoire.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;
/** La bonne réponse se joue, sous les yeux de l'enfant, avant la question suivante. */
const DUREE_SCENE_MS = 900;
/** La fin de l'histoire se regarde un peu plus longtemps ; un toucher passe à la suite (`etat/finale.ts`). */
const DUREE_FIN_MS = 2000;

/** La question à laquelle l'enfant vient de répondre, tant que sa scène se joue. `null` : rien à montrer. */
function useSceneEnCours(etat: EtatHistoire, calme: boolean): number | null {
  const [suivi, fixerSuivi] = useState<{ readonly etat: EtatHistoire; readonly jouee: number | null }>({ etat, jouee: null });
  if (suivi.etat !== etat) {
    const avant = suivi.etat;
    const repondue = !calme && Object.keys(etat.acquis).length > Object.keys(avant.acquis).length;
    fixerSuivi({ etat, jouee: repondue ? avant.indexEtape : suivi.jouee });
  }
  const { jouee } = suivi;
  const finie = etat.termineMs !== null;
  useEffect(() => {
    if (jouee === null) return undefined;
    const minuterie = setTimeout(() => { fixerSuivi((s) => ({ ...s, jouee: null })); }, finie ? DUREE_FIN_MS : DUREE_SCENE_MS);
    return () => { clearTimeout(minuterie); };
  }, [jouee, finie]);
  return jouee;
}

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
  const origine = useRef<readonly [number, number]>([0, 0]);

  useEffect(() => {
    if (nbAcquis > precedents.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    precedents.current = nbAcquis;
  }, [nbAcquis, services]);

  const { marque: marqueErreur } = useRefusNouveau(etat.dernierRefus);
  const erreurVisible = useUnInstant(marqueErreur, DUREE_ERREUR_MS);
  useEffect(() => {
    if (marqueErreur === 0) return;
    serie.current = 0;
    services.retour.reinitialiserSerie();
    void services.retour.depotRefuse();
  }, [marqueErreur, services]);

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

  const sceneEnCours = useSceneEnCours(etat, animationsDesactivees);
  /** La question montrée : celle dont la scène se joue, sinon la question du moment. */
  const indexVu = sceneEnCours ?? etat.indexEtape;
  /** Sa bonne réponse est trouvée : elle est verte, et ne se touche plus. */
  const trouvee = sceneEnCours !== null || etat.termineMs !== null;
  const etape = etat.etapes[indexVu];
  const questionCourante = contenu.questions[indexVu];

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

  const optionParId = useMemo(
    () => new Map(contenu.options.map((o) => [o.id, o] as const)),
    [contenu.options],
  );

  // --- le décor reprend ses couleurs à mesure des réponses ----------------------
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const allumees = useMemo<readonly RegionAllumee[]>(
    () => regions.slice(0, Math.ceil((regions.length * nbAcquis) / Math.max(1, contenu.questions.length)))
      .map(({ id, centroide }) => ({ id, centroide, couleur: 'transparent' })),
    [regions, nbAcquis, contenu.questions.length],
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
  const relire = passages.length > 0
    && !trouvee && ((etape?.nbErreurs ?? 0) > 0 || etat.aide !== null);

  // `ZoneDeLecture` reste le seul à écrire du texte à lire : ses mots reçoivent un attribut, rien
  // ne change de place ni de forme. À chaque rendu, car une page tournée apporte d'autres mots.
  useLayoutEffect(() => {
    const zone = panneauRecit.current?.querySelector<HTMLElement>('.zone-lecture');
    if (zone === null || zone === undefined) return;
    const affiches = [...zone.querySelectorAll<HTMLElement>('.mot-lecture')];
    const passageDuMot = (rang: number): number => {
      const mot = mots[debutPage + rang];
      return (!relire && !trouvee) || mot === undefined ? -1 : passages.findIndex((p) => mot.debut >= p.debut && mot.fin <= p.fin);
    };
    affiches.forEach((element, rang) => {
      const passage = passageDuMot(rang);
      const allumer = (cible: Element | null, oui: boolean): void => {
        // Jaune : à relire. Verte : c'est là que l'enfant a lu la réponse, le temps de la scène.
        const attribut = trouvee ? 'data-bien-lu' : 'data-a-relire';
        cible?.removeAttribute(trouvee ? 'data-a-relire' : 'data-bien-lu');
        if (oui) cible?.setAttribute(attribut, 'oui');
        else cible?.removeAttribute(attribut);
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
  const explication = reponseRefusee === undefined || trouvee ? null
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
          cle={indexVu}
          animationsDesactivees={animationsDesactivees}
          data-plateau="etape-histoire"
          className="regle-du-moment histoire__question"
          data-regle-du-moment="histoire"
          data-etape-courante={String(Math.min(indexVu + 1, etat.etapes.length))}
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
            const refusee = erreurVisible && !trouvee && etiquetteRefusee === cle;
            const juste = trouvee && questionCourante?.reponse === cle;
            return (
              <button
                key={cle}
                type="button"
                {...ROLE_REPONSE}
                data-option={sceneEnCours !== null ? undefined : cle}
                data-refusee={refusee ? 'oui' : 'non'}
                data-juste={juste ? 'oui' : 'non'}
                className={`cible histoire__option${etat.aide?.cible === cle && !trouvee ? ' aide-cible' : ''}`}
                disabled={trouvee}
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
      <div className="histoire__decor" data-finale={etat.termineMs === null ? undefined : sceneEnCours === null ? 'vue' : 'en-cours'}>
        <SceneDecor
          habillage={habillage}
          allumees={allumees}
          derniere={null}
          animationsDesactivees={animationsDesactivees}
          ajustement="contenir"
        />
        <DessinsHistoire contenu={contenu} etat={etat} habillage={String(habillage.id)} secousse={marqueErreur} animationsDesactivees={animationsDesactivees} />
      </div>

      {/* Dans la scène, et non dans le pied : en paysage le bouton passe sous les réponses, et le lieu
          garde toute la hauteur. */}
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
          // Gobi le dit déjà à côté : écrit ici, il prendrait la place du décor.
          className={ditParGobi ? 'sr-only' : 'histoire__interface histoire__message'}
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
      </div>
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
      data-etape={etat.etapes[etat.indexEtape]?.identifiant ?? ''}
      data-composition={regimeCompact ? 'compacte' : 'confort'}
      data-regions-allumees={String(allumees.length)}
      scene={scene}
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
