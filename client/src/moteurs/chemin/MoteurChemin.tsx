/**
 * `MoteurChemin` — « On saute jusqu'à la maison ». T88, 24 décembre 2026
 * (Docs/contrat-refonte-francais-2026-12-24.md, maquette acceptée « La grenouille traverse »).
 *
 * L'enfant va du départ à la maison, un mot à la fois. Des fils blancs partent du sauteur vers les mots où
 * il peut aller ; le chemin fait reste dessiné en jaune. Le parent, sur la première maquette : « il n'y a
 * pas de lien. Au début, j'avais même pas vu la grenouille ».
 *
 * Aucune règle ici : `moteurChemin` décide, `choixParSaut` dit quels mots se proposent et dans quel ordre,
 * `lieux.ts` dit où ils se posent sur l'illustration.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { choixParSaut, expliquerRefusChemin, preparerPlateauChemin } from '@pierre/partage';
import type { ActionChemin, ContenuChemin, EtatChemin, RegleDuChemin } from '@pierre/partage';

import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { CadreQuestion, ROLE_REPONSE } from '../../activite/Question.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { urlAsset } from '../../api/client.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import type { RegionAllumee } from '../../habillages/SceneDecor.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { LieuDuJeu, Place } from '../../scene-jeu/LieuDuJeu.js';
import type { PointDuLieu } from '../../scene-jeu/LieuDuJeu.js';
import { LARGEUR_MAX_CADRE_PLEIN, usePetitEcran } from '../../scene-jeu/petit-ecran.js';
import type { ProprietesMoteur } from '../types.js';
import { regionsColoriables, useDerniereAllumee, useMesureCadre } from '../commun/mise-en-scene.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import { Fils, lianePendue, lianeTendue } from './Fils.js';
import { IMAGE_DE_L_APPUI, colonneDuSaut, descente, largeurDuMot, lieuDuChemin, placesDuSaut } from './lieux.js';
import './chemin.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;
/** Le saut sur le dernier mot, puis le saut vers la maison : moins d'une seconde en tout. */
const DUREE_DERNIER_SAUT_MS = 420;
const DUREE_ARRIVEE_MS = 900;
/** Au-delà, une étiquette est une PHRASE (E69) : elle se lit sur un livre, et une étape à la fois. */
const SEUIL_PHRASE = 12;

/** La règle, avec ce qu'on cherche dans une vignette : la lettre (T30), ou les lettres du son (T41). */
function Regle({ texte, regle }: { texte: string; regle: RegleDuChemin | undefined }): ReactElement {
  const cherche = regle?.lettre ?? regle?.repere?.groupe;
  const debut = cherche === undefined ? -1 : texte.lastIndexOf(cherche);
  if (cherche === undefined || debut < 0) return <strong data-regle-courte="oui"><TexteColore texte={texte} /></strong>;
  return (
    <strong data-regle-courte="oui">
      <TexteColore texte={texte.slice(0, debut)} />
      <span data-grapheme-repere="oui"><TexteColore texte={cherche} /></span>
      <TexteColore texte={texte.slice(debut + cherche.length).replace(/\s»/u, '\u00A0»')} />
    </strong>
  );
}

/** Une étape vue par l'enfant : où il en est, ou l'étape qu'il vient de finir. */
interface Traversee {
  readonly indexEtape: number;
  readonly visitees: readonly string[];
}

/**
 * L'étape finie reste affichée le temps du dernier saut : le moteur, lui, est déjà à la suivante.
 * `rentre` : le sauteur est à la maison.
 */
