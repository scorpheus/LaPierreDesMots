// Les écrans de jeu synchronisent le magasin et l’historique du navigateur.
// Les pages complémentaires conservent leur URL ; les pages parent passent par la porte à code.
import { createElement, lazy, Suspense, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, ReactElement, ReactNode, SetStateAction } from 'react';
import {
  Outlet,
  RouterProvider,
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
  useNavigate,
  useRouterState
} from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CodeEcran, IdNoeud, Profil } from '@pierre/partage';
import type { CodeChemin } from '@pierre/partage/mathematiques';
import { LANCEMENT_PARENT } from '@pierre/partage/parent';
import type { EntreeGalerie, OptionsLancement, RapportReinitialisation } from '@pierre/partage/parent';
import { fermerZoneParent, jetonParentPose, lirePaquetNoeud, lireProfil, listerProfils, marquerOuvertureVue } from './api/client.js';
import {
  EcranCabane, EcranCampement, EcranCarte, EcranChevalet, EcranCodeParent, EcranCoffre, EcranCuisine, EcranDashboard, EcranGalerieParent, EcranJardin,
  EcranLivre, EcranMontgolfiere, EcranOuverture, EcranRecompense, EcranReglagesLecture, ParcoursChemins, prechargerEcrans, prechargerLieux, VisiteDesEcrans
} from './ecrans/ecrans-differes.js';
import { laisserVoirLaFin } from './etat/finale.js';
import { EcranNoeud, prechargerEcranNoeud } from './ecrans/EcranNoeudDiffere.js';
import { EcranProfils } from './ecrans/EcranProfils.js';
import { useEtatJeu, useMagasin } from './etat/services.js';
import { memoriserProfil } from './etat/profil-memorise.js';
import { suivreLesEclats } from './monde/carte/memoire-carte.js';

// Le banc parent local ne fait pas partie du premier chargement du jeu.
const EcranDebugRecompenses = lazy(async () => {
  const module = await import('./ecrans/EcranDebugRecompenses.js');
  return { default: module.EcranDebugRecompenses };
});

/** Les écrans pilotés par le magasin. `chargement` partage la racine avec les profils. */
const CHEMIN_PAR_ECRAN: Readonly<Record<CodeEcran, string>> = {
  chargement: '/',
  profils: '/',
  campement: '/campement',
  carte: '/carte',
  noeud: '/noeud',
  recompense: '/recompense',
  mathematiques: '/mathematiques'
};

/** Base publique du routeur : `/` en LAN, `/LaPierreDesMots/` sur GitHub Pages. */
const BASE_ROUTEUR = import.meta.env.BASE_URL.replace(/\/$/u, '');

function cheminPublic(cheminInterne: string): string {
  if (BASE_ROUTEUR === '') return cheminInterne;
  return cheminInterne === '/' ? `${BASE_ROUTEUR}/` : `${BASE_ROUTEUR}${cheminInterne}`;
}

function cheminInterne(cheminPublicActuel: string): string {
  if (BASE_ROUTEUR === '') return cheminPublicActuel;
  if (cheminPublicActuel === BASE_ROUTEUR || cheminPublicActuel === `${BASE_ROUTEUR}/`) return '/';
  return cheminPublicActuel.startsWith(`${BASE_ROUTEUR}/`)
    ? cheminPublicActuel.slice(BASE_ROUTEUR.length)
    : cheminPublicActuel;
}

function estRouteConnue(chemin: string): boolean {
  return (
    Object.values(CHEMIN_PAR_ECRAN).includes(chemin) ||
    Object.values(CHEMINS).includes(chemin as (typeof CHEMINS)[keyof typeof CHEMINS])
  );
}

function estHoteLocal(): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
}

/**
 * Les chemins que le magasin ne connaît pas. Déclarés ici, une seule fois, plutôt qu'écrits en
 * littéral dans chaque `navigate` : c'est la table des routes que le contrat demande.
 */
export const CHEMINS = {
  livre: '/livre',
  cabane: '/cabane-des-mots',
  montgolfiere: '/montgolfiere',
  debugRecompenses: '/debug/recompenses',
  debugExercice: '/debug/exercice',
  campement: '/campement',
  chevalet: '/chevalet',
  cuisine: '/cuisine',
  jardin: '/jardin',
  coffre: '/coffre',
  reglagesLecture: '/reglages-lecture',
  parent: '/parent',
  parentDashboard: '/parent/dashboard',
  parentGalerie: '/parent/galerie',
  parentVisite: '/parent/visite',
  parentVisiteApercuProfil: '/parent/visite/quel-joueur',
  ouverture: '/ouverture'
} as const;

/** Écran d'attente. L'enfant ne voit jamais une page vide. Le même dessin est déjà dans `index.html`, avant tout script. */
function EcranChargement(): ReactElement {
  return (
    <main data-ecran="chargement" className="depart">
      <h1 className="titre">La Pierre s’allume…</h1>
    </main>
  );
}

/**
 * Banc local du tableau des retours (`Docs/tableau-retours.md`) : `/debug/exercice?noeud=<id>`
 * ouvre l'exercice d'un clic, sans code parent ni choix du joueur, pour le profil retenu (sinon le
 * premier). Seulement sur la machine elle-même : la tablette passe par l'adresse du réseau local
 * et retombe sur le choix des profils. Toujours hors journal (`LANCEMENT_PARENT`).
 */
