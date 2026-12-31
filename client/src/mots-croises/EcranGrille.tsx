/**
 * UNE GRILLE DE MOTS CROISÉS, en français ou en anglais. La règle vit dans `partage/src/mots-croises/`.
 *
 *   - un dessin attend devant chaque mot : l'enfant prend celui qu'il veut, dans l'ordre qu'il veut ;
 *   - une lettre touchée va seule dans la case suivante, et le dernier vide rempli vérifie le mot ;
 *   - le décor reprend une part de ses couleurs à chaque mot écrit.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import type { AideProposee, CodeStadeGobi } from '@pierre/partage';
import {
  PHRASES_GRILLE, bilanDe, caseSuivante, casesDuMot, casesSures, creerPartieGrille, jouerGrille, lettresDuMot, phraseDeGobi,
  type ActionGrille, type GrilleEnCours, type GrilleMots, type PartieGrille,
} from '@pierre/partage/mots-croises';
import { DispositionMoteur } from '../activite/DispositionMoteur.js';
import { ROLE_REPONSE } from '../activite/Question.js';
import { urlAsset } from '../api/client.js';
import { CadreSceneActivite } from '../composants/activite/CadreSceneActivite.js';
import { Gobi } from '../composants/Gobi.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { PaysageGris } from '../mathematiques/chemins/Cadre.js';
import { CadreMots, EnteteMots, type Lieu } from './commun.js';

/** Après une erreur, le doigt est libre tout de suite (T89), et les lettres mal placées restent le temps d'être vues. */
const DOIGTS_LIBRES_MS = 500;
const REFUS_MS = 1300;
const FIN_MS = 1500;
/** Sous cette taille, un doigt d'enfant ne vise plus une case (R16) : les mots se choisissent alors avec deux grands boutons. */
const CASE_MIN = 61;

export interface ProprietesEcranGrille {
  readonly lieu: Lieu;
  readonly grille: GrilleMots;
  readonly enTrop: number;
  readonly reprise?: GrilleEnCours | undefined;
  readonly stade: CodeStadeGobi;
  readonly dessin: (mot: string) => ReactNode;
  /** L'anglais montre le mot à recopier ; il se cache à la première lettre. */
  readonly anglais?: boolean;
  /** Un panneau est ouvert par-dessus : le clavier ne joue pas derrière. */
  readonly enPause?: boolean;
  readonly message?: ReactNode;
  readonly surGarder: (bilan: ReturnType<typeof bilanDe>) => void;
  readonly surFinie: () => void;
}

