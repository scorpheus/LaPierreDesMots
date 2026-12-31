import { useState, type ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { IdProfil } from '@pierre/partage';
import { CHEMINS, PIERRES_PAR_CHEMIN, etoilesDePierre, pierresFiniesDe, type EtatMaths, type PierreFinie, type TentativeMaths } from '@pierre/partage/mathematiques';
import { apiMathematiques } from '../api/client.js';
import { ANCIENNES_ACTIVITES } from './anciennes-activites-maths.js';
import './suivi-mathematiques.css';

const NIVEAUX: Readonly<Record<TentativeMaths['niveau'], string>> = { decouverte: 'Découverte', exploration: 'Exploration', defi: 'Défi' };
const AIDES: Readonly<Record<TentativeMaths['aide'], string>> = { aucune: 'Sans aide', indice: 'Indice de Gobi', demonstration: 'Démonstration de Gobi' };

function telechargerJson(profil: IdProfil, pierres: readonly PierreFinie[], passe: EtatMaths): void {
  const contenu = JSON.stringify({ format: 'pierre-maths-parent-v2', profilId: profil, pierres,
    tentatives: passe.tentatives, recompenses: passe.recompenses }, null, 2);
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json;charset=utf-8' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `pierre-maths-${String(profil)}.json`;
  lien.hidden = true;
  document.body.append(lien);
  try { lien.click(); } finally { lien.remove(); URL.revokeObjectURL(url); }
}

/** Observations du journal maths, sans estimation de maîtrise ni recommandation automatique. */
export function SuiviMathematiques({ profil }: { readonly profil: IdProfil }): ReactElement {
  const chemins = useQuery({
    queryKey: ['parent', 'mathematiques', 'chemins', String(profil)],
    queryFn: async () => {
      const resultat = await apiMathematiques.lireChemins(String(profil));
      if (!resultat.ok) throw new Error('Les chemins de la Vallée ne peuvent pas être lus.');
      return resultat.valeur.pierres;
    },
  });
  const historique = useQuery({
    queryKey: ['parent', 'mathematiques', 'tentatives', String(profil)],
    queryFn: async () => {
      const resultat = await apiMathematiques.lireEtat(String(profil));
      if (!resultat.ok) throw new Error('Les réussites de maths ne peuvent pas être lues.');
      return resultat.valeur;
    },
  });
  const [enregistre, fixerEnregistre] = useState(false);
  const pierres = chemins.data;
  const passe = historique.data;
  const enErreur = chemins.isError || historique.isError;

  return <section aria-label="Suivi des mathématiques" className="panneau-parent suivi-maths">
    <header className="suivi-maths__entete"><div><h2>Le carnet de maths</h2>
      <p>Le carnet décrit ce qui s’est passé, sans attribuer de niveau de maîtrise.</p></div>
      <button type="button" className="cible" disabled={pierres === undefined || passe === undefined}
        onClick={() => { if (pierres !== undefined && passe !== undefined) { telechargerJson(profil, pierres, passe); fixerEnregistre(true); } }}>
        Télécharger le journal maths (JSON)
      </button>
    </header>
    {enregistre ? <p role="status">Le journal est enregistré dans tes téléchargements.</p> : null}
    {!enErreur && (chemins.isPending || historique.isPending) ? <p role="status">Lecture du carnet…</p> : null}
    {enErreur ? <div className="suivi-maths__erreur"><p role="status">Le carnet de maths ne s’ouvre pas pour le moment. Les données ne sont pas remplacées par un carnet vide.</p>
      <button type="button" className="cible" onClick={() => { void chemins.refetch(); void historique.refetch(); }}>Réessayer</button></div> : null}
    {pierres !== undefined ? <div className="suivi-maths__tableau"><table><caption>Les chemins de la Vallée</caption><thead><tr>
      <th scope="col">Chemin</th><th scope="col">Ce qu’on y travaille</th><th scope="col">Pierres finies</th><th scope="col">Étoiles par pierre</th>
    </tr></thead><tbody>{CHEMINS.map((c) => <tr key={c.code} data-chemin={c.code}>
      <th scope="row">{c.nom}</th><td>{c.invitation}</td><td>{`${String(pierresFiniesDe(pierres, c.code))} sur ${String(PIERRES_PAR_CHEMIN)}`}</td>
      <td>{c.pierres.map((_, rang) => etoilesDePierre(pierres, c.code, rang)).filter((n) => n > 0).map((n) => `${String(n)} ★`).join(', ') || 'Pas encore commencé'}</td>
    </tr>)}</tbody></table></div> : null}
    {passe !== undefined && passe.tentatives.length > 0 ? <div className="suivi-maths__tableau"><table>
      <caption>Réussites d’avant les six chemins</caption><thead><tr>
        <th scope="col">Terminé le</th><th scope="col">Lieu</th><th scope="col">Activité</th><th scope="col">Niveau</th><th scope="col">Aide</th><th scope="col">Réponses corrigées</th><th scope="col">Étoiles</th>
      </tr></thead><tbody>{passe.tentatives.map((tentative) => {
        const activite = ANCIENNES_ACTIVITES[tentative.famille];
        return <tr key={tentative.id} data-ancienne-reussite={tentative.famille}>
          <td>{tentative.termineLe}</td><td>{activite?.lieu ?? 'Vallée'}</td><th scope="row">{activite?.titre ?? tentative.famille}</th>
          <td>{NIVEAUX[tentative.niveau]}</td><td>{AIDES[tentative.aide]}</td><td>{tentative.erreursValidees}</td><td>{tentative.etoiles}</td>
        </tr>;
      })}</tbody></table></div> : null}
  </section>;
}
