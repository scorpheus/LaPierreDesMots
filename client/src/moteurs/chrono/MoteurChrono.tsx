/**
 * `MoteurChrono` — LE PETIT CINÉMA (T88, Docs/contrat-refonte-francais-2026-12-24.md).
 *
 * L'enfant monte le film de l'histoire dans les cases dessinées du décor, puis le regarde, image après
 * image. Une image mal placée coupe le film là, un instant, et il reprend son montage.
 *
 * La règle n'est pas ici : `moteurChrono` (paquet `partage`) accepte l'image suivante et refuse les autres.
 * Une histoire en images lui est présentée PAR LE FILM : poser une carte ne dit rien, la projection
 * numérote les images une à une, dans l'ordre de l'enfant. Une coupure est donc une erreur, une seule, et
 * le bon début reste acquis. Une histoire en phrases (T62, T87) garde son jugement immédiat ; sa dernière
 * phrase lance la relecture.
 *
 * L'image qui clôt l'étape n'est numérotée qu'à la fin du film : le moteur passe aussitôt à la suite.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { expliquerRefusChrono } from '@pierre/partage';
import type { ActionChrono, ContenuChrono, EtatChrono } from '@pierre/partage';

import { urlAsset } from '../../api/client.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { MessageStable } from '../../composants/MessageStable.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import { regionsColoriables } from '../../habillages/emplacements.js';
import { JetonEnVol, centreDuReceptacle } from '../commun/fentes.js';
import type { VolDuJeton } from '../commun/fentes.js';
import { ZoneDeGlisser } from '../commun/glisser.js';
import { useDerniereAllumee } from '../commun/mise-en-scene.js';
import { useRefusNouveau } from '../commun/refus-nouveau.js';
import type { ProprietesMoteur } from '../types.js';

import { Carte } from './Carte.js';
import { PhrasesARanger } from './PhrasesARanger.js';
import { Projection, THEATRE } from './Projection.js';
import type { VueDuFilm } from './Projection.js';
import { TableDeMontage, caseSousLeDoigt } from './TableDeMontage.js';
import { composerFilm, garderLeDebut, nombreAcquis, poserDansLeFilm, retirerDuFilm } from './film.js';
import type { Places } from './film.js';
import './chrono.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** Durée du vol d'une phrase vers sa place — identique à `phrase`. */
const DUREE_VOL_MS = 320;

/** La place d'une explication, quand le moteur est monté seul et l'écrit lui-même (T81). */
const RESERVE_DU_REFUS = ['Le soir vient après. Avant cela, il y a une autre phrase.'];