function HoteBancExercice(): ReactElement {
  const magasin = useMagasin();
  const profils = useQuery({ queryKey: ['profils'], queryFn: listerProfils, staleTime: 0 });
  const lance = useRef(false);
  const parametres = new URLSearchParams(window.location.search);
  const noeud = parametres.get('noeud');
  // `&profil=<id>` : le banc de revue (`revue.bat`) ouvre l'exercice au stade de progression voulu,
  // sans dépendre du joueur retenu, que tous ses cadres partagent.
  const profilVoulu = parametres.get('profil');
  useEffect(() => {
    if (lance.current || noeud === null) return;
    if (profilVoulu !== null && profils.data === undefined) return;
    const nomme = profilVoulu === null ? undefined : profils.data?.find((p) => String(p.id) === profilVoulu);
    const profil = nomme ?? magasin.getState().profil ?? profils.data?.[0] ?? null;
    if (profil === null) return;
    lance.current = true;
    void lirePaquetNoeud(noeud as IdNoeud).then((paquet) => {
      if (magasin.getState().profil?.id !== profil.id) magasin.getState().choisirProfil(profil);
      magasin.getState().demarrerNoeud(paquet, LANCEMENT_PARENT);
    });
  }, [magasin, noeud, profilVoulu, profils.data]);
  if (noeud === null || profils.data?.length === 0) {
    return (
      <main data-banc="exercice" style={{ padding: '2rem' }}>
        {noeud === null ? 'Indiquer ?noeud=<id> dans l’adresse.' : 'Créer d’abord un profil.'}
      </main>
    );
  }
  return <EcranChargement />;
}

/** Racine : le choix de profil, précédé de l'attente tant que rien n'est chargé. */
function RacineOuProfils(): ReactElement {
  const ecran = useEtatJeu((etat) => etat.ecran);
  const naviguer = useNavigate();
  if (ecran === 'chargement') return <EcranChargement />;
  return (
    <EcranProfils
      // La porte de la zone parent. L'écran ne connaît aucun chemin ; il reçoit un rappel,
      // exactement comme les cinq autres hôtes de ce fichier.
      surAccesParent={() => {
        void naviguer({ to: CHEMINS.parent });
      }}
      surNouveauJoueur={() => {
        void naviguer({ to: CHEMINS.ouverture });
      }}
    />
  );
}

// ─────────────────────────────────────────────── les hôtes qui câblent la navigation
//
// Les écrans ne connaissent AUCUN chemin : ils reçoivent des rappels. C'est ce qui les garde
// montables isolément dans `tests/composants/`, sans routeur au-dessus.

/**
 * Le routeur attend l'écran avant de poser la route, comme pour l'exercice. Sans cela, un rechargement en pleine
 * récompense laissait la page vide le temps de recevoir le morceau.
 */
function avecSonEcran(hote: () => ReactElement, ecran: { readonly preload: () => Promise<void> | undefined }): () => ReactElement {
  const attendu = (): ReactElement => createElement(hote);
  return Object.assign(attendu, { preload: ecran.preload });
}

function HoteCarte(): ReactElement {
  const naviguer = useNavigate();
  const magasin = useMagasin();
  return (
    <EcranCarte
      surAllerMaths={() => { magasin.getState().naviguer('mathematiques'); }}
      surAllerCampement={() => {
        void naviguer({ to: CHEMINS.campement });
      }}
      surVoirOuverture={() => {
        void naviguer({ to: CHEMINS.ouverture });
      }}
      surOuvrirLivre={() => { void naviguer({ to: CHEMINS.livre }); }}
      surAllerCabane={() => { void naviguer({ to: CHEMINS.cabane }); }}
      surAllerMontgolfiere={() => { void naviguer({ to: CHEMINS.montgolfiere }); }}
    />
  );
}

/** Le récit est optionnel, mémorise sa lecture et finit sur la carte, devant la Clairière (T70). */
function HoteOuverture(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);

  return (
    <EcranOuverture
      surFin={(passee) => {
        if (profil !== null) {
          void marquerOuvertureVue(String(profil.id), passee);
        }
        void naviguer({ to: CHEMIN_PAR_ECRAN.carte });
      }}
    />
  );
}

/** Le campement câble ses destinations réelles. */
function HoteCampement(): ReactElement {
  const naviguer = useNavigate();
  const magasin = useMagasin();
  const reprise = useEtatJeu((etat) => etat.paquet !== null && etat.suspenduLeMs !== null);
  return (
    <EcranCampement
      surAllerMaths={() => { magasin.getState().naviguer('mathematiques'); }}
      surReprendreLecture={reprise ? () => magasin.getState().reprendreLecture() : undefined}
      surAllerCarte={() => {
        void naviguer({ to: CHEMIN_PAR_ECRAN.carte });
      }}
      surAllerCoffre={() => {
        void naviguer({ to: CHEMINS.coffre });
      }}
      surOuvrirChevalet={() => {
        // Le chevalet est une activité libre du campement. Il ne passe pas par `demarrerNoeud`.
        void naviguer({ to: CHEMINS.chevalet });
      }}
      surOuvrirCuisine={() => {
        void naviguer({ to: CHEMINS.cuisine });
      }}
      surOuvrirJardin={() => {
        void naviguer({ to: CHEMINS.jardin });
      }}
    />
  );
}

