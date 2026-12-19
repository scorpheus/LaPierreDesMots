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
 * `CibleAttrape.depart` est en coordonnées `viewBox` (le type le dit : « Position de départ en
 * coordonnées viewBox. Le mouvement appartient au rendu. »). Elle reste le repli quand un
 * habillage n'offre aucune région, mais ne peut pas être une position absolue : deux positions
 * publiées peuvent se rejoindre après réduction sur un téléphone. Les boîtes tactiles réelles
 * sont donc rangées par le planificateur commun ; la lisibilité et le tap l'emportent sur une
 * position décorative (R52).
 *
 * ── LE MOUVEMENT, ET POURQUOI IL N'EST PAS UNE TROISIÈME `transform` SUR LE BOUTON ────────────
 * R54 (`Docs/decision-decor-de-fond-et-mots-poses.md`) : une image-clé qui touche `transform`
 * REMPLACE toute transformation déjà posée sur le MÊME élément, elle ne compose pas. Une cible
 * porte donc TROIS calques disjoints, chacun sa propriété :
 *   1. le porteur (`PorteurPose`) CENTRE, par sa propre `transform` ;
 *   2. un calque de DÉRIVE anime `transform` (la trajectoire) ;
 *   3. le bouton `.cible` garde `transform` pour lui seul (`:active`, `.oscillation`).
 * Aucun des trois n'écrase les autres : c'est exactement le schéma que `phrase` a validé pour
 * son porteur de mot et son oscillation.
 *
 * ── DÉTERMINISTE, SANS `Math.random` NI `Date.now` ────────────────────────────────────────────
 * La phase et l'amplitude de la dérive sont dérivées de l'IDENTIFIANT de la cible par un petit
 * hachage pur (`hacher`) : à mêmes cibles, même mouvement, d'une session à l'autre — et surtout
 * les cibles ne dérivent pas toutes en même temps, sans tirer un seul nombre aléatoire.
 *
 * ── `prefers-reduced-motion` : L'ÉTAT FINAL EST IDENTIQUE DANS LES DEUX RÉGIMES ────────────────
 * Animations coupées ⇒ aucune classe d'animation n'est posée, les cibles restent à leur
 * `depart`, immobiles : c'est le seul état qu'une capture T4 puisse figer sans instabilité.
 *
 * ── LA RECOLORATION DU DÉCOR NE SUIT PAS LA CIBLE ─────────────────────────────────────────────
 * Les cibles n'ont pas de région propre (elles flottent devant le décor, pas dedans) ; la
 * récompense visuelle du décor vient d'une cascade de régions sur les cibles BONNES de chaque
 * consigne, en cascade par étape — même mécanisme que les trous de `grave`.
 *
 * ── LA CONSIGNE N'EST PLUS RÉPÉTÉE ICI (R49) — `EcranNoeud` la porte déjà.
 *
 * TROIS INVARIANTS DE RENDU, inchangés et opposables :
 *   - **aucun `data-etat="echec"` n'est émis ici, ni ailleurs** (R14) ;
 *   - **aucun rouge sur un refus** : la cible oscille, elle ne se colore pas ;
 *   - **toute cible fait au moins 64 px** — la classe `.cible` le pose, jamais un nombre recopié.
 */

import { MessageStable } from '../../composants/MessageStable.js';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import type { ActionAttrape, ContenuAttrape, EtatAttrape } from '@pierre/partage';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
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
  transformeMeet,
  useDerniereAllumee,
  useMesureCadre,
  versPixels,
} from '../commun/mise-en-scene.js';
import { PorteurPose } from '../commun/porteur-pose.js';
import { urlAsset } from '../../api/client.js';

import './attrape.css';
import { ROLE_REPONSE } from '../../activite/Question.js';
import { TexteColore } from '../../lecture/TexteColore.js';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/**
 * CE QUE LE REFUS DIT — jamais la cible attendue (v2 § 5.4, même discipline que `phrase`).
 */