export function EcranGrille({ lieu, grille, enTrop, reprise, stade, dessin, anglais = false, enPause = false, message = null, surGarder, surFinie }: ProprietesEcranGrille): ReactElement {
  const { alea, retour } = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const [partie, fixerPartie] = useState<PartieGrille>(() => creerPartieGrille(grille, { alea, enTrop, reprise }));
  const [modeleRevu, fixerModeleRevu] = useState(false);
  const [serree, fixerSerree] = useState(false);
  const courante = useRef(partie), occupe = useRef(false), serie = useRef(0);
  const rappels = useRef({ surGarder, surFinie });
  rappels.current = { surGarder, surFinie };

  const jouer = useCallback((action: ActionGrille): void => {
    if (occupe.current && action.type !== 'corriger') return;
    const avant = courante.current, apres = jouerGrille(avant, action);
    if (apres === avant) return;
    courante.current = apres;
    fixerPartie(apres);
    if (action.type !== 'corriger') fixerModeleRevu(false);
    if (apres.erreurs > avant.erreurs) {
      occupe.current = true;
      serie.current = 0;
      retour.reinitialiserSerie();
      void retour.depotRefuse();
    } else if (apres.trouves.length > avant.trouves.length) {
      serie.current += 1;
      void retour.depotCorrect({ origine: [0, 0], serie: serie.current });
    }
    if (apres.erreurs > avant.erreurs || apres.trouves.length > avant.trouves.length || apres.aideUtilisee !== avant.aideUtilisee) rappels.current.surGarder(bilanDe(apres));
  }, [retour]);

  const marque = partie.refusees.length > 0 && partie.retour?.type === 'refus' ? partie.retour.marque : null;
  useEffect(() => {
    if (marque === null) return undefined;
    const doigts = window.setTimeout(() => { occupe.current = false; }, DOIGTS_LIBRES_MS);
    const lettres = window.setTimeout(() => { jouer({ type: 'corriger' }); }, REFUS_MS);
    return () => { occupe.current = false; window.clearTimeout(doigts); window.clearTimeout(lettres); };
  }, [marque, jouer]);
  useEffect(() => {
    if (!partie.terminee) return undefined;
    const attente = window.setTimeout(() => { rappels.current.surFinie(); }, FIN_MS);
    return () => { window.clearTimeout(attente); };
  }, [partie.terminee]);

  // Sur un ordinateur, les lettres se tapent aussi.
  useEffect(() => {
    if (enPause) return undefined;
    const ecouter = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const action: ActionGrille | null = e.key === 'Backspace' ? { type: 'effacer' } : /^\p{L}$/u.test(e.key) ? { type: 'clavier', lettre: e.key.toLowerCase() } : null;
      if (action === null) return;
      e.preventDefault();
      jouer(action);
    };
    window.addEventListener('keydown', ecouter);
    return () => { window.removeEventListener('keydown', ecouter); };
  }, [enPause, jouer]);

  const { mots } = grille, actif = partie.terminee ? null : mots[partie.actif]!;
  const posees = partie.tuiles.some((t) => t.posee !== null), modele = anglais && actif !== null && (modeleRevu || !posees);
  const restants = mots.flatMap(({ mot }, i) => (partie.trouves.includes(mot) ? [] : [i]));
  const versUnAutre = (pas: 1 | -1): ReactElement | null => (!serree || restants.length < 2 ? null
    : <button type="button" className="cible grille-pas" lang="fr" data-pas={String(pas)} aria-label={pas === 1 ? 'Le mot suivant' : 'Le mot d’avant'}
      onClick={() => { jouer({ type: 'mot', rang: restants[(restants.indexOf(partie.actif) + pas + restants.length) % restants.length]! }); }}>{pas === 1 ? '→' : '←'}</button>);
  const texte = phraseDeGobi(partie, anglais);
  const demandee = partie.montree !== null || partie.retour?.type === 'reprise';
  const aide: AideProposee = { niveau: 'indice', code: 'relire-consigne', cible: null, texte };
  return (
    <CadreMots ecran={lieu.ecran} data-vue-mots="grille" data-mots-ecrits={String(partie.trouves.length)} data-mots-total={String(mots.length)}
      data-refus={marque === null ? 'non' : 'oui'} data-reussi={partie.terminee ? 'oui' : 'non'} data-animations={calme ? 'calmes' : 'vives'}>
      <EnteteMots lieu={lieu} consigne={anglais ? PHRASES_GRILLE.consigneAnglais : PHRASES_GRILLE.consigne} />
      <CadreSceneActivite decor={<PaysageGris url={urlAsset(lieu.decor)} part={partie.trouves.length / mots.length} />}>
        {message}
        <DispositionMoteur moteur="mots-croises" hauteurPetitEcran="contenu"
          scene={<Grille partie={partie} dessin={dessin} jouer={jouer} serree={serree} surSerree={fixerSerree} />}
          reserve={<div className="grille-reserve" lang={anglais ? 'en' : 'fr'}>
            <div className="grille-choix">
            {versUnAutre(-1)}
            <div className="grille-modele" data-modele={modele ? 'oui' : 'non'}>
              {actif === null ? null : dessin(actif.mot)}
              {modele ? <b>{actif.mot}</b> : null}
              {anglais && !modele && actif !== null ? <button type="button" className="cible" data-revoir="oui" lang="fr" onClick={() => { fixerModeleRevu(true); }}>Revoir le mot</button> : null}
            </div>
            {versUnAutre(1)}
            </div>
            <div className="grille-plateau" role="group" aria-label="Les lettres">
              {partie.tuiles.map((t, i) => <button key={`${String(partie.actif)}-${String(i)}`} type="button" {...ROLE_REPONSE} className={`cible grille-lettre${partie.montree === i ? ' aide-cible' : ''}`}
                data-lettre={t.lettre} data-posee={t.posee === null ? 'non' : 'oui'} disabled={t.posee !== null} onClick={() => { jouer({ type: 'lettre', tuile: i }); }}>{t.lettre}</button>)}
              {serree && actif !== null ? <button type="button" className="cible grille-pas" lang="fr" data-effacer="oui" aria-label="Enlever une lettre" disabled={!posees} onClick={() => { jouer({ type: 'effacer' }); }}>⌫</button> : null}
            </div>
          </div>} />
      </CadreSceneActivite>
      <Gobi aide={aide} niveau={demandee ? 'indice' : 'aucune'} stade={stade} animation={partie.terminee || partie.retour?.type === 'juste' ? 'joie' : marque !== null ? 'hesitation' : 'repos'}
        aideResolue={{ texte, cle: null, source: 'strategie' }} surDemande={partie.terminee ? null : () => { jouer({ type: 'aide' }); }} />
    </CadreMots>
  );
}

