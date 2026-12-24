/**
 * `MoteurPaires` — LES CORDES (T88, Docs/contrat-refonte-francais-2026-12-24.md, 24 décembre 2026).
 *
 * L'enfant tire une corde d'une carte à l'autre, ou touche l'une puis l'autre. Elle casse d'un coup si les deux
 * ne vont pas ensemble ; sinon elle reste tendue, la phrase dit pourquoi (T85), et la scène répond.
 *
 * Il ne décide de RIEN de la règle : tout vit dans `moteurPaires` (paquet `partage`). Ce composant traduit un
 * geste en `ActionPaires`, fait battre l'horloge et montre l'état. Le reste a son fichier :
 *   - `composition.ts` : quelle carte sur quelle rive ;
 *   - `disposition.ts` : colonnes et tailles, mesurées après rendu ;
 *   - `Cordes.tsx`     : le calque qui suit les positions réelles des cartes ;
 *   - `lieux.ts`, `ReponseDuLieu.tsx` : ce que chaque décor répond.
 *
 * TROIS INVARIANTS DE RENDU, opposables :
 *   - aucun `data-etat="echec"` (R14) et une paire trouvée ne se reprend jamais ;
 *   - toute carte fait au moins 64 px ; toucher suffit, tirer est un plus ;
 *   - une carte-image ne montre jamais son mot : il reste son nom accessible.
 */

import { MessageStable } from '../../composants/MessageStable.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { DndContext, MouseSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import type { CollisionDetection, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { cartesDuRefus, explicationPaires, lienDeLaPaire, partieAllumee } from '@pierre/partage';
import type { ActionPaires, ContenuPaires, EtatPaires } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import { couleurDeRegion, regionsColoriables } from '../../habillages/emplacements.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { LieuDuJeu } from '../../scene-jeu/LieuDuJeu.js';
import { useDerniereAllumee } from '../commun/mise-en-scene.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import { decouperEnVagues, policesChargees, vagueDeLEtape } from '../commun/vagues.js';
import { composerRives } from './composition.js';
import { Cordes } from './Cordes.js';
import type { Corde } from './Cordes.js';
import { cartesCachees, disposer, dispositionDeborde, hauteurBornee } from './disposition.js';
import { lieuPaires } from './lieux.js';
import { ReponseDuLieu } from './ReponseDuLieu.js';
import './paires.css';
import { styleDeLecture, useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import type { ProprietesMoteur } from '../types.js';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { TexteColore } from '../../lecture/TexteColore.js';

/** Dérivé localement, comme `tri` pour ses éléments, plutôt que d'ajouter un symbole au barillet. */
type CartePaires = ContenuPaires['cartes'][number];

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** La dernière corde d'une vague se regarde avant que les cartes suivantes arrivent. */
const DUREE_VAGUE_TENUE_MS = 900;
/** Tout est relié : le temps de lire pourquoi les deux derniers mots vont ensemble. Un toucher passe à la suite. */
const DUREE_FINALE_PAIRES_MS = 2600;

/** Nombre de corrections de la disposition avant de découper le plateau (T57). */
const ESSAIS_AVANT_CONFIRMATION = 4;

/** Une grande carte-phrase ne doit pas choisir sa voisine à la place de l'image sous le doigt. */
const carteSousLePointeur: CollisionDetection = (argumentsCollision) => pointerWithin({
  ...argumentsCollision,
  droppableContainers: argumentsCollision.droppableContainers.filter(
    (cible) => cible.id !== argumentsCollision.active.id,
  ),
});

/** La page suit le doigt vers le haut ou le bas, jamais sur le côté : les cibles bougeraient pendant le geste. */
const AUTO_DEFILEMENT = { threshold: { x: 0, y: 0.15 } };

/** Même requête que le « petit écran » de `activite/socle.css` : là seulement, la page défile. */
const REQUETE_PAGE_DEFILANTE = '(max-width: 600px), (max-height: 500px)';

function usePageDefilante(): boolean {
  const lire = (): boolean => typeof matchMedia === 'function' && matchMedia(REQUETE_PAGE_DEFILANTE).matches;
  const [defilante, fixer] = useState(lire);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const requete = matchMedia(REQUETE_PAGE_DEFILANTE);
    const suivre = (): void => { fixer(requete.matches); };
    requete.addEventListener('change', suivre);
    return () => { requete.removeEventListener('change', suivre); };
  }, []);
  return defilante;
}