/** Aucun hôte ne lit un profil partiel pendant la restauration de la session. */
function RacineRouteur(): ReactElement {
  const chemin = useRouterState({ select: (etat) => cheminInterne(etat.location.pathname) });
  const file = useQueryClient();
  const magasin = useMagasin();
  // Les Éclats déjà là au premier monde lu ne se fêteront pas : ils sont acquis, pas gagnés à l'instant.
  useEffect(() => suivreLesEclats(file, magasin), [file, magasin]);
  // Préchargement des morceaux différés, une fois les joueurs lus : avant, il disputait le réseau à la base. Un échec
  // (hors ligne sans cache) n'empêche rien : le module sera redemandé à l'entrée du nœud.
  // `enabled: false` : on regarde la lecture de l'écran des joueurs, on n'en lance pas une seconde.
  const joueurs = useQuery({ queryKey: ['profils'], queryFn: listerProfils, enabled: false });
  const departFini = chemin !== CHEMIN_PAR_ECRAN.profils || joueurs.data !== undefined || joueurs.isError;
  useEffect(() => {
    if (!departFini) return;
    void prechargerEcrans().then(prechargerEcranNoeud).then(prechargerLieux).catch(() => undefined);
  }, [departFini]);
  const bancLocal = estHoteLocal() && chemin === CHEMINS.debugRecompenses;
  const indisponible = useEtatJeu((etat) => (!bancLocal && etat.ecran === 'chargement')
    || (chemin === '/noeud' && (etat.profil === null || etat.paquet === null || etat.moteur === null))
    || (chemin === '/recompense' && (etat.profil === null || etat.paquet === null || etat.resume === null)));
  if (indisponible) return <EcranChargement />;
  return <><BandeauRetourVisite /><Suspense fallback={<EcranChargement />}><Outlet /></Suspense></>;
}

/** Un lien profond conserve sa destination, mais ne constitue jamais une ouverture parent. */
function RouteParent({ children }: { readonly children: ReactNode }): ReactElement {
  const [autorisee, fixerAutorisee] = useState(jetonParentPose);
  const naviguer = useNavigate();
  if (!autorisee || !jetonParentPose()) {
    return <EcranCodeParent
      surOuverture={() => { fixerAutorisee(jetonParentPose()); }}
      surAbandon={() => { void naviguer({ to: CHEMIN_PAR_ECRAN.profils }); }}
    />;
  }
  // Frontière propre à la route : celle de `RacineRouteur`, déjà affichée, garde l'ancien écran
  // pendant le chargement du module, et le tap paraît alors sans effet.
  return <Suspense fallback={<EcranChargement />}>{children}</Suspense>;
}

function HoteChevalet(): ReactElement {
  const naviguer = useNavigate();
  // Même frontière que `RouteParent` : sans elle, la page est vide pendant le chargement.
  return <Suspense fallback={<EcranChargement />}>
    <EcranChevalet surRetour={() => { void naviguer({ to: CHEMINS.campement }); }} />
  </Suspense>;
}

/** La cuisine prend ce que le jardin a donné, pour le joueur de la session. */
function HoteCuisine(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}>
    <EcranCuisine key={String(profil.id)} profil={profil}
      surRetour={() => { void naviguer({ to: CHEMINS.campement }); }}
      surJardin={() => { void naviguer({ to: CHEMINS.jardin }); }} />
  </Suspense>;
}

/** Le livre des histoires s'ouvre depuis la carte, à côté de la Pierre. */
function HoteLivre(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}>
    <EcranLivre key={String(profil.id)} profil={profil} surRetour={() => { void naviguer({ to: CHEMIN_PAR_ECRAN.carte }); }} />
  </Suspense>;
}

/** Les mots croisés et l'anglais s'ouvrent depuis la carte, et y ramènent. */
function HoteCabane(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}>
    <EcranCabane key={String(profil.id)} profil={profil} surRetour={() => { void naviguer({ to: CHEMIN_PAR_ECRAN.carte }); }} />
  </Suspense>;
}
function HoteMontgolfiere(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}>
    <EcranMontgolfiere key={String(profil.id)} profil={profil} surRetour={() => { void naviguer({ to: CHEMIN_PAR_ECRAN.carte }); }} />
  </Suspense>;
}

/** Le jardin garde le joueur de la session ; les graines se gagnent sur la carte. */
function HoteJardin(): ReactElement {
  const naviguer = useNavigate();
  const profil = useEtatJeu((etat) => etat.profil);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}>
    <EcranJardin key={String(profil.id)} profil={profil}
      surRetour={() => { void naviguer({ to: CHEMINS.campement }); }}
      surJouer={() => { void naviguer({ to: CHEMIN_PAR_ECRAN.carte }); }}
      surCuisiner={() => { void naviguer({ to: CHEMINS.cuisine }); }} />
  </Suspense>;
}

function HoteRecompense(): ReactElement {
  const naviguer = useNavigate();
  return (
    <EcranRecompense
      surFinSortie={() => {
        void naviguer({ to: CHEMINS.campement });
      }}
    />
  );
}

function HoteCoffre(): ReactElement {
  const naviguer = useNavigate();
  return (
    <EcranCoffre
      surRetour={() => {
        void naviguer({ to: CHEMINS.campement });
      }}
    />
  );
}

function HoteReglagesLecture(): ReactElement {
  const naviguer = useNavigate();
  return (
    <EcranReglagesLecture
      surFermeture={() => {
        void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
      }}
    />
  );
}

function HoteCodeParent(): ReactElement {
  const naviguer = useNavigate();
  return (
    <EcranCodeParent
      surOuverture={() => {
        void naviguer({ to: CHEMINS.parentDashboard });
      }}
      surAbandon={() => {
        void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
      }}
    />
  );
}

