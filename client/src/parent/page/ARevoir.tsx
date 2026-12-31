/** « À revoir ensemble » : une seule chose à la fois, avec une idée de deux minutes et un exercice. */
import type { ReactElement } from 'react';
import type { SuiviParent } from '@pierre/partage/parent';
import { Mots, cheminDe, nombre, notionDuChemin, type ActionsPage } from './commun.js';
import { TEXTES_SONS } from './textes-sons.js';

export function FrancaisARevoir({ aRevoir, prenom, surJouer }: Pick<ActionsPage, 'prenom' | 'surJouer'> & { readonly aRevoir: NonNullable<SuiviParent['aRevoir']> }): ReactElement {
  const { competence, semaine, semaineAvant, noeud, mots } = aRevoir;
  const texte = TEXTES_SONS[competence];
  return (
    <section className="pp-aide" data-a-revoir={competence}>
      <h2>À revoir ensemble : {texte?.nom ?? 'un exercice'}</h2>
      <p>
        {semaine === 0 ? 'Aucune erreur ces 7 derniers jours' : `${nombre(semaine, 'erreur')} ces 7 derniers jours`}, {semaineAvant === 0 ? 'aucune' : String(semaineAvant)} la semaine d’avant.
        {semaine < semaineAvant ? ' Ça diminue.' : ''}
      </p>
      {texte === undefined ? null : <p><b>Une idée, 2 minutes :</b> {texte.idee(prenom)}</p>}
      <Mots mots={mots.length > 0 ? mots : texte?.mots ?? []} />
      <div className="pp-rang"><button type="button" className="cible cible-appel" data-jouer-noeud={noeud} onClick={() => { surJouer(noeud); }}>Jouer un exercice là-dessus</button></div>
    </section>
  );
}

export function MathsARevoir({ aRevoir, surJouerMaths, surExpliquer }: Pick<ActionsPage, 'surJouerMaths' | 'surExpliquer'> & { readonly aRevoir: NonNullable<SuiviParent['mathsARevoir']> }): ReactElement {
  const { chemin, rang, erreurs } = aRevoir;
  const { nom, invitation } = cheminDe(chemin);
  const notion = notionDuChemin(chemin, rang);
  return (
    <section className="pp-aide" data-maths-a-revoir={chemin}>
      <h2>À revoir ensemble : {(notion?.nom ?? invitation).toLocaleLowerCase('fr')}</h2>
      <p>{nombre(erreurs, 'erreur')} la dernière fois, à l’étape {rang + 1} du chemin « {nom} ».</p>
      {notion === null ? null : <p><b>Une idée :</b> {notion.grands}</p>}
      <div className="pp-rang">
        <button type="button" className="cible cible-appel" data-jouer-chemin={chemin} onClick={() => { surJouerMaths(chemin); }}>Ouvrir ce chemin</button>
        {notion === null ? null : <button type="button" className="cible" data-expliquer={notion.code} onClick={() => { surExpliquer(notion.code); }}>Voir l’explication</button>}
      </div>
    </section>
  );
}
