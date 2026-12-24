/**
 * `MoteurEclair` — la lampe dans la nuit (T88, 24 décembre 2026 : `Docs/contrat-refonte-francais-2026-12-24.md`).
 *
 * Avant, un mot passait vite et on le retrouvait parmi deux ou trois. Maintenant la nuit couvre le décor,
 * l'enfant y promène une lumière, lit les mots qu'il trouve et choisit celui de la question, à son rythme.
 *
 * Il ne décide de RIEN de la règle : elle vit dans `moteurEclair` (paquet `partage`). Ce composant traduit un
 * geste en `ActionEclair`, fait battre l'horloge du moteur, déclenche le retour sensoriel et montre l'état.
 * Les places des mots et la source de lumière sont des données (`lieux.ts`) ; les mots ajoutés pour remplir
 * le noir viennent du même exercice (`mots-dans-le-noir.ts`).
 *
 * TROIS INVARIANTS DE RENDU, opposables :
 *   - **aucun `data-etat="echec"` n'est émis ici, ni ailleurs** (R14) ;
 *   - **aucun rouge sur un refus** : le mot tremble une demi-seconde, l'enfant rejoue ;
 *   - **toute prise fait au moins 64 px**.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { expliquerRefusEclair, hexDeCouleur } from '@pierre/partage';
import type { ActionEclair, ContenuEclair, EtatEclair } from '@pierre/partage';
import { useReglagesLecture } from '../../lecture/ZoneDeLecture.js';
import { TexteColore } from '../../lecture/TexteColore.js';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { useExplicationRefus } from '../../activite/ExplicationRefus.js';
import { CadreQuestion } from '../../activite/Question.js';
import { RepereEtape } from '../../activite/RepereEtape.js';
import { SceneDecor } from '../../habillages/SceneDecor.js';
import { LieuDuJeu } from '../../scene-jeu/LieuDuJeu.js';
import { LARGEUR_MAX_CADRE_PLEIN, usePetitEcran } from '../../scene-jeu/petit-ecran.js';
import type { ProprietesMoteur } from '../types.js';
import {
  CIBLE_MIN,
  cadreJeuEtBornes,
  mesurerTexte,
  planifierCascade,
  regionsAllumeesDepuisAcquis,
  regionsColoriables,
  useDerniereAllumee,
  useMesureCadre,
} from '../commun/mise-en-scene.js';
import { LettresAllumees } from '../commun/lettres-allumees.js';
import { DUREE_ERREUR_MS, useRefusNouveau, useUnInstant } from '../commun/refus-nouveau.js';
import { LumiereDansLaNuit } from './LumiereDansLaNuit.js';
import type { MotDansLeNoir } from './LumiereDansLaNuit.js';
import { HAUTEUR_PETIT_ECRAN, lieuEclair } from './lieux.js';
import { motsDansLeNoir } from './mots-dans-le-noir.js';

import './eclair.css';

/** Cadence du `battementHorloge`. Le moteur ne connaît aucun `setTimeout` : c'est ici. */
const PERIODE_BATTEMENT_MS = 1000;

/** Le temps où la nuit se lève sur le mot trouvé, avant la question suivante. Jamais plus d'une seconde. */
const DUREE_JOUR_MS = 900;

/** Largeur que prend la pastille de couleur d'une option : 28 px + 2 × 3 px de trait + 6,4 px de marge. */
const PASTILLE_COULEUR_PX = 41;

/** Part de la largeur du dessin qu'un mot peut prendre quand trois tiennent de front. */
const PART_D_UN_MOT = 0.3;

/** Sous cette largeur de dessin (téléphone), deux colonnes : une prise de 64 px y prend trop de place. */
const DESSIN_LARGE_PX = 480;

const BOITE_INVISIBLE = { largeur: CIBLE_MIN, hauteur: CIBLE_MIN };

/** L'étape à l'écran : elle reste un instant après la réussite, le temps que la nuit se lève. */
function useEtapeALEcran(indexEtape: number, animationsDesactivees: boolean): number {
  const [montree, fixerMontree] = useState(indexEtape);
  useEffect(() => {
    if (montree === indexEtape) return undefined;
    const minuterie = setTimeout(() => { fixerMontree(indexEtape); }, animationsDesactivees ? 0 : DUREE_JOUR_MS);
    return () => { clearTimeout(minuterie); };
  }, [montree, indexEtape, animationsDesactivees]);
  return animationsDesactivees ? indexEtape : montree;
}