interface ProprietesGrille {
  readonly partie: PartieGrille; readonly dessin: (mot: string) => ReactNode; readonly jouer: (action: ActionGrille) => void;
  /** Cases trop petites pour le doigt : la grille se regarde, elle ne se touche plus. */
  readonly serree: boolean; readonly surSerree: (serree: boolean) => void;
}
function Grille({ partie, dessin, jouer, serree, surSerree }: ProprietesGrille): ReactElement {
  const cadre = useRef<HTMLDivElement>(null), { lignes, colonnes } = partie.grille;
  useLayoutEffect(() => {
    const boite = cadre.current;
    if (boite === null || typeof ResizeObserver === 'undefined') return undefined;
    const mesurer = (): void => {
      const { clientWidth: l, clientHeight: h } = boite;
      if (l > 0 && h > 0) surSerree(Math.min((l - 6) / colonnes, (h - 6) / lignes) < CASE_MIN);
    };
    mesurer();
    const guet = new ResizeObserver(mesurer);
    guet.observe(boite);
    return () => { guet.disconnect(); };
  }, [colonnes, lignes, surSerree]);
  const { grille, actif, terminee } = partie, sures = casesSures(partie), lettres = lettresDuMot(partie), ici = caseSuivante(partie);
  const rangs = new Map(terminee ? [] : casesDuMot(grille.mots[actif]!).map((k, i) => [k, i] as const));
  const cases = new Map(grille.mots.flatMap((m) => casesDuMot(m).map((k, i) => [k, m.mot[i]!] as const)));
  return (
    <div className="grille-cadre" ref={cadre} data-serree={serree ? 'oui' : 'non'}>
      <div className="grille" style={{ '--lignes': grille.lignes, '--colonnes': grille.colonnes } as CSSProperties}>
        {grille.mots.map(({ mot, l, c, h }, i) => (
          <Touche key={mot} touchable={!serree} className="grille-dessin" data-dessin={String(i)} data-sens={h ? 'cote' : 'bas'} data-actif={!terminee && i === actif ? 'oui' : 'non'} data-ecrit={partie.trouves.includes(mot) ? 'oui' : 'non'}
            aria-label={`Dessin ${String(i + 1)}, ${String([...mot].length)} lettres, ${h ? 'à côté' : 'en bas'}`} style={{ gridArea: `${String(h ? l + 1 : l)} / ${String(h ? c : c + 1)}` }} onClick={() => { jouer({ type: 'mot', rang: i }); }}>{dessin(mot)}</Touche>))}
        {[...cases].map(([k, bonne]) => {
          const [l, c] = k.split(',').map(Number) as [number, number], rang = rangs.get(k), lue = sures.has(k) ? bonne : rang === undefined ? null : lettres[rang] ?? null;
          return <Touche key={k} touchable={!serree} className="grille-case" data-case={k} data-etat={sures.has(k) ? 'sure' : rang === undefined ? 'vide' : partie.refusees.includes(rang) ? 'refusee' : 'active'} data-ici={rang !== undefined && rang === ici ? 'oui' : 'non'}
            aria-label={lue === null ? 'Case vide' : `Case ${lue}`} style={{ gridArea: `${String(l + 1)} / ${String(c + 1)}` }} onClick={() => { jouer({ type: 'case', l, c }); }}>{lue}</Touche>;
        })}
      </div>
    </div>
  );
}

/** Un bouton, ou la même case en simple image. */
function Touche({ touchable, onClick, ...reste }: ComponentProps<'button'> & { readonly touchable: boolean }): ReactElement {
  return touchable ? <button type="button" onClick={onClick} {...reste} /> : <span role="img" {...(reste as ComponentProps<'span'>)} />;
}
