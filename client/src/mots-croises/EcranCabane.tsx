/**
 * LA CABANE DES MOTS (T105, parent, 31 déc. 2026). Contrat : Docs/mots-croises-et-anglais-2026-12-31.md.
 *
 * L'enfant choisit la taille de sa grille. Une grille commencée l'attend là où il l'a laissée. Rien ici ne
 * compte pour la Pierre : c'est un endroit où revenir quand on veut.
 */
import { useState, type ReactElement } from 'react';
import type { Profil } from '@pierre/partage';
import { LETTRES_EN_TROP, etoilesDe, etoilesGrille, prochaineGrille, type GrilleDuJeu, type PortApiGrilles, type TailleGrille } from '@pierre/partage/mots-croises';
import { apiGrilles } from '../api/client.js';
import { ApercuGrille, FinDeGrille, MessageMots, PageMots, useStadeGobi, type Lieu } from './commun.js';
import { DECOR_CABANE, TAILLES, avecArticle, dessinDuMot, grillesDe } from './donnees.js';
import { DessinMot } from './DessinMot.js';
import { EcranGrille } from './EcranGrille.js';
import { ExplicationMots } from './explications.js';
import { useGrilles } from './use-grilles.js';

export interface ProprietesEcranCabane { readonly profil: Pick<Profil, 'id'>; readonly api?: PortApiGrilles; readonly libelleRetour?: string; readonly surRetour: () => void }
type Vue = { readonly nom: 'choix' } | { readonly nom: 'grille' | 'fin'; readonly grille: GrilleDuJeu; /** Rejouer la même grille repart d'un plateau neuf. */ readonly tour: number };
const NOMS: Readonly<Record<TailleGrille, readonly [string, string]>> = { petite: ['Petite', '4 mots'], moyenne: ['Moyenne', '6 mots'], grande: ['Grande', '8 mots'] };
const CHOIX: Vue = { nom: 'choix' };

export function EcranCabane({ profil, api = apiGrilles, libelleRetour = 'La carte', surRetour }: ProprietesEcranCabane): ReactElement {
  const grilles = useGrilles(String(profil.id), api), { etat, garder } = grilles;
  const stade = useStadeGobi(profil);
  const [vue, fixerVue] = useState<Vue>(CHOIX);
  const [explique, fixerExplique] = useState(false);
  /** Les étoiles de la partie qui vient de finir : la meilleure note, elle, est dans l'état. */
  const [gagnees, fixerGagnees] = useState(0);
  const message = <MessageMots grilles={grilles} />;
  const lieu = (retour: boolean): Lieu => ({ ecran: 'mots-croises', vers: retour ? 'cabane' : 'carte', libelle: retour ? 'La cabane' : libelleRetour, decor: DECOR_CABANE,
    surRetour: retour ? () => { fixerVue(CHOIX); } : surRetour, surCestQuoi: () => { fixerExplique(true); } });
  const jouer = (taille: TailleGrille): void => {
    if (etat === null) return;
    fixerVue((avant) => ({ nom: 'grille', grille: prochaineGrille(grillesDe(taille), etat), tour: avant.nom === 'choix' ? 0 : avant.tour + 1 }));
  };
  const panneau = explique ? <ExplicationMots page="croises" surFermer={() => { fixerExplique(false); }} /> : null;

  if (vue.nom === 'grille') {
    const { grille, tour } = vue;
    return <>
      <EcranGrille key={`${grille.code}-${String(tour)}`} lieu={lieu(true)} grille={grille} enTrop={LETTRES_EN_TROP[grille.taille]} reprise={etat?.enCours[grille.code]} stade={stade} enPause={explique} message={message}
        dessin={(mot) => <DessinMot dessin={dessinDuMot(mot)} />}
        surGarder={(bilan) => { if (bilan.finie) fixerGagnees(etoilesGrille(bilan)); garder({ grille: grille.code, ...bilan }); }}
        surFinie={() => { fixerVue({ nom: 'fin', grille, tour }); }} />
      {panneau}
    </>;
  }
  if (vue.nom === 'fin') return <>
    <FinDeGrille lieu={lieu(true)} etoiles={gagnees} consigne="Tous les mots sont écrits. Bravo !" message={message}
      mots={vue.grille.mots.map(({ mot }) => ({ mot, dessin: <DessinMot dessin={dessinDuMot(mot)} />, dit: avecArticle(mot) }))}>
      <button type="button" className="cible cible-primaire" data-action="encore" onClick={() => { jouer(vue.grille.taille); }}>Encore une grille</button>
      <button type="button" className="cible" data-action="cabane" onClick={() => { fixerVue(CHOIX); }}>La cabane</button>
    </FinDeGrille>
    {panneau}
  </>;
  const toutesLesGrilles = TAILLES.flatMap((t) => t.grilles), faites = etat === null ? 0 : toutesLesGrilles.filter((g) => etoilesDe(etat, g.code) > 0).length;
  return <>
    <PageMots lieu={lieu(false)} vue="choix" consigne="Choisis ta grille." part={0.2 + 0.8 * faites / toutesLesGrilles.length} attente={etat === null && grilles.probleme === null}>
      {message}
      {etat === null ? null : <ul className="mots-portes" data-nombre="3">
        {TAILLES.map(({ code, grilles: toutes }) => {
          const suivante = prochaineGrille(toutes, etat), finies = toutes.filter((g) => etoilesDe(etat, g.code) > 0).length;
          return <li key={code}><button type="button" className="cible mots-porte" data-taille={code} data-grille={suivante.code} onClick={() => { jouer(code); }}>
            <ApercuGrille grille={suivante} image={(mot) => { const d = dessinDuMot(mot); return 'image' in d ? d.image : ''; }} />
            <b>{NOMS[code][0]}</b>
            <span>{etat.enCours[suivante.code] !== undefined ? 'Continue ta grille' : finies === 0 ? NOMS[code][1] : `${String(finies)} grille${finies > 1 ? 's' : ''} sur ${String(toutes.length)}`}</span>
          </button></li>;
        })}
      </ul>}
    </PageMots>
    {panneau}
  </>;
}
