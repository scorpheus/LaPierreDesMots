// Hôte du moteur — contrat technique v1 § 1.4, § 4.4, § 5.6 et § 10.
//
// Cet écran ne connaît AUCUN moteur en particulier. Il obtient un composant du registre par
// le code déclaré dans l'exercice et lui passe les six propriétés de `ProprietesMoteur`.
// C'est la condition de la promesse « ajouter un moteur ne touche pas la coquille » — et le
// critère de fin du lot L-D au contrat § 2 : « `EcranNoeud` monte un moteur INCONNU ».
//
// Il porte en propre sept choses, et rien d'autre :
//   1. la barre de consigne (`data-consigne`, `data-consigne-etat`) ;
//   2. Gobi et le bouton « écouter » (R15) ;
//   3. `data-test-pret`, qui remplace toute attente de durée dans les tests T4 (§ 10) ;
//   4. `data-serie`, la longueur de la série de bonnes réponses (contrat features v2 § 7) ;
//   5. `data-appui`, LA RÉPONSE VISIBLE SOUS 100 ms (v2 § 8) — voir plus bas ;
//   6. la jauge du palier intermédiaire, qui montre le vide restant (D25, point 3) ;
//   7. LA SORTIE — `data-vers="carte"`. Voir l'encadré ci-dessous : elle manquait.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CheminAsset, JaugePalier as ModeleJauge, NiveauAide } from '@pierre/partage';
import { lireMonde, urlAsset } from '../api/client.js';
import { compagnonsDuDocument } from '@pierre/partage/monde';
import compagnonsDocument from '../../../contenu/monde/compagnons.json' with { type: 'json' };
import { jaugesDe } from '@pierre/partage/recompenses';
import { Gobi, assetDeStadeGobi } from '../composants/Gobi.js';
import { resoudreAideDeGobi } from '../composants/aide-de-gobi.js';
import { BoutonEcouter } from '../composants/BoutonEcouter.js';
import { JaugePalier } from '../composants/JaugePalier.js';
import { variablesHabillage } from '../habillages/chargeur.js';
import { DecorDeFond } from '../habillages/DecorDeFond.js';
import { useEtatJeu, useMagasin, useServices } from '../etat/services.js';
import { INVITE_LIBRE } from '../moteurs/libre/MoteurLibre.js';
import { obtenirRendu } from '../moteurs/registre-rendu.js';
import type { ComposantMoteur } from '../moteurs/types.js';
import { reveillerAudio } from '../services/audio-tone.js';
import { effacerParticules } from '../gamefeel/particules.js';
import { EnteteActivite } from '../composants/activite/EnteteActivite.js';
import { CadreSceneActivite } from '../composants/activite/CadreSceneActivite.js';
import { PauseTropVite } from '../composants/activite/PauseTropVite.js';
import '../styles/activites.css';
import '../activite/socle.css';
import { personnagesCites } from '../monde/personnages-cites.js';
import { FournisseurExplicationRefus } from '../activite/ExplicationRefus.js';
import { FenteRepereEtape, FournisseurRepereEtape } from '../activite/RepereEtape.js';
import { ROLE_QUESTION } from '../activite/Question.js';
import { TexteColore } from '../lecture/TexteColore.js';

/**
 * Trois actions que TOUT moteur doit accepter pour que la coquille reste générique.
 *
 * NOTE DE CONTRAT : le contrat ne les déclare que sur `ActionColorie` (§ 5.8) ; il n'existe
 * aucun type d'action commun à tous les moteurs. La coquille les émet donc « en aveugle », ce
 * qui est sans danger — un moteur qui ne les connaît pas les ignore dans son `reduire`.
 * Signalé au rapport du lot L-D comme une incomplétude du contrat.
 */
const ACTION_BATTEMENT = { type: 'battementHorloge' } as const;
const ACTION_AIDE = { type: 'demanderAide' } as const;
const ACTION_ECOUTE = { type: 'ecouterConsigne' } as const;

/** Cadence du battement. Le temps entre dans le moteur par `Horloge`, jamais autrement (§ 5.8). */
const PERIODE_BATTEMENT_MS = 500;