/**
 * CE QUE LE REFUS DIT — jamais ce qui a raté, jamais la carte attendue (v2 § 5.4, R58).
 * `paire-fausse` ne fait plus que garder la place : Gobi dit pourquoi (T81, `explicationPaires`).
 */
const MESSAGES_DE_REFUS: Readonly<Record<string, string>> = {
  'paire-fausse': 'On cherche une autre carte qui va avec.',
  'paire-hors-consigne': 'On garde cette carte pour une autre fois.',
  'carte-deja-appariee': 'Cette paire est déjà trouvée.',
  'meme-carte': 'On cherche une AUTRE carte.',
  'carte-inconnue': 'On cherche une carte à retourner.',
};

// ------------------------------------------------------------------ une carte, sur sa rive

interface ProprietesCarteSurRive {
  readonly carte: CartePaires;
  readonly rive: 'gauche' | 'droite';
  readonly prise: boolean;
  readonly appariee: boolean;
  readonly refusee: boolean;
  readonly aidee: boolean;
  /** T85 — les lettres à allumer dans le mot, `[debut, fin)`, ou rien. */
  readonly allumage: readonly [number, number] | null;
  onToucher(carte: CartePaires, evenement: { clientX: number; clientY: number }): void;
}

function CarteSurRive({ carte, rive, prise, appariee, refusee, aidee, allumage, onToucher }: ProprietesCarteSurRive): ReactElement {
  // Tirer ne déplace pas la carte : c'est la corde qui suit le doigt (`Cordes`).
  const { attributes, listeners, setNodeRef: brancherSource } = useDraggable({ id: carte.id, disabled: appariee });
  const { setNodeRef: brancherCible, isOver, active } = useDroppable({ id: carte.id, disabled: appariee });
  const brancher = useCallback((noeud: HTMLButtonElement | null) => {
    brancherSource(noeud);
    brancherCible(noeud);
  }, [brancherSource, brancherCible]);

  return (
    <button
      ref={brancher}
      type="button"
      {...ROLE_REPONSE}
      className={aidee ? 'cible paires-carte aide-cible' : 'cible paires-carte'}
      data-carte={carte.id}
      data-face={carte.face}
      data-rive={rive}
      data-retournee={prise ? 'oui' : 'non'}
      data-appariee={appariee ? 'oui' : 'non'}
      data-refusee={refusee ? 'oui' : 'non'}
      data-survol={isOver && active?.id !== carte.id ? 'oui' : 'non'}
      disabled={appariee}
      aria-label={carte.libelle}
      onClick={(evenement) => { onToucher(carte, evenement); }}
      {...listeners}
      {...attributes}
      aria-pressed={prise}
    >
      {carte.face === 'image' && carte.asset !== null ? (
        <img
          data-illustration-carte="oui"
          src={urlAsset(String(carte.asset))}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : allumage === null ? (
        <TexteColore texte={carte.libelle} />
      ) : (
        <MotAllume texte={carte.libelle} allumage={allumage} />
      )}
    </button>
  );
}

/**
 * Le même mot, à la même place, une partie allumée (T85). Un fond sous les lettres : ni marge ni
 * graisse, la carte garde sa largeur. Les couleurs des syllabes s'effacent : une seule chose à voir.
 */
function MotAllume({ texte, allumage: [debut, fin] }: {
  readonly texte: string;
  readonly allumage: readonly [number, number];
}): ReactElement {
  return (
    <span>
      {texte.slice(0, debut)}
      <span className="paires-commun" data-partie-allumee={texte.slice(debut, fin)}>{texte.slice(debut, fin)}</span>
      {texte.slice(fin)}
    </span>
  );
}

// ------------------------------------------------------------------ les vagues

/**
 * La vague que l'enfant voit. Quand la suivante arrive, celle qu'il vient de finir reste un instant : sans cela
 * la dernière corde disparaîtrait dans le geste même qui la tend.
 */
function useVagueTenue(cible: number, nombre: number, animationsDesactivees: boolean): number {
  const [suivi, fixerSuivi] = useState({ cible, nombre, tenue: null as number | null });
  if (suivi.cible !== cible || suivi.nombre !== nombre) {
    const avance = suivi.nombre === nombre && cible === suivi.cible + 1 && !animationsDesactivees;
    fixerSuivi({ cible, nombre, tenue: avance ? suivi.cible : null });
  }
  useEffect(() => {
    if (suivi.tenue === null) return undefined;
    const minuterie = setTimeout(() => { fixerSuivi((avant) => ({ ...avant, tenue: null })); }, DUREE_VAGUE_TENUE_MS);
    return () => { clearTimeout(minuterie); };
  }, [suivi.tenue]);
  return suivi.tenue ?? cible;
}

// ------------------------------------------------------------------ le moteur

export function MoteurPaires(
  proprietes: ProprietesMoteur<ContenuPaires, EtatPaires, ActionPaires>,
): ReactElement {
  // R49 : la consigne n'est pas répétée ici, `EcranNoeud` la porte. Les cartes viennent de `etat.cartes`, déjà
  // mélangé (R32/R44) ; `contenu` dit la rive de chacune et pourquoi deux cartes vont ensemble (T85).
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;

  // --- le battement ---------------------------------------------------------
  useEffect(() => {
    const identifiant = setInterval(() => {
      emettre({ type: 'battementHorloge' } as ActionPaires);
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
    (action: ActionPaires, evenement: { clientX: number; clientY: number }) => {
      noter(evenement);
      emettre(action);
    },
    [emettre, noter],
  );

  const reglages = useReglagesLecture();
  const styleLecture = useMemo(() => {
    // Le fond de lecture est celui des CARTES : posé sur les rives, il cachait tout le décor.
    const { backgroundColor: _fond, ...style } = styleDeLecture(reglages);
    return style;
  }, [reglages]);

  // --- le découpage en vagues (décision du parent du 30 oct., contrat du socle § 12) ----------
  // Quand aucune disposition ne tient, même serrée, les cartes se montrent par VAGUES de consignes contiguës
  // (`commun/vagues.ts`) : celles de l'étape en cours sont toujours là. Cliquet par taille de scène, lue dans
  // le DOM au moment même de la mesure : la taille tenue par React retarde d'un rendu pendant une rotation, et
  // rangeait la mesure du nouveau format sous la clé de l'ancien (mesuré le 30 oct.). Une autre taille repart
  // d'une seule vague.
  const plateau = useRef<HTMLDivElement | null>(null);
  const rives = useRef<HTMLDivElement | null>(null);
  const [vaguesMesurees, fixerVaguesMesurees] = useState<{ cle: string; nombre: number }>({ cle: '', nombre: 1 });
  const vagues = useMemo(
    () => decouperEnVagues(etat.etapes.map((etape) => etape.ordreAffichage.length), vaguesMesurees.nombre),
    [etat.etapes, vaguesMesurees.nombre],
  );
  const vagueMontree = useVagueTenue(vagueDeLEtape(vagues, etat.indexEtape), vagues.length, animationsDesactivees);
  const cartesMontrees = useMemo(() => {
    if (vagues.length <= 1) return etat.cartes;
    const nommees = new Set(etat.etapes.flatMap((etape) => etape.ordreAffichage));
    const paires = new Set((vagues[vagueMontree] ?? []).flatMap((index) => etat.etapes[index]?.ordreAffichage ?? []));
    // Une paire qu'aucune étape ne nomme est de toutes les vagues : jamais perdue.
    return etat.cartes.filter((carte) => paires.has(carte.paire) || !nommees.has(carte.paire));
  }, [etat.cartes, etat.etapes, vagues, vagueMontree]);
  const nombreEtapes = etat.etapes.length;
  const composition = useMemo(() => composerRives(cartesMontrees, contenu.cartes), [cartesMontrees, contenu.cartes]);

  // --- la disposition, mesurée ------------------------------------------------------------------
  const [nombreGauche, nombreDroite] = [composition.gauche.length, composition.droite.length];
  // Un autre jeu de cartes (nœud suivant, vague suivante) se remesure, même à nombre égal.
  const jeuDeCartes = cartesMontrees.map((c) => `${c.id}:${c.libelle}`).join('|');
  useLayoutEffect(() => {
    const noeud = rives.current;
    const cadreScene = plateau.current;
    if (noeud === null || cadreScene === null) return undefined;
    let image = 0;
    let confirmation = 0;
    let corrections = 0;
    let empreinte: string | null = null;
    let actif = true;
    const ajuster = (confirmee: boolean): void => {
      if (!actif) return;
      const posee = disposer(noeud, cadreScene, nombreGauche, nombreDroite);
      if (posee === null) return;
      empreinte = posee;
      // Une carte reste cachée : une vague de plus (au plus une consigne par vague).
      // Sur petit écran, la hauteur suit le contenu : la clé n'en dépend pas, rien n'oscille.
      // La police de lecture entre dans la clé : mesuré avec la police de repli, le plateau se découpe tout de
      // suite (mieux vaut trop découper un instant que rogner), puis repart d'une seule vague avec la vraie.
      const cle = `${String(cadreScene.clientWidth)}x${hauteurBornee(noeud) ? String(cadreScene.clientHeight) : 'libre'}|${policesChargees() ? 'police' : 'repli'}`;
      const cachees = cartesCachees(noeud);
      // Une image transitoire ne fait pas monter le cliquet. Mesuré le 30 oct. : la première image après une
      // rotation montre les cartes 15 px hors de la scène, la suivante les remet dedans. Le débordement doit se
      // confirmer deux images plus tard. La mesure synchrone du montage, elle, est faite avant la peinture sur
      // la mise en page réelle : elle compte tout de suite, sans quoi l'enfant verrait des cartes rognées.
      if (cachees && !confirmee) {
        cancelAnimationFrame(confirmation);
        confirmation = requestAnimationFrame(() => {
          confirmation = requestAnimationFrame(() => { ajuster(true); });
        });
      }
      fixerVaguesMesurees((avant) => {
        // Autre taille, mesurée sur plusieurs vagues : on repart d'une seule, puis on remesure.
        if (avant.cle !== cle && avant.nombre !== 1) return { cle, nombre: 1 };
        const nombre = cachees && confirmee && avant.nombre < nombreEtapes ? avant.nombre + 1 : avant.nombre;
        return avant.cle === cle && nombre === avant.nombre ? avant : { cle, nombre };
      });
    };
    ajuster(true);
    if (typeof ResizeObserver !== 'function') {
      return () => {
        actif = false;
        cancelAnimationFrame(confirmation);
      };
    }
    // Mesurer à l'image suivante : pendant un redimensionnement, le navigateur notifie des tailles transitoires,
    // et retoucher les rives dans le rappel même relancerait l'observateur en boucle.
    const planifier = (): void => {
      if (!actif) return;
      corrections = 0;
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => { ajuster(false); });
    };
    const observateur = new ResizeObserver(planifier);
    observateur.observe(cadreScene);
    // La police de lecture arrive parfois après le premier rendu : le texte change de taille sans que la scène
    // bouge. Une image de carte aussi : `load` ne remonte pas, on l'écoute en capture.
    const polices = typeof document === 'undefined' ? undefined : document.fonts;
    polices?.addEventListener('loadingdone', planifier);
    void polices?.ready.then(planifier);
    noeud.addEventListener('load', planifier, true);
    // Une mesure prise sur une géométrie qui change ENSUITE sans que la scène bouge (mesuré le 31 oct.). On
    // observe donc les cartes et l'on refait le choix : une carte qui déborde se corrige toujours ; sinon au
    // plus deux corrections par taille de scène, pour qu'aucun choix ne puisse osciller.
    let verification = 0;
    const verifier = (): void => {
      if (!actif) return;
      cancelAnimationFrame(verification);
      verification = requestAnimationFrame(() => {
        if (!actif) return;
        if (!dispositionDeborde(noeud) && corrections >= 2) return;
        // T57 (19 déc. 2026) : quand rien ne tient, la correction sans borne clignotait à chaque image, et
        // chaque essai annulait la confirmation qui aurait ajouté une vague. Au bout de quatre essais, le
        // débordement est confirmé une fois : une vague de plus, puis plus rien ne bouge.
        if (corrections >= ESSAIS_AVANT_CONFIRMATION) {
          if (corrections === ESSAIS_AVANT_CONFIRMATION) {
            corrections += 1;
            cancelAnimationFrame(confirmation);
            ajuster(true);
          }
          return;
        }
        const avant = empreinte;
        ajuster(false);
        if (empreinte !== avant) corrections += 1;
      });
    };
    const observateurCartes = new ResizeObserver(verifier);
    for (const carte of noeud.querySelectorAll('[data-carte]')) observateurCartes.observe(carte);
    return () => {
      actif = false;
      cancelAnimationFrame(image);
      cancelAnimationFrame(confirmation);
      cancelAnimationFrame(verification);
      observateur.disconnect();
      observateurCartes.disconnect();
      polices?.removeEventListener('loadingdone', planifier);
      noeud.removeEventListener('load', planifier, true);
    };
  }, [nombreGauche, nombreDroite, jeuDeCartes, reglages, nombreEtapes]);

  // --- l'avancée : les paires trouvées, la couleur du décor, la réponse de la scène ---------------
  const etape = etat.etapes[etat.indexEtape];
  // Le compteur porte sur tout l'exercice, jamais sur un groupe interne que l'enfant ne voit pas.
  const pairesAttendues = useMemo(
    () => [...new Set(etat.etapes.flatMap((candidate) => candidate.ordreAffichage))],
    [etat.etapes],
  );
  const total = pairesAttendues.length;
  const pairesTrouvees = pairesAttendues.filter((paire) => etat.acquis[paire] !== undefined).length;
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const nombreAllume = total === 0 ? 0 : Math.round((regions.length * pairesTrouvees) / total);
  const allumees = useMemo<readonly RegionAllumee[]>(
    () => regions.slice(0, nombreAllume).map((region) => ({
      id: region.id, couleur: couleurDeRegion(habillage, region.rang), centroide: region.centroide,
    })),
    [regions, nombreAllume, habillage],
  );
  const derniere = useDerniereAllumee(allumees);
  const termine = etat.termineMs !== null;
  const finaleEnCours = useUnInstant(termine ? 1 : 0, DUREE_FINALE_PAIRES_MS);

  // --- l'erreur : la corde casse, le lieu secoue, l'enfant rejoue tout de suite (T89) --------------
  const marqueRefusCourante = etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs;
  const refusees = cartesDuRefus(etat);
  const { refus: refusNouveau, marque } = useRefusNouveau(etat.dernierRefus);
  const erreurVisible = useUnInstant(marque, DUREE_ERREUR_MS) && refusNouveau !== null && refusees !== null;
  // T81 — Gobi dit pourquoi ces deux cartes-là ne vont pas ensemble, jusqu'au toucher suivant.
  const explication = refusees === null ? null : explicationPaires(contenu, refusees[0], refusees[1]);
  const ditParGobi = useExplicationRefus(explication, marqueRefusCourante);
  const messageDeRefus = etat.dernierRefus === null ? ''
    : explication === null ? (MESSAGES_DE_REFUS[etat.dernierRefus.motif] ?? '')
      : ditParGobi ? '' : explication;

  // T85 — la dernière paire trouvée reste écrite sous le plateau, sur la ligne déjà réservée au
  // message. Les acquis se rangent dans l'ordre des trouvailles : la dernière clé est la dernière.
  const derniereTrouvee = Object.keys(etat.acquis).at(-1);
  const lien = derniereTrouvee === undefined ? '' : lienDeLaPaire(contenu, derniereTrouvee);
  const placeDuMessage = useMemo(
    () => [...Object.values(MESSAGES_DE_REFUS), ...contenu.cartes.map((carte) => lienDeLaPaire(contenu, carte.paire))],
    [contenu],
  );
  const lienVisible = etat.dernierRefus === null && lien !== '';

  /** Les lettres allumées : pour toujours dans une paire trouvée, le temps du refus sinon. */
  const allumageDe = (carte: CartePaires): readonly [number, number] | null => {
    const trouvee = etat.acquis[carte.paire] !== undefined;
    const autre = trouvee
      ? contenu.cartes.find((c) => c.paire === carte.paire && c.id !== carte.id)
      : refusees?.some((c) => c.id === carte.id) === true ? refusees.find((c) => c.id !== carte.id) : undefined;
    return autre === undefined ? null : partieAllumee(contenu, carte, autre);
  };

  const cordes: Corde[] = pairesAttendues.flatMap((paire): Corde[] => {
    const [de, a] = cartesMontrees.filter((carte) => carte.paire === paire);
    return etat.acquis[paire] === undefined || de === undefined || a === undefined ? []
      : [{ cle: paire, de: de.id, a: a.id, etat: 'tendue' }];
  });
  if (erreurVisible) cordes.push({ cle: `cassee-${String(marque)}`, de: refusees[0].id, a: refusees[1].id, etat: 'cassee' });

  const toucherCarte = useCallback(
    (carte: CartePaires, evenement: { clientX: number; clientY: number }) => {
      // Deux cartes de la même rive ne se relient jamais : l'enfant change de carte, ce n'est pas une erreur.
      // Reposer la première n'en compte pas non plus (`meme-carte`).
      const tenue = etat.carteRetournee;
      const memeRive = (['gauche', 'droite'] as const).some((cote) =>
        [tenue, carte.id].every((id) => composition[cote].some((c) => c.id === id)));
      if (tenue !== null && tenue !== carte.id && memeRive) emettre({ type: 'retourner', carte: tenue });
      jouer({ type: 'retourner', carte: carte.id }, evenement);
    },
    [composition, emettre, etat.carteRetournee, jouer],
  );

  // --- tirer une corde, l'autre geste (T11) -------------------------------------------------------
  // Sur petit écran, la page défile (socle.css, contrat § 3 S2) : un balayage immédiat lui appartient, même
  // s'il commence sur une carte, et le maintien distingue la corde voulue. Ailleurs la page ne défile jamais :
  // exiger un maintien faisait échouer le geste naturel (mesuré : parcours-glisser-et-toucher).
  const pageDefilante = usePageDefilante();
  const capteurs = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: pageDefilante ? { delay: 250, tolerance: 5 } : { distance: 8 },
    }),
  );
  const [tiree, fixerTiree] = useState<string | null>(null);
  const auDebutDuTir = useCallback((evenement: DragStartEvent) => { fixerTiree(String(evenement.active.id)); }, []);
  const auBoutDuTir = useCallback(
    (evenement: DragEndEvent) => {
      fixerTiree(null);
      const source = String(evenement.active.id);
      const cible = evenement.over === null ? null : String(evenement.over.id);
      const tenue = etat.carteRetournee;
      const retourner = (carte: string): void => { emettre({ type: 'retourner', carte }); };
      // La corde rejoint la carte déjà choisie : ce sont ces deux-là, et rien d'autre.
      if (cible !== null && cible === tenue) { retourner(source); return; }
      // Une AUTRE carte était choisie : tirer d'ici la remplace. La reposer ne compte pas d'erreur (`meme-carte`).
      if (tenue !== null && tenue !== source) retourner(tenue);
      if (tenue !== source) retourner(source);
      if (cible !== null && cible !== source) retourner(cible);
    },
    [emettre, etat.carteRetournee],
  );
  const lacher = useCallback(() => { fixerTiree(null); }, []);

  const rendreRive = (cote: 'gauche' | 'droite'): ReactElement => (
    <div className="paires-rive" data-cote-rive={cote}>
      {composition[cote].map((carte) => (
        <CarteSurRive
          key={carte.id}
          carte={carte}
          rive={cote}
          prise={tiree === null ? etat.carteRetournee === carte.id : tiree === carte.id}
          appariee={etat.acquis[carte.paire] !== undefined}
          refusee={erreurVisible && refusees.some((c) => c.id === carte.id)}
          aidee={etat.aide !== null && etat.aide.cible === carte.paire}
          allumage={allumageDe(carte)}
          onToucher={toucherCarte}
        />
      ))}
    </div>
  );
  const secousse = refusNouveau !== null && refusees !== null ? marque : 0;

  return (
    <DndContext sensors={capteurs} autoScroll={AUTO_DEFILEMENT} collisionDetection={carteSousLePointeur}
      onDragStart={auDebutDuTir} onDragEnd={auBoutDuTir} onDragCancel={lacher}>
      <DispositionMoteur
        moteur="paires"
        hauteurPetitEcran="contenu"
        data-habillage={habillage.id}
        data-termine={termine ? 'oui' : 'non'}
        data-finale={!termine || animationsDesactivees ? undefined : finaleEnCours ? 'en-cours' : 'vue'}
        data-aide={etat.niveauAide}
        data-etape={etape === undefined ? '' : etape.identifiant}
        data-regions-allumees={String(allumees.length)}
        data-vagues={`${String(vagueMontree + 1)}/${String(vagues.length)}`}
        data-animations={animationsDesactivees ? 'calmes' : 'vives'}
        scene={
          <div className="paires-plateau" ref={plateau}>
            <div className="paires-decor">
              <SceneDecor
                habillage={habillage}
                allumees={allumees}
                derniere={derniere}
                animationsDesactivees={animationsDesactivees}
                ajustement="contenir"
              />
            </div>
            <LieuDuJeu secousse={secousse} animationsDesactivees={animationsDesactivees}>
              <ReponseDuLieu lieu={lieuPaires(habillage.id)} trouvees={pairesTrouvees} total={total} />
            </LieuDuJeu>
            {/* Cartes et cordes secouent ensemble : le calque garde ainsi ses positions relatives. */}
            <div className="paires-jeu" data-secousse={secousse === 0 || animationsDesactivees ? 'non' : secousse % 2 === 0 ? 'paire' : 'impaire'}>
              <Cordes cordes={cordes} tiree={tiree} />
              <div className="paires-rives" data-plateau="cartes" ref={rives} style={styleLecture}>
                {rendreRive('gauche')}
                {rendreRive('droite')}
              </div>
            </div>
          </div>
        }
        pied={
          <div className="paires-reperes">
            {/* T10 — le cadre commun, mais pas d'étape : le réducteur accepte une paire d'un
                groupe suivant avant la première (tests/unitaires/liberte-ordre-moteurs.test.ts),
                donc « Étape n sur N » mentirait. Reste le compteur de paires, dans le même style
                que partout, et ICI, sous le plateau : monté dans la barre de consigne, sa rangée
                de plus cachait 8 cartes de cite-des-histoires-02 en 1100×700 (mesuré,
                bac-a-sable/socle-etape/entete-diagnostic.spec.ts). */}
            {etape === undefined ? null : (
              <RepereEtape
                moteur="paires"
                rang={etat.indexEtape + 1}
                total={etat.etapes.length}
                afficherRang={false}
                dansLaBarre={false}
                detail={`${String(pairesTrouvees)} / ${String(total)} paires`}
                animationsDesactivees={animationsDesactivees}
              />
            )}
            <p
              role="status"
              aria-live="polite"
              data-refus-texte={etat.dernierRefus === null ? 'non' : 'oui'}
              data-animations={animationsDesactivees ? 'calmes' : 'vives'}
            >
              <MessageStable messages={placeDuMessage}>
                {lienVisible
                  ? <span className="paires-lien" data-lien-paire={derniereTrouvee}>{lien}</span>
                  : messageDeRefus === '' ? (etat.aide?.texte ?? '') : messageDeRefus}
              </MessageStable>
            </p>
          </div>
        }
      />
    </DndContext>
  );
}