/** Le parent choisit un profil local à sa zone, sans démarrer une partie enfant. */
function ChoixProfilParent({
  surChoix,
  surRetour,
  retour = 'Retour au jeu'
}: {
  readonly surChoix: (profil: Profil) => void;
  readonly surRetour: () => void;
  readonly retour?: string;
}): ReactElement {
  const profils = useQuery({ queryKey: ['profils'], queryFn: listerProfils, staleTime: 0 });
  const liste = profils.data ?? [];

  return (
    <main
      data-ecran="choix-profil-parent"
      data-parent="choix-profil"
      style={{
        padding: '2rem',
        display: 'grid',
        gap: '1.5rem',
        justifyItems: 'center',
        maxInlineSize: '40rem',
        marginInline: 'auto'
      }}
    >
      <h1 className="titre" style={{ fontSize: '2rem', margin: 0 }}>
        Quel joueur veux-tu suivre&nbsp;?
      </h1>

      {profils.isPending ? <p style={{ margin: 0 }}>On cherche les joueurs…</p> : null}
      {profils.isError ? (
        <p style={{ margin: 0, textAlign: 'center' }}>
          Les joueurs n’arrivent pas. Vérifie que la Pierre tourne, puis réessaie.
        </p>
      ) : null}
      {!profils.isPending && !profils.isError && liste.length === 0 ? (
        <p style={{ margin: 0, textAlign: 'center' }}>
          Aucun joueur n’existe encore. Crée-en un depuis l’écran d’accueil.
        </p>
      ) : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
        {liste.map((profil) => (
          <button
            key={String(profil.id)}
            type="button"
            className="cible"
            data-suivre-profil={String(profil.id)}
            onClick={() => surChoix(profil)}
            style={{ fontSize: '1.25rem', paddingInline: '1.5rem' }}
          >
            Voir le suivi de {String(profil.prenom)}
          </button>
        ))}
      </div>

      {/* La sortie existe TOUJOURS — chargement, erreur, liste vide comprises : c'est la
          seule façon qu'aucune de ces trois branches ne devienne une impasse à son tour. */}
      <button type="button" className="cible cible-secondaire" onClick={surRetour}>
        {retour}
      </button>
    </main>
  );
}

/** Le contexte partage profil et visite entre les hôtes, puis se réinitialise au remontage. */
interface ContexteZoneParent {
  readonly profilSuivi: Profil | null;
  readonly fixerProfilSuivi: Dispatch<SetStateAction<Profil | null>>;
  readonly visiteEnCours: boolean;
  readonly demarrerVisite: () => void;
  readonly terminerVisite: () => void;
  /** Le chemin de maths demandé par le parent, ouvert une fois. */
  readonly cheminDemande: CodeChemin | null;
  readonly demanderChemin: (chemin: CodeChemin | null) => void;
}

const ContexteZoneParentReact = createContext<ContexteZoneParent | null>(null);

function useZoneParent(): ContexteZoneParent {
  const contexte = useContext(ContexteZoneParentReact);
  if (contexte === null) {
    throw new Error('`FournisseurZoneParent` manquant au-dessus de ce composant.');
  }
  return contexte;
}

function FournisseurZoneParent({ children }: { readonly children: ReactNode }): ReactElement {
  const [profilSuivi, fixerProfilSuivi] = useState<Profil | null>(null);
  const [visiteEnCours, fixerVisiteEnCours] = useState(false);
  const [cheminDemande, demanderChemin] = useState<CodeChemin | null>(null);

  const valeur = useMemo<ContexteZoneParent>(
    () => ({
      profilSuivi,
      fixerProfilSuivi,
      visiteEnCours,
      demarrerVisite: () => {
        fixerVisiteEnCours(true);
      },
      terminerVisite: () => {
        fixerVisiteEnCours(false);
      },
      cheminDemande,
      demanderChemin
    }),
    [profilSuivi, visiteEnCours, cheminDemande]
  );

  return (
    <ContexteZoneParentReact.Provider value={valeur}>{children}</ContexteZoneParentReact.Provider>
  );
}

function HoteDashboard(): ReactElement {
  const naviguer = useNavigate();
  const magasin = useMagasin();
  const profilDeSession = useEtatJeu((etat) => etat.profil);
  // Le profil suivi par le PARENT. Distinct de celui du jeu, et volontairement : la zone
  // parent « n'emprunte ni le magasin de session, ni les écrans de jeu » (`EcranDashboard`).
  // PARTAGÉ entre les hôtes via `FournisseurZoneParent` — voir l'en-tête ci-dessus.
  const { profilSuivi, fixerProfilSuivi, demanderChemin } = useZoneParent();
  const profil = profilDeSession ?? profilSuivi;
  const [changement, fixerChangement] = useState(false);
  const [relecture, fixerRelecture] = useState<{
    id: Profil['id']; session: boolean; portee: RapportReinitialisation['portee'];
    generationLectureAvant: number; generationMathsAvant: number; erreur: string | null;
  } | null>(null);
  const monte = useRef(true);
  useEffect(() => { monte.current = true; return () => { monte.current = false; }; }, []);

  const relireApresEffacement = async (contexte: NonNullable<typeof relecture>): Promise<void> => {
    const { id, session, portee, generationLectureAvant, generationMathsAvant } = contexte;
    fixerRelecture({ ...contexte, erreur: null });
    try {
      const frais = await lireProfil(id);
      if (frais.id !== id ||
          (portee !== 'maths' && (!Number.isSafeInteger(frais.generationProgression) ||
            (frais.generationProgression ?? -1) <= generationLectureAvant)) ||
          (portee !== 'lecture' && (!Number.isSafeInteger(frais.generationMaths) ||
            (frais.generationMaths ?? -1) <= generationMathsAvant))) {
        throw new Error('Le profil rechargé ne confirme pas les nouvelles générations.');
      }
      if (!monte.current) return;
      fixerProfilSuivi((suivi) => suivi === null || suivi.id === id ? frais : suivi);
      if (session && (magasin.getState().profil === null || magasin.getState().profil?.id === id)) {
        magasin.setState({ profil: frais,
          ...(portee === 'maths' ? {} : { hydratationRepriseLecture: 'terminee' }) });
      }
      fixerRelecture(null);
    } catch {
      if (monte.current) fixerRelecture({ ...contexte,
        erreur: 'La remise à zéro est faite. Le profil doit être rechargé avant de rejouer.' });
    }
  };

  const apresReinitialisation = (rapport: RapportReinitialisation): Promise<void> => {
    const id = rapport.profil as Profil['id'];
    const session = magasin.getState().profil?.id === id;
    const avant = session ? magasin.getState().profil : profilSuivi;
    const contexte = { id, session, portee: rapport.portee,
      generationLectureAvant: avant?.generationProgression ?? 0,
      generationMathsAvant: avant?.generationMaths ?? 0, erreur: null };
    fixerProfilSuivi((suivi) => suivi?.id === id ? null : suivi);
    if (session && rapport.portee !== 'maths') {
      // Le résumé reste celui de l'ancienne partie : on l'abandonne, on ne le régénère pas.
      // On conserve l'écran parent ; aucun changement d'URL intermédiaire vers les profils.
      magasin.setState({ profil: null, sortie: null, paquet: null, moteur: null, codeMoteur: null,
        etatMoteur: null, progression: null, aide: null, resume: null, etoiles: null,
        demarreLe: null, termineLe: null, tentativeEnvoyee: false, erreurConservation: null,
        erreurRepriseLecture: null, suspenduLeMs: null, reprisePersistable: true,
        hydratationRepriseLecture: 'en-attente', journalise: true,
        cascade: magasin.getInitialState().cascade, dernierGain: null, serie: 0 });
    }
    return relireApresEffacement(contexte);
  };

  const rendreLaMainAuJeu = (): void => {
    void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
  };

  /** L'enfant va jouer pour de vrai : sa partie s'ouvre, et la page des parents se referme derrière elle. */
  const ouvrirLaPartie = async (depart: () => void): Promise<void> => {
    if (profil === null) return;
    if (magasin.getState().profil?.id !== profil.id) await magasin.getState().chargerProfilEtReprise(profil);
    if (!monte.current) return;
    depart();
    fermerZoneParent();
  };
  const jouer = async (noeud: IdNoeud): Promise<void> => {
    const paquet = await lirePaquetNoeud(noeud);
    await ouvrirLaPartie(() => { magasin.getState().demarrerNoeud(paquet); });
  };
  const jouerMaths = (chemin: CodeChemin): Promise<void> =>
    ouvrirLaPartie(() => { demanderChemin(chemin); magasin.getState().naviguer('mathematiques'); });

  const changerPour = (choisi: Profil): void => {
    fixerChangement(false);
    fixerProfilSuivi(choisi);
    if (profilDeSession === null || profilDeSession.id === choisi.id) return;
    // La partie ouverte se range d'abord, puis on revient à la page des parents.
    magasin.getState().quitterProfil();
    void naviguer({ to: CHEMINS.parentDashboard });
  };

  if (relecture !== null) {
    return <main className="dashboard-parent" data-ecran="dashboard">
      <p role="status">{relecture.erreur ?? 'La remise à zéro est faite. On recharge le profil…'}</p>
      {relecture.erreur === null ? null : <button type="button" className="cible"
        onClick={() => { void relireApresEffacement(relecture); }}>
        Recharger le profil
      </button>}
      <button type="button" className="cible cible-secondaire" onClick={rendreLaMainAuJeu}>
        Retour au choix du joueur
      </button>
    </main>;
  }

  if (profil === null) {
    return <ChoixProfilParent surChoix={fixerProfilSuivi} surRetour={rendreLaMainAuJeu} />;
  }
  if (changement) {
    return <ChoixProfilParent surChoix={changerPour} surRetour={() => { fixerChangement(false); }} retour="Retour" />;
  }

  return (
    <>
    <EcranDashboard
      profil={profil.id}
      prenom={profil.prenom}
      joueur={profil}
      surSortie={rendreLaMainAuJeu}
      surChangerEnfant={() => { fixerChangement(true); }}
      surJouer={jouer}
      surJouerMaths={jouerMaths}
      surGaleriePleinEcran={() => {
        void naviguer({ to: CHEMINS.parentGalerie });
      }}
      surAllerVisite={() => {
        void naviguer({ to: CHEMINS.parentVisite });
      }}
      surProfilReinitialise={apresReinitialisation}
      surProfilSupprime={() => {
        fixerProfilSuivi(null);
        if (profilDeSession !== null) {
          magasin.getState().quitterProfil();
        }
        void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
      }}
    />
    {estHoteLocal() && <p style={{ padding: '1rem', textAlign: 'center' }}>
      <button type="button" className="cible" onClick={() => {
        void naviguer({ to: CHEMINS.debugRecompenses });
      }}>Tester les récompenses sans enregistrer</button>
    </p>}
    </>
  );
}

/**
 * La galerie parent en plein écran — D34, route du contrat de finition v3 § 6.2.
 *
 * Le dashboard porte déjà la galerie en ONGLET (choix de N5, pour qu'elle soit atteignable
 * sans dépendre d'une route). Les deux coexistent et servent deux usages distincts : l'onglet
 * pour jeter un œil sans quitter le suivi, le plein écran pour parcourir un catalogue qui
 * grandit. Ils rendent le MÊME `GalerieExercices` avec le MÊME catalogue — il n'y a pas deux
 * chemins de données, il y a deux portes sur le même, et `EcranGalerieParent` le dit dans son
 * propre en-tête.
 *
 * Le profil suivi est celui de la session. Sans profil, on ne bloque pas : on rend la main au
 * choix du joueur, qui est un écran avec sortie — jamais un écran vide.
 */
function HoteGalerieParent(): ReactElement {
  const naviguer = useNavigate();
  const magasin = useMagasin();
  const profilDeSession = useEtatJeu((etat) => etat.profil);
  // PARTAGÉ avec `HoteDashboard` et `HoteVisiteDesEcrans` — voir `FournisseurZoneParent`.
  const { profilSuivi, fixerProfilSuivi } = useZoneParent();
  const profil = profilDeSession ?? profilSuivi;

  const retourAuSuivi = (): void => {
    void naviguer({ to: CHEMINS.parentDashboard });
  };

  if (profil === null) {
    return (
      <ChoixProfilParent
        surChoix={fixerProfilSuivi}
        surRetour={() => {
          void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
        }}
      />
    );
  }

  /** Un essai du parent : les options reçues empêchent toute écriture dans le journal. */
  const lancer = (entree: EntreeGalerie, options: OptionsLancement): void => {
    if (entree.noeud == null) return;
    if (profilDeSession === null) magasin.getState().choisirProfil(profil);
    void lirePaquetNoeud(entree.noeud).then((paquet) => {
      if (magasin.getState().profil?.id === profil.id) magasin.getState().demarrerNoeud(paquet, options);
    });
  };

  return <EcranGalerieParent profil={profil.id} surRetour={retourAuSuivi} surLancer={lancer} />;
}

/** La visite garde son profil local et délègue les chemins à cet hôte. */
function HoteVisiteDesEcrans(): ReactElement {
  const naviguer = useNavigate();
  const magasin = useMagasin();
  const profilDeSession = useEtatJeu((etat) => etat.profil);
  // PARTAGÉ avec `HoteDashboard` et `HoteGalerieParent` — voir `FournisseurZoneParent`.
  const { profilSuivi, fixerProfilSuivi, demarrerVisite, terminerVisite } = useZoneParent();
  const profil = profilDeSession ?? profilSuivi;

  // Le bandeau reste actif tant que cette visite garde la main.
  useEffect(() => {
    if (profil !== null) {
      demarrerVisite();
    }
  }, [profil, demarrerVisite]);

  if (profil === null) {
    return (
      <ChoixProfilParent
        surChoix={fixerProfilSuivi}
        surRetour={() => {
          void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
        }}
      />
    );
  }

  return (
    <VisiteDesEcrans
      profil={profil}
      // La visite ne doit pas effacer le profil de session ni celui mémorisé.
      surAllerProfils={() => {
        void naviguer({ to: CHEMIN_PAR_ECRAN.profils });
      }}
      // Poser le profil puis naviguer une seule fois : choisirProfil ouvre le campement.
      surAllerCarte={() => {
        magasin.setState({ profil });
        memoriserProfil(String(profil.id));
        void naviguer({ to: CHEMIN_PAR_ECRAN.carte });
      }}
      surAllerOuverture={() => {
        magasin.setState({ profil });
        void naviguer({ to: CHEMINS.ouverture });
      }}
      surAllerCampement={() => {
        magasin.setState({ profil });
        void naviguer({ to: CHEMINS.campement });
      }}
      surAllerCoffre={() => {
        magasin.setState({ profil });
        void naviguer({ to: CHEMINS.coffre });
      }}
      // Les réglages lisent le profil de session.
      surAllerReglagesLecture={() => {
        magasin.setState({ profil });
        void naviguer({ to: CHEMINS.reglagesLecture });
      }}
      surAllerCodeParent={() => {
        void naviguer({ to: CHEMINS.parent });
      }}
      surAllerChoixProfilParent={() => {
        void naviguer({ to: CHEMINS.parentVisiteApercuProfil });
      }}
      surAllerDashboard={() => {
        void naviguer({ to: CHEMINS.parentDashboard });
      }}
      surAllerGalerieParent={() => {
        void naviguer({ to: CHEMINS.parentGalerie });
      }}
      // Les options de la visite empêchent toute écriture dans le journal enfant.
      surLancerExercice={(entree, options) => {
        if (entree.noeud == null) {
          return;
        }
        if (profilDeSession === null) {
          magasin.getState().choisirProfil(profil);
        }
        void lirePaquetNoeud(entree.noeud).then((paquet) => {
          magasin.getState().demarrerNoeud(paquet, options);
        });
      }}
      surFermerLaVisite={() => {
        terminerVisite();
        void naviguer({ to: CHEMINS.parentDashboard });
      }}
    />
  );
}

/**
 * La prévisualisation de « choix du joueur à suivre » depuis la visite — sa route dédiée. Voir
 * l'en-tête de `CHEMINS.parentVisiteApercuProfil` pour le pourquoi de cette forme.
 *
 * Les deux sorties ramènent au MÊME endroit, la visite elle-même — `surChoix` comme `surRetour`,
 * volontairement : choisir un joueur ici ne fait qu'informer `profilSuivi` (partagé), il n'y a
 * rien de plus à faire que revenir. `ChoixProfilParent` ne connaît toujours aucun chemin ; c'est
 * cet hôte, comme tous les autres de ce fichier, qui les lui fournit.
 */
function HoteApercuChoixProfilVisite(): ReactElement {
  const naviguer = useNavigate();
  const { fixerProfilSuivi } = useZoneParent();
  const retour = (): void => {
    void naviguer({ to: CHEMINS.parentVisite });
  };
  return (
    <ChoixProfilParent
      surChoix={(profil) => {
        fixerProfilSuivi(profil);
        retour();
      }}
      surRetour={retour}
    />
  );
}

/** Le bandeau de visite disparaît dès qu’une partie enfant journalisée commence. */
function BandeauRetourVisite(): ReactElement | null {
  const { visiteEnCours, terminerVisite } = useZoneParent();
  const chemin = useRouterState({ select: (etat) => cheminInterne(etat.location.pathname) });
  const journalise = useEtatJeu((etat) => etat.journalise);
  const ecran = useEtatJeu((etat) => etat.ecran);
  const naviguer = useNavigate();

  useEffect(() => {
    if (visiteEnCours && ecran === 'noeud' && journalise) {
      terminerVisite();
    }
  }, [visiteEnCours, ecran, journalise, terminerVisite]);

  if (!visiteEnCours || chemin === CHEMINS.parentVisite) {
    return null;
  }

  return (
    <div
      data-bandeau-visite="oui"
      style={{
        position: 'fixed',
        insetBlockEnd: '1rem',
        insetInlineStart: '1rem',
        zIndex: 9999
      }}
    >
      <button
        type="button"
        className="cible cible-appel"
        data-retour-visite
        onClick={() => {
          void naviguer({ to: CHEMINS.parentVisite });
        }}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.35)' }}
      >
        ← Retour à la visite
      </button>
    </div>
  );
}