const MESSAGES_DE_REFUS: Readonly<Record<string, string>> = {
  'cible-intruse': 'Ce n’est pas la bonne cible à attraper.',
  'cible-hors-consigne': 'Cette cible n’est pas demandée pour l’instant.',
  'cible-deja-attrapee': 'Cette cible est déjà attrapée.',
  'cible-inconnue': 'Ce n’est pas la bonne cible à attraper.',
};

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
  cibles: ContenuAttrape['cibles'],
): readonly string[] {
  let ordres = ORDRES_DE_SESSION.get(alea);
  if (ordres === undefined) {
    ordres = new Map<string, readonly string[]>();
    ORDRES_DE_SESSION.set(alea, ordres);
  }
  const connu = ordres.get(identifiantSession);
  if (connu !== undefined) return connu;
  const ordre = alea.melanger([...cibles].sort((gauche, droite) => gauche.id.localeCompare(droite.id)))
    .map((cible) => cible.id);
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
  /** Emprise de la boîte pendant la dérive, employée par la grille. */
  readonly largeur: number;
  readonly hauteur: number;
  /** Amplitude de la dérive, en px, de part et d'autre (0 sans animation). */
  readonly deriveX?: number;
  readonly deriveY?: number;
}

/**
 * Amplitude de la dérive d'une cible, tirée de son identifiant (hachage pur), multipliée par
 * `facteurX` et `facteurY`. La grille réserve EXACTEMENT cette amplitude autour du bouton — plus les 30 px
 * uniformes d'avant, qui grandissaient chaque cible de 60 px en hauteur et faisaient défiler
 * E59 (retour du parent, 18 déc. 2026).
 */
function amplitudeDerive(id: string, facteurX: number, facteurY: number): { readonly dx: number; readonly dy: number } {
  const h = hacher(id);
  return {
    dx: Math.round((14 + (h % 5) * 4) * facteurX),
    dy: Math.round((10 + ((h >> 3) % 4) * 3) * facteurY),
  };
}

/**
 * Les essais, du plus confortable au plus serré, pour que la grille tienne dans la zone :
 * d'abord des dessins plus petits (jamais sous `IMAGE_MIN`), puis une dérive moins ample, puis
 * une dérive seulement verticale (une rangée de plus tient en largeur), et en dernier des cibles
 * immobiles. Mesuré le 18 déc. 2026 : E59 (14 cibles, 8 dessins) en 1100×700 ne tient pas même
 * à demi-dérive (628 px demandés pour 478 px de scène) ; mieux vaut une cible qui bouge à peine
 * qu'une page qui défile (retour du parent E59).
 */