function useTraversee(etat: EtatChemin, contenu: ContenuChemin, calme: boolean): {
  readonly vue: Traversee; readonly arrive: boolean; readonly rentre: boolean;
} {
  const [suivi, fixerSuivi] = useState<{ readonly etat: EtatChemin; readonly finie: Traversee | null }>({ etat, finie: null });
  if (suivi.etat !== etat) {
    const avant = suivi.etat;
    const franchie = !calme && etat.indexEtape === avant.indexEtape + 1;
    fixerSuivi({ etat, finie: franchie ? {
      indexEtape: avant.indexEtape,
      visitees: [...avant.visiteesEtape, contenu.consignes[avant.indexEtape]?.parcours.at(-1) ?? ''],
    } : suivi.finie });
  }
  const { finie } = suivi;
  const termine = etat.termineMs !== null;
  const cle = finie !== null ? finie.indexEtape : termine ? -1 : null;
  const [rentre, fixerRentre] = useState<number | null>(null);
  useEffect(() => {
    if (cle === null) return undefined;
    const saut = setTimeout(() => { fixerRentre(cle); }, DUREE_DERNIER_SAUT_MS);
    const suite = cle < 0 ? undefined
      : setTimeout(() => { fixerSuivi((s) => ({ ...s, finie: null })); }, DUREE_ARRIVEE_MS);
    return () => { clearTimeout(saut); clearTimeout(suite); };
  }, [cle]);
  return {
    vue: finie ?? { indexEtape: etat.indexEtape, visitees: etat.visiteesEtape },
    arrive: cle !== null,
    rentre: cle !== null && (calme || rentre === cle),
  };
}

