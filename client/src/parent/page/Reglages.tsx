/** Dernier onglet : ce qu'on change, puis, repliés, les gestes rares et les données complètes. */
import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IdExercice, IdProfil } from '@pierre/partage';
import type { DecisionRelecture, RapportReinitialisation, RapportSuppressionProfil } from '@pierre/partage/parent';
import { lireDashboardParent, lireEtatProfilParent, trancherRelectureContenu } from '../../api/client.js';
import { EtatStockagePwa } from '../../pwa/EtatStockagePwa.js';
import { PanneauMiseAJourPwa } from '../../pwa/MiseAJourPwa.js';
import { SauvegardePwa } from '../../pwa/SauvegardePwa.js';
import { BoutonExport } from '../BoutonExport.js';
import { CarteCouverture } from '../CarteCouverture.js';
import { CourbeLatence } from '../CourbeLatence.js';
import { CreditsJeu } from '../CreditsJeu.js';
import { EtatProfil } from '../EtatProfil.js';
import { FileRelecture } from '../FileRelecture.js';
import { ReglagesParent } from '../ReglagesParent.js';
import { ReinitialiserProfil } from '../ReinitialiserProfil.js';
import { SuiviMathematiques } from '../SuiviMathematiques.js';
import { SupprimerProfil } from '../SupprimerProfil.js';
import { TopConfusions } from '../TopConfusions.js';

/** Le contenu ne se monte qu'une fois ouvert : personne ne paie un calcul qu'il ne regarde pas. */
function Repli({ code, titre, children }: { readonly code: string; readonly titre: string; readonly children: ReactNode }): ReactElement {
  const [ouvert, fixerOuvert] = useState(false);
  return (
    <details className="pp-repli" data-repli={code} onToggle={(e) => { fixerOuvert(e.currentTarget.open); }}>
      <summary>{titre}</summary>
      {ouvert ? <div className="panneau-parent">{children}</div> : null}
    </details>
  );
}

function Attente({ requete, quoi }: { readonly requete: { readonly isPending: boolean; readonly isError: boolean; readonly refetch: () => unknown }; readonly quoi: string }): ReactElement | null {
  if (requete.isPending) return <p className="parent-message" role="status">On rassemble les données…</p>;
  return !requete.isError ? null : (
    <div className="parent-notice"><p className="parent-message">{quoi} n’arrivent pas. Vérifie que la Pierre tourne, puis réessaie.</p>
      <button type="button" className="cible" onClick={() => { void requete.refetch(); }}>Réessayer</button></div>
  );
}

function DonneesCompletes({ profil }: { readonly profil: IdProfil }): ReactElement {
  const file = useQueryClient();
  const dashboard = useQuery({ queryKey: ['parent', 'dashboard', String(profil)], queryFn: () => lireDashboardParent(profil) });
  const etat = useQuery({ queryKey: ['parent', 'etat-profil', String(profil)], queryFn: () => lireEtatProfilParent(profil) });
  const relecture = useMutation({
    mutationFn: ({ exercice, decision }: { readonly exercice: IdExercice; readonly decision: DecisionRelecture }) => trancherRelectureContenu(exercice, decision),
    onSuccess: () => { void file.invalidateQueries({ queryKey: ['parent', 'dashboard', String(profil)] }); },
  });
  const resume = dashboard.data;
  return (
    <>
      <BoutonExport profil={profil} />
      <Attente requete={dashboard} quoi="Les données" />
      {resume === undefined ? null : <>
        <CourbeLatence points={resume.latences} />
        <TopConfusions confusions={resume.confusions} ecartees={resume.confusionsEcartees} />
        <CarteCouverture couverture={resume.couverture} />
        <FileRelecture entrees={resume.relecture} surDecision={(exercice, decision) => { relecture.mutate({ exercice, decision }); }} />
      </>}
      <Attente requete={etat} quoi="Les dernières parties" />
      {etat.data === undefined ? null : <EtatProfil etat={etat.data} />}
      <SuiviMathematiques profil={profil} />
    </>
  );
}

export interface ProprietesReglages {
  readonly profil: IdProfil;
  readonly prenom: string;
  readonly surLecture: (() => void) | undefined;
  readonly surChanger: (() => void) | undefined;
  readonly surSortie: () => void;
  readonly surProfilSupprime: ((rapport: RapportSuppressionProfil) => void) | undefined;
  readonly surProfilReinitialise: ((rapport: RapportReinitialisation) => void | Promise<void>) | undefined;
}

export function Reglages({ profil, prenom, surLecture, surChanger, surSortie, surProfilSupprime, surProfilReinitialise }: ProprietesReglages): ReactElement {
  return (
    <>
      <div className="pp-deux">
        <section>
          <ReglagesParent />
          {surLecture === undefined ? null : (
            <div className="pp-ligne"><span>Écriture et taille des mots</span><button type="button" className="cible" data-vers="reglages-lecture" onClick={surLecture}>Régler la lecture</button></div>)}
        </section>
        <section>
          <h2>La partie de {prenom}</h2>
          {import.meta.env.MODE === 'pwa' ? <><EtatStockagePwa /><PanneauMiseAJourPwa /><SauvegardePwa /></>
            : <p>Elle est gardée sur l’ordinateur qui fait tourner le jeu. Rien n’est envoyé sur Internet.</p>}
        </section>
      </div>
      <section className="pp-replis">
        <Repli code="enfants" titre="Les enfants">
          <p>Chaque enfant a sa partie. Pour en ajouter un, ferme cette page, puis touche « Nouveau joueur ».</p>
          <div className="pp-rang">
            {surChanger === undefined ? null : <button type="button" className="cible" onClick={surChanger}>Voir un autre enfant</button>}
            <button type="button" className="cible" onClick={surSortie}>Aller au choix du joueur</button>
          </div>
        </Repli>
        <Repli code="effacer" titre="Recommencer ou effacer">
          <ReinitialiserProfil profil={profil} prenom={prenom} {...(surProfilReinitialise === undefined ? {} : { surTermine: surProfilReinitialise })} />
          <SupprimerProfil profil={profil} prenom={prenom} {...(surProfilSupprime === undefined ? {} : { surSupprime: surProfilSupprime })} />
        </Repli>
        <Repli code="donnees" titre="Pour aller plus loin : les données complètes"><DonneesCompletes profil={profil} /></Repli>
        <Repli code="credits" titre="À propos du jeu"><CreditsJeu /></Repli>
      </section>
    </>
  );
}
