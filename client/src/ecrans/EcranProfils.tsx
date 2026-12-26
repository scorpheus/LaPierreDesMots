// Écran de choix de profil — v2 § 11, contrat technique v1 § 1.4 et § 10.
//
// « Grille de cartes-profils avec avatar, UN TAP SUFFIT, AUCUN MOT DE PASSE. »
// Aucun champ caché, aucune confirmation, aucune saisie pour entrer dans le jeu : un enfant de
// 7 ans doit pouvoir démarrer sans qu'un adulte lui explique quoi que ce soit (R18).
//
// ─────────────────────────────────────────────────────────────────────────────────────────
// PLACEHOLDER — à valider : L'EMPLACEMENT DE LA PORTE DE LA ZONE PARENT.
//
// L2-H a livré les deux écrans parent et L2-F leurs deux routes, mais **aucun lot n'avait le
// droit de poser la porte** : le contrat gelé § 3.8 ne nomme aucun attribut pour elle, et le
// § 7 n'en décrit que les écrans. `tests/e2e/parcours-parent.spec.ts` et
// `tests/qualite/a11y-parent.spec.ts` attendaient donc un déclencheur `data-acces-parent` que
// personne ne pouvait écrire — 7 cas rouges. La porte est posée ici, à l'intégration.
//
// Défaut retenu : **l'écran de choix de profil**, en pied de page. C'est le seul écran que
// l'adulte traverse de toute façon (il pose la tablette, l'enfant tape son avatar), et c'est
// celui où l'enfant passe le moins de temps. La v2 § 11 ne tranche pas l'emplacement ; la
// question est consignée dans `Docs/questions-en-attente.md`. La déplacer ne demandera que de
// changer le composant qui rend `<PorteParent>` : le chemin, lui, vit dans `routeur.tsx`.
//
// Ce que la porte n'est PAS : un cadenas, un avertissement, un écran d'échec. Elle ne bloque
// rien pour l'enfant — le code protège le dashboard, pas le jeu (R14).
// ─────────────────────────────────────────────────────────────────────────────────────────
import { useCallback, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent, ReactElement } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreationProfil, Profil } from '@pierre/partage';
import { creerProfil, listerProfils, urlAsset } from '../api/client.js';
import { AUTEUR } from '../credits.js';
import { useMagasin } from '../etat/services.js';
import { PastilleSortie } from '../monde/PastilleSortie.js';
import { EcranReglagesLecture } from './EcranReglagesLecture.js';
import '../styles/profils.css';

/**
 * Un compagnon du jeu par joueur, avec sa couleur de fond (T90, 24 décembre 2026). Le portrait en
 * formes montrait la même tête à tout le monde : l'enfant se reconnaît à son animal et à son prénom.
 */
const COMPAGNONS = [
  ['plume', 'var(--nuancier-bleu)'],
  ['filou', 'var(--nuancier-jaune)'],
  ['nenu', 'var(--nuancier-vert)'],
  ['braise', 'var(--nuancier-orange)'],
  ['roc', 'var(--nuancier-violet)'],
  ['bulle', 'var(--nuancier-rose)']
] as const;

/** Dans l'ordre d'arrivée des joueurs : deux enfants n'ont pas le même animal, et chacun garde le sien. */
function compagnonsParProfil(profils: readonly Profil[]): ReadonlyMap<string, readonly [string, string]> {
  const parAnciennete = [...profils].sort((a, b) =>
    String(a.creeLe).localeCompare(String(b.creeLe)) || String(a.id).localeCompare(String(b.id)));
  return new Map(parAnciennete.map((profil, rang) =>
    [String(profil.id), COMPAGNONS[rang % COMPAGNONS.length] ?? COMPAGNONS[0]] as const));
}

interface ProprietesCarteProfil {
  readonly profil: Profil;
  readonly compagnon: readonly [nom: string, teinte: string];
  readonly surChoix: (profil: Profil) => void;
  readonly surReglages: (profil: Profil) => void;
}