export function MoteurChemin(
  proprietes: ProprietesMoteur<ContenuChemin, EtatChemin, ActionChemin>,
): ReactElement {
  const { habillage, etat, emettre, services, animationsDesactivees } = proprietes;
  // T77 — le plateau de CETTE partie : `contenu.cases` montrerait l'ordre d'édition.
  const contenu = useMemo<ContenuChemin>(
    () => ({ ...proprietes.contenu, cases: etat.cases }),
    [proprietes.contenu, etat.cases],
  );

  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
  }, [emettre]);

  // --- le retour sensoriel ------------------------------------------------------------------
  const nbAcquis = Object.keys(etat.acquis).length;
  const acquisAvant = useRef(nbAcquis);
  const serie = useRef(0);
  const origine = useRef<readonly [number, number]>([0, 0]);
  useEffect(() => {
    if (nbAcquis > acquisAvant.current) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: origine.current, serie: serie.current });
    }
    acquisAvant.current = nbAcquis;
  }, [nbAcquis, services]);

  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  // Un mot trop loin n'est pas une erreur : ni son, ni secousse, rien de compté (R16).
  const erreur = refus?.motif === 'case-hors-parcours' ? marque : 0;
  useEffect(() => {
    if (erreur === 0) return;
    serie.current = 0;
    services.retour.reinitialiserSerie();
    void services.retour.depotRefuse();
  }, [erreur, services]);
  const secoue = useUnInstant(erreur, DUREE_ERREUR_MS);

  const jouer = useCallback((caseVisee: string, evenement: { clientX: number; clientY: number }) => {
    origine.current = [evenement.clientX, evenement.clientY];
    emettre({ type: 'avancer', caseVisee });
  }, [emettre]);

  // --- Gobi dit quoi regarder (T81) ---------------------------------------------------------
  const explication = refus === null ? null : expliquerRefusChemin(contenu, etat);
  const gobiParle = useExplicationRefus(explication, marque);
  const cibleAide = etat.aide?.cible ?? null;
  const retour = explication === null
    ? cibleAide === null ? '' : 'Indice : une case possible brille en bleu.'
    : gobiParle ? '' : explication;

  // --- ce qui se voit -----------------------------------------------------------------------
  const lieu = lieuDuChemin(String(habillage.id));
  const { vue, arrive, rentre } = useTraversee(etat, contenu, animationsDesactivees);
  const consigne = contenu.consignes[vue.indexEtape];
  const plateau = useMemo(() => preparerPlateauChemin(contenu, vue.indexEtape), [contenu, vue.indexEtape]);
  const { cases, graineColonnes } = etat;
  const colonnes = useMemo(
    () => choixParSaut(contenu, { cases, indexEtape: vue.indexEtape, ...(graineColonnes === undefined ? {} : { graineColonnes }) }),
    [contenu, cases, graineColonnes, vue.indexEtape],
  );
  const libelles = useMemo(() => new Map(cases.map((c) => [c.id, c.libelle] as const)), [cases]);
  const enPhrases = cases.some((c) => c.libelle.length > SEUIL_PHRASE);
  const depart = consigne?.depart ?? '';
  const faits = vue.visitees.length - 1;
  const ici = vue.visitees.at(-1) ?? depart;
  const nbSauts = colonnes.length;

  // Petit écran : les mots se suivent de haut en bas, une rangée par saut (`descente`).
  const petit = usePetitEcran();
  const { racine, cadre } = useMesureCadre(0);
  const reglages = useReglagesLecture();
  const rangees = useMemo(() => (!petit || enPhrases ? null : descente(
    colonnes.map((colonne) => colonne.map((id) => largeurDuMot(libelles.get(id) ?? '', reglages))),
    Math.min(cadre.largeur, LARGEUR_MAX_CADRE_PLEIN), lieu.sauteur.largeurPetitEcran,
  )), [petit, enPhrases, colonnes, libelles, reglages, cadre.largeur, lieu]);

  /** Où se pose un mot ; une phrase, elle, prend sa place sur le pont une fois trouvée. */
  const placeDuMot = (saut: number, id: string): PointDuLieu => {
    if (enPhrases) return [colonneDuSaut(lieu, saut, nbSauts), lieu.rangees[0]];
    const colonne = colonnes[saut] ?? [];
    if (rangees !== null) return rangees.sauts[saut]?.[colonne.indexOf(id)]?.point ?? rangees.depart;
    return placesDuSaut(lieu, saut, nbSauts, colonne.length)[colonne.indexOf(id)] ?? lieu.depart;
  };
  const etapes = vue.visitees.slice(1).map((id, saut) => placeDuMot(saut, id));
  const { depart: auDepart, maison } = rangees ?? lieu;
  /** Le sauteur a les pieds sur le haut du mot : le mot reste lisible sous lui. */
  const pied = ([x, y]: PointDuLieu): PointDuLieu => [x, y - (enPhrases && !petit ? 0 : 5)];
  const dernierMot = colonnes[faits - 1]?.indexOf(ici) ?? -1;
  const sauteurEn = rentre ? maison : faits === 0 ? auDepart
    : rangees?.aCote[faits - 1]?.[dernierMot] ?? pied(etapes.at(-1) ?? auDepart);
  const choix = arrive ? [] : colonnes[faits] ?? [];
  /** Le milieu des livres proposés, pour que les fils y descendent. */
  const viseeDuLivre = (rang: number): PointDuLieu => [((rang + 0.5) * 100) / Math.max(1, choix.length), 76];

  // --- un mot, dans ses quatre états --------------------------------------------------------
  const montres = new Set<string>([...vue.visitees, ...choix]);
  const bouton = (id: string, statut: 'possible' | 'parcourue' | 'actuelle' | 'libre'): ReactElement => {
    const libelle = libelles.get(id) ?? '';
    const refusee = refus !== null && erreur !== 0 && refus.caseVisee === id && statut === 'possible';
    const fait = statut === 'parcourue' || statut === 'actuelle';
    return (
      <button
        key={id}
        type="button"
        {...ROLE_REPONSE}
        data-case={arrive && etat.termineMs === null ? undefined : id}
        data-pion={statut === 'actuelle' ? 'oui' : 'non'}
        data-atteignable={statut === 'possible' ? 'oui' : 'non'}
        data-franchie={fait ? 'oui' : 'non'}
        data-consommee={statut === 'parcourue' ? 'oui' : 'non'}
        data-aide-cible={cibleAide === id && statut === 'possible' ? 'oui' : 'non'}
        data-refusee={refusee ? 'oui' : 'non'}
        data-coule={refusee && secoue && !animationsDesactivees ? 'oui' : 'non'}
        data-deja-fait={fait ? 'oui' : 'non'}
        data-statut-chemin={statut}
        aria-label={`${libelle}, ${statut === 'actuelle' ? 'tu es ici' : statut === 'parcourue' ? 'déjà fait'
          : statut === 'possible' ? 'tu peux y aller' : 'plus loin'}`}
        className="chemin__case"
        disabled={fait}
        onClick={(evenement) => { jouer(id, evenement); }}
      >
        <span className="chemin__mot"><TexteColore texte={libelle} /></span>
        {statut === 'parcourue' ? <span aria-hidden="true" className="chemin__coche">✓</span> : null}
      </button>
    );
  };
  /** « Départ » est une étiquette, jamais un bouton : il n'y a rien à y toucher. */
  const etiquetteDepart = (statut: 'parcourue' | 'actuelle'): ReactElement => (
    <span
      role="group"
      aria-disabled="true"
      className="chemin__depart"
      data-case={arrive && etat.termineMs === null ? undefined : depart}
      data-pion={statut === 'actuelle' ? 'oui' : 'non'}
      data-atteignable="non"
      data-franchie="non"
      data-consommee={statut === 'parcourue' ? 'oui' : 'non'}
      data-aide-cible="non"
      data-deja-fait="oui"
      data-statut-chemin={statut}
      aria-label={`${libelles.get(depart) ?? ''}, ${statut === 'actuelle' ? 'tu es ici' : 'déjà fait'}`}
    >
      <span data-depart="oui" aria-hidden="true">Départ</span>
      {statut === 'parcourue' ? <span aria-hidden="true" className="chemin__coche">✓</span> : null}
    </span>
  );
  const mots = enPhrases ? null : colonnes.flatMap((colonne, saut) => {
    const places = rangees?.sauts[saut]?.map(({ point }) => point) ?? placesDuSaut(lieu, saut, nbSauts, colonne.length);
    return colonne.map((id, rang) => {
      const visitee = vue.visitees[saut + 1] === id;
      const statut = visitee ? (id === ici ? 'actuelle' : 'parcourue') : !arrive && saut === faits ? 'possible' : saut > faits ? 'libre' : null;
      // Un mot peut servir de leurre à deux sauts : un seul des deux se touche, celui qui vient d'abord.
      const muet = statut === null || (statut === 'libre' && montres.has(id));
      if (statut === 'libre') montres.add(id);
      return (
        <Place key={`${String(vue.indexEtape)}-${String(saut)}-${id}`} point={places[rang] ?? lieu.depart} className="chemin__place"
          {...(rangees === null ? {} : { largeur: `${String(rangees.sauts[saut]?.[rang]?.largeur ?? 0)}px` })}>
          {muet
            ? <span className="chemin__case" data-passe={statut === null ? 'oui' : 'non'}><TexteColore texte={libelles.get(id) ?? ''} /></span>
            : bouton(id, statut)}
        </Place>
      );
    });
  });

  // --- le décor reprend ses couleurs à mesure que l'on traverse -----------------------------
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const allumees = useMemo<readonly RegionAllumee[]>(() => {
    const total = contenu.consignes.reduce((somme, c) => somme + c.parcours.length, 0);
    return regions.slice(0, Math.round((regions.length * nbAcquis) / Math.max(1, total)))
      .map(({ id, centroide }) => ({ id, centroide, couleur: 'transparent' }));
  }, [regions, contenu, nbAcquis]);
  const derniere = useDerniereAllumee(allumees);

  const libelleIci = libelles.get(ici) ?? '';
  const regle = (
    <CadreQuestion
      cle={vue.indexEtape}
      animationsDesactivees={animationsDesactivees}
      className="regle-du-moment chemin__regle"
      data-message-chemin="oui"
      data-regle-du-moment="chemin"
      data-critere-reconnu={plateau.critereReconnu ? 'oui' : 'non'}
      data-refus-texte={explication === null ? 'non' : 'oui'}
    >
      <RepereEtape moteur="chemin" rang={etat.indexEtape + 1} total={contenu.consignes.length} animationsDesactivees={animationsDesactivees} />
      <span data-annonce="chemin" role="status" aria-live="polite" aria-atomic="true">
        <Regle texte={consigne?.texte ?? ''} regle={plateau.regle} />
      </span>
      {/* Une phrase d'histoire se lit AVANT de choisir la suivante. Un mot, lui, se lit sur le dessin. */}
      <span data-cible-chemin="oui" className={enPhrases ? 'chemin__position' : 'sr-only'}>
        <TexteColore texte={`${ici === depart ? 'Départ' : 'Tu es sur'} : « ${libelleIci} »${/[.!?…]$/u.test(libelleIci) ? '' : '.'}`} />
      </span>
      <span data-retour-chemin="oui" role="status" className={explication === null || gobiParle ? 'sr-only' : 'chemin__position'}>{retour}</span>
    </CadreQuestion>
  );

  const scene = (
    <div className="chemin" data-appui={lieu.appui} style={lieu.appui === 'livre' ? undefined : { '--appui': `url("${urlAsset(IMAGE_DE_L_APPUI[lieu.appui])}")` } as CSSProperties} data-phrases={enPhrases ? 'oui' : 'non'} data-rangees={rangees === null ? undefined : 'oui'} data-animations={animationsDesactivees ? 'calmes' : 'vives'}>
      <div className="chemin__plateau" data-plateau="cases" data-finale={etat.termineMs === null ? undefined : rentre ? 'vue' : 'en-cours'}>
        <div ref={racine} className="chemin__dessin" style={rangees === null ? undefined : { blockSize: rangees.hauteur }}>
          <SceneDecor habillage={habillage} allumees={allumees} derniere={null} animationsDesactivees={animationsDesactivees} ajustement={rangees === null ? 'contenir' : 'couvrir'} />
          <LieuDuJeu secousse={erreur} plein={rangees !== null} animationsDesactivees={animationsDesactivees}>
            <Fils
              lianes={lieu.appui !== 'liane' ? [] : colonnes.map((colonne, saut) => (rangees === null
                ? lianePendue(colonneDuSaut(lieu, saut, nbSauts), placesDuSaut(lieu, saut, nbSauts, colonne.length).at(-1)?.[1] ?? 0)
                : lianeTendue(rangees.sauts[saut]?.[0]?.point[1] ?? 0)))}
              descend={rangees !== null}
              fait={[auDepart, ...etapes, ...(rentre ? [maison] : [])]}
              // Du cœur du sauteur, pas de ses pieds : le fil se voit partir de lui.
              depuis={[sauteurEn[0], sauteurEn[1] - 9]}
              vers={choix.map((id, rang) => (enPhrases ? viseeDuLivre(rang) : placeDuMot(faits, id)))}
            />
            {enPhrases ? etapes.map((point, saut) => (
              <Place key={vue.visitees[saut + 1]} point={point} className="chemin__livre-pose" data-livre-pose="oui">{String(saut + 1)}</Place>
            )) : null}
            {mots}
            <Place point={rangees?.etiquettes.depart ?? [Math.max(11.5, lieu.depart[0]), lieu.depart[1] + 7]} className="chemin__place">
              {etiquetteDepart(ici === depart ? 'actuelle' : 'parcourue')}
            </Place>
            <Place point={[maison[0], rangees?.etiquettes.maison[1] ?? maison[1] - 4]} className="chemin__anneau" data-arrivee={rentre ? 'oui' : 'non'} />
            <Place point={rangees?.etiquettes.maison ?? [Math.min(88.5, lieu.maison[0]), lieu.maison[1] + 7]} className="chemin__maison">Maison</Place>
            {/* Une seule image, qui glisse d'un mot à l'autre ; elle repart du bord à chaque étape. */}
            <Place key={vue.indexEtape} point={sauteurEn} largeur={petit ? `${String(lieu.sauteur.largeurPetitEcran)}px` : lieu.sauteur.largeur} ancre="pied" className="chemin__sauteur" data-pion-marqueur="oui">
              <img key={rentre ? 'maison' : ici} className={ici === depart ? undefined : 'lieu-hop'}
                src={urlAsset(lieu.sauteur.image)} alt="" aria-hidden="true" draggable={false} />
            </Place>
          </LieuDuJeu>
        </div>
        {enPhrases ? (
          <div className="chemin__livres" style={{ '--livres': String(Math.max(1, choix.length)) } as CSSProperties}>
            {choix.map((id) => bouton(id, 'possible'))}
          </div>
        ) : null}
      </div>
      <p role="status" aria-live="polite" data-annonce="coloriage" className="sr-only">
        {derniere === null ? '' : `${regions.find((r) => r.id === derniere.id)?.libelle ?? derniere.id} reprend ses couleurs.`}
      </p>
    </div>
  );

  return (
    <DispositionMoteur
      moteur="chemin"
      hauteurPetitEcran="contenu"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      data-aide={etat.niveauAide}
      data-etape={etat.etapes[etat.indexEtape]?.identifiant ?? ''}
      data-regions-allumees={String(allumees.length)}
      // Une phrase d'histoire à lire fait partie du jeu : elle reste au-dessus du lieu (T94).
      regleSurPlace={enPhrases}
      regle={regle}
      scene={scene}
    />
  );
}