/**
 * Durée d'affichage de l'état « appuyé », en millisecondes.
 *
 * Elle n'est PAS la latence de réponse — celle-ci est nulle, l'attribut bascule dans le
 * gestionnaire même. C'est la durée pendant laquelle la marque reste visible, alignée sur
 * l'anticipation de la v2 § 8 (`scale 0.94` en 60 ms) avec une marge de lecture.
 */
const DUREE_APPUI_MS = 120;

/** Une étape affichable dans la barre de consigne. */
interface EtapeAffichable {
  readonly id: string;
  readonly texte: string;
  readonly audio: CheminAsset | null;
}

/**
 * La barre haute explique le geste et reste stable pendant une série. La donnée détaillée
 * continue d'alimenter le moteur et l'écoute ; la cible qui varie appartient au plateau.
 * `eclair` est le premier moteur migré vers ce contrat après la recette parent des lucioles.
 */
function texteCadreDeConsigne(moteur: string, exercice: string, texteDetaille: string): string {
  const cadres: Readonly<Record<string, string>> = {
    assemble: 'Assemble les syllabes pour écrire le mot.',
    attrape: 'Attrape les éléments demandés.',
    chemin: 'Pars de l’épingle. Suis le bon chemin.',
    chrono: 'Range les images dans le bon ordre.',
    colorie: 'Choisis une couleur, puis touche la bonne partie du dessin.',
    grave: 'Touche les lettres pour compléter le mot.',
    histoire: 'Lis l’histoire, puis réponds à la question.',
    phrase: 'Touche les mots dans l’ordre pour construire la phrase.',
    place: 'Place chaque dessin au bon endroit dans l’image.',
    trace: 'Trace la lettre demandée sur l’ardoise.',
    tri: 'Range chaque mot dans le bon panier.',
  };
  // T47 (parent, 19 déc. 2026) : « Trouve les paires » ne disait pas POURQUOI deux mots vont ensemble.
  // La règle de l'exercice s'affiche donc telle quelle ; ici, la consigne donnait les réponses.
  if (exercice === 'galeries-echos-paires-01') return 'Relie les mots qui se ressemblent, comme « bain » et « pain ».';
  // T63 (parent, 19 déc. 2026) : « il n'y a que du texte […] il faut changer l'intitulé ».
  if (moteur === 'chrono' && /phrases/u.test(texteDetaille)) return 'Range les phrases dans l’ordre de l’histoire.';
  // T59 : on range des phrases entières dans certains paniers, pas des mots.
  if (moteur === 'tri' && /phrases/u.test(texteDetaille)) return 'Range chaque phrase dans le bon panier.';
  // T83 : ces phrases-là se lisent, se cachent, puis se refont.
  if (moteur === 'phrase' && /cache/u.test(texteDetaille)) return texteDetaille;
  const cadre = cadres[moteur];
  if (cadre !== undefined) return cadre;
  if (moteur !== 'eclair') return texteDetaille;
  if (exercice === 'clairiere-luciole-couleurs-01') {
    return 'Lis le mot. Retrouve ensuite la luciole qui porte ce mot.';
  }
  if (exercice === 'clairiere-luciole-voyelles-01') {
    return 'Lis le mot. Touche ensuite la voyelle que tu lis dans ce mot.';
  }
  return 'Lis le mot. Touche ensuite le même mot.';
}

/** Rang des paliers d'aide. Sert à garantir la monotonie exigée au § 5.6. */
const RANG_AIDE: Readonly<Record<string, number>> = {
  aucune: 0,
  indice: 1,
  demonstration: 2
};

/**
 * Extrait les consignes du bloc `jeu.contenu`.
 *
 * NOTE DE CONTRAT : `Moteur` (§ 4.1) publie des COMPTES (`ProgressionMoteur.etapeCourante`,
 * `etapesTotal`) mais aucun accesseur au LIBELLÉ de l'étape courante. La coquille ne peut donc
 * pas afficher la consigne sans regarder le contenu. La lecture ci-dessous est défensive et
 * sans exception : un moteur dont le contenu ne porte pas de `consignes` rend simplement une
 * barre vide. Signalé au rapport du lot L-D.
 */
