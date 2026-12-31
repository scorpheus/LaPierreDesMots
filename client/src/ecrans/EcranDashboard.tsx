/**
 * La page des parents (T108), dessin validé le 31 décembre 2026.
 *
 * Elle répond d'abord à trois questions : combien de temps, qu'est-ce qui avance, qu'est-ce qu'on
 * revoit ensemble. Les données complètes restent, repliées dans « Réglages ».
 *
 * Cet écran est hors du monde de l'enfant : il ne connaît ni le magasin ni les routes, il reçoit
 * des rappels. L'onglet est un état local, pour ne rien ajouter à l'historique du navigateur.
 */
import { useState } from 'react';
import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { IdNoeud, IdProfil, Profil } from '@pierre/partage';
import type { CodeChemin } from '@pierre/partage/mathematiques';
import type { RapportReinitialisation, RapportSuppressionProfil } from '@pierre/partage/parent';
import { fermerZoneParent, lireSuiviParent, urlAsset } from '../api/client.js';
import { CestQuoi } from '../mathematiques/explications/CestQuoi.js';
import type { CodeNotion } from '../mathematiques/explications/notions.js';
import { EssaiDuJeu, Essayer, type CodeEssai } from '../parent/page/Essayer.js';
import { Francais } from '../parent/page/Francais.js';
import { Maths } from '../parent/page/Maths.js';
import { Reglages } from '../parent/page/Reglages.js';
import { Semaine } from '../parent/page/Semaine.js';
import { EcranReglagesLecture } from './EcranReglagesLecture.js';
import '../styles/parent.css';
import '../styles/page-parents.css';

export interface ProprietesEcranDashboard {
  readonly profil: IdProfil;
  readonly prenom?: string;
  /** Le profil entier : sans lui, ni essais du jeu ni réglages de lecture. */
  readonly joueur?: Profil;
  /** Referme la zone parent et rend la main au jeu. */
  readonly surSortie: () => void;
  readonly surChangerEnfant?: () => void;
  /** Ouvre un exercice dans la partie de l'enfant. Refuse sa promesse s'il ne s'ouvre pas. */
  readonly surJouer?: (noeud: IdNoeud) => Promise<void>;
  readonly surJouerMaths?: (chemin: CodeChemin) => Promise<void>;
  /** Le catalogue, où un exercice se lance sans rien noter. */
  readonly surGaleriePleinEcran?: () => void;
  /** La visite des écrans du jeu. */
  readonly surAllerVisite?: () => void;
  /** Le compte n'existe plus : l'hôte sait où aller. */
  readonly surProfilSupprime?: (rapport: RapportSuppressionProfil) => void;
  /** L'hôte relit le profil après l'effacement avant d'autoriser un nouveau départ. */
  readonly surProfilReinitialise?: (rapport: RapportReinitialisation) => void | Promise<void>;
}

const ONGLETS = [['semaine', 'La semaine'], ['francais', 'Le français'], ['maths', 'Les maths'], ['essayer', 'Essayer'], ['reglages', 'Réglages']] as const;
type Onglet = (typeof ONGLETS)[number][0];

export function EcranDashboard({
  profil, prenom = 'ton enfant', joueur, surSortie, surChangerEnfant, surJouer, surJouerMaths, surGaleriePleinEcran, surAllerVisite, surProfilSupprime, surProfilReinitialise,
}: ProprietesEcranDashboard): ReactElement {
  const [onglet, fixerOnglet] = useState<Onglet>('semaine');
  const [notion, fixerNotion] = useState<CodeNotion | null>(null);
  const [plein, fixerPlein] = useState<CodeEssai | 'lecture' | null>(null);
  const [refus, fixerRefus] = useState(false);
  const suivi = useQuery({ queryKey: ['parent', 'suivi', String(profil)], queryFn: () => lireSuiviParent(profil) });

  if (joueur !== undefined && plein !== null) {
    const revenir = (): void => { fixerPlein(null); };
    return plein === 'lecture' ? <EcranReglagesLecture profil={joueur} surFermeture={revenir} /> : <EssaiDuJeu depart={plein} profil={joueur} surRetour={revenir} />;
  }

  // Le jeton meurt avec l'écran : revenir demandera le code.
  const sortir = (): void => { fermerZoneParent(); surSortie(); };
  const lancer = (ouverture: Promise<void> | undefined): void => {
    fixerRefus(false);
    void ouverture?.catch(() => { fixerRefus(true); });
  };
  const actions = {
    prenom, surExpliquer: fixerNotion,
    surJouer: (noeud: string) => { lancer(surJouer?.(noeud as IdNoeud)); },
    surJouerMaths: (chemin: CodeChemin) => { lancer(surJouerMaths?.(chemin)); },
  };
  const Panneau = onglet === 'semaine' ? Semaine : onglet === 'francais' ? Francais : onglet === 'maths' ? Maths : null;

  return (
    <main data-ecran="dashboard" data-parent="dashboard" className="page-parents">
      <header className="pp-haut">
        <div className="pp-large">
          <div className="pp-titre">
            <img src={urlAsset('assets/gobi/stades/stade-10.webp')} alt="" />
            <h1>{prenom}</h1>
            {surChangerEnfant === undefined ? null : <button type="button" className="cible" data-changer-enfant="oui" onClick={surChangerEnfant}>Changer d’enfant</button>}
            <button type="button" className="cible" data-fermer-parent="oui" aria-label="Fermer la page des parents" onClick={sortir}>Fermer</button>
          </div>
          <div className="pp-onglets" role="tablist" aria-label="Page des parents">
            {ONGLETS.map(([code, libelle]) => (
              <button key={code} type="button" role="tab" id={`onglet-${code}`} className="cible" aria-selected={onglet === code} aria-controls={onglet === code ? `panneau-${code}` : undefined}
                data-onglet-parent={code} data-onglet-actif={onglet === code ? 'oui' : 'non'} onClick={() => { fixerOnglet(code); fixerRefus(false); }}>{libelle}</button>
            ))}
          </div>
        </div>
      </header>
      <div className="pp-large pp-corps" role="tabpanel" id={`panneau-${onglet}`} aria-labelledby={`onglet-${onglet}`}>
        {refus ? <p className="pp-refus" role="alert">L’exercice ne s’ouvre pas pour le moment. Réessaie dans un instant.</p> : null}
        {onglet === 'essayer' ? <Essayer prenom={prenom} surEssai={joueur === undefined ? undefined : fixerPlein} surExercices={surGaleriePleinEcran} surMoments={surAllerVisite} /> : null}
        {onglet === 'reglages' ? <Reglages profil={profil} prenom={prenom} surLecture={joueur === undefined ? undefined : () => { fixerPlein('lecture'); }}
          surChanger={surChangerEnfant} surSortie={sortir} surProfilSupprime={surProfilSupprime} surProfilReinitialise={surProfilReinitialise} /> : null}
        {Panneau === null ? null : suivi.data !== undefined ? <Panneau suivi={suivi.data} {...actions} />
          : suivi.isError ? (
            <section><p>Les données n’arrivent pas. Vérifie que la Pierre tourne, puis réessaie.</p>
              <div className="pp-rang"><button type="button" className="cible" onClick={() => { void suivi.refetch(); }}>Réessayer</button></div></section>)
            : <p role="status">On rassemble les données…</p>}
      </div>
      {notion === null ? null : <CestQuoi key={notion} depart={notion} surFermer={() => { fixerNotion(null); }} />}
    </main>
  );
}