const ESSAIS_AJUSTEMENT: readonly { readonly image: number; readonly deriveX: number; readonly deriveY: number }[] =
  [[1, 1], [0.5, 0.5], [0, 0.5], [0, 0.25], [0, 0]].flatMap(([deriveX, deriveY]) =>
    [1, 0.85, 0.7, 0.6, 0.5].map((image) => ({ image, deriveX: deriveX as number, deriveY: deriveY as number })));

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
    tirerOrdreDeSession(services.alea, identifiantSession, contenu.cibles));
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
  const ciblesDeLEtape = useMemo(() => {
    if (etape === undefined) return [];
    const ids = new Set(etape.restantes);
    return contenu.cibles.filter((cible) => ids.has(cible.id));
  }, [contenu.cibles, etape]);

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

  // --- la transformation « couvrir », partagée avec le décor --------------------
  const vb = useMemo(() => lireViewBox(habillage.scene.viewBox), [habillage]);
  const t = useMemo(() => transformeMeet(vb, cadreJeu), [vb, cadreJeu]);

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
  useEffect(() => {
    const scene = racine.current?.parentElement;
    if (scene === null || scene === undefined) return undefined;
    const relever = (): void => {
      const style = getComputedStyle(scene);
      const interieur = scene.clientHeight -
        (Number.parseFloat(style.paddingTop) || 0) - (Number.parseFloat(style.paddingBottom) || 0);
      fixerHauteurScene(Math.max(0, Math.floor(interieur)));
    };
    relever();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(relever);
    observateur.observe(scene);
    return () => {
      observateur.disconnect();
    };
  }, [racine]);

  const calculerBoites = useCallback((echelleImage: number, deriveX: number, deriveY: number): readonly BoiteCible[] =>
    ciblesAffichees.map((cible) => {
      const { dx, dy } = animationsDesactivees ? { dx: 0, dy: 0 } : amplitudeDerive(cible.id, deriveX, deriveY);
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
        deriveX: dx,
        deriveY: dy,
      };
    }), [animationsDesactivees, ciblesAffichees, reglages, cadre.largeur, vb.largeur]);

  // E59 et T24 : le premier essai qui tient dans la scène l'emporte ; si aucun ne tient (petit
  // téléphone), le dernier, le plus serré, et la page défile (filet).
  const { boitesCibles, grilleCibles, ajustement } = useMemo(() => {
    let dernier: {
      boitesCibles: readonly BoiteCible[];
      grilleCibles: ReturnType<typeof composerGrilleCibles>;
      ajustement: string;
    } | null = null;
    for (const essai of ESSAIS_AJUSTEMENT) {
      const boites = calculerBoites(essai.image, essai.deriveX, essai.deriveY);
      const grille = composerGrilleCibles(boites, cadre.largeur, hauteurScene);
      dernier = {
        boitesCibles: boites,
        grilleCibles: grille,
        ajustement: `image ${String(essai.image)} · dérive ${String(essai.deriveX)} × ${String(essai.deriveY)}`,
      };
      if (grille.tient) break;
    }
    return dernier as NonNullable<typeof dernier>;
  }, [calculerBoites, cadre.largeur, hauteurScene]);
  const boiteCibleParId = useMemo(
    () => new Map(boitesCibles.map((boite) => [boite.id, boite])),
    [boitesCibles],
  );
  // Le pied est hors de la zone : seule la grille compte, et seulement quand elle ne tient pas.
  const hauteurMinimumScene = grilleCibles.tient ? undefined : `${String(grilleCibles.hauteur + hauteurBande)}px`;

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
  const messageDeRefus =
    etat.dernierRefus === null ? '' : (MESSAGES_DE_REFUS[etat.dernierRefus.motif] ?? '');

  return (
    <DispositionMoteur
      moteur="attrape"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      data-aide={etat.niveauAide}
      data-etape={etape === undefined ? '' : etape.identifiant}
      data-regions-allumees={String(allumees.length)}
      regle={
        <RegleDuMoment
          moteur="attrape"
          cle={etat.indexEtape}
          texte={ciblesDeLEtape.length === 0
            ? 'Cible suivante'
            : `Attrape : ${ciblesDeLEtape.map((cible) => cible.libelle).join(' · ')}`}
          animationsDesactivees={animationsDesactivees}
        />
      }
      scene={
        // La zone mesurée porte le décor et les cibles ; sa hauteur minimale est celle de la grille.
        <div
          ref={racine}
          data-zone-jeu="attrape"
          className="attrape-zone"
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

          {/* les cibles, MOBILES */}
          <div
            data-plateau="cibles"
            data-chevauchements={String(grilleCibles.chevauchements)}
            data-hors-bornes={String(grilleCibles.horsBornes)}
            data-disposition="grille-intrinseque"
            data-grille-tient={grilleCibles.tient ? 'oui' : 'non'}
            data-hauteur-scene={String(hauteurScene)}
            data-ajustement={ajustement}
            className="attrape-calque attrape-cibles"
          >
            {ciblesAffichees.map((cible) => {
              const largeur = Math.max(CIBLE_MIN, cible.taille[0] * t.echelle);
              const hauteur = Math.max(CIBLE_MIN, cible.taille[1] * t.echelle);
              const boite = boiteCibleParId.get(cible.id);
              const largeurBouton = boite?.largeurBouton ?? largeur;
              const hauteurBouton = boite?.hauteurBouton ?? hauteur;
              // ── LE DÉCOR EST COUVERT, PAS CONTENU (R52) — UNE CIBLE PEUT DONC TOMBER DANS LA
              //     PARTIE ROGNÉE, EXACTEMENT COMME UNE RÉGION PEUT TOMBER HORS ÉCRAN ────────────
              //
              // Mesuré, sortie citée (`bac-a-sable/mesurer-mise-en-scene-cinq-moteurs.mjs`) : sur
              // les 7 exercices réels, entre 2 et 8 cibles sur 8 à 14 tombaient hors du cadre —
              // c'est-à-dire une cible qu'on ne peut jamais attraper. `deriverEmplacements` (pour
              // `phrase`, les options, le clavier, les cases) CLAMPE déjà ses pastilles dans les
              // bornes ; une cible transformée par le seul `versPixels` ne l'était pas. On applique
              // donc la MÊME discipline ici : le point reste celui du contenu, mais son rendu ne
              // sort jamais de la zone jouable — sans quoi une cible « bonne » deviendrait
              // structurellement inatteignable, le pire défaut possible sur ce moteur.
              const [xBrut, yBrut] = versPixels(cible.depart, t);
              // Marge pour la DÉRIVE (14 à 30 px) : la cible ne doit pas sortir du cadre à l'apogée
              // de son mouvement non plus.
              const margeDerive = animationsDesactivees ? 0 : 30;
              const demiL = largeur / 2 + margeDerive;
              const demiH = hauteur / 2 + margeDerive;
              const x = Math.min(
                Math.max(xBrut, bornes.xMin + demiL),
                Math.max(bornes.xMax - demiL, bornes.xMin + demiL),
              );
              const y = Math.min(
                Math.max(yBrut, bornes.yMin + demiH),
                Math.max(bornes.yMax - demiH, bornes.yMin + demiH),
              );
              const emplacement = grilleCibles.positions.get(cible.id);
              const attrapee = etat.acquis[cible.id] !== undefined;
              const refusee = etiquetteRefusee === cible.id;
              // Les lucioles portent directement le mot utile : la classe dédiée renforce sa
              // hiérarchie de lecture sans imposer une règle au moteur pour les autres habillages.
              const classes = ['cible', 'attrape-cible'];
              if (cible.id.startsWith('luciole-')) classes.push('cible-luciole');
              if (!animationsDesactivees && refusee) classes.push('oscillation');
              if (etat.aide?.cible === cible.id) classes.push('aide-cible');

              const h = hacher(cible.id);
              const derive: CSSProperties = animationsDesactivees
                ? {}
                : ({
                    // L'amplitude que la grille a réservée, pas une autre.
                    '--derive-dx': `${String(boite?.deriveX ?? 0)}px`,
                    '--derive-dy': `${String(boite?.deriveY ?? 0)}px`,
                    '--derive-duree': `${String(2600 + (h % 900))}ms`,
                    '--derive-delai': `-${String(h % 2600)}ms`,
                  } as CSSProperties);

              return (
                <PorteurPose key={cible.id} x={emplacement?.[0] ?? x} y={emplacement?.[1] ?? y}>
                  <div data-derive={animationsDesactivees ? 'non' : 'oui'} style={derive}>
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
                        inlineSize: `${String(largeurBouton)}px`,
                        blockSize: `${String(hauteurBouton)}px`,
                        minInlineSize: `${String(largeurBouton)}px`,
                        minBlockSize: `${String(hauteurBouton)}px`,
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
                            inlineSize: `${String(boite?.largeurRaster ?? largeur)}px`,
                            blockSize: `${String(boite?.hauteurRaster ?? hauteur)}px`,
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
              <MessageStable messages={Object.values(MESSAGES_DE_REFUS)}>{messageDeRefus === '' ? (etat.aide === null ? '' : (etat.aide.texte ?? '')) : messageDeRefus}</MessageStable>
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