export function MoteurEclair(
  { contenu, habillage, etat, emettre, services, animationsDesactivees }: ProprietesMoteur<ContenuEclair, EtatEclair, ActionEclair>,
): ReactElement {
  // --- le battement ---------------------------------------------------------
  useEffect(() => {
    const identifiant = setInterval(() => { emettre({ type: 'battementHorloge' }); }, PERIODE_BATTEMENT_MS);
    return () => { clearInterval(identifiant); };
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

  const { refus, marque } = useRefusNouveau(etat.dernierRefus);
  useEffect(() => {
    if (marque === 0) return;
    // Refus : secousse et son NEUTRE. Aucune vibration, aucun rouge.
    serie.current = 0;
    services.retour.reinitialiserSerie();
    void services.retour.depotRefuse();
  }, [marque, services]);

  // --- l'erreur se voit, Gobi dit quoi regarder (T81), jusqu'au geste suivant ---
  const [marqueRevue, fixerMarqueRevue] = useState(0);
  const explication = refus === null || marqueRevue === marque ? null : expliquerRefusEclair(contenu, etat);
  const gobiParle = useExplicationRefus(explication?.texte ?? null, marque);
  const enErreur = useUnInstant(marque, DUREE_ERREUR_MS);

  // --- la question, et les mots dans le noir ----------------------------------
  const indexVu = useEtapeALEcran(etat.indexEtape, animationsDesactivees);
  const consigne = contenu.consignes[indexVu] ?? null;
  const trouve = consigne !== null && (indexVu !== etat.indexEtape || etat.termineMs !== null) ? consigne.reponse : null;
  const optionParId = useMemo(() => new Map(contenu.options.map((o) => [o.id, o] as const)), [contenu.options]);

  const reglages = useReglagesLecture();
  const { racine, cadre, hauteurBande } = useMesureCadre(0);
  const lieu = lieuEclair(String(habillage.id));
  const etroit = useMemo(() => {
    const plusLarge = Math.max(...contenu.options.map((o) =>
      mesurerTexte(o.libelle, reglages).largeur + (o.couleur === undefined ? 0 : PASTILLE_COULEUR_PX)));
    const dessin = Math.min(cadre.largeur, 1.5 * cadre.hauteur);
    return dessin < DESSIN_LARGE_PX || plusLarge > PART_D_UN_MOT * dessin;
  }, [contenu.options, reglages, cadre.largeur, cadre.hauteur]);
  const petit = usePetitEcran();
  const disposition = petit ? lieu.petit : etroit ? lieu.etroit : lieu.large;
  const ratio = petit ? Math.min(cadre.largeur, LARGEUR_MAX_CADRE_PLEIN) / HAUTEUR_PETIT_ECRAN : 1.5;
  const tousLesMots = useMemo(
    () => motsDansLeNoir(contenu, etat, disposition.mots.length),
    // Les étapes changent à chaque battement ; l'ordre tiré, lui, est fixé à la création.
    [contenu, etat.demarreMs, etat.etapes.map((e) => e.ordreOptions.join(',')).join('|'), disposition],
  );

  const refuse = explication === null ? null : (refus?.option ?? null);
  const compare = explication?.comparaison ?? null;
  const mots = (tousLesMots[indexVu] ?? []).flatMap((id): MotDansLeNoir[] => {
    const option = optionParId.get(id);
    if (option === undefined) return [];
    return [{
      id,
      couleur: option.couleur,
      contenu: (
        <>
          {/* R11 — une couleur se MONTRE : la pastille dit ce que le mot veut dire. */}
          {option.couleur === undefined ? null : (
            <span aria-hidden="true" className="eclair-pastille" data-pastille={option.couleur}
              style={{ background: hexDeCouleur(option.couleur) }} />
          )}
          {refuse === id && compare !== null
            ? <span data-mot-compare="touche"><LettresAllumees mot={compare.touche.mot} places={[compare.touche.allume]} /></span>
            : <TexteColore texte={option.libelle} />}
        </>
      ),
    }];
  });

  // --- le mot éclairé : la phrase du bas dit quoi en faire ----------------------
  const [eclairee, fixerEclairee] = useState<string | null>(null);
  const finExpositionMs = etat.finExpositionMs;
  const surEclairage = useCallback((mot: string | null) => {
    fixerEclairee(mot);
    // L'enfant voit son premier mot : c'est l'instant que le moteur garde (une seule fois par étape).
    if (mot !== null && finExpositionMs === null) emettre({ type: 'finExposition' });
  }, [emettre, finExpositionMs]);

  // --- la recoloration du décor -------------------------------------------------
  const { cadreJeu, bornes } = useMemo(() => cadreJeuEtBornes(cadre, hauteurBande), [cadre, hauteurBande]);
  const regions = useMemo(() => regionsColoriables(habillage), [habillage]);
  const centroideParRegion = useMemo(() => new Map(regions.map((r) => [r.id, r.centroide] as const)), [regions]);
  const listesParEtape = useMemo(() => contenu.consignes.map((c) => [...c.options]), [contenu.consignes]);
  const plans = useMemo(
    () => planifierCascade({ habillage, listesParEtape, regions, cadre: cadreJeu, bornes, mesurer: () => BOITE_INVISIBLE }),
    [habillage, listesParEtape, regions, cadreJeu, bornes],
  );
  const allumees = useMemo(
    () => regionsAllumeesDepuisAcquis(plans, etat.acquis, centroideParRegion),
    [plans, etat.acquis, centroideParRegion],
  );
  const derniere = useDerniereAllumee(allumees);

  // --- la question jaune : la phrase de l'exercice, avec le mot dedans ------------
  const chercheUnSon = consigne !== null && optionParId.get(consigne.reponse)?.libelle !== consigne.mot;
  // « Trouve ce mot dans le noir. » → « Trouve « bol » dans le noir. » : le contenu ne nomme jamais le mot.
  const [avantLeMot = '', apresLeMot] = (consigne?.texte ?? '').split('ce mot');
  const invitation = trouve !== null ? ''
    : eclairee === null ? 'Touche le noir pour chercher.'
    : chercheUnSon ? 'C’est ce son ? Touche-le.' : 'Lis ce mot. C’est lui ? Touche-le.';
  const messageAffiche = explication !== null && !gobiParle ? explication.texte
    : explication !== null ? '' : (etat.aide?.texte ?? invitation);

  return (
    <DispositionMoteur
      moteur="eclair"
      hauteurPetitEcran="contenu"
      data-habillage={habillage.id}
      data-termine={etat.termineMs === null ? 'non' : 'oui'}
      data-aide={etat.niveauAide}
      data-etape={etat.etapes[etat.indexEtape]?.identifiant ?? ''}
      data-regions-allumees={String(allumees.length)}
      regle={consigne === null ? null : (
        <CadreQuestion cle={indexVu} animationsDesactivees={animationsDesactivees} className="regle-du-moment"
          data-regle-du-moment="eclair" role="status" aria-live="polite">
          <TexteColore texte={`${avantLeMot}${apresLeMot === undefined ? ' ' : ''}« `} />
          <span data-mot-demande={consigne.mot} data-mot-compare={compare === null ? undefined : 'lu'}>
            {compare === null
              ? <TexteColore texte={consigne.mot} />
              : <LettresAllumees mot={compare.lu.mot} places={[compare.lu.allume]} />}
          </span>
          <TexteColore texte={` »${apresLeMot ?? ''}`} />
        </CadreQuestion>
      )}
      scene={
        <div ref={racine} className="eclair-zone" data-disposition={etroit || petit ? 'etroite' : 'large'}
          data-petit={petit ? 'oui' : 'non'} style={petit ? { blockSize: HAUTEUR_PETIT_ECRAN } : undefined}>
          <div className="eclair-calque">
            <SceneDecor
              habillage={habillage}
              allumees={allumees}
              derniere={derniere}
              animationsDesactivees={animationsDesactivees}
              ajustement={petit ? 'couvrir' : 'contenir'}
            />
          </div>
          <LieuDuJeu secousse={marque} plein={petit} animationsDesactivees={animationsDesactivees}>
            <LumiereDansLaNuit
              key={indexVu}
              mots={mots}
              disposition={disposition}
              ratio={ratio}
              source={lieu.source}
              jour={trouve !== null}
              trouve={trouve}
              refuse={refuse}
              fautif={enErreur}
              montre={trouve === null ? (etat.aide?.cible ?? null) : null}
              animationsDesactivees={animationsDesactivees}
              surGeste={() => { fixerMarqueRevue(marque); }}
              surEclairage={surEclairage}
              surChoix={(option, evenement) => {
                origine.current = [evenement.clientX, evenement.clientY];
                emettre({ type: 'repondre', option });
              }}
            />
          </LieuDuJeu>
        </div>
      }
      pied={
        <div data-plateau="controles" className="eclair-controles">
          {/* T10 — le repère d'étape commun : rendu ici, affiché sous la consigne de l'écran. */}
          <RepereEtape
            moteur="eclair"
            rang={indexVu + 1}
            total={etat.etapes.length}
            animationsDesactivees={animationsDesactivees}
          />
          <p
            role="status"
            aria-live="polite"
            data-refus-texte={explication === null ? 'non' : 'oui'}
            data-animations={animationsDesactivees ? 'calmes' : 'vives'}
            className="eclair-retour"
          >
            {messageAffiche}
          </p>
          <p role="status" aria-live="polite" data-annonce="coloriage" className="eclair-annonce">
            {derniere === null
              ? ''
              : `${regions.find((r) => r.id === derniere.id)?.libelle ?? derniere.id} reprend ses couleurs.`}
          </p>
        </div>
      }
    />
  );
}
