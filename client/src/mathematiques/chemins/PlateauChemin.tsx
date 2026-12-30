/** La scène et la réserve d'un exercice. Le seul endroit qui relie une sorte à son dessin. */
import type { ReactElement } from 'react';
import { schemasProposes, texteHeure, textePoids, texteMontant, type ExerciceChemin, type TypeExerciceChemin } from '@pierre/partage/mathematiques';
import { Piece, Poids, Sac, dernier, imageChemin, type ProprietesScene } from './dessins.js';
import { BoutonReponse, Pave, Tuiles } from './reserves.js';
import { ScenePierreVide, ScenePierres, ScenePont, ScenePorte, ScenePose, dessinPlanche } from './scenes/riviere.js';
import { ScenePanier, ScenePayer, SceneRendre } from './scenes/marche.js';
import { HeureDemandee, PetiteHorloge, SceneLireHeure, SceneRegler, SceneVoyage } from './scenes/horloge.js';
import { Recoltes, SceneGraines, ScenePancartes, SceneRecoltes } from './scenes/jardin.js';
import { SceneCharrettes, ScenePartage, SceneParts, TarteAChoisir } from './scenes/moulin.js';
import { SceneBalance, SceneClous, SceneScie } from './scenes/chantier.js';
import { SceneEquerre, SceneFormes, SceneMiroir, ScenePeindre, ScenePoints, ScenePortrait } from './scenes/formes.js';
import { ReserveGuider, SceneCroiser, SceneEmpiler, SceneGuider, SceneLireBarres, SceneMaison } from './scenes/village.js';
import { SceneHistoire, VignetteSchema } from './scenes/histoires.js';
import { SceneBoites, SceneCasser, SceneComparer, SceneLettres, SceneMetres, SceneMilieu, ScenePairs, ScenePerimetre, SceneRanger } from './scenes/suite.js';

export type ProprietesPlateau = Omit<ProprietesScene<TypeExerciceChemin>, 'e'> & { readonly e: ExerciceChemin };

/** L'enfant écrit des chiffres : le pavé est là, le clavier de l'ordinateur aussi, et un refus ne bloque pas le suivant. */
export function seTape(e: ExerciceChemin, poses: readonly number[]): boolean {
  switch (e.type) {
    case 'pierre-vide': case 'pose': case 'porte': case 'graines': case 'charrettes': case 'empiler': case 'casser':
    case 'lettres': case 'boites': case 'metres': case 'perimetre': return true;
    case 'lire-barres': return e.question === 'combien' || e.question === 'ecart';
    case 'histoire': return poses.length > 0;
    default: return false;
  }
}
/** Ces exercices se jouent dans la scène même : pas de réserve à côté. */
export const seToucheDansLaScene = (e: ExerciceChemin): boolean =>
  ['pierres', 'scie', 'clous', 'formes', 'equerre', 'points', 'peindre', 'portrait', 'miroir', 'maison', 'croiser', 'pairs', 'comparer', 'milieu'].includes(e.type)
  || (e.type === 'lire-barres' && !seTape(e, []));

export function SceneChemin({ e, ...p }: ProprietesPlateau): ReactElement {
  switch (e.type) {
    case 'pierres': return <ScenePierres {...p} e={e} />;
    case 'pierre-vide': return <ScenePierreVide {...p} e={e} />;
    case 'pose': return <ScenePose {...p} e={e} />;
    case 'pont': return <ScenePont {...p} e={e} />;
    case 'porte': return <ScenePorte {...p} e={e} />;
    case 'payer': return <ScenePayer {...p} e={e} />;
    case 'rendre': return <SceneRendre {...p} e={e} />;
    case 'panier': return <ScenePanier {...p} e={e} />;
    case 'lire-heure': return <SceneLireHeure {...p} e={e} />;
    case 'regler': return <SceneRegler {...p} e={e} />;
    case 'voyage': return <SceneVoyage {...p} e={e} />;
    case 'graines': return <SceneGraines {...p} e={e} />;
    case 'pancartes': return <ScenePancartes {...p} e={e} />;
    case 'recoltes': return <SceneRecoltes {...p} e={e} />;
    case 'charrettes': return <SceneCharrettes {...p} e={e} />;
    case 'partage': return <ScenePartage {...p} e={e} />;
    case 'parts': return <SceneParts {...p} e={e} />;
    case 'scie': return <SceneScie {...p} e={e} />;
    case 'clous': return <SceneClous {...p} e={e} />;
    case 'balance': return <SceneBalance {...p} e={e} />;
    case 'formes': return <SceneFormes {...p} e={e} />;
    case 'equerre': return <SceneEquerre {...p} e={e} />;
    case 'points': return <ScenePoints {...p} e={e} />;
    case 'peindre': return <ScenePeindre {...p} e={e} />;
    case 'portrait': return <ScenePortrait {...p} e={e} />;
    case 'miroir': return <SceneMiroir {...p} e={e} />;
    case 'maison': return <SceneMaison {...p} e={e} />;
    case 'guider': return <SceneGuider {...p} e={e} />;
    case 'croiser': return <SceneCroiser {...p} e={e} />;
    case 'empiler': return <SceneEmpiler {...p} e={e} />;
    case 'lire-barres': return <SceneLireBarres {...p} e={e} />;
    case 'histoire': return <SceneHistoire {...p} e={e} />;
    case 'casser': return <SceneCasser {...p} e={e} />;
    case 'ranger': return <SceneRanger {...p} e={e} />;
    case 'pairs': return <ScenePairs {...p} e={e} />;
    case 'lettres': return <SceneLettres {...p} e={e} />;
    case 'boites': return <SceneBoites {...p} e={e} />;
    case 'comparer': return <SceneComparer {...p} e={e} />;
    case 'metres': return <SceneMetres {...p} e={e} />;
    case 'milieu': return <SceneMilieu {...p} e={e} />;
    case 'perimetre': return <ScenePerimetre {...p} e={e} />;
  }
}

