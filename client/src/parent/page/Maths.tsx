/** Troisième onglet : un chemin par ligne, sa suite comprise, et l'explication en images. */
import type { ReactElement } from 'react';
import { CHEMINS, PIERRES_PAR_CHEMIN, lieuDuChemin } from '@pierre/partage/mathematiques';
import type { SuiviParent } from '@pierre/partage/parent';
import { MathsARevoir } from './ARevoir.js';
import { Barre, CHEMINS_DE_BASE, imageChemin, notionDuChemin, type ActionsPage } from './commun.js';

/** L'invitation parle à l'enfant ; le parent, lui, lit ce qu'on y travaille. */
const CE_QU_ON_Y_FAIT: Readonly<Record<string, string>> = {
  riviere: 'Ajouter et enlever', marche: 'Payer, rendre la monnaie', horloge: 'Lire l’heure', jardin: 'Ranger les grands nombres', moulin: 'Multiplier et partager',
  chantier: 'Mesurer et peser', formes: 'Reconnaître et tracer', village: 'Se repérer sur un plan', histoires: 'Résoudre un problème',
};

export function Maths({ suivi, ...actions }: ActionsPage & { readonly suivi: SuiviParent }): ReactElement {
  return (
    <>
      {suivi.mathsARevoir === null ? null : <MathsARevoir aRevoir={suivi.mathsARevoir} {...actions} />}
      <section>
        <h2>Les chemins de la Vallée</h2>
        <table className="pp-table">
          <thead><tr><th scope="col">Chemin</th><th scope="col">Étapes finies</th><td /></tr></thead>
          <tbody>{CHEMINS_DE_BASE.map(({ code, nom, invitation }) => {
            const duLieu = CHEMINS.filter((c) => lieuDuChemin(c.code) === lieuDuChemin(code)).map((c) => c.code);
            const total = duLieu.length * PIERRES_PAR_CHEMIN;
            const finies = suivi.chemins.filter((c) => duLieu.includes(c.chemin)).reduce((s, c) => s + c.finies, 0);
            const notion = notionDuChemin(code);
            return (
              <tr key={code} data-chemin-parent={code}>
                <th scope="row"><div className="pp-chemin"><img src={imageChemin(code)} alt="" loading="lazy" /><b>{nom}</b><span>{CE_QU_ON_Y_FAIT[code] ?? invitation}</span></div></th>
                <td><Barre part={finies / total} maths />{finies} sur {total}</td>
                <td>{notion === null ? null : <button type="button" className="cible" aria-label={`Expliquer : ${notion.nom}`} data-expliquer={notion.code} onClick={() => { actions.surExpliquer(notion.code); }}>Expliquer</button>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </section>
    </>
  );
}
