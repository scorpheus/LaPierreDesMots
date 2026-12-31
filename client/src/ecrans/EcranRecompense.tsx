// Écran de récompense — v2 § 6.2, contrat technique v1 § 10.
//
// `data-fin="reussite"` — ET RIEN D'AUTRE. C'est l'assertion centrale de
// `tests/e2e/cassecou.spec.ts` : après 40 réponses fausses, on arrive quand même ici.
// « Toute session se termine sur une réussite » (CLAUDE.md, R14). Aucun composant de ce lot
// n'émet `data-etat="echec"`, jamais.
//
// C'est aussi le seul endroit du client qui ÉCRIT dans le journal : un `POST /api/tentatives`
// idempotent (§ 6.3). Le journal fait foi ; l'écran, lui, ne calcule rien.
import { composerDansLaRegion } from '../monde/sortie-de-region.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EtatMonde, GainCascade, IdNoeud, IdProfil, TentativeAEnregistrer } from '@pierre/partage';
import {
  calculerCleIdempotence,
  composerSortie,
  enregistrerTentative,
  lireMonde,
  lirePaquetNoeud,
  lireProgression,
  urlAsset
} from '../api/client.js';
import { compagnonsDuDocument, regionsDuDocument, stadesDuDocument } from '@pierre/partage/monde';
import compagnonsDocument from '../../../contenu/monde/compagnons.json' with { type: 'json' };
import { CascadeRecompense } from '../composants/CascadeRecompense.js';
import { DetailEtoiles } from '../composants/activite/DetailEtoiles.js';
import { Etoiles } from '../composants/Etoiles.js';
import { EvolutionGobi } from '../composants/EvolutionGobi.js';
import { FenetreRecompense } from '../composants/FenetreRecompense.js';
import { PortraitDeGobi } from '../composants/Gobi.js';
import { SpriteCompagnon } from '../composants/SpriteCompagnon.js';
import { usePouvoirs } from '../composants/pouvoirs/use-pouvoirs.js';
import { DessinButin } from '../monde/Butin.js';
import { IMAGE_MONDE_COULEURS } from '../monde/images-monde.js';
import { useEtatJeu, useMagasin, useServices } from '../etat/services.js';
import { estLePetitTour } from '../monde/carte/petit-tour.js';
import { regionDansLaPhrase, regionRallumee } from '../monde/nom-region.js';
import { noeudSuivant, repriseDeRegion } from '../monde/reprise.js';
import { jouerEffet } from '../services/audio-tone.js';
import { effacerParticules } from '../gamefeel/particules.js';
import '../styles/recompenses.css';

/** Deux étoiles avec l'aide de Gobi : « tout seul » serait faux, la ligne du dessous dit qu'il a aidé. */
const DEUX_ETOILES_AVEC_AIDE = 'Tu as tout eu du premier coup. Bravo !';
/** Une phrase par nombre d'étoiles. Aucune ne compare, aucune ne juge, aucune ne regrette. */
const FELICITATIONS: Readonly<Record<number, string>> = {
  0: 'C’est fait ! Le décor a repris ses couleurs.',
  1: 'C’est fait ! Le décor a repris ses couleurs.',
  2: 'Tu as tout trouvé tout seul. Bravo !',
  3: 'Sans une seule erreur. La Pierre brille.'
};

export interface ProprietesEcranRecompense {
  /** Destination de fin d'une vraie sortie. Le routeur la relie au campement. */
  readonly surFinSortie?: () => void;
}

/** Consulter un gain ne fait que changer l'état local de sa fenêtre. */
export function CadeauRegion({ titre, annonce, illustration, illustrationFenetre, compagnon, objet, regions }: {
  readonly titre: string;
  readonly annonce: string;
  readonly illustration: ReactNode;
  readonly illustrationFenetre?: ReactNode;
  readonly compagnon?: string;
  readonly objet?: string;
  readonly regions?: string;
}): ReactElement {
  const [ouverte, fixerOuverte] = useState(false);
  return <>
    <button type="button" className="cible recompense-region-acquis__carte"
      data-compagnon-rallie={compagnon} data-objet-rapporte={objet} data-nouvelle-region={regions}
      aria-label={annonce} aria-haspopup="dialog"
      onClick={() => fixerOuverte(true)}>
      {illustration}
      <span>{annonce}</span>
    </button>
    {ouverte ? <FenetreRecompense titre={titre} surFermer={() => fixerOuverte(false)}>
      {illustrationFenetre ?? illustration}
    </FenetreRecompense> : null}
  </>;
}

/** Les seules ouvertures dignes d'une annonce : une région vraiment passée de fermée à ouverte. */
export function regionsNouvellementOuvertes(
  avant: EtatMonde | null,
  apres: EtatMonde | null
): readonly string[] {
  if (avant === null || apres === null) return [];
  const ouvertesAvant = new Set(
    avant.carte.regions.filter((region) => region.ouverte).map((region) => String(region.region))
  );
  return apres.carte.regions
    .filter((region) => region.ouverte && !ouvertesAvant.has(String(region.region)))
    .map((region) => String(region.region));
}

