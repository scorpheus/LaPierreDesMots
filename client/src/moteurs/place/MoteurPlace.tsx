/**
 * `MoteurPlace` — le composant hôte du moteur `place`. Lot L2-C.
 *
 * Il ne décide de RIEN. Toute la règle vit dans `moteurPlace` (paquet `partage`) ; ce
 * composant fait trois choses : traduire un geste en `ActionPlace`, faire battre l'horloge du
 * moteur, et donner à voir l'état qu'on lui rend.
 *
 * Aucun `data-etat="echec"` n'est émis ici, ni ailleurs. C'est la traduction mécanique de
 * R14, et l'assertion centrale de `tests/e2e/cassecou.spec.ts`.
 *
 * DEUX CHEMINS, UNE SEULE RÈGLE (R16 : « aucune coordination fine exigée »).
 *   • tap sur la réserve → `saisir`, puis tap sur une zone → `deposer`. C'est le chemin
 *     principal, et il ne demande aucun maintien du doigt.
 *   • glisser-déposer dnd-kit → `saisir` au début, `deposer` à la fin, sur le centroïde de la
 *     zone survolée. Même règle, même code de décision.
 * Un enfant qui ne sait pas maintenir un doigt deux secondes doit pouvoir jouer.
 */

import { MessageStable } from '../../composants/MessageStable.js';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { DndContext, PointerSensor, pointerWithin, rectIntersection, useSensor, useSensors } from '@dnd-kit/core';
import type { CollisionDetection, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { expliquerRefusPlace, lieuDeZone, tirerReserve } from '@pierre/partage';
import type { ActionPlace, ContenuPlace, EtatPlace, Point } from '@pierre/partage';
import type { ProprietesMoteur } from '../types.js';
import { ScenePlace } from './ScenePlace.js';
import { Reserve } from './Reserve.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { DUREE_ERREUR_MS } from '../commun/refus-nouveau.js';
import './place.css';
import { urlAsset } from '../../api/client.js';
import { reecrireLiensAssetsDuSvg } from '../../habillages/chargeur.js';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/**
 * Relecture automatique de la consigne, en miroir exact de `MoteurColorie.tsx` (v1) : « tant
 * que la consigne active reste sans action, l'enfant l'entend au moins une fois par tranche
 * de 20 s ». RÉÉCOUTE, PAS AIDE (R15) : sans coût en étoiles, et sans borne.
 */
const RELECTURE_MS = 20_000;

const RESERVES_DE_SESSION = new WeakMap<object, Map<string, ContenuPlace['reserve']>>();

function tirerReserveDeSession(
  alea: ProprietesMoteur<ContenuPlace, EtatPlace, ActionPlace>['services']['alea'],
  identifiantSession: string,
  contenu: ContenuPlace,
): ContenuPlace['reserve'] {
  let reserves = RESERVES_DE_SESSION.get(alea);
  if (reserves === undefined) {
    reserves = new Map<string, ContenuPlace['reserve']>();
    RESERVES_DE_SESSION.set(alea, reserves);
  }
  const connue = reserves.get(identifiantSession);
  if (connue !== undefined) return connue;
  const melangee = tirerReserve(alea, contenu);
  reserves.set(identifiantSession, melangee);
  return melangee;
}

function oublierReserveDeSession(alea: object, identifiantSession: string): void {
  const reserves = RESERVES_DE_SESSION.get(alea);
  if (reserves === undefined) return;
  reserves.delete(identifiantSession);
  if (reserves.size === 0) RESERVES_DE_SESSION.delete(alea);
}

/**
 * Le SVG d'habillage est un asset local, validé par `test:contenu` avant d'atteindre
 * l'enfant. On en retire tout de même scripts et gestionnaires d'événements avant injection :
 * un asset ne doit jamais pouvoir exécuter du code.
 */
function extraireCorpsSvg(texte: string): string | null {
  const correspondance = /<svg[^>]*>([\s\S]*)<\/svg>/i.exec(texte);
  const corps = correspondance?.[1];
  if (corps === undefined) return null;
  return corps
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

/** Le temps où un dessin mal placé reste à l'endroit choisi, avant de revenir dans la réserve. */
const DUREE_ESSAI_MS = DUREE_ERREUR_MS;

/** Le temps de voir le dernier dessin posé avant l'écran « Bravo » (exercices à dessins détourés). */
const DUREE_DERNIER_REGARD_MS = 1600;

/** Six endroits proches : c'est le doigt qui désigne, pas la surface recouverte par le dessin tenu. */
const sousLeDoigt: CollisionDetection = (arguments_) => {
  const touchees = pointerWithin(arguments_);
  return touchees.length > 0 ? touchees : rectIntersection(arguments_);
};

export function MoteurPlace(
  proprietes: ProprietesMoteur<ContenuPlace, EtatPlace, ActionPlace>,
): ReactElement {
  const { contenu, habillage, etat, emettre, services, animationsDesactivees } = proprietes;

  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);

  // --- le décor déclaratif, s'il est là ------------------------------------
  useEffect(() => {
    let annule = false;
    const fichier = habillage.scene.fichier;
    if (typeof fetch !== 'function' || fichier.length === 0) return undefined;
    fetch(urlAsset(fichier))
      .then((reponse) => (reponse.ok ? reponse.text() : null))
      .then((texte) => {
        if (annule || texte === null) return;
        const corps = extraireCorpsSvg(reecrireLiensAssetsDuSvg(texte));
        if (corps !== null) setSvgMarkup(corps);
      })
      .catch(() => {
        // Asset absent : on joue avec les seules zones. Le jeu reste jouable — il n'existe
        // aucun état sans issue (test `singe`).
      });
    return () => {
      annule = true;
    };
  }, [habillage]);

  // --- le battement --------------------------------------------------------
  useEffect(() => {
    const identifiant = setInterval(() => {
      emettre({ type: 'battementHorloge' });
    }, PERIODE_BATTEMENT_MS);
    return () => {
      clearInterval(identifiant);
    };
  }, [emettre]);

  const etatConsigne = etat.consignes[etat.indexConsigne];

  // La règle du moment ne répète pas la règle générale de l'écran : elle dit la cible
  // concrète de l'étape, l'objet et sa relation spatiale. La dérivation vient de l'état
  // (dépôts restants), donc elle suit l'avancée sans changer silencieusement de cible.
  const depotCourant = etatConsigne?.depotsRestants[0];
  const elementCible = depotCourant === undefined
    ? undefined
    : contenu.reserve.find((element) => element.id === depotCourant.element);
  const zoneCible = depotCourant === undefined
    ? undefined
    : contenu.zones.find((zone) => zone.id === depotCourant.zone);
  const cibleCourante = elementCible === undefined || zoneCible === undefined
    ? 'Étape terminée'
    : `Place ${elementCible.libelle} ${lieuDeZone(zoneCible)}.`;

  // La réserve peut contenir des dessins supplémentaires pour inviter à lire chaque carte,
  // mais seuls les éléments cités par une consigne sont attendus. Cette distinction doit être
  // visible avant le premier geste : cinq cartes ne signifient pas cinq tâches.
  const elementsAttendus = useMemo(
    () => new Set(contenu.consignes.flatMap((consigne) => consigne.depots.map((depot) => depot.element))),
    [contenu],
  );
  const identifiantSession = useId();
  const [reserveInitiale] = useState(() => etat.reserveMelangee ??
    tirerReserveDeSession(services.alea, identifiantSession, contenu));
  const reserveMelangee = etat.reserveMelangee ?? reserveInitiale;
  useEffect(() => {
    if (etat.reserveMelangee === null) emettre({ type: 'fixerReserveMelangee', reserve: reserveInitiale });
  }, [etat.reserveMelangee, emettre, reserveInitiale]);
  useEffect(() => () => oublierReserveDeSession(services.alea, identifiantSession),
    [services.alea, identifiantSession]);

  // --- la relecture automatique, avec son quota ----------------------------
  const refRelectures = useRef<{ consigne: string; faites: number }>({ consigne: '', faites: 0 });

  useEffect(() => {
    if (etatConsigne === undefined || etat.termineMs !== null) return;
    if (refRelectures.current.consigne !== etatConsigne.id) {
      refRelectures.current = { consigne: etatConsigne.id, faites: 0 };
    }
    const inactiviteMs = services.horloge.maintenantMs() - etatConsigne.derniereActionMs;
    const dues = Math.floor(inactiviteMs / RELECTURE_MS);
    if (dues > refRelectures.current.faites) {
      refRelectures.current = { consigne: etatConsigne.id, faites: dues };
      emettre({ type: 'ecouterConsigne' });
    }
  }, [etat, etatConsigne, emettre, services]);

  // --- ce que la démonstration désigne -------------------------------------
  const demonstration = etat.aide !== null && etat.aide.niveau === 'demonstration';
  const zoneEnDemonstration =
    etat.aide !== null && etat.aide.niveau === 'demonstration' ? etat.aide.cible : null;

  const saisir = useCallback(
    (element: string) => {
      emettre({ type: 'saisir', element });
    },
    [emettre],
  );

  // --- l'erreur se voit (T81, T84) -----------------------------------------
  // Le dessin reste à l'endroit choisi, Gobi lit ce que l'enfant a fait, puis le dessin revient.
  // Rien n'entre dans l'état : le refus y est déjà, avec le dessin et la zone.
  const refus = etat.dernierRefus;
  const refusConnu = useRef(refus);
  const [marqueEssai, fixerMarqueEssai] = useState(0);
  const [essaiVisible, fixerEssaiVisible] = useState(false);
  const texteDuRefus = expliquerRefusPlace(contenu, refus);
  useLayoutEffect(() => {
    if (refusConnu.current === refus) return undefined;
    refusConnu.current = refus;
    if (expliquerRefusPlace(contenu, refus) === null) {
      fixerEssaiVisible(false);
      return undefined;
    }
    fixerMarqueEssai((marque) => marque + 1);
    fixerEssaiVisible(true);
    return undefined;
  }, [refus, contenu]);
  useEffect(() => {
    if (!essaiVisible) return undefined;
    const minuterie = setTimeout(() => { fixerEssaiVisible(false); }, DUREE_ESSAI_MS);
    return () => { clearTimeout(minuterie); };
  }, [essaiVisible, marqueEssai]);
  const essai = !essaiVisible || refus === null || refus.element === null || refus.zone === null
    ? null : { element: refus.element, zone: refus.zone };
  // `marqueEssai` à zéro : le refus vient d'une partie reprise, l'enfant n'a encore rien fait ici.
  const explication = marqueEssai === 0 ? null : texteDuRefus;
  const gobiParle = useExplicationRefus(explication, marqueEssai);

  // --- le dernier dessin se voit avant « Bravo » ----------------------------
  const detoures = contenu.zones.some((zone) => zone.pose !== undefined);
  const [derniere, fixerDerniere] = useState<{ readonly element: string; readonly zone: string; readonly point: Point } | null>(null);
  useEffect(() => {
    if (derniere === null) return undefined;
    const minuterie = setTimeout(() => {
      emettre({ type: 'deposer', point: derniere.point });
      fixerDerniere(null);
    }, DUREE_DERNIER_REGARD_MS);
    return () => { clearTimeout(minuterie); };
  }, [derniere, emettre]);
  const places = derniere === null ? etat.places : { ...etat.places, [derniere.element]: derniere.zone };

  const deposer = useCallback(
    (point: Point) => {
      if (derniere !== null) return;
      const attendu = etatConsigne?.depotsRestants.length === 1 ? etatConsigne.depotsRestants[0] : undefined;
      const vise = contenu.zones.find((zone) => zone.id === attendu?.zone);
      if (detoures && etat.indexConsigne === etat.consignes.length - 1 && attendu !== undefined
        && etat.elementSaisi === attendu.element && vise?.centroide === point) {
        void services.retour.depotCorrect({ origine: [0, 0], serie: etat.consignes.length });
        fixerDerniere({ element: attendu.element, zone: attendu.zone, point });
        return;
      }
      emettre({ type: 'deposer', point });
    },
    [emettre, derniere, detoures, contenu, etat, etatConsigne, services],
  );

  // --- le chemin dnd-kit ---------------------------------------------------
  const centroides = useMemo(
    () => new Map(contenu.zones.map((z) => [z.id, z.centroide] as const)),
    [contenu],
  );

  // 8 px avant de considérer que c'est un glissé : sous ce seuil, c'est un tap, et le tap
  // doit rester le chemin principal (R16).
  const capteurs = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const auDebutDuGlisse = useCallback(
    (evenement: DragStartEvent) => {
      saisir(String(evenement.active.id));
    },
    [saisir],
  );

  const auBoutDuGlisse = useCallback(
    (evenement: DragEndEvent) => {
      const zone = evenement.over === null ? null : String(evenement.over.id);
      if (zone === null) {
        // Relâché dans le vide : l'élément retourne à la réserve, sans rien coûter.
        emettre({ type: 'abandonner' });
        return;
      }
      const centroide = centroides.get(zone);
      if (centroide === undefined) {
        emettre({ type: 'abandonner' });
        return;
      }
      deposer(centroide);
    },
    [centroides, deposer, emettre],
  );

  // L'aide montre d'abord QUEL dessin, puis, une fois en main, OÙ : une seule chose à la fois.
  const elementMontre = detoures && demonstration && etat.elementSaisi !== depotCourant?.element
    ? (depotCourant?.element ?? null) : null;

  // Le seul message de refus qui mérite un mot : l'enfant n'a pas pris d'objet. Ce n'est pas
  // une erreur — `REFUS_PLACE_COMPTE_ERREUR` le dit — donc pas un reproche.
  const messageRappel = 'Choisis d’abord un objet.';
  const rappel =
    etat.dernierRefus !== null && etat.dernierRefus.motif === 'aucun-element-saisi'
      ? messageRappel
      : '';

  // LA RÉSERVE À CÔTÉ OU DESSOUS, MESURÉ. Le décor est un paysage (l'école : 922×615) : à côté de
  // la réserve, il tombait à 414 px de large sur la tablette en portrait (800×1100, mesure du
  // 30 oct. 2026) ; dessous, la réserve étale ses jetons sur une rangée. Les deux dispositions
  // s'essaient avant la peinture et l'on garde celle qui dessine le décor le plus grand. Seule la
  // taille de la cellule relance le choix : la disposition ne la change pas, rien n'oscille.
  const reservePlace = useRef<HTMLDivElement | null>(null);
  const [dispositionReserve, fixerDispositionReserve] = useState<'auto' | 'empilee'>('auto');
  useLayoutEffect(() => {
    const racine = reservePlace.current?.closest<HTMLElement>('[data-moteur="place"]') ?? null;
    const cellule = racine?.parentElement ?? null;
    if (racine === null || cellule === null) return undefined;
    const choisir = (): void => {
      const scene = racine.querySelector<SVGSVGElement>('[data-scene="place"]');
      if (scene === null) return;
      const vue = scene.viewBox.baseVal;
      const rapport = vue.height > 0 ? vue.width / vue.height : 1;
      const dessin = (disposition: 'auto' | 'empilee'): number => {
        racine.setAttribute('data-disposition-socle', disposition);
        const boite = scene.getBoundingClientRect();
        return Math.min(boite.width, boite.height * rapport);
      };
      const aCote = dessin('auto');
      const dessous = dessin('empilee');
      const choix = dessous > aCote + 1 ? 'empilee' : 'auto';
      racine.setAttribute('data-disposition-socle', choix);
      fixerDispositionReserve(choix);
    };
    choisir();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observateur = new ResizeObserver(choisir);
    observateur.observe(cellule);
    return () => { observateur.disconnect(); };
  }, []);

  return (
    <DndContext sensors={capteurs} collisionDetection={detoures ? sousLeDoigt : rectIntersection} onDragStart={auDebutDuGlisse} onDragEnd={auBoutDuGlisse}>
      <DispositionMoteur
        moteur="place"
        disposition={dispositionReserve}
        data-habillage={habillage.id}
        data-termine={etat.termineMs === null ? 'non' : 'oui'}
        data-consigne={etatConsigne?.id ?? ''}
        scene={
          <ScenePlace
            contenu={contenu}
            habillage={habillage}
            places={places}
            elementSaisi={etat.elementSaisi}
            essai={essai}
            zoneEnDemonstration={elementMontre === null ? zoneEnDemonstration : null}
            zoneEnRefus={etat.dernierRefus === null ? null : etat.dernierRefus.zone}
            marqueRefus={etat.dernierRefus === null ? 0 : etat.dernierRefus.instantMs}
            animationsDesactivees={animationsDesactivees}
            svgMarkup={svgMarkup}
            onDeposer={deposer}
          />
        }
        reserve={
          <div className="place-reserve" ref={reservePlace}>
            {/* T10 — le rang de l'étape, dans le repère commun sous la consigne de l'écran ; la
                consigne parlée reste celle d'`EcranNoeud` (R49). */}
            <RepereEtape
              moteur="place"
              rang={etat.indexConsigne + 1}
              total={etat.consignes.length}
              animationsDesactivees={animationsDesactivees}
            />
            {/* T30 — la règle du moment est collée à ce que l'enfant va toucher, comme au
                coloriage (« il l'a trouvé tout de suite »). En haut, en petit, il ne la voyait pas. */}
            <RegleDuMoment
              moteur="place"
              cle={etat.indexConsigne}
              texte={cibleCourante}
              animationsDesactivees={animationsDesactivees}
            />
            <Reserve
              elements={reserveMelangee}
              elementsAttendus={elementsAttendus}
              places={places}
              elementSaisi={etat.elementSaisi}
              elementEssaye={essai?.element ?? null}
              elementMontre={elementMontre}
              animationsDesactivees={animationsDesactivees}
              onSaisir={saisir}
            />
          </div>
        }
        pied={
          <p role="status" aria-live="polite" data-rappel={rappel === '' ? 'non' : 'oui'}>
            <MessageStable messages={[messageRappel]}>{gobiParle ? rappel : (explication ?? rappel)}</MessageStable>
          </p>
        }
      />
    </DndContext>
  );
}
