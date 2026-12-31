/** Premier onglet : ce que le parent veut savoir en dix secondes. */
import type { ReactElement } from 'react';
import type { Avancee, JourSuivi, SuiviParent } from '@pierre/partage/parent';
import { ETOILES_MAX_CHEMIN } from './etoiles.js';
import { FrancaisARevoir, MathsARevoir } from './ARevoir.js';
import { Lieux, cheminDe, duree, enMinutes, enSecondes, imageChemin, imageLieu, nomLieu, nombre, secondes, type ActionsPage } from './commun.js';
import { TEXTES_SONS, majuscule } from './textes-sons.js';
import { nomDuJour } from './dates.js';

function phrase(prenom: string, jours: readonly JourSuivi[]): string {
  const joues = jours.filter((j) => j.joue).length;
  const minutes = jours.reduce((s, j) => s + enMinutes(j.francaisMs) + enMinutes(j.mathsMs), 0);
  if (joues === 0) return `${prenom} n’a pas joué ces 7 derniers jours.`;
  return `Ces 7 derniers jours, ${prenom} a joué ${minutes === 0 ? '' : `${duree(minutes)}, `}sur ${nombre(joues, 'jour')}.`;
}

function nouvelle(fait: Avancee): { readonly image: string; readonly titre: string; readonly detail: string } {
  switch (fait.sorte) {
    case 'lieu-fini': return { image: imageLieu(fait.region), titre: `${nomLieu(fait.region)} : c’est fini.`,
      detail: `${nombre(fait.exercices, 'exercice')}${fait.sansAide === 0 ? '' : `, dont ${String(fait.sansAide)} sans aide`}.` };
    case 'son-acquis': { const texte = TEXTES_SONS[fait.competence];
      return { image: imageLieu('cite-des-histoires'), titre: `${majuscule(texte?.nom ?? 'Un nouveau son')} : c’est acquis.`,
        detail: texte === undefined || texte.mots.length === 0 ? 'Réussi plusieurs fois, à plusieurs jours d’écart.' : `Par exemple : ${texte.mots.join(', ')}.` }; }
    case 'chemin-fini': return { image: imageChemin(fait.chemin), titre: `${cheminDe(fait.chemin).nom} : le chemin est fini.`,
      detail: `${nombre(fait.etoiles, 'étoile')} sur ${String(ETOILES_MAX_CHEMIN)}.` };
    case 'plus-vite': return { image: imageLieu('clairiere'), titre: 'La lecture va plus vite.', detail: `${secondes(fait.maintenantMs)} pour retrouver un mot, contre ${enSecondes(fait.avantMs)} avant.` };
    case 'sans-erreur': return { image: fait.matiere === 'maths' ? imageChemin('riviere') : imageLieu('foret-muette'), titre: fait.matiere === 'maths' ? 'Les maths sont solides cette semaine.' : 'Le français est solide cette semaine.',
      detail: `${nombre(fait.reussis, 'exercice')} sur ${String(fait.total)} sans une seule erreur.` };
  }
}

function Jours({ jours }: { readonly jours: readonly JourSuivi[] }): ReactElement {
  const plusLong = Math.max(...jours.map((j) => enMinutes(j.francaisMs) + enMinutes(j.mathsMs)), 1);
  const hauteur = (minutes: number): string => `${String((minutes / plusLong) * 84)}%`;
  return (
    <ol className="pp-jours">
      {jours.map(({ jour, francaisMs, mathsMs, joue }) => {
        const francais = enMinutes(francaisMs); const maths = enMinutes(mathsMs);
        return (
          <li key={jour} data-jour={jour} data-minutes-francais={francais} data-minutes-maths={maths}>
            <div className="pp-tour">
              {francais + maths > 0 ? <b>{duree(francais + maths)}</b> : joue ? <b>joué</b> : null}
              {maths > 0 ? <i className="pp-tour__maths" style={{ blockSize: hauteur(maths) }} /> : null}
              {francais > 0 ? <i style={{ blockSize: hauteur(francais) }} /> : null}
            </div>
            {nomDuJour(jour)}
          </li>
        );
      })}
    </ol>
  );
}

export function Semaine({ suivi, ...actions }: ActionsPage & { readonly suivi: SuiviParent }): ReactElement {
  const { jours, avance, aRevoir, mathsARevoir } = suivi;
  const minutes = (quoi: 'francaisMs' | 'mathsMs'): string => duree(jours.reduce((s, j) => s + enMinutes(j[quoi]), 0));
  const joue = jours.some((j) => j.joue);
  return (
    <>
      <section>
        <h2 className="pp-phrase" data-phrase-semaine="oui">{phrase(actions.prenom, jours)}</h2>
        {joue ? <><Jours jours={jours} />
          <p className="pp-cle"><span>Français {minutes('francaisMs')}</span><span className="pp-cle--maths">Maths {minutes('mathsMs')}</span></p></> : null}
        {suivi.mathsSansDuree ? <p className="pp-note">Le temps des maths se compte depuis la dernière version du jeu : ce qui a été joué avant n’est pas dans le total.</p> : null}
      </section>
      <div className="pp-deux">
        <section>
          <h2>Ce qui avance</h2>
          {avance.length === 0 ? <p>Encore quelques parties, et les progrès s’afficheront ici.</p> : (
            <ul className="pp-points">{avance.map(nouvelle).map(({ image, titre, detail }) => (
              <li key={titre}><img src={image} alt="" /><span><b>{titre}</b>{detail}</span></li>))}</ul>)}
        </section>
        {aRevoir !== null ? <FrancaisARevoir aRevoir={aRevoir} {...actions} />
          : mathsARevoir !== null ? <MathsARevoir aRevoir={mathsARevoir} {...actions} />
            : <section className="pp-aide" data-a-revoir="rien"><h2>Rien de particulier à revoir</h2>
                <p><b>Une idée, 2 minutes :</b> demande à {actions.prenom} de te raconter le dernier exercice, et de te montrer comment on y joue.</p></section>}
      </div>
      <section><h2>Où en est {actions.prenom} dans le jeu</h2><Lieux lieux={suivi.lieux} /></section>
    </>
  );
}