/** Le total régional reste distinct du plan de sortie, même quand les deux se terminent. */
export function texteProgressionRegionale(
  finDeSortie: boolean,
  termines: number,
  total: number
): string {
  if (finDeSortie) {
    return termines >= total
      ? 'Ta sortie est terminée, et cette région aussi. '
      : 'Ta sortie est terminée. Cette région continue : ';
  }
  return '';
}

/** Une région est complète seulement quand son référentiel contient des nœuds et qu'ils sont tous faits. */
export function regionEstTerminee(
  progression: { readonly termines: number; readonly total: number } | null
): boolean {
  return progression !== null && progression.total > 0 && progression.termines >= progression.total;
}

export function EcranRecompense({ surFinSortie }: ProprietesEcranRecompense = {}): ReactElement {
  const magasin = useMagasin();
  const services = useServices();
  const fileDAttente = useQueryClient();

  const profil = useEtatJeu((etat) => etat.profil);
  const paquet = useEtatJeu((etat) => etat.paquet);
  const resume = useEtatJeu((etat) => etat.resume);
  const etoiles = useEtatJeu((etat) => etat.etoiles);
  const graine = useEtatJeu((etat) => etat.graine);
  const demarreLe = useEtatJeu((etat) => etat.demarreLe);
  const termineLe = useEtatJeu((etat) => etat.termineLe);
  const dejaEnvoyee = useEtatJeu((etat) => etat.tentativeEnvoyee);
  const erreurConservation = useEtatJeu((etat) => etat.erreurConservation);
  const journalise = useEtatJeu((etat) => etat.journalise);
  const dernierGain = useEtatJeu((etat) => etat.dernierGain);
  const animationsDesactivees = useEtatJeu((etat) => etat.animationsDesactivees);
  const sortie = useEtatJeu((etat) => etat.sortie);

  // La couche vit à la racine et survit à un changement de route. Sans ce nettoyage, une onde
  // partie dans l'exercice pouvait traverser l'écran de récompense puis le campement.
  useEffect(() => effacerParticules, []);

  // Garde locale EN PLUS du drapeau du magasin : `StrictMode` monte deux fois en
  // développement, et le POST partirait deux fois avant que le premier n'ait répondu.
  const envoiEnCours = useRef(false);
  const promesseSauvegarde = useRef<Promise<boolean> | null>(null);
  const retourCarteDemande = useRef(false);
  // Ce que l'enfant VOIT de sa demande pendant l'accusé : sans lui, le tap ne changeait rien à
  // l'écran (geste mort, Q5, 12 oct.). La garde ci-dessus reste la seule qui décide.
  const [retourCarteEnAttente, fixerRetourCarteEnAttente] = useState(false);
  const gainAccuse = useRef<{ cle: string; gain: GainCascade } | null>(null);

  const nombreEtoiles = etoiles ?? 1;
  // Le choix est porté par le plan de sortie, déjà lu par EcranNoeud pour l'aide. Le résultat
  // le relit ici depuis le même référentiel canonique : il ne dépend ni d'une requête du monde
  // encore en vol, ni d'un atlas brouillon. Sans sortie ou sans choix, Gobi reste le compagnon.
  const compagnonDeSortie = useMemo(() => {
    const code = sortie?.compagnon ?? null;
    if (code === null) return null;
    return compagnonsDuDocument(compagnonsDocument).find((compagnon) => compagnon.code === code) ?? null;
  }, [sortie?.compagnon]);

  // `fin-noeud`, et non plus `exercice-termine` : ce code-là n'appartenait pas à `CodeEffet` et
  // n'était donc jamais joué sous son nom — c'est le défaut 1 du contrat des features v2 § 1.5,
  // réparé ici et dans `audio-tone.ts`. Les sons des PALIERS, eux, sont déclenchés par le
  // magasin au moment où la cascade s'applique : un seul endroit décide, un seul endroit joue.
  useEffect(() => {
    jouerEffet(services.audio, 'fin-noeud');
  }, [services]);

  const [sauvegardeEnCours, fixerSauvegardeEnCours] = useState(false);
  const [messageSauvegarde, fixerMessageSauvegarde] = useState<string | null>(null);
  const messageVisible = messageSauvegarde ?? (dejaEnvoyee ? null : erreurConservation);
  const sauvegardeNecessaire = journalise && profil !== null && paquet !== null &&
    resume !== null && demarreLe !== null && termineLe !== null;

  // Chaque opération asynchrone appartient à cet instantané. Ni le chargement suivant,
  // ni sa réponse d'erreur ne peuvent reprendre la main après une navigation.
  const estToujoursLaTentative = useCallback((): boolean => {
    const etat = magasin.getState();
    return etat.ecran === 'recompense' && etat.profil?.id === profil?.id &&
      etat.profil?.generationProgression === profil?.generationProgression &&
      etat.paquet === paquet && etat.resume === resume && etat.demarreLe === demarreLe &&
      etat.termineLe === termineLe && etat.graine === graine;
  }, [magasin, profil, paquet, resume, demarreLe, termineLe, graine]);

  const sauvegarder = useCallback((): Promise<boolean> => {
    if (!sauvegardeNecessaire || dejaEnvoyee) return Promise.resolve(true);
    if (envoiEnCours.current) return promesseSauvegarde.current ?? Promise.resolve(false);
    if (profil === null || paquet === null || resume === null || demarreLe === null || termineLe === null) {
      return Promise.resolve(false);
    }
    envoiEnCours.current = true;
    fixerSauvegardeEnCours(true);
    fixerMessageSauvegarde(null);
    const operation = (async (): Promise<boolean> => {
      try {
        const profilId = String(profil.id);
        const cle = await calculerCleIdempotence(profilId, String(paquet.noeud.id), demarreLe, graine);
        if (!estToujoursLaTentative()) return false;
        const charge: TentativeAEnregistrer = {
          cleIdempotence: cle, profil: profil.id, noeud: paquet.noeud.id,
          generationProgression: profil.generationProgression ?? 0,
          exercice: paquet.exercice.id, moteur: paquet.exercice.jeu.moteur,
          habillage: paquet.habillage.id, graine, demarreLe, termineLe, resume
        };
        if (gainAccuse.current?.cle !== cle) {
          const reponse = await enregistrerTentative(charge);
          gainAccuse.current = { cle, gain: reponse.gainCascade };
        }
        const gain = gainAccuse.current.gain;
        // Une panne de lecture retente seulement les caches. Le POST idempotent renverrait
        // les compteurs sans le cadeau déjà remis : conserver son ACK préserve sa célébration.
        await Promise.all([
          fileDAttente.invalidateQueries({ queryKey: ['progression', profilId] }, { throwOnError: true }),
          fileDAttente.invalidateQueries({ queryKey: ['monde', profilId] }, { throwOnError: true })
        ]);
        if (!estToujoursLaTentative()) return false;
        magasin.getState().appliquerGainCascade(gain);
        magasin.getState().marquerTentativeEnvoyee();
        return true;
      } catch (cause) {
        // La célébration demeure ; le prochain tap reprend l'envoi ou les lectures restantes.
        console.warn('[tentative] enregistrement impossible :', cause);
        if (estToujoursLaTentative()) {
          fixerMessageSauvegarde(cause instanceof Error ? cause.message : 'La sauvegarde attend. Réessaie.');
        }
        return false;
      } finally {
        envoiEnCours.current = false;
        fixerSauvegardeEnCours(false);
      }
    })();
    promesseSauvegarde.current = operation;
    return operation;
  }, [sauvegardeNecessaire, dejaEnvoyee, profil, paquet, resume, demarreLe, termineLe,
    graine, magasin, fileDAttente, estToujoursLaTentative]);

  useEffect(() => { void sauvegarder(); }, [sauvegarder]);

  const agirApresSauvegarde = (action: () => void): void => {
    if (envoiEnCours.current) return;
    if (!sauvegardeNecessaire || dejaEnvoyee) {
      action();
    } else {
      void sauvegarder().then((enregistree) => { if (enregistree) action(); });
    }
  };
  const rejouer = useCallback((): void => {
    magasin.getState().rejouer();
  }, [magasin]);

  const retourCarte = useCallback((): void => {
    magasin.getState().naviguer('carte');
  }, [magasin]);

  // Le retour reste une issue pendant l'ACK. Il attend la MÊME promesse que l'effet de
  // montage : aucun second POST, aucune sortie avant que le gain soit accusé.
  const demanderRetourCarte = useCallback((): void => {
    if (retourCarteDemande.current) return;
    retourCarteDemande.current = true;
    if (!sauvegardeNecessaire || dejaEnvoyee) {
      retourCarte();
      return;
    }
    fixerRetourCarteEnAttente(true);
    void sauvegarder().then((enregistree) => {
      if (enregistree) {
        retourCarte();
      } else {
        // L'écran et son résultat restent là, avec le bouton Réessayer.
        retourCarteDemande.current = false;
        fixerRetourCarteEnAttente(false);
      }
    });
  }, [retourCarte, sauvegarder, sauvegardeNecessaire, dejaEnvoyee]);

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * R3 — « il n'y a pas d'autres exercice dans la clairiere ? »
   *
   * Il y en a DOUZE, et la carte l'affiche même (« Étape 1 sur 12 »). Mais cet écran n'offrait
   * que *Rejouer* et *Retour à la carte* : rien ne menait au nœud suivant. Pour qui ne
   * repassait pas par la carte, le jeu s'arrêtait au premier exercice — et c'est exactement ce
   * qui est arrivé au père, deux fois, avant qu'il ne le signale.
   *
   * La règle du « nœud d'après » vit dans `monde/reprise.js`, la même que celle dont la carte
   * se sert pour dire où reprendre. Deux règles pour un même choix finiraient par proposer deux
   * nœuds différents, et l'enfant ne comprendrait ni l'une ni l'autre.
   *
   * Le bouton n'apparaît QUE si un nœud reste à faire dans la région (voir `noeudSuivant`) :
   * une région entière renvoie `null`, et proposer alors un exercice déjà à trois étoiles
   * ferait croire à une progression qui n'existe plus. Revenir à la carte est le bon geste —
   * c'est là que le rallumage de la région se voit (D51).
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  const region = paquet?.noeud.region ?? null;
  const pouvoirs = usePouvoirs(profil === null ? null : String(profil.id));
  const requeteMonde = useQuery({
    // MÊME CLÉ que la carte, le campement et le coffre. Une clé différente ferait deux
    // caches du même monde, et l'invalidation d'après-tentative n'en toucherait qu'un :
    // Gobi aurait grandi ici et pas là.
    queryKey: ['monde', profil === null ? null : String(profil.id)],
    queryFn: () => lireMonde(profil?.id as IdProfil),
    enabled: profil !== null
  });
  // Le référentiel des stades — MÊME CLÉ que le campement (`['monde', 'stades']`) : c'est le
  // même document, et deux clés en feraient deux lectures à faire diverger. On n'y lit que le
  // LIBELLÉ ; le stade lui-même est décidé par le serveur.
  const requeteStades = useQuery({
    queryKey: ['monde', 'stades'],
    queryFn: async () => {
      const reponse = await fetch(urlAsset('monde/gobi-stades.json'), {
        headers: { Accept: 'application/json' }
      });
      if (!reponse.ok) throw new Error('Référentiel des stades introuvable.');
      return stadesDuDocument((await reponse.json()) as unknown);
    }
  });

  const requeteProgression = useQuery({
    queryKey: ['progression', profil?.id],
    queryFn: () => lireProgression(profil?.id as IdProfil),
    enabled: profil !== null
  });

  const requeteRegions = useQuery({
    queryKey: ['monde', 'regions'],
    queryFn: async () => {
      const reponse = await fetch(urlAsset('monde/regions.json'), {
        headers: { Accept: 'application/json' }
      });
      if (!reponse.ok) throw new Error('Référentiel des régions introuvable.');
      return regionsDuDocument((await reponse.json()) as unknown);
    },
    enabled: requeteMonde.data !== undefined
  });

  // La référence est prise AVANT l'invalidation du POST. Sans monde antérieur en cache, il n'y
  // a rien à comparer : mieux vaut ne rien annoncer que raconter une ouverture supposée.
  const refMondeAvant = useRef<EtatMonde | null>(null);
  if (refMondeAvant.current === null && requeteMonde.data !== undefined) {
    refMondeAvant.current = requeteMonde.data;
  }
  const regionsOuvertesMaintenant = regionsNouvellementOuvertes(
    refMondeAvant.current,
    requeteMonde.data ?? null
  );
  const nomsRegionsOuvertes = regionsOuvertesMaintenant
    .map((code) => requeteRegions.data?.find((region) => String(region.region) === code)?.libelle)
    .filter((libelle): libelle is string => libelle !== undefined);

  const rangDansSortie = useMemo(
    () =>
      sortie === null || paquet === null
        ? -1
        : sortie.etapes.findIndex((etape) => etape.noeud === paquet.noeud.id),
    [sortie, paquet]
  );
  const finDeSortie =
    sortie !== null && rangDansSortie >= 0 && rangDansSortie === sortie.etapes.length - 1;

  const suivant = useMemo((): IdNoeud | null => {
    if (sortie !== null && rangDansSortie >= 0) {
      return sortie.etapes[rangDansSortie + 1]?.noeud ?? null;
    }
    if (paquet === null || region === null || requeteMonde.data === undefined) return null;
    const laRegion = requeteMonde.data.carte.regions.find((une) => une.region === region);
    if (laRegion === undefined) return null;
    // Le nœud qu'on vient de finir compte comme fait, même si la progression du serveur n'est
    // pas encore revenue : sans ça, le bouton reproposerait l'exercice qu'on quitte.
    const faits = new Set(
      (requeteProgression.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud))
    );
    faits.add(String(paquet.noeud.id));
    return noeudSuivant(laRegion.noeuds, faits, paquet.noeud.id);
  }, [sortie, rangDansSortie, paquet, region, requeteMonde.data, requeteProgression.data]);

  const progressionRegionale = useMemo(() => {
    if (paquet === null || region === null || requeteMonde.data === undefined) return null;
    const laRegion = requeteMonde.data.carte.regions.find((une) => une.region === region);
    if (laRegion === undefined) return null;
    const faits = new Set((requeteProgression.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud)));
    faits.add(String(paquet.noeud.id));
    return {
      termines: laRegion.noeuds.filter((noeud) => faits.has(String(noeud))).length,
      total: laRegion.noeuds.length,
    };
  }, [paquet, region, requeteMonde.data, requeteProgression.data]);

  // Une sortie peut être clôturée avant d'avoir parcouru toute la région. Dans ce cas, le
  // bouton « Au campement » ne doit pas être la seule issue : l'enfant doit pouvoir reprendre
  // immédiatement au premier nœud inédit, sans repasser par une pastille qui pouvait composer
  // un exercice déjà vu.
  const repriseRegionale = useMemo(() => {
    if (region === null || requeteMonde.data === undefined) return null;
    const laRegion = requeteMonde.data.carte.regions.find((une) => une.region === region);
    if (laRegion === undefined) return null;
    const faits = new Set((requeteProgression.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud)));
    faits.add(String(paquet?.noeud.id ?? ''));
    return repriseDeRegion(laRegion.noeuds, faits);
  }, [region, paquet, requeteMonde.data, requeteProgression.data]);

  /** Les exercices de la région que l'enfant n'a jamais réussis, dans l'ordre de la région. */
  const resteAFaire = useMemo((): readonly IdNoeud[] => {
    const laRegion = requeteMonde.data?.carte.regions.find((une) => une.region === region);
    const faits = new Set((requeteProgression.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud)));
    faits.add(String(paquet?.noeud.id ?? ''));
    return (laRegion?.noeuds ?? []).filter((noeud) => !faits.has(String(noeud)));
  }, [region, paquet, requeteMonde.data, requeteProgression.data]);

  const nomRegion =
    requeteRegions.data?.find((une) => String(une.region) === String(region))?.libelle ??
    String(region ?? 'la région');
  const petitTour = estLePetitTour(sortie);
  const continuerRegion =
    finDeSortie && !petitTour && progressionRegionale !== null && progressionRegionale.termines < progressionRegionale.total
      ? repriseRegionale?.noeud ?? null
      : null;
  // La fête du lieu ne vient qu'une fois : quand cet exercice, réussi pour la première fois, finit le lieu.
  // Avant l'accusé, la progression ne compte pas encore cette partie ; après, elle la compte.
  const partiesDeCetExercice = requeteProgression.data?.find((ligne) => ligne.noeud === paquet?.noeud.id && ligne.etoiles > 0)?.nbTentatives ?? 0;
  const partiesAvant = useRef<number | null>(null);
  if (partiesAvant.current === null && requeteProgression.data !== undefined && !dejaEnvoyee) partiesAvant.current = partiesDeCetExercice;
  const dejaReussi = journalise && dejaEnvoyee ? partiesDeCetExercice > 1 : (partiesAvant.current ?? partiesDeCetExercice) > 0;
  const regionTerminee = regionEstTerminee(progressionRegionale) && !dejaReussi;
  // T02, décision du parent du 18 déc. 2026 : « Campement ou carte ». Une sortie qui visait une
  // région ENTIÈREMENT faite ne se recompose plus : ce serait une sortie de révision. La région
  // visée peut être une autre que celle du nœud (sortie de préparation) : on regarde la sienne.
  const regionVisee = sortie?.regionObjectif === undefined ? null : String(sortie.regionObjectif);
  const regionViseeTerminee = useMemo(() => {
    if (regionVisee === null || requeteMonde.data === undefined || requeteMonde.data === null) return false;
    const laRegion = requeteMonde.data.carte.regions.find((une) => String(une.region) === regionVisee);
    if (laRegion === undefined) return false;
    const faits = new Set((requeteProgression.data ?? []).filter((ligne) => ligne.etoiles > 0).map((ligne) => String(ligne.noeud)));
    faits.add(String(paquet?.noeud.id ?? ''));
    return regionEstTerminee({
      termines: laRegion.noeuds.filter((noeud) => faits.has(String(noeud))).length,
      total: laRegion.noeuds.length,
    });
  }, [regionVisee, paquet, requeteMonde.data, requeteProgression.data]);
  const recomposerLaSortie = finDeSortie && regionVisee !== null && !regionViseeTerminee;
  const compagnonRallie = regionTerminee
    ? requeteMonde.data?.compagnons.find(
        (compagnon) => compagnon.region === region && compagnon.rallieLe !== null
      ) ?? null
    : null;
  const objetRapporte = regionTerminee
    ? requeteMonde.data?.campement.find(
        (objet) => objet.region === region && objet.placeLe !== null
      ) ?? null
    : null;

  /**
   * ══════════════════════════════════════════════════════════════════════════════════════════
   * R6 — « quand on gagne assez de point et que tu dis goby a évolué, montre la goby, fait une
   * petite animation de transition »
   *
   * Gobi évolue en dix stades (D43), et son évolution est le SEUL moment du jeu où le compagnon
   * change. Elle passait entièrement inaperçue : le stade s'écrivait en base, la carte le
   * montrait au prochain passage, et rien ne le célébrait. Pire, `EcranRecompense` n'invalidait
   * que la progression après le POST — donc l'écran gardait le Gobi d'AVANT, et le changement
   * ne pouvait même pas être observé.
   *
   * ── COMMENT LE CHANGEMENT EST DÉTECTÉ, SANS RIEN INVENTER ─────────────────────────────────
   * La référence retient le PREMIER stade vu, c'est-à-dire celui d'avant l'enregistrement : la
   * requête du monde est déjà en cache quand on arrive ici, depuis la carte. Le POST invalide
   * ensuite `['monde']`, la requête revient, et si le stade a changé c'est que Gobi a grandi.
   *
   * Aucun calcul dupliqué : le stade est décidé par le serveur (`stadeApresFormes`, une
   * fonction des formes collectées) et l'écran ne fait que COMPARER. Le recalculer ici serait
   * la seconde source de vérité que le projet refuse partout ailleurs.
   * ══════════════════════════════════════════════════════════════════════════════════════════
   */
  const stadeCourant = requeteMonde.data?.gobi.stade ?? null;
  const refStadeAvant = useRef<string | null>(null);
  if (refStadeAvant.current === null && stadeCourant !== null) {
    refStadeAvant.current = stadeCourant;
  }
  const [evolutionVue, fixerEvolutionVue] = useState(false);
  const evolution =
    stadeCourant !== null &&
    refStadeAvant.current !== null &&
    stadeCourant !== refStadeAvant.current &&
    !evolutionVue
      ? { avant: refStadeAvant.current, apres: stadeCourant }
      : null;

  const [chargementSuivant, fixerChargementSuivant] = useState(false);
  const allerAuSuivant = useCallback((): void => {
    if (suivant === null) return;
    effacerParticules();
    fixerChargementSuivant(true);
    void lirePaquetNoeud(suivant)
      .then((paquetSuivant) => {
        if (!estToujoursLaTentative()) return;
        magasin.getState().demarrerNoeud(paquetSuivant);
      })
      .catch(() => {
        if (!estToujoursLaTentative()) return;
        // Un nœud qu'on n'arrive pas à charger ne laisse jamais l'enfant sur un bouton mort :
        // on le ramène à la carte, d'où tout reste atteignable.
        fixerChargementSuivant(false);
        magasin.getState().naviguer('carte');
      });
  }, [suivant, magasin, estToujoursLaTentative]);

  const continuerLaRegion = useCallback((): void => {
    if (recomposerLaSortie && regionVisee !== null && profil !== null) {
      effacerParticules();
      fixerChargementSuivant(true);
      void composerSortie(profil.id, { region: regionVisee, compagnon: sortie?.compagnon ?? null })
        .then(async (plan) => {
          const premiere = plan.etapes[0];
          if (premiere === undefined) throw new Error('Sortie sans exercice.');
          const paquetSuivant = await lirePaquetNoeud(premiere.noeud);
          if (!estToujoursLaTentative()) return;
          magasin.getState().demarrerSortie(plan);
          magasin.getState().demarrerNoeud(paquetSuivant);
        })
        .catch(() => {
          if (!estToujoursLaTentative()) return;
          fixerChargementSuivant(false);
          magasin.getState().naviguer('carte');
        });
      return;
    }
    if (continuerRegion === null || region === null || sortie === null || profil === null) return;
    effacerParticules();
    fixerChargementSuivant(true);
    // T37 et T38 (19 déc. 2026) : ce bouton FERMAIT la sortie. Le compagnon choisi disparaissait, et
    // les exercices suivaient l'ordre brut de la région, deux voisins presque pareils d'affilée.
    void composerDansLaRegion(profil.id, region, sortie.compagnon, resteAFaire, sortie.composeeLe)
      .then(async (plan) => {
        const premiere = plan.etapes[0];
        if (premiere === undefined) throw new Error('Sortie sans exercice.');
        const paquetSuivant = await lirePaquetNoeud(premiere.noeud);
        if (!estToujoursLaTentative()) return;
        magasin.getState().demarrerSortie(plan);
        magasin.getState().demarrerNoeud(paquetSuivant);
      })
      .catch(() => {
        if (!estToujoursLaTentative()) return;
        fixerChargementSuivant(false);
        magasin.getState().naviguer('carte');
      });
  }, [continuerRegion, region, resteAFaire, magasin, estToujoursLaTentative, sortie, profil, recomposerLaSortie, regionVisee]);

  const terminerSortie = useCallback((): void => {
    effacerParticules();
    magasin.getState().cloreSortie();
    if (surFinSortie === undefined) {
      magasin.getState().naviguer('carte');
    } else {
      surFinSortie();
    }
  }, [magasin, surFinSortie]);

  return (
    <>
      {/* R6 — l'évolution passe DEVANT l'écran de récompense, elle ne s'y glisse pas au milieu.
          C'est le seul moment du jeu où le compagnon change ; le noyer entre les étoiles et la
          cascade le rendrait invisible une seconde fois. Un tap le referme (v2 § 8, « aucune
          animation bloquante »), et il ne revient pas — `evolutionVue` est à sens unique. */}
      {evolution === null ? null : (
        <EvolutionGobi
          avant={evolution.avant as never}
          apres={evolution.apres as never}
          libelle={
            (requeteStades.data ?? []).find((stade) => stade.code === evolution.apres)?.libelle ??
            'Gobi a changé'
          }
          animationsDesactivees={animationsDesactivees}
          surFin={() => {
            fixerEvolutionVue(true);
          }}
        />
      )}
    <main
      data-ecran="recompense"
      className="ecran-recompense"
      // Une seule valeur possible, aujourd'hui et toujours.
      data-fin="reussite"
      data-fin-region={regionTerminee ? 'oui' : 'non'}
      data-animations={animationsDesactivees ? 'non' : 'oui'}
      // L'accusé du serveur est arrivé et son gain est appliqué : ce qui doit être annoncé l'est.
      // Un test qui lit les paliers annoncés attend cet état, jamais une durée.
      data-tentative-envoyee={!journalise ? 'hors-journal' : dejaEnvoyee ? 'oui' : 'non'}
    >
      <section
        className="recompense-scene"
        data-scene-recompense={compagnonDeSortie === null ? 'gobi-joie' : 'compagnon-joie'}
        data-compagnon-recompense={compagnonDeSortie?.code ?? 'gobi'}
        aria-label={
          compagnonDeSortie === null
            ? 'Gobi fête ta réussite avec toi.'
            : `${compagnonDeSortie.libelle} fête ta réussite avec toi.`
        }
      >
        <div className="recompense-gobi" aria-hidden="true">
          <span className="recompense-eclat recompense-eclat--un">✦</span>
          <span className="recompense-eclat recompense-eclat--deux">✦</span>
          <span className="recompense-eclat recompense-eclat--trois">✦</span>
          {compagnonDeSortie === null ? (
            <PortraitDeGobi stade={stadeCourant} pouvoir={pouvoirs.gobi} />
          ) : (
            <SpriteCompagnon
              code={compagnonDeSortie.code}
              assetStatique={String(compagnonDeSortie.asset)}
              pouvoir={pouvoirs[compagnonDeSortie.code]}
              geste="bravo"
            />
          )}
        </div>

        <div className="recompense-texte" data-texte-recompense="immobile">
          <h1
            className="titre recompense-titre"
            data-victoire-region={regionTerminee ? 'oui' : 'non'}
          >
            {regionTerminee ? regionRallumee(nomRegion) : 'Bravo !'}
          </h1>

          <Etoiles
            acquises={nombreEtoiles}
            taille={96}
            animees={!animationsDesactivees}
            interEtoilesMs={paquet?.habillage.timings.interEtoilesMs ?? 180}
          />

          <p className="zone-lecture recompense-message">
            {regionTerminee
              ? `Tu as terminé tous les exercices : ${String(progressionRegionale?.total ?? 0)} sur ${String(progressionRegionale?.total ?? 0)} !`
              : nombreEtoiles === 2 && resume !== null && resume.aideUtilisee !== 'aucune' ? DEUX_ETOILES_AVEC_AIDE
              : FELICITATIONS[nombreEtoiles] ?? FELICITATIONS[1]}
          </p>
        </div>
      </section>

      {/* T33 — les cadeaux AVANT les boutons : sous le bilan, en tablette tenue droite, ils étaient
          hors de l'écran et rien ne disait de défiler. Une seule rangée, la nouvelle région comprise. */}
      {compagnonRallie === null && objetRapporte === null && nomsRegionsOuvertes.length === 0 ? null : (
        <section
          className="recompense-region-acquis"
          data-recompenses-region="oui"
          aria-label="Les cadeaux de la région"
        >
          {compagnonRallie === null ? null : (
            <CadeauRegion
              titre={compagnonRallie.libelle}
              annonce={`${compagnonRallie.libelle} rejoint ta bande !`}
              compagnon={String(compagnonRallie.code)}
              illustration={<img
                src={urlAsset(String(compagnonRallie.asset))}
                alt={compagnonRallie.libelle}
                draggable={false}
              />}
            />
          )}
          {objetRapporte === null ? null : (
            <CadeauRegion
              titre={objetRapporte.libelle}
              annonce={`${objetRapporte.libelle.charAt(0).toUpperCase()}${objetRapporte.libelle.slice(1)} rejoint le campement !`}
              objet={String(objetRapporte.code)}
              illustration={<DessinButin code={String(objetRapporte.code)} taille={112} />}
              illustrationFenetre={<DessinButin code={String(objetRapporte.code)} taille={240} />}
            />
          )}
          {nomsRegionsOuvertes.length === 0 ? null : (
            <CadeauRegion
              titre={nomsRegionsOuvertes.join(', ')}
              regions={nomsRegionsOuvertes.join('|')}
              illustration={<img src={urlAsset(IMAGE_MONDE_COULEURS)}
                alt="La carte du monde" draggable={false} />}
              annonce={nomsRegionsOuvertes.length === 1
                ? `Une nouvelle région s’ouvre : ${regionDansLaPhrase(nomsRegionsOuvertes[0] ?? '')} !`
                : `De nouvelles régions s’ouvrent : ${nomsRegionsOuvertes.map(regionDansLaPhrase).join(', ')} !`}
            />
          )}
        </section>
      )}

      {/* La continuité de jeu vient immédiatement après la célébration. Les explications sur les
          étoiles et les gains restent juste dessous, mais ne peuvent plus repousser l'action
          principale hors du premier écran sur téléphone ou tablette. */}
      <div className="actions-recompense" data-actions-recompense="oui">
        {messageVisible === null ? null : <p role="status" className="zone-lecture">
          {messageVisible}
        </p>}
        {messageVisible === null ? null : <button
          type="button"
          className="cible action-recompense"
          data-action="reessayer-sauvegarde"
          disabled={sauvegardeEnCours}
          onClick={() => { void sauvegarder(); }}
        >
          Réessayer la sauvegarde
        </button>}
        {suivant === null ? null : (
          <button
            type="button"
            className="cible action-recompense action-recompense--principale"
            data-action="exercice-suivant"
            data-noeud-suivant={String(suivant)}
            disabled={chargementSuivant || sauvegardeEnCours}
            onClick={() => agirApresSauvegarde(allerAuSuivant)}
          >
            {chargementSuivant ? 'On y va…' : 'On y va !'}
          </button>
        )}
        {continuerRegion === null && !recomposerLaSortie ? null : (
          <button
            type="button"
            className="cible action-recompense action-recompense--principale"
            data-action="continuer-region"
                        disabled={chargementSuivant || sauvegardeEnCours}
            onClick={() => agirApresSauvegarde(continuerLaRegion)}
          >
            {chargementSuivant ? 'On y va…' : recomposerLaSortie ? 'On y va !' : `Continuer ${regionDansLaPhrase(nomRegion)}`}
          </button>
        )}
        {finDeSortie || regionTerminee ? (
          <button
            type="button"
            className={`cible action-recompense${continuerRegion === null && !regionTerminee ? ' action-recompense--principale' : ''}`}
            data-action="fin-sortie"
            disabled={sauvegardeEnCours}
            onClick={() => agirApresSauvegarde(terminerSortie)}
          >
            Au campement !
          </button>
        ) : null}
        {regionTerminee ? null : (
          <button
            type="button"
            className={`cible action-recompense${suivant === null && !finDeSortie ? ' action-recompense--principale' : ''}`}
            disabled={sauvegardeEnCours}
            onClick={() => agirApresSauvegarde(rejouer)}
          >
            Encore une fois
          </button>
        )}
        <button
          type="button"
          data-action="voir-carte"
          data-attente={retourCarteEnAttente ? 'oui' : 'non'}
          aria-busy={retourCarteEnAttente}
          className={`cible action-recompense${regionTerminee ? ' action-recompense--principale' : ''}`}
          onClick={demanderRetourCarte}
        >
          Voir la carte
        </button>
      </div>

      <div className="recompense-bilan">
        {/* Fin de région : la fête et les cadeaux suffisent, le détail des étoiles et les jauges
            (« encore 35 exercices… ») restent pour les exercices ordinaires et le coffre. */}
        {resume === null || regionTerminee ? null : <DetailEtoiles resume={resume} />}
        <CascadeRecompense gain={dernierGain} avecJauges={!regionTerminee} />
      </div>
      {!petitTour ? null : <p className="zone-lecture recompense-progression" data-progression-tour={`${String(rangDansSortie + 1)}/${String(sortie?.etapes.length ?? 0)}`}>
        {finDeSortie ? 'Le petit tour est fini. Gobi est content\u00A0!' : `Exercice ${String(rangDansSortie + 1)} sur ${String(sortie?.etapes.length ?? 0)}\u00A0: c’est fait\u00A0!`}
      </p>}
      {progressionRegionale === null || regionTerminee || petitTour ? null : (
        <p
          className="zone-lecture recompense-progression"
          data-progression-regionale="oui"
        >
          <progress
            className="recompense-progression__barre"
            value={progressionRegionale.termines}
            max={progressionRegionale.total}
            aria-hidden="true"
          />
          {texteProgressionRegionale(
            finDeSortie,
            progressionRegionale.termines,
            progressionRegionale.total
          )}
          {String(Math.min(progressionRegionale.termines, progressionRegionale.total))}{' '}
          {Math.min(progressionRegionale.termines, progressionRegionale.total) === 1 ? 'exercice terminé' : 'exercices terminés'} sur{' '}
          {String(progressionRegionale.total)} dans {nomRegion === String(region) ? 'cette région' : regionDansLaPhrase(nomRegion)}.
        </p>
      )}

    </main>
    </>
  );
}
