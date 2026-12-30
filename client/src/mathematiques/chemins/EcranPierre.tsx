/**
 * UNE PIERRE DU CHEMIN : quatre exercices dans le cadre des exercices de français.
 *
 * Toute la règle vit dans `partage/src/mathematiques/chemins/`. Cet écran traduit un toucher en geste
 * et montre l'état : la scène montre l'erreur, la bulle dit ce qui ne va pas, puis tout revient.
 *
 *   - toucher suffit : aucun bouton « Vérifier » ; une réponse juste enchaîne d'elle-même ;
 *   - ni rouge, ni écran d'échec : un geste refusé ne retire rien ;
 *   - l'aide se demande : une phrase et un dessin, puis la réponse entourée de bleu (T42) ;
 *   - aucune voix.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import type { AideProposee, CodeStadeGobi } from '@pierre/partage';
import {
  AIDE_ENTOUREE, PHRASES_VALLEE, aideChemin, consigneChemin, creerPartieChemin, exerciceCourant, jouerChemin, prochainGeste,
  refusChemin, regleDuMomentChemin, seReprend, suivreProgramme, type ActionChemin, type CodeChemin, type ExerciceChemin, type PartieChemin, type PierreChemin, type TypeExerciceChemin,
} from '@pierre/partage/mathematiques';
import { DispositionMoteur } from '../../activite/DispositionMoteur.js';
import { RegleDuMoment } from '../../activite/RegleDuMoment.js';
import { FenteRepereEtape, FournisseurRepereEtape, RepereEtape } from '../../activite/RepereEtape.js';
import { urlAsset } from '../../api/client.js';
import { CadreSceneActivite } from '../../composants/activite/CadreSceneActivite.js';
import { Gobi, assetDeStadeGobi } from '../../composants/Gobi.js';
import { useEtatJeu, useServices } from '../../etat/services.js';
import { BoutonCestQuoi, CestQuoi } from '../explications/CestQuoi.js';
import { notionDeLExercice, type CodeNotion } from '../explications/notions.js';
import { EnteteChemin, PaysageChemin } from './Cadre.js';
import { chiffreDuClavier } from './clavier.js';
import { ReserveChemin, SceneChemin, seTape, seToucheDansLaScene } from './PlateauChemin.js';
import { ToutEnlever } from './reserves.js';
import { PAS_GOBI_MS } from './scenes/village.js';

/** Après une erreur, l'enfant peut recommencer tout de suite (parent, 24 déc. 2026, T89) : son geste efface l'erreur. */
const DOIGTS_LIBRES_MS = 500;
/** Le temps de voir l'erreur dans la scène, s'il ne touche à rien. À la scie, la planche coupée ne se touche pas : c'est court. */
const REFUS_MS: Readonly<Partial<Record<TypeExerciceChemin, number>>> = {
  pierres: 1100, pont: 1500, payer: 1300, rendre: 1500, panier: 1900, 'lire-heure': 1700, regler: 1000, voyage: 2300,
  pancartes: 1500, recoltes: 1100, partage: 2800, parts: 1800, scie: 1000, clous: 1400, balance: 1500,
  formes: 900, equerre: 1800, points: 900, portrait: 900, miroir: 800, maison: 900, croiser: 1100, 'lire-barres': 900, pairs: 1100, comparer: 1900, milieu: 1500,
};
/** Le temps de fêter une réussite avant la suite. */
const REUSSITE_MS: Readonly<Partial<Record<TypeExerciceChemin, number>>> = { pont: 2100, voyage: 1900, partage: 2000, scie: 1900, formes: 1700, peindre: 1700, points: 1700, miroir: 1700, portrait: 1900, ranger: 1600, comparer: 1800, milieu: 1700, perimetre: 2600 };
const REUSSITE_PAR_DEFAUT_MS = 1400;

/** Gobi suit les flèches une à une : le temps de l'erreur, ou de la fête, est celui de son trajet. */
const trajetMs = (e: ExerciceChemin, ordres: readonly number[]): number => (e.type === 'guider' ? suivreProgramme(e, ordres).positions.length * PAS_GOBI_MS : 0);
const refusMs = (e: ExerciceChemin, essai: readonly number[]): number => (e.type === 'guider' ? trajetMs(e, essai) + 900 : REFUS_MS[e.type] ?? DOIGTS_LIBRES_MS);
const reussiteMs = (e: ExerciceChemin, poses: readonly number[]): number => (REUSSITE_MS[e.type] ?? REUSSITE_PAR_DEFAUT_MS) + trajetMs(e, poses);