// Type de retour volontairement inféré : `createRouter` est générique sur l'arbre de routes,
// et l'écrire à la main reviendrait à recopier cet arbre.
function HoteMathematiques(): ReactElement {
  const magasin = useMagasin();
  const profil = useEtatJeu((etat) => etat.profil);
  const { cheminDemande, demanderChemin } = useZoneParent();
  const [depart] = useState(cheminDemande);
  useEffect(() => { demanderChemin(null); }, [demanderChemin]);
  if (profil === null) return <RacineOuProfils />;
  return <Suspense fallback={<EcranChargement />}><ParcoursChemins key={String(profil.id)} profil={profil} depart={depart}
    surRetour={() => { magasin.getState().naviguer('carte'); }} /></Suspense>;
}

function construireRouteur() {
  // Le bandeau de visite entoure toutes les routes.
  const routeRacine = createRootRoute({ component: RacineRouteur });

  const arbre = routeRacine.addChildren([
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.debugRecompenses,
      component: () => estHoteLocal()
        ? <Suspense fallback={<EcranChargement />}><EcranDebugRecompenses exercicesInitiaux={Number(new URLSearchParams(window.location.search).get('exercices') ?? '23')} /></Suspense>
        : <RacineOuProfils />
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.debugExercice,
      component: () => estHoteLocal() ? <HoteBancExercice /> : <RacineOuProfils />
    }),
    createRoute({ getParentRoute: () => routeRacine, path: '/', component: RacineOuProfils }),
    createRoute({ getParentRoute: () => routeRacine, path: '/carte', component: avecSonEcran(HoteCarte, EcranCarte) }),
    createRoute({ getParentRoute: () => routeRacine, path: '/mathematiques', component: avecSonEcran(HoteMathematiques, ParcoursChemins) }),
    createRoute({ getParentRoute: () => routeRacine, path: '/noeud', component: EcranNoeud }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: '/recompense',
      component: avecSonEcran(HoteRecompense, EcranRecompense)
    }),
    // ── les cinq routes de la campagne v2 ───────────────────────────────────────────────
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.campement,
      component: avecSonEcran(HoteCampement, EcranCampement)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.chevalet,
      component: avecSonEcran(HoteChevalet, EcranChevalet)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.cuisine,
      component: avecSonEcran(HoteCuisine, EcranCuisine)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.livre,
      component: avecSonEcran(HoteLivre, EcranLivre)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.cabane,
      component: avecSonEcran(HoteCabane, EcranCabane)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.montgolfiere,
      component: avecSonEcran(HoteMontgolfiere, EcranMontgolfiere)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.jardin,
      component: avecSonEcran(HoteJardin, EcranJardin)
    }),
    // ── la route de la campagne de finition v3 ─────────────────────────────────────────
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.ouverture,
      component: avecSonEcran(HoteOuverture, EcranOuverture)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.coffre,
      component: avecSonEcran(HoteCoffre, EcranCoffre)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.reglagesLecture,
      component: avecSonEcran(HoteReglagesLecture, EcranReglagesLecture)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.parent,
      component: avecSonEcran(HoteCodeParent, EcranCodeParent)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.parentDashboard,
      component: avecSonEcran(() => <RouteParent><HoteDashboard /></RouteParent>, EcranDashboard)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.parentGalerie,
      component: avecSonEcran(() => <RouteParent><HoteGalerieParent /></RouteParent>, EcranGalerieParent)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.parentVisite,
      component: avecSonEcran(() => <RouteParent><HoteVisiteDesEcrans /></RouteParent>, VisiteDesEcrans)
    }),
    createRoute({
      getParentRoute: () => routeRacine,
      path: CHEMINS.parentVisiteApercuProfil,
      component: () => <RouteParent><HoteApercuChoixProfilVisite /></RouteParent>
    })
  ]);

  return createRouter({
    routeTree: arbre,
    // TanStack retire cette base a l'entree et la remet a chaque navigation. Les routes du jeu
    // restent donc `/carte`, `/parent/dashboard`, etc. dans tout le code applicatif.
    basepath: import.meta.env.BASE_URL,
    // Le bouton retour et les URL profondes utilisent le même historique.
    history: createBrowserHistory(),
    defaultPreload: false,
    // Un écran encore en route laisse voir « La Pierre s'allume… », jamais une page vide.
    defaultPendingComponent: EcranChargement
  });
}

