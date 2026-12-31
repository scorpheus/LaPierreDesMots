/** Deuxième onglet : les sons, la vitesse de lecture et les mots ratés. */
import type { ReactElement } from 'react';
import type { EtatSon, SonSuivi, SuiviParent, VitesseDuMois } from '@pierre/partage/parent';
import { Lieux, Mots, enSecondes, secondes, type ActionsPage } from './commun.js';
import { nomDuMois } from './dates.js';
import { TEXTES_SONS, estDeLaComprehension, majuscule } from './textes-sons.js';

const ETATS: Readonly<Record<EtatSon, string>> = { 'a-revoir': 'À revoir', presque: 'Presque', 'en-cours': 'En cours', acquis: 'Acquis' };
const ORDRE = Object.keys(ETATS);

function TableauSons({ titre, colonne, bouton, sons, surJouer }: Pick<ActionsPage, 'surJouer'> & {
  readonly titre: string; readonly colonne: string; readonly bouton: string; readonly sons: readonly SonSuivi[];
}): ReactElement | null {
  if (sons.length === 0) return null;
  const ranges = [...sons].sort((a, b) => ORDRE.indexOf(a.etat) - ORDRE.indexOf(b.etat));
  return (
    <section>
      <h2>{titre}</h2>
      <table className="pp-table">
        <thead><tr><th scope="col">{colonne}</th><th scope="col">Où ça en est</th><td /></tr></thead>
        <tbody>{ranges.map(({ competence, etat, noeud }) => {
          const { nom, mots } = TEXTES_SONS[competence]!;
          return (
            <tr key={competence} data-son={competence} data-etat-son={etat}>
              <th scope="row"><b>{majuscule(nom)}</b>{mots.length === 0 ? null : <span>{mots.join(', ')}</span>}</th>
              <td><span className="pp-etat">{ETATS[etat]}</span></td>
              <td>{etat === 'acquis' || noeud === null ? null
                : <button type="button" className="cible" aria-label={`${bouton} : ${nom}`} data-jouer-noeud={noeud} onClick={() => { surJouer(noeud); }}>{bouton}</button>}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </section>
  );
}

function Vitesse({ vitesse, prenom }: { readonly vitesse: readonly VitesseDuMois[]; readonly prenom: string }): ReactElement {
  const dernier = vitesse.at(-1);
  if (dernier === undefined) return <section><h2>La vitesse de lecture</h2><p>Elle s’affichera ici après quelques exercices où il faut retrouver un mot.</p></section>;
  const plusLent = Math.max(...vitesse.map((v) => v.medianeMs), 1);
  const points = vitesse.map((v, i) => ({ ...v, x: vitesse.length === 1 ? 200 : 36 + (i * 328) / (vitesse.length - 1), y: 165 - (v.medianeMs / plusLent) * 125 }));
  return (
    <section data-vitesse={vitesse.length}>
      <h2>Un mot retrouvé en {secondes(dernier.medianeMs)}</h2>
      <svg className="pp-courbe" viewBox="0 0 400 210" role="img" aria-label={`Temps pour retrouver un mot : ${vitesse.map((v) => `${nomDuMois(v.mois)} ${secondes(v.medianeMs)}`).join(', ')}`}>
        <polyline points={points.map(({ x, y }) => `${String(x)},${String(y)}`).join(' ')} />
        {points.map(({ x, y, mois, medianeMs }) => (
          <g key={mois}><circle cx={x} cy={y} r="7" /><text className="pp-courbe__valeur" x={x} y={y - 15}>{enSecondes(medianeMs)} s</text><text x={x} y="200">{nomDuMois(mois)}</text></g>))}
      </svg>
      <p>Plus bas, c’est mieux : {prenom} reconnaît les mots sans les déchiffrer lettre par lettre.</p>
    </section>
  );
}

export function Francais({ suivi, ...actions }: ActionsPage & { readonly suivi: SuiviParent }): ReactElement {
  const connus = suivi.sons.filter((s) => s.competence in TEXTES_SONS);
  return (
    <>
      {connus.length === 0 ? <section><h2>Les sons</h2><p>Les sons travaillés par {actions.prenom} s’afficheront ici après le premier exercice.</p></section> : null}
      <TableauSons titre="Les sons et les mots" colonne="Son" bouton="Jouer avec ce son" sons={connus.filter((s) => !estDeLaComprehension(s.competence))} surJouer={actions.surJouer} />
      <TableauSons titre="Comprendre ce qu’on lit" colonne="Ce qu’on y apprend" bouton="Jouer" sons={connus.filter((s) => estDeLaComprehension(s.competence))} surJouer={actions.surJouer} />
      <div className="pp-deux">
        <Vitesse vitesse={suivi.vitesse} prenom={actions.prenom} />
        <section data-mots-a-revoir={suivi.motsARevoir.length}>
          <h2>Les mots à revoir</h2>
          {suivi.motsARevoir.length === 0 ? <p>Aucun mot raté ce mois-ci.</p> : <><p>Ratés la dernière fois. Un mot réussi sort de la liste.</p><Mots mots={suivi.motsARevoir} /></>}
        </section>
      </div>
      <section><h2>Les lieux</h2><Lieux lieux={suivi.lieux} /></section>
    </>
  );
}