/** Ce qu'on touche à côté de la scène, ou `null` quand on touche la scène elle-même. */
export function ReserveChemin({ e, poses, essai, reussi, cible, toucher, refusee }: ProprietesPlateau & { /** Le dernier essai refusé, jusqu'au geste suivant. */ readonly refusee: readonly number[] | null }): ReactElement | null {
  const refuse = dernier(essai), p = { cible, toucher, refuse }, juste = reussi ? poses[0] ?? null : null;
  if (seTape(e, poses)) return <Pave {...p} />;
  switch (e.type) {
    case 'histoire': return <Tuiles {...p} classe="chemin-schemas" valeurs={schemasProposes(e)} nom={(g) => `Dessin ${String(schemasProposes(e).indexOf(g) + 1)}`} dessin={(g) => <VignetteSchema e={e} geste={g} />} />;
    case 'guider': return <ReserveGuider {...p} e={e} poses={poses} refusee={refusee} reussi={reussi} />;
    case 'ranger': return <div className="chemin-tuiles chemin-a-ranger">{e.nombres.map((n) => { const texte = e.unite === 'g' ? `${String(n)} g` : String(n);
      return <BoutonReponse key={n} {...p} valeur={n} nom={texte} classe="chemin-tuile" {...(poses.includes(n) ? { style: { visibility: 'hidden' } } : {})}>{texte}</BoutonReponse>; })}</div>;
    case 'pont': return <Tuiles {...p} classe="chemin-planches" juste={juste} valeurs={e.choix} nom={(n) => `Planche de ${String(n)}`}
      dessin={(n) => <span className="chemin-planche" style={{ inlineSize: dessinPlanche(e, n).largeur }}>{n}</span>} />;
    case 'payer': case 'rendre': return <Tuiles {...p} classe="chemin-pieces" valeurs={e.pieces} nom={texteMontant}
      dessin={(c) => <svg viewBox={c >= 500 ? '-80 -50 160 100' : '-50 -50 100 100'} aria-hidden="true"><Piece c={c} /></svg>} />;
    case 'balance': return <Tuiles {...p} classe="chemin-pieces" valeurs={e.poids} nom={textePoids} dessin={(g) => <svg viewBox="-58 -44 116 94" aria-hidden="true"><Poids g={g} /></svg>} />;
    case 'panier': {
      const pris = essai ?? poses;
      return <div className="chemin-tuiles chemin-etal">{e.articles.map(([objet, prix], i) => (
        <BoutonReponse key={objet} {...p} valeur={i} nom={`${String(prix)} €`} classe="chemin-tuile" {...(pris.includes(i) ? { 'data-pris': 'oui' as const } : {})}>
          <img src={imageChemin(`objet-${objet}`)} alt="" /><b>{`${String(prix)} €`}</b></BoutonReponse>))}</div>;
    }
    case 'lire-heure': return <Tuiles {...p} juste={juste} valeurs={e.choix} nom={texteHeure} dessin={texteHeure} />;
    case 'regler': return <HeureDemandee instant={e.instant} faits={poses.length} />;
    case 'voyage': return <Tuiles {...p} classe="chemin-dessinees" juste={juste} valeurs={e.choix} nom={(d) => texteHeure(e.instant + d)} dessin={(d) => <PetiteHorloge instant={e.instant + d} />} />;
    case 'pancartes': return <p className="chemin-a-planter"><b>{e.cible}</b></p>;
    case 'recoltes': return <Recoltes valeurs={e.valeurs} faites={poses.length} />;
    case 'partage': return <Tuiles {...p} juste={juste} valeurs={e.choix} nom={(n) => `${String(n)} sacs`} dessin={(n) => <>{n}<svg viewBox="-26 -26 52 52" aria-hidden="true"><Sac x={0} y={0} /></svg></>} />;
    case 'parts': return <Tuiles {...p} classe="chemin-dessinees" juste={juste} valeurs={ordreDesTartes(e)} nom={(i) => `Tarte ${String(i + 1)}`}
      dessin={(i) => <TarteAChoisir part={e.choix[i]!} dite={refuse === i} />} />;
    default: return null;
  }
}
/** La bonne tarte est écrite en premier dans le contenu : sa place à l'écran dépend de l'exercice. */
function ordreDesTartes(e: Extract<ExerciceChemin, { type: 'parts' }>): readonly number[] {
  const decalage = (e.choix[0]![0] + e.choix[0]![1]) % e.choix.length;
  return e.choix.map((_, rang) => (rang + decalage) % e.choix.length);
}