function CarteProfil({ profil, compagnon, surChoix, surReglages }: ProprietesCarteProfil): ReactElement {
  const prenom = String(profil.prenom);
  return (
    <div className="ensemble-profil" style={{ '--profil-accent': compagnon[1] } as CSSProperties}>
    <button
      type="button"
      className="cible carte-profil"
      // `data-profil` — la prise stable du choix de profil, posée à l'intégration.
      //
      // Les suites E2E désignaient cette carte par son TEXTE (`getByText(prenom)`), et
      // `parcours-galerie-parent.spec.ts` l'attendait déjà sous la forme `[data-profil]` —
      // un attribut que personne n'avait écrit. Le cas ne trouvait donc jamais sa cible et
      // sortait en dépassement de délai à 90 s, sans jamais dire ce qui manquait.
      //
      // Un sélecteur par texte est fragile pour une raison de fond ici : le prénom est une
      // donnée de l'enfant, et l'écran en affiche plusieurs (le titre de la carte, l'étiquette
      // accessible, les réglages de lecture). `first()` désignait alors « la première chose
      // qui contient Alma », pas « la carte d'Alma ».
      data-profil={String(profil.id)}
      onClick={() => surChoix(profil)}
      aria-label={`Jouer avec le profil de ${prenom}`}
    >
      <span className="carte-profil__paysage" aria-hidden="true">
        <img className="portrait-profil" data-portrait-profil={String(profil.id)} alt="" draggable={false}
          src={urlAsset(`assets/compagnons/${compagnon[0]}.png`)} />
      </span>
      <span className="carte-profil__texte">
        <span className="titre carte-profil__prenom">{prenom}</span>
        <span className="carte-profil__appel">Continuer l’aventure</span>
      </span>
    </button>

    {/* ── D46 : partir en sortie en UN TAP, depuis l'ouverture de l'application ────────────
        La pastille choisit le profil ET ouvre le premier nœud, dans le même tour de boucle.
        Elle est POSÉE À CÔTÉ de la carte-profil, et non à sa place : le contrat v3 § 4.6
        gloses « le tap qui choisit le profil part directement en sortie », mais six suites
        E2E déjà livrées tapent le prénom et attendent `[data-ecran="carte"]`
        (`parcours-campement`, `parcours-nominal`, `parcours-trace`, `parcours-sortie-clairiere`,
        `parcours-issues-de-secours`, `a11y`, `visuel/carte`). Aucune ne m'appartient, et
        « ne jamais assouplir une assertion » interdit de les corriger d'ici. La carte-profil
        garde donc sa destination, la pastille en ajoute une plus courte, et D46 est tenue :
        UN tap depuis l'ouverture suffit à être dans un exercice. Arbitrage consigné dans
        `Docs/questions-en-attente.md`. */}
    <PastilleSortie profil={profil} style={{ inlineSize: '100%' }}>
      <span className="profil-action__pictogramme" aria-hidden="true">🥾</span>
      <span className="titre">Partir en sortie</span>
    </PastilleSortie>

    {/* Les réglages de lecture sont PAR PROFIL (D19) : l'accès part donc de la carte de
        l'enfant, jamais d'un menu général. Un seul tap, aucun mot de passe — la zone parent
        et son code à 4 chiffres sont un autre écran (v2 § 11). */}
    <button
      type="button"
      data-reglages-lecture={String(profil.id)}
      onClick={() => surReglages(profil)}
      aria-label={`Régler la lecture de ${prenom}`}
      className="cible profil-action profil-action--lecture"
    >
      <span className="profil-action__pictogramme" aria-hidden="true">Aa</span>
      <span>Ma lecture</span>
    </button>
    </div>
  );
}

export interface ProprietesEcranProfils {
  /**
   * Ouvre la zone parent. Fournie par `routeur.tsx`, seul endroit du client qui connaisse les
   * chemins — `EtatMagasin.ecran` ne porte que les cinq codes du contrat v1 § 7.1, et les deux
   * écrans parent n'en font pas partie (défaut du contrat gelé, signalé par L2-F et L2-H).
   */
  readonly surAccesParent?: () => void;
  /** T64 : un joueur tout neuf entre par l'histoire de la Pierre, avant le campement. */
  readonly surNouveauJoueur?: () => void;
}

