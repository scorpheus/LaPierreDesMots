/**
 * `MoteurAttrape` — le composant hôte du moteur `attrape`. Lot L2-E, mise en scène portée
 * depuis `phrase` (R51/R52), et le défaut mesuré pour CE moteur :
 *
 *     « cibles MOBILES » → 0 primitive de mouvement dans le moteur
 *
 * Il ne décide de RIEN de la RÈGLE. Toute la règle vit dans `moteurAttrape` (paquet `partage`) ;
 * ce composant traduit un geste en `ActionAttrape`, fait battre l'horloge du moteur, déclenche
 * le retour sensoriel, et donne à voir l'état.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * OÙ SONT POSÉES LES CIBLES
 *
 * Les boîtes tactiles réelles sont rangées par une grille mesurée (`composerGrilleCibles`) : toutes les
 * cibles restent à l'écran, sans se recouvrir ni faire défiler la tablette. `CibleAttrape.depart` n'est plus
 * une position absolue : deux positions publiées pouvaient se rejoindre sur un téléphone.
 *
 * ── CE QUE LE DÉCOR CHANGE (T88, 24 déc. 2026) ───────────────────────────────────────────────
 * Un mot est porté par un poisson, une luciole, une feuille ou une étoile (`lieux.ts`). LE MOT NE BOUGE
 * PLUS : « rien ne bouge dans un texte en cours de lecture ». C'est l'habit, derrière le bouton, qui remue
 * (`data-derive`) ; la grille lui réserve sa place. Attrapé, le bouton disparaît tout de suite ; un envol
 * dessiné à part rejoint le seau, la lanterne ou le nid, à hauteur fixe pour que la grille ne bouge jamais.
 * Une étoile, elle, reste dans le ciel à sa place.
 *
 * ── DÉTERMINISTE, SANS `Math.random` NI `Date.now` ────────────────────────────────────────────
 * Teinte et décalage de l'habit viennent de l'IDENTIFIANT de la cible par un petit hachage pur.
 *
 * ── `prefers-reduced-motion` : animations coupées ⇒ ni envol ni habit qui remue, la récolte est là tout de suite.
 *
 * ── LA RECOLORATION DU DÉCOR NE SUIT PAS LA CIBLE ─────────────────────────────────────────────
 * Les cibles n'ont pas de région propre ; la récompense visuelle du décor vient d'une cascade de régions sur
 * les cibles BONNES de chaque consigne, étape par étape — même mécanisme que les trous de `grave`.
 *
 * ── LA CONSIGNE N'EST PLUS RÉPÉTÉE ICI (R49) — `EcranNoeud` la porte déjà.
 *
 * TROIS INVARIANTS DE RENDU, inchangés et opposables :
 *   - **aucun `data-etat="echec"` n'est émis ici, ni ailleurs** (R14) ;
 *   - **aucun rouge sur un refus** : la cible oscille, elle ne se colore pas ;
 *   - **toute cible fait au moins 64 px** — la classe `.cible` le pose, jamais un nombre recopié.
 */