export function Routeur(): ReactElement {
  const magasin = useMagasin();
  const [routeur] = useState(construireRouteur);

  useEffect(() => {
    // Une navigation d'URL met à jour le magasin sans provoquer une seconde navigation.
    let synchronisation = false;
    const cheminsDuMagasin = new Map<string, CodeEcran>(
      (Object.entries(CHEMIN_PAR_ECRAN) as readonly (readonly [CodeEcran, string])[]).map(
        ([ecran, chemin]) => [chemin, ecran]
      )
    );
    const cheminActuel = (): string => cheminInterne(routeur.history.location.pathname);
    const estBancLocal = (): boolean => estHoteLocal() && cheminActuel() === CHEMINS.debugRecompenses;
    const fixerEcran = (ecran: CodeEcran): void => {
      if (magasin.getState().ecran === ecran) return;
      synchronisation = true;
      try { magasin.getState().naviguer(ecran); }
      finally { synchronisation = false; }
    };
    const aller = (ecran: CodeEcran, remplacer = false): void => {
      if (estBancLocal()) return;
      const cible = cheminPublic(CHEMIN_PAR_ECRAN[ecran]);
      if (routeur.history.location.pathname !== cible) {
        if (remplacer) routeur.history.replace(cible);
        else routeur.history.push(cible);
      }
    };
    const lireHistorique = (restauration = false): void => {
      const etat = magasin.getState();
      if (etat.ecran === 'chargement' || etat.hydratationRepriseLecture === 'en-cours' || estBancLocal()) return;
      const chemin = cheminActuel();
      const parent = chemin === CHEMINS.parent || chemin.startsWith(`${CHEMINS.parent}/`);
      const bancExercice = chemin === CHEMINS.debugExercice;
      const connue = estRouteConnue(chemin) && chemin !== CHEMINS.debugRecompenses
        && (!bancExercice || estHoteLocal());
      const manqueExercice = (chemin === '/noeud' && (etat.paquet === null || etat.moteur === null))
        || (chemin === '/recompense' && (etat.paquet === null || etat.resume === null));
      if (!connue || manqueExercice || (etat.profil === null && !parent && !bancExercice && chemin !== '/')) {
        const repli = etat.profil === null ? 'profils' : 'campement';
        fixerEcran(repli);
        aller(repli, true);
        return;
      }
      // Une URL profonde est un choix explicite : elle rouvre l'instantané suspendu.
      // La racine et le choix du profil laissent cet instantané visible au campement.
      if ((chemin === '/noeud' || chemin === '/recompense') && etat.suspenduLeMs !== null) {
        magasin.getState().reprendreLecture();
        return;
      }
      // À la racine, restaurer le joueur ouvre son campement. Les URL stables restent exactes,
      // y compris recherche et fragment. Les pages parent gardent leur porte à code.
      if (restauration && chemin === '/' && etat.profil !== null) {
        aller(etat.ecran, true);
        return;
      }
      const ecran = cheminsDuMagasin.get(chemin);
      if (ecran !== undefined) fixerEcran(ecran);
    };

    let annulerFinale = (): void => undefined;
    const arreterMagasin = magasin.subscribe((etat, precedent) => {
      if (etat.hydratationRepriseLecture === 'en-cours') return;
      if (etat.hydratationRepriseLecture === 'terminee' && precedent.hydratationRepriseLecture === 'en-cours') {
        lireHistorique(true);
        return;
      }
      if (synchronisation || etat.ecran === precedent.ecran) return;
      annulerFinale();
      annulerFinale = (): void => undefined;
      // T88 : la fin du jeu se regarde avant la récompense. Le résultat, lui, est déjà écrit.
      if (precedent.ecran === 'noeud' && etat.ecran === 'recompense' && !etat.animationsDesactivees
        && cheminActuel() === CHEMIN_PAR_ECRAN.noeud) {
        annulerFinale = laisserVoirLaFin(() => { if (magasin.getState().ecran === 'recompense') aller('recompense'); });
        return;
      }
      if (precedent.ecran === 'chargement') lireHistorique(true);
      else aller(etat.ecran);
    });
    const arreterHistorique = routeur.history.subscribe(() => { lireHistorique(); });
    // L'hydratation peut avoir fini avant cet effet ; la même réconciliation traite les deux ordres.
    lireHistorique(true);
    return () => {
      annulerFinale();
      arreterMagasin();
      arreterHistorique();
    };
  }, [magasin, routeur]);

  // `FournisseurZoneParent` ENVELOPPE le routeur, pas l'inverse : `profilSuivi` et
  // `visiteEnCours` doivent survivre à CHAQUE navigation entre les routes de la zone parent,
  // et une instance neuve à chaque montage de `Routeur` — donc de `<Application>` — est
  // exactement la portée voulue. Voir l'en-tête de `FournisseurZoneParent`.
  return (
    <FournisseurZoneParent>
      <RouterProvider router={routeur} />
    </FournisseurZoneParent>
  );
}