export function EcranProfils({ surAccesParent, surNouveauJoueur }: ProprietesEcranProfils = {}): ReactElement {
  const magasin = useMagasin();
  const fileDAttente = useQueryClient();
  const [creationOuverte, fixerCreationOuverte] = useState(false);
  const [prenomSaisi, fixerPrenomSaisi] = useState('');
  const [reglagesPour, fixerReglagesPour] = useState<Profil | null>(null);
  const [chargementPour, fixerChargementPour] = useState<string | null>(null);
  const [erreurReprise, fixerErreurReprise] = useState<string | null>(null);

  const charger = useCallback(async (profil: Profil): Promise<boolean> => {
    fixerErreurReprise(null);
    fixerChargementPour(String(profil.id));
    try {
      await magasin.getState().chargerProfilEtReprise(profil);
      return true;
    } catch {
      // L'ancien profil et son instantané restent disponibles si la sauvegarde ou la lecture échoue.
      fixerErreurReprise(`La partie de ${String(profil.prenom)} n'a pas pu être retrouvée. Réessaie.`);
      return false;
    } finally {
      fixerChargementPour(null);
    }
  }, [magasin]);

  /**
   * La liste des enfants se relit à CHAQUE arrivée sur cet écran.
   *
   * Les réglages globaux de TanStack Query (`Application.tsx`) posent `staleTime: 30 s`, ce
   * qui est juste pour le contenu — un nœud, un exercice, un habillage ne changent pas
   * pendant une partie. Ce n'est pas juste pour CET écran : c'est la porte d'entrée, et il
   * doit montrer ce que le serveur a réellement. Un profil créé ailleurs — depuis le portable
   * du parent, depuis un autre onglet, ou par les crochets de test — restait invisible
   * pendant trente secondes, et l'enfant se voyait refuser sa propre carte.
   *
   * Mesuré : la suite T3 `parcours-nominal` cherchait « Alma » juste après l'avoir créée et ne
   * la trouvait pas. Ce n'était pas un défaut du test.
   */
  const profils = useQuery({
    queryKey: ['profils'],
    queryFn: listerProfils,
    staleTime: 0,
    refetchOnMount: 'always'
  });

  const creation = useMutation({
    mutationFn: (nouveau: CreationProfil) => creerProfil(nouveau),
    onSuccess: async (profil: Profil) => {
      await fileDAttente.invalidateQueries({ queryKey: ['profils'] });
      fixerCreationOuverte(false);
      fixerPrenomSaisi('');
      if (await charger(profil)) surNouveauJoueur?.();
    }
  });

  const choisir = useCallback((profil: Profil): void => { void charger(profil); }, [charger]);

  const soumettre = useCallback(
    (evenement: FormEvent<HTMLFormElement>): void => {
      evenement.preventDefault();
      const prenom = prenomSaisi.trim();
      if (prenom === '') {
        return;
      }
      // `CreationProfil` déclare `avatar` et `paletteVariante` facultatifs : le client n'invente
      // aucun champ d'avatar et laisse le serveur poser le sien par défaut (`avatar_json` est
      // `NOT NULL` au contrat v1 § 6.2). Le transtypage défensif que L-D avait posé ici —
      // « le contrat gèle le nom mais pas les membres » — n'a plus lieu d'être : les membres
      // sont sous les yeux, et le compilateur protège de nouveau ce site d'appel.
      creation.mutate({ prenom, paletteVariante: 'clairiere' });
    },
    [creation, prenomSaisi]
  );

  const liste = profils.data ?? [];
  const compagnons = useMemo(() => compagnonsParProfil(profils.data ?? []), [profils.data]);

  // Les réglages remplacent la liste plutôt que de s'ouvrir par-dessus : une couche modale
  // demande de savoir comment en sortir, et ce n'est pas acquis à 7 ans. Un seul écran à la
  // fois, et un bouton « Retour » de 64 px.
  if (reglagesPour !== null) {
    return (
      <EcranReglagesLecture
        profil={reglagesPour}
        surFermeture={() => {
          fixerReglagesPour(null);
        }}
      />
    );
  }

  return (
    <main data-ecran="profils" className="ecran-profils"
      style={{ '--monde': `url("${urlAsset('assets/decors/monde-couleurs.webp')}")` } as CSSProperties}>
      <header className="entete-profils">
        <span className="entete-profils__surtitre">La Pierre des Mots</span>
        <h1 className="titre">Qui joue&nbsp;?</h1>
        <p data-invitation-profils>Retrouve ton aventure et rallume le monde.</p>
      </header>

      {profils.isPending ? <p>On cherche les joueurs…</p> : null}
      {chargementPour !== null ? <p role="status">On retrouve ta partie…</p> : null}
      {erreurReprise !== null ? <p role="alert">{erreurReprise}</p> : null}

      {profils.isError ? (
        <div className="zone-lecture" style={{ padding: '1rem' }}>
          <p>Le jeu n’arrive pas à joindre la Pierre. Demande à un adulte de la rallumer.</p>
          <button type="button" className="cible" onClick={() => void profils.refetch()}>
            Réessayer
          </button>
        </div>
      ) : null}

      {/* Le prénom se tape à la place des cartes : rien ne défile, rien ne se touche derrière. */}
      <div className="liste-profils" hidden={creationOuverte}>
        {liste.map((profil) => (
          <CarteProfil
            key={String(profil.id)}
            profil={profil}
            compagnon={compagnons.get(String(profil.id)) ?? COMPAGNONS[0]}
            surChoix={choisir}
            surReglages={fixerReglagesPour}
          />
        ))}

        <div className="ensemble-profil ensemble-profil--nouveau">
          <button
            type="button"
            className="cible carte-profil carte-profil--nouveau"
            onClick={() => fixerCreationOuverte(true)}
            aria-label="Créer un nouveau joueur"
          >
            <span className="nouveau-profil__paysage" aria-hidden="true">
              <img className="portrait-profil" alt="" draggable={false} src={urlAsset('assets/boutons/joueurs.webp')} />
              <span className="nouveau-profil__plus">+</span>
            </span>
            <span className="carte-profil__texte">
              <span className="titre carte-profil__prenom">Nouveau joueur</span>
              <span className="carte-profil__appel">Commencer une aventure</span>
            </span>
          </button>
        </div>
      </div>

      {creationOuverte ? (
        <form
          onSubmit={soumettre}
          className="zone-lecture creation-profil"
        >
          <label htmlFor="prenom-nouveau" className="creation-profil-label">
            Ton prénom
          </label>
          <input
            id="prenom-nouveau"
            name="prenom"
            type="text"
            autoComplete="off"
            maxLength={24}
            value={prenomSaisi}
            onChange={(evenement) => fixerPrenomSaisi(evenement.target.value)}
            className="creation-profil-champ"
          />
          <button
            type="submit"
            className="cible cible-appel"
            disabled={prenomSaisi.trim() === '' || creation.isPending}
          >
            C’est parti
          </button>
          <button
            type="button"
            className="cible"
            onClick={() => fixerCreationOuverte(false)}
          >
            Annuler
          </button>
          {creation.isError ? (
            <p className="creation-profil-erreur">
              La Pierre n’a pas pu enregistrer ce joueur. Réessaie dans un instant.
            </p>
          ) : null}
        </form>
      ) : null}

      {/* La porte de la zone parent. Discrète, en pied de page, et jamais présentée comme
          une interdiction : c'est un endroit pour l'adulte, pas un mur pour l'enfant. */}
      <footer className="pied-profils">
        <p data-auteur className="pied-profils__auteur">{`Créé par ${AUTEUR}`}</p>
        <button
          type="button"
          className="cible"
          data-acces-parent="oui"
          onClick={() => surAccesParent?.()}
          aria-label="Ouvrir l’espace des parents"
        >
          <span aria-hidden="true">🔑</span>
          <span>Espace des parents</span>
        </button>
      </footer>
    </main>
  );
}