export function MoteurChrono(
  { contenu, habillage, etat, emettre, services, animationsDesactivees }: ProprietesMoteur<ContenuChrono, EtatChrono, ActionChrono>,
): ReactElement {
  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  const etape = etat.etapes[etat.indexEtape];
  const consigne = contenu.consignes[etat.indexEtape] ?? null;
  const ordre = useMemo(() => consigne?.ordre ?? [], [consigne]);
  const vignettes = useMemo(() => new Map(contenu.vignettes.map((v) => [v.id, v] as const)), [contenu]);
  const libelle = useCallback((id: string): string => vignettes.get(id)?.libelle ?? '', [vignettes]);
  const image = useCallback((id: string) => {
    const v = vignettes.get(id);
    return v === undefined ? undefined : { libelle: v.libelle, asset: v.asset === null ? null : String(v.asset) };
  }, [vignettes]);
  /** La version lecture : des phrases seules, sans aucune image. */
  const sansImage = ordre.length > 0 && ordre.every((id) => image(id)?.asset == null);

  // --- le montage de l'enfant, propre à l'étape -------------------------------------------------
  const cleEtape = etape?.identifiant ?? '';
  const [montage, fixerMontage] = useState<{ readonly etape: string; readonly places: Places }>({ etape: cleEtape, places: {} });
  const places = montage.etape === cleEtape ? montage.places : {};
  const debut = nombreAcquis({ ordre, acquis: etat.acquis });
  const film = composerFilm({ ordre, acquis: etat.acquis, places });
  const monter = (suivantes: Places): void => { fixerMontage({ etape: cleEtape, places: suivantes }); };
  const [vues, fixerVues] = useState<readonly VueDuFilm[] | null>(null);
  const [secousse, fixerSecousse] = useState(0);

  // --- l'erreur se voit, Gobi dit ce qui vient avant (T81) --------------------------------------
  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  /** Le dernier refus que l'enfant a vu et quitté, en reprenant son montage. */
  const [refusQuitte, fixerRefusQuitte] = useState(0);

  // --- l'aide : l'image à prendre, ou le film à lancer ------------------------------------------
  const cible = etape === undefined || etape.aideDemandee === 'aucune' ? null : etat.aide?.cible ?? null;
  const juste = film.every((id, rang) => id === ordre[rang]);
  const lanceAidee = !sansImage && cible !== null && juste;
  useEffect(() => {
    // L'image montrée est déjà à sa place : elle est présentée au moteur, et l'aide montre la suivante.
    // Sans cela, un second appel nommerait encore la première (retour du parent, 24 déc. 2026).
    if (sansImage || cible === null || juste || vues !== null || film[debut] !== cible) return;
    emettre({ type: 'numeroter', vignette: cible });
    emettre({ type: 'demanderAide' });
  });

  const explication = lanceAidee ? 'Ton film est prêt. Lance-le !' : refus === null ? null : expliquerRefusChrono(contenu, etat);
  const gobiParle = useExplicationRefus(explication, marque);

  // --- le retour sensoriel ----------------------------------------------------------------------
  const nbAcquis = Object.keys(etat.acquis).length;
  const racine = useRef<HTMLDivElement | null>(null);
  const doigt = useRef<readonly [number, number]>([0, 0]);
  useEffect(() => {
    const suivre = (e: PointerEvent): void => { doigt.current = [e.clientX, e.clientY]; };
    const gestes = ['pointerdown', 'pointermove', 'pointerup'] as const;
    for (const geste of gestes) document.addEventListener(geste, suivre, { capture: true, passive: true });
    return () => { for (const geste of gestes) document.removeEventListener(geste, suivre, { capture: true }); };
  }, []);

  const serie = useRef(0);
  const acquisAvant = useRef(nbAcquis);
  const marqueAvant = useRef(marque);
  const volVise = useRef<Omit<VolDuJeton, 'marque'> | null>(null);
  const [vol, fixerVol] = useState<VolDuJeton | null>(null);
  useEffect(() => {
    if (nbAcquis > acquisAvant.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: doigt.current, serie: serie.current });
      const vise = volVise.current;
      if (vise !== null && !animationsDesactivees) fixerVol({ ...vise, marque: nbAcquis });
    }
    volVise.current = null;
    acquisAvant.current = nbAcquis;
  }, [nbAcquis, services, animationsDesactivees]);
  useEffect(() => {
    if (vol === null) return undefined;
    const minuterie = setTimeout(() => { fixerVol(null); }, DUREE_VOL_MS);
    return () => { clearTimeout(minuterie); };
  }, [vol]);
  useEffect(() => {
    if (marque !== marqueAvant.current) {
      serie.current = 0;
      services.retour.reinitialiserSerie();
      void services.retour.depotRefuse();
    }
    marqueAvant.current = marque;
  }, [marque, services]);

  // Le théâtre est chargé d'avance : le film commence sans attendre son drap.
  useEffect(() => { new Image().src = urlAsset(THEATRE); }, []);

  // --- la projection ----------------------------------------------------------------------------
  const projeter = (suite: readonly (string | null)[]): void => {
    const ids = suite.filter((id) => id !== null);
    const faux = ids.findIndex((id, rang) => id !== ordre[rang]);
    if (animationsDesactivees) {
      // Le mode calme va droit au résultat : le film est jugé d'un coup, sans écran.
      for (const id of ids.slice(debut, faux < 0 ? undefined : faux + 1)) emettre({ type: 'numeroter', vignette: id });
      if (faux >= 0) couper(faux);
      return;
    }
    fixerVues(ids.slice(0, faux < 0 ? undefined : faux + 1).map((id, rang) => ({
      id, libelle: libelle(id), asset: image(id)?.asset ?? null, juste: rang !== faux,
    })));
  };
  const couper = (rang: number): void => {
    fixerVues(null);
    fixerMontage((avant) => ({ etape: cleEtape, places: avant.etape === cleEtape ? garderLeDebut(avant.places, rang) : {} }));
    fixerSecousse((n) => n + 1);
  };
  const presenter = (rang: number): void => {
    const vue = vues?.[rang];
    if (vue === undefined || etat.acquis[vue.id] !== undefined) return;
    if (!vue.juste || rang < ordre.length - 1) emettre({ type: 'numeroter', vignette: vue.id });
  };
  const finir = (): void => {
    const derniere = ordre.at(-1);
    fixerVues(null);
    if (derniere !== undefined) emettre({ type: 'numeroter', vignette: derniere });
  };

  // --- prendre une carte ------------------------------------------------------------------------
  const refFentes = useRef(new Map<string, HTMLElement | null>());
  const refCartes = useRef(new Map<string, HTMLElement | null>());
  const rangerLaPhrase = (id: string): void => {
    if (id === ordre[debut] && debut === ordre.length - 1) { projeter(ordre); return; }
    fixerVol(null);
    const depart = centreDuReceptacle(racine.current, refCartes.current.get(id) ?? null);
    const arrivee = centreDuReceptacle(racine.current, refFentes.current.get(ordre[debut] ?? '') ?? null);
    volVise.current = depart === null || arrivee === null ? null : { cle: id, texte: libelle(id), depart, arrivee };
    emettre({ type: 'numeroter', vignette: id });
  };
  const poserLImage = (id: string, rang?: number): void => {
    fixerRefusQuitte(marque);
    // La carte montrée par l'aide va droit à sa place, même si une autre s'y trouve.
    monter(poserDansLeFilm({ ordre, acquis: etat.acquis, places }, id, id === cible ? debut : rang));
    // Elle est acquise aussitôt, et l'aide s'éteint : la suite ne se montre que si l'enfant redemande.
    if (id === cible && debut < ordre.length - 1) emettre({ type: 'numeroter', vignette: id });
  };
  const reprendreLImage = (id: string): void => {
    if (id === cible) { poserLImage(id); return; }
    fixerRefusQuitte(marque);
    monter(retirerDuFilm(places, id));
  };
  const prendre = (id: string, rang?: number): void => { if (sansImage) rangerLaPhrase(id); else poserLImage(id, rang); };

  // --- le décor reprend ses couleurs à mesure que les histoires se rangent ----------------------
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const allumees = useMemo<readonly RegionAllumee[]>(() => {
    const total = contenu.consignes.reduce((somme, c) => somme + c.ordre.length, 0);
    // L'illustration porte la couleur : une région rallumée laisse voir le dessin.
    return regions.slice(0, Math.round((regions.length * nbAcquis) / Math.max(1, total)))
      .map(({ id, centroide }) => ({ id, centroide, couleur: 'transparent' }));
  }, [regions, contenu, nbAcquis]);
  const derniere = useDerniereAllumee(allumees);
  const decor = (
    <SceneDecor habillage={habillage} allumees={allumees} derniere={null}
      animationsDesactivees={animationsDesactivees} ajustement="contenir" />
  );

  const cartes = (etape?.ordreAffichage ?? []).map((id) => {
    const vignette = vignettes.get(id);
    if (vignette === undefined) return null;
    return (
      <span key={id} ref={(noeud) => { refCartes.current.set(id, noeud); }} className="chrono-porte-vignette" data-porte-vignette={id}>
        <Carte
          vignette={vignette}
          posee={film.includes(id)}
          numero={etat.acquis[id] ?? ''}
          aidee={cible === id && !film.includes(id)}
          refusee={refus?.vignette === id && marque !== refusQuitte && cible !== id}
          calme={animationsDesactivees}
          surTap={() => { prendre(id); }}
        />
      </span>
    );
  });
  const projection = vues === null ? null : <Projection vues={vues} total={ordre.length} surVue={presenter} surCoupe={couper} surFin={finir} />;
  const reste = film.filter((id) => id === null).length;

  return (
    <ZoneDeGlisser surDepot={(id) => { prendre(id, caseSousLeDoigt(doigt.current)); }}>
      <DispositionMoteur
        moteur="chrono"
        data-habillage={habillage.id}
        data-termine={etat.termineMs === null ? 'non' : 'oui'}
        data-aide={etat.niveauAide}
        data-etape={cleEtape}
        data-regions-allumees={String(allumees.length)}
        data-vignettes-affichees={String(ordre.length)}
        data-projection={vues === null ? 'non' : 'oui'}
        scene={
          <>
            {/* T10 — ce qui reste à ranger, sans « Étape n sur N » : le parent l'a retiré le 3 septembre
                comme « compteur technique » (Docs/correctif-chronologies-2026-09-03.md). */}
            {consigne === null ? null : (
              <RepereEtape
                moteur="chrono"
                rang={etat.indexEtape + 1}
                total={etat.etapes.length}
                afficherRang={false}
                detail={etat.termineMs !== null ? 'Histoire terminée !'
                  : reste === 0 ? 'Le film est prêt !'
                    : `${String(reste)} ${sansImage ? 'phrase' : 'image'}${reste === 1 ? '' : 's'} à ranger.`}
                animationsDesactivees={animationsDesactivees}
              />
            )}
            {sansImage ? (
              <PhrasesARanger racine={racine} decor={decor} ordre={ordre} libelle={libelle} rangees={debut} cartes={cartes}
                brancherFente={(id, noeud) => { refFentes.current.set(id, noeud); }}
                dessus={
                  <>
                    {vol === null ? null : <div key={vol.marque} className="chrono-vol"><JetonEnVol vol={vol} dureeMs={DUREE_VOL_MS} /></div>}
                    {projection}
                  </>
                }
              />
            ) : (
              <TableDeMontage habillage={String(habillage.id)} decor={decor} film={film} debut={debut} image={image}
                legendes={ordre.map(libelle)} idAidee={lanceAidee ? null : cible} lanceAidee={lanceAidee} secousse={secousse}
                animationsDesactivees={animationsDesactivees} surReprendre={reprendreLImage}
                surLancer={() => { projeter(film); }} cartes={cartes} dessus={projection} />
            )}
          </>
        }
        pied={
          <>
            {/* Quand Gobi parle, le pied ne prend aucune place : la scène garde tout l'écran. */}
            <p
              role="status"
              aria-live="polite"
              data-refus-texte={explication === null ? 'non' : 'oui'}
              data-animations={animationsDesactivees ? 'calmes' : 'vives'}
              className={gobiParle ? 'chrono-annonce' : 'chrono-retour'}
            >
              <MessageStable messages={gobiParle ? [] : RESERVE_DU_REFUS}>{gobiParle ? '' : explication ?? etat.aide?.texte ?? ''}</MessageStable>
            </p>
            <p role="status" aria-live="polite" data-annonce="coloriage" className="chrono-annonce">
              {derniere === null ? '' : `${regions.find((r) => r.id === derniere.id)?.libelle ?? derniere.id} reprend ses couleurs.`}
            </p>
          </>
        }
      />
    </ZoneDeGlisser>
  );
}