function extraireEtapes(contenu: unknown, moteur: string): readonly EtapeAffichable[] {
  if (typeof contenu !== 'object' || contenu === null) {
    return [];
  }
  const racine = contenu as Record<string, unknown>;

  // ───────────────────────────────────────────────────────────────────────────────────────
  // L'INVITATION DU COLORIAGE LIBRE — ajout du lot A4, et c'est le MÊME défaut que `trace`.
  //
  // `libre` n'a pas de consigne dans ses données : c'est son contrat (§ 4.8). Il affiche
  // pourtant un texte — `INVITE_LIBRE`, en zone de lecture —, et R15 ne fait pas d'exception
  // pour lui : « aucune consigne n'existe uniquement à l'écrit, tout est audible en un tap ».
  // Sans cette branche, `etapeCourante` vaut `null` et le bouton « Écouter » n'est pas rendu
  // du tout, exactement comme sur les nœuds `trace` avant la correction du lot L-D.
  // ───────────────────────────────────────────────────────────────────────────────────────
  if (moteur === 'libre') {
    return [{ id: 'c1', texte: INVITE_LIBRE, audio: null }];
  }

  // ───────────────────────────────────────────────────────────────────────────────────────
  // LA CONSIGNE UNIQUE — le moteur `trace` (L2-C) et lui seul.
  //
  // Son `jeu.contenu` porte `consigne: string` au singulier, pas `consignes: […]` : une lettre
  // se trace sous UNE consigne. Cette fonction ne connaissait que la forme au pluriel, si bien
  // que `etapes` restait vide, que `etapeCourante` valait `null`, et que **le bouton
  // « Écouter » n'était pas rendu du tout** sur les nœuds `trace`.
  //
  // C'est une violation directe d'une règle non négociable — « aucune consigne n'existe
  // uniquement à l'écrit, tout est audible en un tap » (R15, v2 § 5.4) — sur le moteur qui
  // répond justement au besoin nommé de l'enfant (D23). Mesuré par `parcours-variete`, sortie
  // citée :
  //
  //   expect(locator('[data-action="ecouter"]')).toHaveCount(1) failed
  //     Expected: 1     Received: 0
  //
  // On lit donc les deux formes. Aucune n'est devinée : `consigne` et `consigneId` sont les
  // noms du schéma de contenu de `trace` (contrat des features v2 § 4.3.3).
  // ───────────────────────────────────────────────────────────────────────────────────────
  const consigneUnique = racine['consigne'];
  if (typeof consigneUnique === 'string' && consigneUnique.length > 0) {
    const audioUnique = racine['audio'];
    const idUnique = racine['consigneId'];
    return [
      {
        id: typeof idUnique === 'string' ? idUnique : 'c1',
        texte: consigneUnique,
        audio: typeof audioUnique === 'string' ? audioUnique : null
      }
    ];
  }

  // ───────────────────────────────────────────────────────────────────────────────────────
  // LES QUESTIONS DU MOTEUR `histoire` — ajout du lot A4, troisième forme.
  //
  // Son `jeu.contenu` porte `questions: [{ id, texte }]` et non `consignes` : chaque question
  // est une étape, elle s'affiche en zone de lecture (`MoteurHistoire.tsx`), et elle doit
  // donc être audible. Aucune n'est devinée : `questions`, `id` et `texte` sont les noms du
  // schéma que le moteur publie lui-même (`partage/src/moteurs/histoire/schema-contenu.ts`).
  // ───────────────────────────────────────────────────────────────────────────────────────
  const consignes = racine['consignes'] ?? racine['questions'];
  if (!Array.isArray(consignes)) {
    return [];
  }

  const etapes: EtapeAffichable[] = [];
  for (const brut of consignes as readonly unknown[]) {
    if (typeof brut !== 'object' || brut === null) {
      continue;
    }
    const champs = brut as Record<string, unknown>;
    const texte = champs['texte'];
    if (typeof texte !== 'string') {
      continue;
    }
    const audio = champs['audio'];
    etapes.push({
      id: String(champs['id'] ?? `c${String(etapes.length + 1)}`),
      texte,
      // `CheminAsset` est un alias de `string` (écart v1 n° 6 : pas de marquage nominal) : la
      // garde `typeof` suffit, le transtypage défensif de la v1 ne protégeait rien.
      audio: typeof audio === 'string' ? audio : null
    });
  }
  return etapes;
}