export interface ProprietesEcranPierre {
  readonly chemin: CodeChemin;
  readonly rang: number;
  /** D'autres calculs que ceux du chemin, quand la pierre se rejoue. */
  readonly pierre?: PierreChemin | undefined;
  readonly stade: CodeStadeGobi;
  readonly surQuitter: () => void;
  readonly surFinie: (partie: PartieChemin) => void;
}

export function EcranPierre({ chemin, rang, pierre, stade, surQuitter, surFinie }: ProprietesEcranPierre): ReactElement {
  const services = useServices();
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const [partie, fixerPartie] = useState<PartieChemin>(() => creerPartieChemin(chemin, rang, pierre));
  const [refusVu, fixerRefusVu] = useState(true);
  /** La technique expliquée à côté de l'exercice, qui attend sans rien perdre. */
  const [explication, fixerExplication] = useState<CodeNotion | null>(null);
  const [fente, brancherFente] = useState<HTMLElement | null>(null);
  const [fenteRegle, brancherRegle] = useState<HTMLElement | null>(null);
  const partieRef = useRef(partie);
  const occupe = useRef(false);
  const serie = useRef(0);
  const finir = useRef(surFinie);
  finir.current = surFinie;

  const e = exerciceCourant(partie), retour = partie.retour, refus = retour?.type === 'refus' ? retour : null;

  const jouer = useCallback((action: ActionChemin) => {
    if (occupe.current && action.type !== 'suivant') return;
    const avant = partieRef.current, apres = jouerChemin(avant, action);
    if (apres === avant) return;
    partieRef.current = apres;
    fixerPartie(apres);
    if (apres.retour?.type === 'refus') {
      occupe.current = !seTape(exerciceCourant(apres), apres.poses);
      fixerRefusVu(false);
      serie.current = 0;
      services.retour.reinitialiserSerie();
      void services.retour.depotRefuse();
    } else if (apres.retour !== null) {
      serie.current += 1;
      void services.retour.depotCorrect({ origine: [0, 0], serie: serie.current });
    }
  }, [services.retour]);
  const toucher = useCallback((valeur: number) => { jouer({ type: 'toucher', valeur }); }, [jouer]);
  const enlever = useCallback((rang: number) => { jouer({ type: 'enlever', rang }); }, [jouer]);

  // L'erreur reste à l'écran le temps d'être vue. La marque relance le délai à chaque refus.
  const marqueRefus = refus?.marque ?? null, dureeRefus = refus === null ? 0 : refusMs(e, refus.essai);
  useEffect(() => {
    if (marqueRefus === null) return undefined;
    const doigts = window.setTimeout(() => { occupe.current = false; }, DOIGTS_LIBRES_MS);
    const attente = window.setTimeout(() => { fixerRefusVu(true); }, dureeRefus);
    return () => { window.clearTimeout(doigts); window.clearTimeout(attente); };
  }, [marqueRefus, dureeRefus]);

  // Une réussite se fête, puis l'exercice suivant arrive ou la pierre est finie.
  useEffect(() => {
    if (!partie.reussi) return undefined;
    const attente = window.setTimeout(() => {
      if (partie.terminee) finir.current(partie); else jouer({ type: 'suivant' });
    }, reussiteMs(e, partie.poses));
    return () => { window.clearTimeout(attente); };
  }, [partie, e, jouer]);

  const auClavier = explication === null && seTape(e, partie.poses);
  useEffect(() => {
    if (!auClavier) return undefined;
    const ecouter = (evenement: KeyboardEvent): void => {
      const chiffre = evenement.repeat ? null : chiffreDuClavier(evenement);
      if (chiffre === null) return;
      evenement.preventDefault();
      toucher(chiffre);
    };
    window.addEventListener('keydown', ecouter);
    return () => { window.removeEventListener('keydown', ecouter); };
  }, [auClavier, toucher]);

  const montre = refus !== null && !refusVu;
  const cible = partie.aide === 2 && !partie.reussi && !montre ? prochainGeste(e, partie.poses) : null;
  const total = partie.pierre.exercices.length;
  const plateau = {
    e, poses: partie.poses, essai: montre ? refus.essai : null, aide: partie.aide, reussi: partie.reussi, cible, toucher, enlever,
    vientDePoser: retour !== null && refus === null,
    gobi: urlAsset(assetDeStadeGobi(stade)),
  };

  // Ce que dit Gobi : le refus d'abord, puis l'aide demandée, qui reste jusqu'au geste suivant.
  const texte = partie.reussi ? PHRASES_VALLEE.juste : refus !== null ? refusChemin(e, refus.essai, partie.poses)
    : partie.aide === 0 ? null : partie.aide === 2 ? AIDE_ENTOUREE : aideChemin(e, partie.poses);
  const aide: AideProposee | null = texte === null ? null
    : { niveau: partie.aide === 2 ? 'demonstration' : 'indice', code: partie.aide === 2 ? 'montre-cible' : 'relire-consigne', cible: null, texte };
  const reserve = <ReserveChemin key={`${String(partie.index)}-${String(marqueRefus ?? 0)}`} {...plateau} refusee={refus?.essai ?? null} />;
  // Le dernier geste réussi ne change plus la règle : il n'y a plus rien à faire dans cet exercice.
  const avantFin = partie.reussi ? partie.poses.slice(0, -1) : partie.poses;
  const touchesDansLaScene = seToucheDansLaScene(e), notion = notionDeLExercice(e);

  return (
    <main className="ecran-activite ecran-chemin" data-ecran="mathematiques" data-vue-maths="pierre" data-chemin={chemin} data-pierre={String(rang)}
      data-exercice={e.type} data-index={String(partie.index)} data-poses={partie.poses.join('-')} data-refus={montre ? 'oui' : 'non'}
      data-reussi={partie.reussi ? 'oui' : 'non'} data-aide={String(partie.aide)} data-animations={animationsDesactivees ? 'calmes' : 'vives'}>
      <EnteteChemin vers="chemin" libelle="Le chemin" nom="Revenir au chemin" surRetour={surQuitter} chemin={chemin}
        consigne={consigneChemin(e.type)} brancherRegle={brancherRegle} suivi={<><FenteRepereEtape brancher={brancherFente} />{notion === null ? null : <BoutonCestQuoi surToucher={() => { fixerExplication(notion); }} />}</>} />
      <CadreSceneActivite decor={<PaysageChemin chemin={chemin} part={0.16 + 0.84 * (partie.index + (partie.reussi ? 1 : 0)) / total} />}>
        <FournisseurRepereEtape fente={fente} fenteRegle={fenteRegle}>
          <RepereEtape moteur="chemin" rang={partie.index + 1} total={total} animationsDesactivees={animationsDesactivees} />
          <DispositionMoteur moteur="chemin" data-exercice={e.type}
            regle={<RegleDuMoment moteur="chemin" cle={`${String(partie.index)}-${String(avantFin.length)}`} texte={regleDuMomentChemin(e, avantFin)} animationsDesactivees={animationsDesactivees} />}
            scene={<SceneChemin key={partie.index} {...plateau} />}
            {...(touchesDansLaScene ? {} : { reserve })}
            {...(seReprend(e) ? { pied: <ToutEnlever actif={partie.poses.length > 0 && !partie.reussi} surTouche={() => { jouer({ type: 'tout-enlever' }); }} /> } : {})} />
        </FournisseurRepereEtape>
      </CadreSceneActivite>
      <Gobi aide={aide} niveau={partie.aide === 0 ? 'aucune' : partie.aide === 1 ? 'indice' : 'demonstration'} stade={stade}
        animation={partie.reussi ? 'joie' : montre ? 'hesitation' : 'repos'}
        aideResolue={texte === null ? null : { texte, cle: null, source: 'strategie' }}
        surDemande={() => { jouer({ type: 'aide' }); }} />
      {explication === null ? null : <CestQuoi depart={explication} surFermer={() => { fixerExplication(null); }} />}
    </main>
  );
}