import { useCallback, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { tirerOrdreCibles } from '@pierre/partage';
import type { ActionAttrape, ContenuAttrape, EtatAttrape } from '@pierre/partage';
import { expliquerRefusAttrape } from '@pierre/partage';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { ProprietesMoteur } from '../types.js';
import {
  CIBLE_MIN,
  cadreJeuEtBornes,
  lireViewBox,
  MARGE,
  mesurerTexte,
  planifierCascade,
  regionsAllumeesDepuisAcquis,
  regionsColoriables,
  useDerniereAllumee,
  useMesureCadre,
} from '../commun/mise-en-scene.js';
import { PorteurPose } from '../commun/porteur-pose.js';
import { useRefusNouveau } from '../commun/refus-nouveau.js';
import { urlAsset } from '../../api/client.js';
import { EtoilePrise, HabitDeCible, Recolte } from './Habits.js';
import { lieuAttrape } from './lieux.js';
import { DUREE_ENVOL_MS, useEnvols } from './useEnvols.js';

import '../../scene-jeu/scene-jeu.css';
import './attrape.css';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { TexteColore } from '../../lecture/TexteColore.js';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** Hachage pur et stable — aucun `Math.random`, aucun `Date.now` (règle non négociable). */
function hacher(texte: string): number {
  let h = 0;
  for (let i = 0; i < texte.length; i += 1) {
    h = (h * 31 + texte.charCodeAt(i)) >>> 0;
  }
  return h;
}

// React StrictMode peut créer deux fois l'état initial du composant. Ce cache conserve le
// premier tirage pour un même montage ; l'ordre validé rejoint ensuite l'état du moteur.
const ORDRES_DE_SESSION = new WeakMap<object, Map<string, readonly string[]>>();

function tirerOrdreDeSession(
  alea: ProprietesMoteur<ContenuAttrape, EtatAttrape, ActionAttrape>['services']['alea'],
  identifiantSession: string,
  contenu: ContenuAttrape,
): readonly string[] {
  let ordres = ORDRES_DE_SESSION.get(alea);
  if (ordres === undefined) {
    ordres = new Map<string, readonly string[]>();
    ORDRES_DE_SESSION.set(alea, ordres);
  }
  const connu = ordres.get(identifiantSession);
  if (connu !== undefined) return connu;
  const ordre = tirerOrdreCibles(alea, contenu);
  ordres.set(identifiantSession, ordre);
  return ordre;
}

function oublierOrdreDeSession(alea: object, identifiantSession: string): void {
  const ordres = ORDRES_DE_SESSION.get(alea);
  if (ordres === undefined) return;
  ordres.delete(identifiantSession);
  if (ordres.size === 0) ORDRES_DE_SESSION.delete(alea);
}

interface BoiteCible {
  readonly id: string;
  /** Boîte CSS du bouton, bordure et remplissage compris. */
  readonly largeurBouton: number;
  readonly hauteurBouton: number;
  /** Pixels réellement alloués au raster, sans taille intrinsèque non bornée. */
  readonly largeurRaster: number;
  readonly hauteurRaster: number;
  /** Emprise du bouton et de son habit, employée par la grille. */
  readonly largeur: number;
  readonly hauteur: number;
}

/**
 * Les essais, du plus confortable au plus serré, pour que la grille tienne dans la zone : d'abord des dessins
 * plus petits (jamais sous `IMAGE_MIN`), puis moins de place pour l'habit. Mesuré le 18 déc. 2026 : E59
 * (14 cibles, 8 dessins) en 1100×700 ne tient que sans réserve ; mieux vaut un habit court qu'une page qui
 * défile (retour du parent E59). Le dernier essai est celui du téléphone, où la page défile de toute façon :
 * l'habit y garde une taille qui se reconnaît.
 */
const ESSAIS_AJUSTEMENT: readonly { readonly image: number; readonly orne: number }[] = [
  ...[1, 0.6, 0.3, 0].flatMap((orne) => [1, 0.85, 0.7, 0.6, 0.5].map((image) => ({ image, orne }))),
  { image: 0.5, orne: 0.6 },
];

/** Ce que l'habit montre même sans réserve : il tient dans la marge entre deux cibles. */
const ORNE_MIN = 6;

/** Hauteur de la récolte, en bas de la zone : deux rangées de mots, trois sur un écran étroit. */
const HAUTEUR_RECOLTE = 88;
/** Le nid est large : il lui faut toute sa hauteur. Le seau et la lanterne, étroits, dépassent de 8 px : plus haute, la bande creuserait un trou dans la grille. */
const HAUTEUR_RECOLTE_NID = 104;
const HAUTEUR_RECOLTE_ETROITE = 124;
const ZONE_ETROITE = 480;

/** Côté court minimal d'une image de contenu (`--socle-image-min`, contrat du socle S4). */
const IMAGE_MIN = 96;

/** `.cible` : padding 20 × 12 px et trait 4 px, comme `mesurerTexte`. */
const GARNITURE_CIBLE_X = 20 + 4;
const GARNITURE_CIBLE_Y = 12 + 4;

const largeurDeLigne = (ligne: readonly BoiteCible[]): number =>
  ligne.reduce((somme, boite) => somme + boite.largeur, 0) + MARGE * Math.max(0, ligne.length - 1);
const hauteurDeLigne = (ligne: readonly BoiteCible[]): number =>
  Math.max(0, ...ligne.map((boite) => boite.hauteur));

/** Rangées gloutonnes, dans l'ordre d'affichage : le moins de rangées que permet la largeur. */
function rangerGlouton(boites: readonly BoiteCible[], largeurUtile: number): BoiteCible[][] {
  const lignes: BoiteCible[][] = [];
  let ligne: BoiteCible[] = [];
  let largeurLigne = 0;
  for (const boite of boites) {
    const largeurSuivante = ligne.length === 0 ? boite.largeur : largeurLigne + MARGE + boite.largeur;
    if (ligne.length > 0 && largeurSuivante > largeurUtile) {
      lignes.push(ligne);
      ligne = [boite];
      largeurLigne = boite.largeur;
    } else {
      ligne.push(boite);
      largeurLigne = largeurSuivante;
    }
  }
  if (ligne.length > 0) lignes.push(ligne);
  return lignes;
}

/** `rangees` rangées de effectifs égaux à une cible près, dans l'ordre d'affichage. */
function rangerEquilibre(boites: readonly BoiteCible[], rangees: number): BoiteCible[][] {
  const base = Math.floor(boites.length / rangees);
  const enPlus = boites.length % rangees;
  const lignes: BoiteCible[][] = [];
  let debut = 0;
  for (let r = 0; r < rangees; r += 1) {
    const effectif = base + (r < enPlus ? 1 : 0);
    lignes.push(boites.slice(debut, debut + effectif));
    debut += effectif;
  }
  return lignes;
}

/**
 * `rangees` rangées composées cible par cible, sans exiger qu'une rangée soit un morceau
 * contigu de l'ordre d'affichage ; `null` si une cible ne trouve aucune place ou si une rangée
 * reste vide. Deux façons de choisir :
 * - `reparti` : dans l'ordre d'affichage, chaque cible va dans la rangée la moins remplie qui
 *   la reçoit encore ;
 * - `decroissant` : de la plus large à la plus étroite, chaque cible va dans la première rangée
 *   qui la reçoit (le rangement classique d'une boîte, qui loge ce que l'ordre tiré ne loge pas).
 * Dans chaque rangée, les cibles reprennent l'ordre d'affichage : le mélange reste un mélange.
 */
function rangerParRangees(
  boites: readonly BoiteCible[],
  rangees: number,
  largeurUtile: number,
  facon: 'reparti' | 'decroissant',
): BoiteCible[][] | null {
  const rang = new Map(boites.map((boite, i) => [boite.id, i] as const));
  const ordre = facon === 'reparti'
    ? boites
    : [...boites].sort((a, b) => b.largeur - a.largeur || (rang.get(a.id) as number) - (rang.get(b.id) as number));
  const lignes: BoiteCible[][] = Array.from({ length: rangees }, () => []);
  const largeurs = new Array<number>(rangees).fill(0);
  for (const boite of ordre) {
    let choisie = -1;
    for (let r = 0; r < rangees; r += 1) {
      const suivante = (largeurs[r] as number) === 0 ? boite.largeur : (largeurs[r] as number) + MARGE + boite.largeur;
      if (suivante > largeurUtile) continue;
      if (choisie === -1) {
        choisie = r;
        if (facon === 'decroissant') break;
      } else if ((largeurs[r] as number) < (largeurs[choisie] as number)) {
        choisie = r;
      }
    }
    if (choisie === -1) return null;
    const ligne = lignes[choisie] as BoiteCible[];
    largeurs[choisie] = ligne.length === 0 ? boite.largeur : (largeurs[choisie] as number) + MARGE + boite.largeur;
    ligne.push(boite);
  }
  if (lignes.some((ligne) => ligne.length === 0)) return null;
  return lignes.map((ligne) => ligne.sort((a, b) => (rang.get(a.id) as number) - (rang.get(b.id) as number)));
}

/**
 * La grille des cibles. Deux régimes, une seule règle : jamais une cible sur une autre.
 *
 * - **La zone a une hauteur connue et la grille y tient** (tablette, PC) : retours du parent
 *   E59 (« tout devrait rentrer dans la page sans avoir a scroller ») et T24 (« tout mettre dans
 *   l'image en vertical pour ne pas avoir de trou »). On choisit le nombre de rangées qui laisse
 *   le moins de vide, en hauteur comme en largeur, puis on RÉPARTIT rangées et cibles sur toute
 *   la zone : plus de grille tassée en haut et de trou dessous. Des rangées contiguës dans
 *   l'ordre d'affichage d'abord ; si aucune ne tient, des rangées composées cible par cible
 *   (`rangerParRangees`), parce que l'ordre est tiré à chaque session (E59, 18 déc.).
 * - **Sinon** (petit téléphone, ou hauteur inconnue) : le filet d'avant. Rangées tassées depuis
 *   le haut, et la hauteur retournée est celle dont le plateau a besoin : l'appelant la pose en
 *   hauteur minimale et la page défile.
 */
export function composerGrilleCibles(
  boites: readonly BoiteCible[],
  largeurCadre: number,
  hauteurDisponible = 0,
): {
  readonly positions: ReadonlyMap<string, readonly [number, number]>;
  readonly hauteur: number;
  readonly tient: boolean;
  readonly chevauchements: number;
  readonly horsBornes: number;
} {
  const largeurUtile = Math.max(CIBLE_MIN, largeurCadre - 2 * MARGE);
  const glouton = rangerGlouton(boites, largeurUtile);
  const hauteurTassee = glouton.reduce((somme, ligne) => somme + hauteurDeLigne(ligne) + MARGE, MARGE);

  let lignes = glouton;
  let tient = false;
  // Le plus grand vide relatif, en hauteur ou dans une rangée : plus il est petit, mieux c'est.
  const scoreDeVide = (essai: readonly (readonly BoiteCible[])[], hauteurs: number): number => {
    const videVertical = (hauteurDisponible - hauteurs) / (essai.length + 1) / hauteurDisponible;
    const videHorizontal = Math.max(...essai.map((ligne) =>
      (largeurCadre - largeurDeLigne(ligne) + MARGE * (ligne.length - 1)) / (ligne.length + 1) / largeurCadre));
    return Math.max(videVertical, videHorizontal);
  };
  if (hauteurDisponible > 0 && boites.length > 0 && hauteurTassee <= hauteurDisponible) {
    tient = true;
    let meilleurScore = Number.POSITIVE_INFINITY;
    for (let rangees = glouton.length; rangees <= boites.length; rangees += 1) {
      const equilibre = rangerEquilibre(boites, rangees);
      const trop = (ligne: readonly BoiteCible[]): boolean => largeurDeLigne(ligne) > largeurUtile;
      const essai = rangees === glouton.length && equilibre.some(trop) ? glouton : equilibre;
      if (essai.some((ligne) => largeurDeLigne(ligne) > largeurUtile)) continue;
      const hauteurs = essai.reduce((somme, ligne) => somme + hauteurDeLigne(ligne), 0);
      // Plus de rangées ne fait que grandir : dès que ça ne tient plus, on s'arrête.
      if (hauteurs + MARGE * (rangees + 1) > hauteurDisponible) break;
      const score = scoreDeVide(essai, hauteurs);
      if (score < meilleurScore) {
        meilleurScore = score;
        lignes = essai;
      }
    }
  }

  // E59, 18 déc. 2026 : vert seul, rouge dans la campagne complète. L'ordre d'affichage est
  // tiré à chaque session ; en rangées contiguës, certains ordres de volcan-09 demandaient
  // 4 rangées en 1100×700 (582 px pour 478) alors que les mêmes cibles tiennent en 3. Quand
  // aucune rangée contiguë ne tient, on choisit donc la rangée de chaque cible. Les grilles
  // qui tenaient déjà ne changent pas.
  if (!tient && hauteurDisponible > 0 && boites.length > 0) {
    let meilleurScore = Number.POSITIVE_INFINITY;
    for (let rangees = 1; rangees <= boites.length; rangees += 1) {
      for (const facon of ['reparti', 'decroissant'] as const) {
        const essai = rangerParRangees(boites, rangees, largeurUtile, facon);
        if (essai === null) continue;
        const hauteurs = essai.reduce((somme, ligne) => somme + hauteurDeLigne(ligne), 0);
        if (hauteurs + MARGE * (rangees + 1) > hauteurDisponible) continue;
        const score = scoreDeVide(essai, hauteurs);
        if (score < meilleurScore) {
          meilleurScore = score;
          lignes = essai;
          tient = true;
        }
      }
    }
  }

  const positions = new Map<string, readonly [number, number]>();
  const sommeHauteurs = lignes.reduce((somme, ligne) => somme + hauteurDeLigne(ligne), 0);
  const ecartVertical = tient ? (hauteurDisponible - sommeHauteurs) / (lignes.length + 1) : MARGE;
  let y = ecartVertical;
  for (const courante of lignes) {
    const hauteurLigne = hauteurDeLigne(courante);
    const largeurBoites = courante.reduce((somme, boite) => somme + boite.largeur, 0);
    // Répartie : le vide de la rangée se partage également entre les cibles et les bords.
    const ecart = tient ? (largeurCadre - largeurBoites) / (courante.length + 1) : MARGE;
    let x = tient ? ecart : MARGE + Math.max(0, (largeurUtile - largeurDeLigne(courante)) / 2);
    for (const boite of courante) {
      positions.set(boite.id, [x + boite.largeur / 2, y + hauteurLigne / 2]);
      x += boite.largeur + ecart;
    }
    y += hauteurLigne + ecartVertical;
  }
  const hauteur = tient ? hauteurDisponible : y;
  let chevauchements = 0;
  let horsBornes = 0;
  for (let i = 0; i < boites.length; i += 1) {
    const boite = boites[i] as BoiteCible;
    const position = positions.get(boite.id) as readonly [number, number];
    if (
      position[0] - boite.largeur / 2 < MARGE - 0.5 || position[0] + boite.largeur / 2 > largeurCadre - MARGE + 0.5 ||
      position[1] - boite.hauteur / 2 < MARGE - 0.5 || position[1] + boite.hauteur / 2 > hauteur - MARGE + 0.5
    ) horsBornes += 1;
    for (let j = i + 1; j < boites.length; j += 1) {
      const autre = boites[j] as BoiteCible;
      const autrePosition = positions.get(autre.id) as readonly [number, number];
      if (
        (Math.abs(position[0] - autrePosition[0]) < (boite.largeur + autre.largeur) / 2) &&
        (Math.abs(position[1] - autrePosition[1]) < (boite.hauteur + autre.hauteur) / 2)
      ) chevauchements += 1;
    }
  }
  return { positions, hauteur, tient, chevauchements, horsBornes };
}

export function MoteurAttrape(
  proprietes: ProprietesMoteur<ContenuAttrape, EtatAttrape, ActionAttrape>,
): ReactElement {
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;
  const identifiantSession = useId();
  const [ordreInitial] = useState(() => etat.ordreAffichage ??
    tirerOrdreDeSession(services.alea, identifiantSession, contenu));
  const ordreCibles = etat.ordreAffichage ?? ordreInitial;
  useEffect(() => {
    if (etat.ordreAffichage === null) emettre({ type: 'fixerOrdreAffichage', ordre: ordreInitial });
  }, [etat.ordreAffichage, emettre, ordreInitial]);
  useEffect(() => () => oublierOrdreDeSession(services.alea, identifiantSession),
    [services.alea, identifiantSession]);
  const ciblesParId = useMemo(
    () => new Map(contenu.cibles.map((cible) => [cible.id, cible] as const)),
    [contenu.cibles],
  );
  const ciblesAffichees = useMemo(
    () => ordreCibles
      .map((id) => ciblesParId.get(id))
      .filter((cible): cible is ContenuAttrape['cibles'][number] => cible !== undefined),
    [ordreCibles, ciblesParId],
  );

  // --- le battement ---------------------------------------------------------
  useEffect(() => {
    const identifiant = setInterval(() => {
      emettre({ type: 'battementHorloge' } as ActionAttrape);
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
    (action: ActionAttrape, evenement: { clientX: number; clientY: number }) => {
      noter(evenement);
      emettre(action);
    },
    [emettre, noter],
  );

  const etape = etat.etapes[etat.indexEtape];
  const regle = contenu.consignes[etat.indexEtape]?.texte ?? '';

  // --- la typographie de lecture ---------------------------------------------
  const reglages = useReglagesLecture();

  // --- la mesure du cadre -----------------------------------------------------
  // Les messages vivent dans le pied du socle : aucune bande n'est retranchée à la scène.
  const { racine, cadre, hauteurBande } = useMesureCadre(0);
  const { cadreJeu, bornes } = useMemo(() => cadreJeuEtBornes(cadre, hauteurBande), [cadre, hauteurBande]);

  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const centroideParRegion = useMemo(
    () => new Map(regions.map((r) => [r.id, r.centroide] as const)),
    [regions],
  );

  // --- le lieu : son habit, sa récolte ------------------------------------------
  const vb = useMemo(() => lireViewBox(habillage.scene.viewBox), [habillage]);
  const lieu = lieuAttrape(String(habillage.id));

  /*
   * Toutes les cibles restent visibles : les cibles des étapes suivantes sont aussi de vrais
   * distracteurs. Elles ne peuvent donc pas simplement disparaître pour « résoudre » une
   * collision. On les range avec les mêmes boîtes que celles réellement tapées. Quand un
   * téléphone manque de hauteur, le plateau devient plus haut et le parent défile : jamais une
   * prise n'est empilée sous une autre.
   */
  // La hauteur DISPONIBLE se lit sur la scène du socle, pas sur la zone : la zone peut recevoir
  // une hauteur minimale (le filet du téléphone), la scène jamais — sa hauteur vient de l'écran.
  // Mesurer la zone ferait une boucle : la grille grandit la zone, qui annonce plus de place.
  const [hauteurScene, fixerHauteurScene] = useState(0);
  useLayoutEffect(() => {
    const scene = racine.current?.parentElement;
    if (scene === null || scene === undefined) return undefined;
    const relever = (): void => {
      const style = getComputedStyle(scene);
      // Petit écran : la scène suit la grille et pousse le panneau de Gobi au lieu de passer dessous.
      // Sa hauteur dépend alors de la grille ; seul son minimum, pris sur l'écran, n'en dépend pas.
      const minimum = Number.parseFloat(style.minBlockSize) || 0;
      const interieur = (minimum > 0 ? minimum : scene.clientHeight) -
        (Number.parseFloat(style.paddingTop) || 0) - (Number.parseFloat(style.paddingBottom) || 0);
      fixerHauteurScene(Math.max(0, Math.floor(interieur)));
    };
    relever();
    window.addEventListener('resize', relever);
    const observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(relever) : null;
    observateur?.observe(scene);
    return () => {
      window.removeEventListener('resize', relever);
      observateur?.disconnect();
    };
  }, [racine]);

  const calculerBoites = useCallback((echelleImage: number, orne: number): readonly BoiteCible[] =>
    ciblesAffichees.map((cible) => {
      const [dx, dy] = [lieu.orne.x * orne, lieu.orne.y * orne];
      // Une cible dessinée n'affiche pas son mot (`.attrape-libelle-cache`, lu par le lecteur
      // d'écran seulement) : il ne doit donc pas élargir le bouton. Mesuré le 18 déc. sur E59 :
      // « cheval » portait un bouton de 165 px pour un dessin de 96 px, une rangée de trop.
      const texte = cible.asset !== null && cible.asset !== undefined
        ? { largeur: 0, hauteur: 0 }
        : mesurerTexte(cible.libelle, reglages);
      // La grille définit sa hauteur : ses images ne peuvent donc pas être dimensionnées
      // depuis cette même hauteur (boucle ResizeObserver après rotation). La largeur seule
      // règle le raster ; les cibles textuelles n'ont pas de boîte d'image fictive.
      const echelleRaster = Math.max(0, Math.min(
        // Le grand écran ajoute de l'espace, pas des dessins plus grands que leur taille prévue.
        1,
        cadre.largeur / vb.largeur,
        (cadre.largeur - 2 * MARGE - 2 * dx - 2 * GARNITURE_CIBLE_X) / Math.max(1, cible.taille[0]),
      )) * echelleImage;
      const illustree = cible.asset !== null && cible.asset !== undefined;
      // Une image ne descend jamais sous IMAGE_MIN de côté court : c'est la grille qui s'adapte.
      const brutL = illustree ? cible.taille[0] * echelleRaster : 0;
      const brutH = illustree ? cible.taille[1] * echelleRaster : 0;
      const grossir = illustree ? Math.max(1, IMAGE_MIN / Math.max(1, Math.min(brutL, brutH))) : 1;
      const largeurRaster = brutL * grossir;
      const hauteurRaster = brutH * grossir;
      const largeurBouton = Math.max(CIBLE_MIN, texte.largeur, largeurRaster + 2 * GARNITURE_CIBLE_X);
      const hauteurBouton = Math.max(CIBLE_MIN, texte.hauteur, hauteurRaster + 2 * GARNITURE_CIBLE_Y);
      return {
        id: cible.id,
        largeurBouton,
        hauteurBouton,
        largeurRaster,
        hauteurRaster,
        largeur: largeurBouton + 2 * dx,
        hauteur: hauteurBouton + 2 * dy,
      };
    }), [lieu, ciblesAffichees, reglages, cadre.largeur, vb.largeur]);

  // La récolte garde sa place dès l'arrivée, vide : la grille ne bouge jamais pendant le jeu.
  const hauteurRecolte = lieu.recolte === null ? 0 : cadre.largeur < ZONE_ETROITE ? HAUTEUR_RECOLTE_ETROITE : lieu.recolte === 'nid' ? HAUTEUR_RECOLTE_NID : HAUTEUR_RECOLTE;

  // E59 et T24 : le premier essai qui tient dans la scène l'emporte ; si aucun ne tient (petit
  // téléphone), le dernier, le plus serré, et la page défile (filet).
  const { boitesCibles, grilleCibles, ajustement, orne } = useMemo(() => {
    let dernier: {
      boitesCibles: readonly BoiteCible[];
      grilleCibles: ReturnType<typeof composerGrilleCibles>;
      ajustement: string;
      orne: number;
    } | null = null;
    for (const essai of ESSAIS_AJUSTEMENT) {
      const boites = calculerBoites(essai.image, essai.orne);
      // La récolte occupe déjà le bas : on répartit d'abord comme si elle en prenait la moitié, pour ne pas
      // ajouter son vide au dernier écart (T24, « ne pas avoir de trou »). Si une cible la touche, on se serre.
      const bas = hauteurScene - hauteurRecolte;
      const large = composerGrilleCibles(boites, cadre.largeur, Math.max(0, hauteurScene - hauteurRecolte / 2));
      const libre = large.tient && boites.every((boite) =>
        (large.positions.get(boite.id)?.[1] ?? 0) + boite.hauteur / 2 <= bas - MARGE / 2);
      const grille = libre ? large : composerGrilleCibles(boites, cadre.largeur, Math.max(0, bas));
      dernier = {
        boitesCibles: boites,
        grilleCibles: grille,
        ajustement: `image ${String(essai.image)} · habit ${String(essai.orne)}`,
        orne: essai.orne,
      };
      if (grille.tient) break;
    }
    return dernier as NonNullable<typeof dernier>;
  }, [calculerBoites, cadre.largeur, hauteurScene, hauteurRecolte]);
  const boiteCibleParId = useMemo(
    () => new Map(boitesCibles.map((boite) => [boite.id, boite])),
    [boitesCibles],
  );
  // Le pied est hors de la zone : seule la grille compte, et seulement quand elle ne tient pas.
  const hauteurMinimumScene = grilleCibles.tient ? undefined : `${String(grilleCibles.hauteur + hauteurRecolte + hauteurBande)}px`;

  // --- la recoloration : cascade des cibles BONNES, par étape --------------------
  const listesParEtape = useMemo(
    () => contenu.consignes.map((c) => [...c.aAttraper]),
    [contenu.consignes],
  );
  const boiteInvisible = useMemo(() => ({ largeur: CIBLE_MIN, hauteur: CIBLE_MIN }), []);
  const plansRecoloration = useMemo(
    () =>
      planifierCascade({
        habillage,
        listesParEtape,
        regions,
        cadre: cadreJeu,
        bornes,
        mesurer: () => boiteInvisible,
      }),
    [habillage, listesParEtape, regions, cadreJeu, bornes, boiteInvisible],
  );
  const allumees = useMemo(
    () => regionsAllumeesDepuisAcquis(plansRecoloration, etat.acquis, centroideParRegion),
    [plansRecoloration, etat.acquis, centroideParRegion],
  );
  const derniere = useDerniereAllumee(allumees);

  const etiquetteRefusee = etat.dernierRefus === null ? null : etat.dernierRefus.cible;
  const marqueRefusCourante = etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs;
  // T81 : la phrase parle du mot que l'enfant vient de toucher. Gobi la dit ; monté seul, le pied l'écrit.
  const messageDeRefus = etat.dernierRefus === null ? '' : expliquerRefusAttrape({
    contenu, indexEtape: etat.indexEtape, cible: etat.dernierRefus.cible, motif: etat.dernierRefus.motif,
  });
  const ditParGobi = useExplicationRefus(messageDeRefus === '' ? null : messageDeRefus, marqueRefusCourante);

  // --- ce qui vole, et la récolte --------------------------------------------------
  const { marque: marqueNouvelle } = useRefusNouveau(etat.dernierRefus);
  const envols = useEnvols(etat.acquis, { cible: etiquetteRefusee, marque: marqueNouvelle }, animationsDesactivees);
  const enVol = new Set(envols.filter((envol) => envol.issue === 'pris').map((envol) => envol.cible));
  const pris = Object.keys(etat.acquis).flatMap((id) => {
    const cible = ciblesParId.get(id);
    return cible === undefined ? [] : [{ id, libelle: cible.libelle }];
  });
  const arrivant = [...enVol].at(-1) ?? null;
  const teinteDe = (id: string): string => lieu.teintes[hacher(id) % lieu.teintes.length] as string;
  const peintDe = (id: string): string => lieu.peints[hacher(id) % lieu.peints.length] as string;

  return (
    <DispositionMoteur
      moteur="attrape"
      hauteurPetitEcran="contenu"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      data-aide={etat.niveauAide}
      data-etape={etape === undefined ? '' : etape.identifiant}
      data-regions-allumees={String(allumees.length)}
      regle={
        <RegleDuMoment
          // Un autre exercice d'attrape n'est pas une règle qui change : son cadre s'ouvre éteint.
          key={contenu.consignes[0]?.texte}
          moteur="attrape"
          // T80 : la phrase écrite pour l'exercice, plus la liste des réponses. Le cadre s'allume
          // quand la règle change, pas quand une étape de même règle prend la suite.
          cle={regle}
          texte={regle}
          animationsDesactivees={animationsDesactivees}
        />
      }
      scene={
        // La zone mesurée porte le décor et les cibles ; sa hauteur minimale est celle de la grille.
        <div
          ref={racine}
          data-zone-jeu="attrape"
          className="attrape-zone"
          // « Tutut » : deux noms qui alternent relancent l'animation (T89).
          data-secousse={marqueNouvelle === 0 || animationsDesactivees ? 'non' : marqueNouvelle % 2 === 0 ? 'paire' : 'impaire'}
          style={{ minBlockSize: hauteurMinimumScene }}
        >
          {/* le décor, en fond */}
          <div className="attrape-calque">
            <SceneDecor
              habillage={habillage}
              allumees={allumees}
              derniere={derniere}
              animationsDesactivees={animationsDesactivees}
              ajustement="contenir"
            />
          </div>

          {/* les lignes de pêche passent derrière les mots : elles ne barrent jamais une lecture */}
          {lieu.habit === 'poisson' ? (
            <div className="attrape-calque attrape-lignes" aria-hidden="true">
              {envols.map((envol) => {
                const [x, y] = grilleCibles.positions.get(envol.cible) ?? [0, 0];
                const haut = y - (boiteCibleParId.get(envol.cible)?.hauteurBouton ?? 0) / 2;
                return (
                  <span key={envol.cle} className="attrape-ligne"
                    style={{ insetInlineStart: `${String(x)}px`, blockSize: `${String(haut)}px`, animationDuration: `${String(DUREE_ENVOL_MS)}ms` }} />
                );
              })}
            </div>
          ) : null}

          {/* les cibles : le mot est immobile, l'habit remue derrière lui */}
          <div
            data-plateau="cibles"
            data-chevauchements={String(grilleCibles.chevauchements)}
            data-hors-bornes={String(grilleCibles.horsBornes)}
            data-disposition="grille-intrinseque"
            data-grille-tient={grilleCibles.tient ? 'oui' : 'non'}
            data-hauteur-scene={String(hauteurScene)}
            data-ajustement={ajustement}
            className="attrape-calque attrape-cibles"
            style={{ '--orne-x': `${String(ORNE_MIN + lieu.orne.x * orne)}px`, '--orne-y': `${String(ORNE_MIN + lieu.orne.y * orne)}px` } as CSSProperties}
          >
            {ciblesAffichees.map((cible) => {
              const boite = boiteCibleParId.get(cible.id);
              const emplacement = grilleCibles.positions.get(cible.id);
              if (boite === undefined || emplacement === undefined) return null;
              const attrapee = etat.acquis[cible.id] !== undefined;
              const refusee = etiquetteRefusee === cible.id;
              const classes = ['cible', 'attrape-cible'];
              if (!animationsDesactivees && refusee) classes.push('oscillation');
              if (etat.aide?.cible === cible.id) classes.push('aide-cible');

              return (
                <PorteurPose key={cible.id} x={emplacement[0]} y={emplacement[1]}>
                  <div className="attrape-porteur" style={{ '--teinte': teinteDe(cible.id) } as CSSProperties}>
                    {attrapee
                      ? (lieu.recolte === null
                        ? <EtoilePrise id={cible.id} libelle={cible.libelle} arrive={enVol.has(cible.id)} />
                        : null)
                      : <HabitDeCible habit={lieu.habit} peint={peintDe(cible.id)} vivant={!animationsDesactivees} delai={hacher(cible.id) % 2600} />}
                    <button
                      key={refusee ? `${cible.id}-${String(marqueRefusCourante)}` : cible.id}
                      type="button"
                      {...ROLE_REPONSE}
                      data-cible={cible.id}
                      data-attrapee={attrapee ? 'oui' : 'non'}
                      data-refusee={refusee ? 'oui' : 'non'}
                      className={classes.join(' ')}
                      hidden={attrapee}
                      // Boîte calculée par la grille : bordure et remplissage compris.
                      style={{
                        boxSizing: 'border-box',
                        inlineSize: `${String(boite.largeurBouton)}px`,
                        blockSize: `${String(boite.hauteurBouton)}px`,
                        minInlineSize: `${String(boite.largeurBouton)}px`,
                        minBlockSize: `${String(boite.hauteurBouton)}px`,
                      }}
                      onClick={(evenement) => {
                        jouer({ type: 'toucher', cible: cible.id }, evenement);
                      }}
                    >
                      {cible.asset === null || cible.asset === undefined ? null : (
                        <img
                          src={urlAsset(String(cible.asset))}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          data-illustration-cible="oui"
                          style={{
                            inlineSize: `${String(boite.largeurRaster)}px`,
                            blockSize: `${String(boite.hauteurRaster)}px`,
                          }}
                        />
                      )}
                      <span className={cible.asset === null || cible.asset === undefined ? undefined : 'attrape-libelle-cache'}>
                        <TexteColore texte={cible.libelle} />
                      </span>
                    </button>
                  </div>
                </PorteurPose>
              );
            })}
          </div>

          {lieu.recolte === null ? null : (
            <Recolte genre={lieu.recolte} mots={pris} arrivant={arrivant} hauteur={hauteurRecolte}
              animationsDesactivees={animationsDesactivees} />
          )}

          {/* ce qui vole : un dessin, posé par-dessus, qui laisse passer le doigt */}
          <div className="attrape-calque attrape-envols" aria-hidden="true">
            {envols.map((envol) => {
              const emplacement = grilleCibles.positions.get(envol.cible);
              const cible = ciblesParId.get(envol.cible);
              if (emplacement === undefined || cible === undefined) return null;
              const place = {
                '--de-x': `${String(emplacement[0])}px`, '--de-y': `${String(emplacement[1])}px`,
                '--teinte': teinteDe(envol.cible), '--duree-envol': `${String(DUREE_ENVOL_MS)}ms`,
                '--hauteur-recolte': `${String(hauteurRecolte)}px`,
              } as CSSProperties;
              return (
                <div key={envol.cle} className="attrape-envol" data-envol={envol.issue} data-habit={lieu.habit} style={place}>
                  {envol.issue === 'pris' && lieu.recolte !== null ? (
                    <span className="attrape-passager">
                      <HabitDeCible habit={lieu.habit} peint={peintDe(envol.cible)} vivant={false} />
                      <span className="attrape-passager__mot">{cible.libelle}</span>
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      }
      pied={
        <>
          {/* T10 — le repère d'étape commun : rendu ici, affiché sous la consigne de l'écran. */}
          <RepereEtape
            moteur="attrape"
            rang={etat.indexEtape + 1}
            total={etat.etapes.length}
            animationsDesactivees={animationsDesactivees}
          />

          <div data-plateau="controles" className="attrape-controles">
            <p
              role="status"
              aria-live="polite"
              data-refus-texte={messageDeRefus === '' ? 'non' : 'oui'}
              data-animations={animationsDesactivees ? 'calmes' : 'vives'}
              className="attrape-retour"
            >
              {ditParGobi || messageDeRefus === '' ? (etat.aide?.texte ?? '') : messageDeRefus}
            </p>

            <p role="status" aria-live="polite" data-annonce="coloriage" className="attrape-annonce">
              {derniere === null
                ? ''
                : `${regions.find((r) => r.id === derniere.id)?.libelle ?? derniere.id} reprend ses couleurs.`}
            </p>
            {/* LES DEUX CONTRÔLES SONT PORTÉS PAR L'ÉCRAN, PAS PAR LE MOTEUR (R10). */}
          </div>
        </>
      }
    />
  );
}