export function EcranNoeud(): ReactElement {
  const magasin = useMagasin();
  const services = useServices();
  const profil = useEtatJeu((etat) => etat.profil);
  const requeteMonde = useQuery({
    queryKey: ['monde', profil === null ? null : String(profil.id)],
    queryFn: () => {
      if (profil === null) throw new Error('Profil absent pour la lecture du monde.');
      return lireMonde(profil.id);
    },
    enabled: profil !== null
  });
  useEffect(() => {
    // Le GET recharge un acquis ; seul le POST de récompense peut le célébrer.
    // Une réponse ancienne reste dans le cache de son profil, jamais dans celui du suivant.
    if (profil !== null && requeteMonde.data?.cascade !== undefined) {
      magasin.getState().hydraterCascade(String(profil.id), requeteMonde.data.cascade);
    }
  }, [profil, requeteMonde.data, magasin]);

  const paquet = useEtatJeu((etat) => etat.paquet);
  const codeMoteur = useEtatJeu((etat) => etat.codeMoteur);
  const etatMoteur = useEtatJeu((etat) => etat.etatMoteur);
  const progression = useEtatJeu((etat) => etat.progression);
  const aide = useEtatJeu((etat) => etat.aide);
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const serie = useEtatJeu((etat) => etat.serie);
  const journalise = useEtatJeu((etat) => etat.journalise);
  const cascade = useEtatJeu((etat) => etat.cascade);
  const seuils = useEtatJeu((etat) => etat.seuils);
  const pause = useEtatJeu((etat) => etat.pause);
  const sortie = useEtatJeu((etat) => etat.sortie);
  const rangSortie =
    sortie === null || paquet === null
      ? -1
      : sortie.etapes.findIndex((etape) => etape.noeud === paquet.noeud.id);
  const etapeSortie = rangSortie < 0 ? null : sortie?.etapes[rangSortie] ?? null;

  const racine = useRef<HTMLElement | null>(null);
  // T10 — la fente du repère d'étape, sous la consigne : le moteur y rend son repère.
  const [fenteEtape, fixerFenteEtape] = useState<HTMLElement | null>(null);
  const [pret, fixerPret] = useState(false);
  const [appuye, fixerAppuye] = useState(false);
  const retourVerrouille = useRef(false);
  const [retourEnCours, fixerRetourEnCours] = useState(false);
  const [erreurRetour, fixerErreurRetour] = useState<string | null>(null);
  // `niveauAide` est MONOTONE CROISSANT pour la tentative entière (§ 5.6) : une aide obtenue
  // n'est jamais retirée. `aide` peut redevenir `null` quand le moteur l'a consommée ; le
  // palier atteint, lui, ne redescend pas — c'est ce que `data-aide` doit refléter.
  const [niveauAide, fixerNiveauAide] = useState<NiveauAide>('aucune');
  // T50 — un appui sur « Aide-moi ! » pendant la pause fait sautiller le personnage du panneau.
  const [appuisAide, fixerAppuisAide] = useState(0);
  // T81 — la phrase du dernier refus, dite par Gobi jusqu'au geste suivant ou jusqu'à « Aide-moi ! ».
  const [explication, fixerExplication] = useState<string | null>(null);
  const debutPause = pause?.debutMs ?? null;
  useEffect(() => { fixerAppuisAide(0); }, [debutPause]);

  const emettre = useCallback(
    (action: unknown): void => {
      magasin.getState().emettre(action);
    },
    [magasin]
  );

  /**
   * ════════════════════════════════════════════════════════════════════════════════════════
   * LA SORTIE DU NŒUD — règle 3 : **AUCUN ÉTAT SANS ISSUE.**
   *
   * Cet écran n'en avait aucune. Le père s'y est trouvé bloqué dans les Galeries — « il n'y a
   * pas de bouton retour » —, et le pire est qu'il n'y avait rien d'autre à faire que réussir
   * la lettre `d`, dont le ductus est faux (D33). Un enfant, lui, n'aurait pas su le dire : il
   * aurait simplement arrêté de jouer.
   *
   * Pourquoi `test:e2e:singe` ne l'a pas vu : il mesure « au moins un élément interactif est
   * présent », et il y en avait deux. **Compter les éléments interactifs n'est pas compter les
   * sorties** — audit des occurrences au lieu des objets.
   * `tests/e2e/parcours-issues-de-secours.spec.ts` audite les objets : il ESSAIE chaque
   * élément et regarde si l'écran change.
   *
   * Trois choix, tous contraints :
   *
   *   1. **Un seul tap, aucune confirmation.** Une boîte « es-tu sûr ? » serait un état de
   *      plus à savoir quitter, à 7 ans, au moment précis où l'enfant veut partir. Le coût
   *      d'un départ accidentel est nul — la carte est à un tap, et l'acquis n'est jamais
   *      repris (R14).
   *   2. **On passe par `naviguer('carte')`**, exactement comme `EcranRecompense`, et non par
   *      le routeur : `EtatMagasin.ecran` reste l'UNIQUE écrivain de l'écran courant, donc
   *      `window.__test.etat().ecran` continue de dire la vérité (§ 7.1).
   *   3. **La tentative interrompue n'est pas journalisée.** PLACEHOLDER, question Q-R3 de
   *      `Docs/questions-en-attente.md`. Seul `EcranRecompense` écrit dans `tentatives`
   *      (§ 6.3), et il n'est atteint qu'à la clôture du nœud : partir en cours de route
   *      n'écrit rien. C'est délibéré — `ResumeTentative.reussi` est « toujours `true` à la
   *      fin » (`partage/src/moteurs/types.ts:87`), une tentative abandonnée n'a donc pas de
   *      résumé honnête à publier, et la journaliser ferait passer pour un échec ce qui n'est
   *      qu'un « je vais jouer à autre chose ». C'est la même posture que D34 pour le mode
   *      parent testeur : ce qui n'est pas une vraie tentative de l'enfant ne nourrit pas le
   *      BKT ni le Leitner. À arbitrer par le père.
   * ════════════════════════════════════════════════════════════════════════════════════════
   */
  const retourCarte = useCallback((): void => {
    if (retourVerrouille.current) return;
    retourVerrouille.current = true;
    fixerErreurRetour(null);
    // Les aperçus parent et l'ancien écran sans profil n'ont pas de reprise enfant à écrire.
    if (magasin.getState().profil === null || !magasin.getState().reprisePersistable) {
      effacerParticules();
      magasin.getState().naviguer('carte');
      retourVerrouille.current = false;
      return;
    }
    fixerRetourEnCours(true);
    void magasin.getState().suspendreLecture().then(() => {
      effacerParticules();
      magasin.getState().naviguer('carte');
    }).catch(() => {
      fixerErreurRetour('On n’a pas pu garder ta partie. Touche encore « La carte ».');
    }).finally(() => {
      retourVerrouille.current = false;
      fixerRetourEnCours(false);
    });
  }, [magasin]);

  // La couche de particules est globale : sa durée ne doit jamais dépasser celle du nœud.
  useEffect(() => effacerParticules, []);

  /**
   * ════════════════════════════════════════════════════════════════════════════════════════
   * LA RÈGLE DES 100 ms — v2 § 8 : « une réponse visible en moins de 100 ms sur tout appui,
   * MÊME SI LE TRAITEMENT PREND PLUS LONGTEMPS ».
   *
   * C'est ce gestionnaire qui la tient, et c'est la raison pour laquelle il ne fait presque
   * rien : il bascule un attribut, note le point du doigt, réveille le contexte audio, et
   * rend la main. Aucune réduction de moteur, aucun rendu de scène, aucun réseau n'est sur ce
   * chemin. La mutation du DOM part donc dans la même tâche que l'événement.
   *
   * `tests/qualite/gamefeel-latence.spec.ts` MESURE ce délai — appui → première mutation du
   * DOM — sur une vingtaine d'appuis, et échoue au-dessus de 100 ms. C'est le chiffre du
   * contrat de sortie de L2-A : sans lui, « la réponse est immédiate » resterait une opinion.
   * ════════════════════════════════════════════════════════════════════════════════════════
   */
  const surAppui = useCallback(
    (evenement: React.PointerEvent<HTMLElement>): void => {
      fixerAppuye(true);
      magasin.getState().marquerAppui(evenement.clientX, evenement.clientY);
      // Le premier geste de l'enfant débloque le contexte audio : sans lui, aucun son ne
      // sortira jamais (politique d'autoplay des navigateurs).
      reveillerAudio(services.audio);
    },
    [magasin, services]
  );

  // Retombée de l'état « appuyé ». Une minuterie, pas une animation : l'attribut doit
  // redescendre même si l'enfant garde le doigt posé et sort de l'écran.
  useEffect(() => {
    if (!appuye) {
      return undefined;
    }
    const minuterie = globalThis.setTimeout(() => {
      fixerAppuye(false);
    }, DUREE_APPUI_MS);
    return () => {
      globalThis.clearTimeout(minuterie);
    };
  }, [appuye]);

  // --------------------------------------------------------------- battement d'horloge
  // Aucun `setTimeout` ne vit dans la logique pure : c'est cette action régulière qui fait
  // mûrir les seuils d'inactivité de § 5.6. Elle s'arrête dès que la tentative est terminée.
  useEffect(() => {
    if (codeMoteur === null) {
      return undefined;
    }
    const minuterie = globalThis.setInterval(() => {
      emettre(ACTION_BATTEMENT);
    }, PERIODE_BATTEMENT_MS);
    return () => {
      globalThis.clearInterval(minuterie);
    };
  }, [codeMoteur, emettre]);

  // --------------------------------------------------------------- data-test-pret
  // « `oui` quand le SVG est injecté et `document.fonts.ready` résolu » (§ 10). On ne guette
  // que le contrat `data-region-svg`, jamais une classe ni une durée : c'est ce qui rend les
  // captures T4 stables sans `waitForTimeout`.
  useEffect(() => {
    // Chaque changement de paquet invalide la préparation précédente. Sans cette remise à zéro,
    // une campagne qui enchaîne les nœuds lisait encore « oui » pendant la première image du
    // moteur suivant et mesurait parfois son cadre de repli 900 × 1000.
    fixerPret(false);
    if (paquet === null) {
      return undefined;
    }

    let vivant = true;
    let observateur: MutationObserver | null = null;

    const svgPresent = (): boolean =>
      racine.current !== null && racine.current.querySelector('[data-region-svg]') !== null;

    const policesPretes: Promise<unknown> =
      typeof document !== 'undefined' && 'fonts' in document
        ? document.fonts.ready
        : Promise.resolve();

    void policesPretes.then(() => {
      if (!vivant) {
        return;
      }
      if (svgPresent()) {
        fixerPret(true);
        return;
      }
      if (typeof MutationObserver !== 'function' || racine.current === null) {
        return;
      }
      observateur = new MutationObserver(() => {
        if (vivant && svgPresent()) {
          fixerPret(true);
          observateur?.disconnect();
        }
      });
      observateur.observe(racine.current, { childList: true, subtree: true });
    });

    return () => {
      vivant = false;
      observateur?.disconnect();
    };
  }, [paquet]);

  useEffect(() => {
    fixerNiveauAide('aucune');
  }, [paquet]);

  useEffect(() => {
    if (aide === null) {
      return;
    }
    fixerNiveauAide((atteint) => {
      const rangAtteint = RANG_AIDE[atteint] ?? 0;
      const rangPropose = RANG_AIDE[aide.niveau] ?? 0;
      return rangPropose > rangAtteint ? aide.niveau : atteint;
    });
  }, [aide]);

  const styleHabillage = useMemo(
    () => (paquet === null ? {} : variablesHabillage(paquet.habillage)),
    [paquet]
  );

  const etapes = useMemo(
    () => (paquet === null ? [] : extraireEtapes(paquet.exercice.jeu.contenu, paquet.exercice.jeu.moteur)),
    [paquet]
  );

  const compagnonAide = useMemo(() => {
    const code = sortie?.compagnon ?? null;
    if (code === null) return null;
    const definition = compagnonsDuDocument(compagnonsDocument).find((compagnon) => compagnon.code === code);
    return definition === undefined
      ? null
      : { code: definition.code, libelle: definition.libelle, asset: definition.asset };
  }, [sortie?.compagnon]);
  const personnages = useMemo(
    () => personnagesCites(paquet?.exercice.jeu.contenu, compagnonsDuDocument(compagnonsDocument)),
    [paquet],
  );

  if (paquet === null || codeMoteur === null) {
    // L'URL /noeud peut être rafraîchie sans paquet en mémoire. Elle reste alors un écran de
    // nœud lisible, avec une unique issue réelle, plutôt qu'un faux chargement sans fin.
    return (
      <main data-ecran="noeud" data-noeud="indisponible" className="activite-indisponible">
        <h1 className="titre">Préparons ton exercice</h1>
        <p className="zone-lecture">Choisis un chemin sur la carte pour jouer.</p>
        <button type="button" className="cible" data-vers="carte" onClick={retourCarte}>
          La carte
        </button>
        {retourEnCours ? <p role="status">On garde ta partie…</p> : null}
        {erreurRetour === null ? null : <p role="alert">{erreurRetour}</p>}
      </main>
    );
  }

  const rendu = obtenirRendu(codeMoteur);
  // Un SEUL `as`, et non le transtypage aveugle en deux temps de la v1 (défaut 2 du § 1.5).
  // Il est licite parce que `ComposantMoteur<unknown, unknown, unknown>` EST assignable à
  // `ComposantMoteur<never, never, never>` — les paramètres sont contravariants, et
  // `ProprietesMoteur<never,…>` est assignable à `ProprietesMoteur<unknown,…>`. Le
  // compilateur vérifie donc que les deux types sont COMPARABLES, ce que le détour par
  // `unknown` l'empêchait précisément de faire.
  const ComposantMoteurMonte = rendu.Composant as ComposantMoteur<unknown, unknown, unknown>;

  // Trace compte les traits ; libre compte les zones, mais leur consigne reste unique.
  const indexCourant = codeMoteur === 'trace' || codeMoteur === 'libre' ? 0 : progression?.etapeCourante ?? 0;
  const etapeCourante = etapes[indexCourant] ?? null;

  // L'aide est résolue ici : la coquille connaît l'étape, mais ne détourne plus son clip de
  // consigne. Voir `composants/aide-de-gobi.ts` : une stratégie visible sans clip vaut mieux
  // qu'une phrase affichée différente de celle qui serait entendue.
  const aideDeGobi = resoudreAideDeGobi(aide, etapeCourante, paquet.exercice.id, paquet.exercice.jeu.moteur);

  const stadeGobi = requeteMonde.data?.gobi.stade ?? null;
  const personnageDePause = compagnonAide !== null ? urlAsset(compagnonAide.asset)
    : stadeGobi === null ? null : urlAsset(assetDeStadeGobi(stadeGobi));

  // La jauge du palier intermédiaire — « trois étoiles sur cinq » (D25, point 3). C'est celle
  // qui a du sens PENDANT une partie : elle dit ce que ce nœud-ci rapproche.
  const jaugeIntermediaire: ModeleJauge | null =
    seuils === null
      ? null
      : (jaugesDe(cascade, seuils).find((jauge) => jauge.palier === 'intermediaire') ?? null);

  return (
    <main
      ref={racine}
      className="ecran-activite"
      data-ecran="noeud"
      data-noeud={paquet.noeud.id}
      data-test-pret={pret ? 'oui' : 'non'}
      data-aide={niveauAide}
      // Longueur de la série de bonnes réponses en cours — contrat des features v2 § 7.
      data-serie={String(serie)}
      // ── R30 — LE RÉGIME DE LA PARTIE, RENDU OBSERVABLE ────────────────────────────────
      //
      // `non` quand le parent a lancé l'exercice depuis sa galerie : rien ne sera journalisé.
      // `LANCEMENT_PARENT` le disait déjà en commentaire — « un drapeau qui ne vit que dans
      // une variable JavaScript est un drapeau qu'aucun test de bout en bout ne peut
      // constater ». Il vit maintenant dans le magasin ET sur le DOM, donc une recette peut
      // l'exiger au lieu de faire confiance.
      data-journalise={journalise ? 'oui' : 'non'}
      data-sortie-rang={etapeSortie === null ? '' : String(rangSortie + 1)}
      data-sortie-total={sortie === null ? '' : String(sortie.etapes.length)}
      data-sortie-role={etapeSortie?.role ?? ''}
      // ⚠ `data-appui` — ADDITION au § 7, signalée au rapport de L2-A. Ce n'est pas qu'un
      // crochet de test : c'est l'IMPLANTATION de la règle des 100 ms de la v2 § 8. La marque
      // est posée dans le gestionnaire lui-même, donc avant tout traitement.
      data-appui={appuye ? 'oui' : 'non'}
      aria-busy={retourEnCours}
      onPointerDown={surAppui}
      style={styleHabillage}
    >
      <EnteteActivite
        className="barre-consigne"
        region={paquet.noeud.region}
        destination="carte"
        libelleRetour="La carte"
        nomRetour="Revenir à la carte"
        surRetour={retourCarte}
        ecoute={etapeCourante === null ? null : (
          <BoutonEcouter
            texte={etapeCourante.texte}
            cle={`${paquet.exercice.id}/${etapeCourante.id}`}
            surEcoute={() => emettre(ACTION_ECOUTE)}
          />
        )}
        // T10 — sous la consigne : le repère d'étape du moteur (fente) et la jauge du palier,
        // sur une même ligne, pour ne pas prendre une rangée de plus à la scène (activite/etape.css).
        progression={
          <div className="entete-suivi">
            <FenteRepereEtape brancher={fixerFenteEtape} />
            {jaugeIntermediaire === null ? null : (
              <JaugePalier jauge={jaugeIntermediaire} taille={16} avecLibelle={false} />
            )}
          </div>
        }
      >
        {etapeSortie === null || sortie === null ? null : (
          <p className="activite-etape" data-progression-sortie>
            Exercice {String(rangSortie + 1)} sur {String(sortie.etapes.length)}
          </p>
        )}
        {etapes.map((etape, index) => index !== indexCourant ? (
          <span key={etape.id} data-consigne={etape.id} hidden />
        ) : (
          // T19 : la consigne est ce qu'on DEMANDE — thème question du socle, lue en couleurs.
          <p key={etape.id} className="activite-consigne-texte" data-consigne={etape.id} {...ROLE_QUESTION}>
            <TexteColore texte={texteCadreDeConsigne(
              codeMoteur, paquet.exercice.id,
              // `paires` laisse l'ordre libre : la première consigne porte la règle de tout le plateau.
              // `chrono` : la première consigne dit si l'on range des images ou des phrases.
              codeMoteur === 'paires' || codeMoteur === 'chrono' ? (etapes[0]?.texte ?? etape.texte) : etape.texte,
            )} />
          </p>
        ))}
      </EnteteActivite>

      {retourEnCours ? <p role="status">On garde ta partie…</p> : null}
      {erreurRetour === null ? null : <p role="alert">{erreurRetour}</p>}

      <CadreSceneActivite
        decor={<DecorDeFond habillage={paquet.habillage} moteur={codeMoteur} />}
        pause={pause === null ? null : (
          <PauseTropVite
            ouverte={pause.ouverte}
            personnage={personnageDePause}
            appuisAilleurs={appuisAide}
            animationsDesactivees={animationsDesactivees}
            surReprise={() => magasin.getState().finirPause()}
          />
        )}
      >
        <FournisseurRepereEtape fente={fenteEtape}>
          <FournisseurExplicationRefus recevoir={fixerExplication}>
            <ComposantMoteurMonte
              contenu={paquet.exercice.jeu.contenu}
              habillage={paquet.habillage}
              etat={etatMoteur}
              emettre={emettre}
              services={services}
              animationsDesactivees={animationsDesactivees}
            />
          </FournisseurExplicationRefus>
        </FournisseurRepereEtape>
      </CadreSceneActivite>
      <Gobi
        aide={aide}
        niveau={niveauAide}
        surDemande={() => {
          if (pause !== null) { fixerAppuisAide((n) => n + 1); return; }
          fixerExplication(null);
          emettre(ACTION_AIDE);
        }}
        aideResolue={aideDeGobi}
        compagnon={compagnonAide}
        // T81 : pendant l'explication, la bulle garde sa place pour la phrase (elle était coupée debout).
        personnages={explication === null ? personnages : []}
        explication={explication}
        stade={requeteMonde.data?.gobi.stade ?? null}
      />
    </main>
  );
}
