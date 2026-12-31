/**
 * LA MONTGOLFIÈRE (T106, parent, 31 déc. 2026) : un peu d'anglais, en partant de zéro.
 * Contrat : Docs/mots-croises-et-anglais-2026-12-31.md.
 *
 * Une leçon, c'est quatre ou cinq mots en trois temps : découvrir, retrouver, écrire dans une petite grille.
 * Toutes les leçons sont ouvertes. Une leçon arrivée à sa grille y revient directement.
 */
import { useState, type ReactElement } from 'react';
import type { Profil } from '@pierre/partage';
import { PHRASES_GRILLE, etoilesDe, etoilesGrille, type GrilleEnCours, type PortApiGrilles } from '@pierre/partage/mots-croises';
import { apiGrilles } from '../api/client.js';
import { Etoiles } from '../mathematiques/chemins/Cadre.js';
import { DessinMot } from '../mots-croises/DessinMot.js';
import { EcranGrille } from '../mots-croises/EcranGrille.js';
import { FinDeGrille, MessageMots, PageMots, useStadeGobi, type Lieu } from '../mots-croises/commun.js';
import { ExplicationMots } from '../mots-croises/explications.js';
import { useGrilles } from '../mots-croises/use-grilles.js';
import { DECOR_MONTGOLFIERE, LECONS, codeGrille, dessinAnglais, enFrancais, type LeconAnglais } from './donnees.js';
import { Decouvrir, Retrouver } from './Lecon.js';

export interface ProprietesEcranMontgolfiere { readonly profil: Pick<Profil, 'id'>; readonly api?: PortApiGrilles; readonly libelleRetour?: string; readonly surRetour: () => void }
type Vue = { readonly nom: 'choix' } | { readonly nom: 'decouvrir' | 'retrouver' | 'fin'; readonly lecon: LeconAnglais }
  | { readonly nom: 'grille'; readonly lecon: LeconAnglais; readonly reprise: GrilleEnCours };
const CHOIX: Vue = { nom: 'choix' };

export function EcranMontgolfiere({ profil, api = apiGrilles, libelleRetour = 'La carte', surRetour }: ProprietesEcranMontgolfiere): ReactElement {
  const grilles = useGrilles(String(profil.id), api), { etat, garder } = grilles;
  const stade = useStadeGobi(profil);
  const [vue, fixerVue] = useState<Vue>(CHOIX);
  const [explique, fixerExplique] = useState(false);
  const [gagnees, fixerGagnees] = useState(0);
  const message = <MessageMots grilles={grilles} />;
  const lieu: Lieu = {
    ecran: 'anglais', vers: vue.nom === 'choix' ? 'carte' : 'montgolfiere', libelle: vue.nom === 'choix' ? libelleRetour : 'Les leçons', decor: vue.nom === 'choix' ? DECOR_MONTGOLFIERE : `assets/${vue.lecon.decor}`,
    surRetour: vue.nom === 'choix' ? surRetour : () => { fixerVue(CHOIX); }, surCestQuoi: () => { fixerExplique(true); },
  };
  const commencer = (lecon: LeconAnglais): void => {
    const reprise = etat?.enCours[codeGrille(lecon)];
    // La toute première fois, on dit d'abord ce que c'est que l'anglais.
    if (etat !== null && LECONS.every((l) => etoilesDe(etat, codeGrille(l)) === 0 && etat.enCours[codeGrille(l)] === undefined)) fixerExplique(true);
    fixerVue(reprise === undefined ? { nom: 'decouvrir', lecon } : { nom: 'grille', lecon, reprise });
  };
  const contenu = (): ReactElement => {
    switch (vue.nom) {
      case 'decouvrir': return <Decouvrir lieu={lieu} lecon={vue.lecon} stade={stade} surSuite={() => { fixerVue({ nom: 'retrouver', lecon: vue.lecon }); }} />;
      case 'retrouver': return <Retrouver lieu={lieu} lecon={vue.lecon} stade={stade} surFini={(bilan) => {
        const reprise = { trouves: [], ...bilan };
        garder({ grille: codeGrille(vue.lecon), ...reprise, finie: false });
        fixerVue({ nom: 'grille', lecon: vue.lecon, reprise });
      }} />;
      case 'grille': return <EcranGrille lieu={lieu} grille={vue.lecon.grille} enTrop={0} reprise={vue.reprise} stade={stade} anglais enPause={explique} message={message} dessin={(mot) => <DessinMot dessin={dessinAnglais(mot)} />}
        surGarder={(bilan) => { if (bilan.finie) fixerGagnees(etoilesGrille(bilan)); garder({ grille: codeGrille(vue.lecon), ...bilan }); }} surFinie={() => { fixerVue({ nom: 'fin', lecon: vue.lecon }); }} />;
      case 'fin': return <FinDeGrille lieu={lieu} etoiles={gagnees} consigne={PHRASES_GRILLE.finiAnglais} message={message}
        mots={vue.lecon.grille.mots.map(({ mot }) => ({ mot, dessin: <DessinMot dessin={dessinAnglais(mot)} />, dit: <><b lang="en">{mot}</b><small>{enFrancais(mot)}</small></> }))}>
        <button type="button" className="cible cible-primaire" data-action="lecons" onClick={() => { fixerVue(CHOIX); }}>Une autre leçon</button>
        <button type="button" className="cible" data-action="encore" onClick={() => { fixerVue({ nom: 'decouvrir', lecon: vue.lecon }); }}>Encore une fois</button>
      </FinDeGrille>;
      case 'choix': return <PageMots lieu={lieu} vue="choix" consigne="Choisis des mots anglais." part={etat === null ? 0.2 : 0.2 + 0.8 * LECONS.filter((l) => etoilesDe(etat, codeGrille(l)) > 0).length / LECONS.length} attente={etat === null && grilles.probleme === null}>
        {message}
        {etat === null ? null : <ul className="mots-portes" data-nombre={String(LECONS.length)}>
          {LECONS.map((lecon) => <li key={lecon.code}><button type="button" className="cible mots-porte" data-lecon={lecon.code} onClick={() => { commencer(lecon); }}>
            <DessinMot dessin={dessinAnglais(lecon.code === 'nombres' ? 'three' : lecon.mots[0]!)} />
            <b>{lecon.nom}</b>
            {etat.enCours[codeGrille(lecon)] === undefined ? <Etoiles nombre={etoilesDe(etat, codeGrille(lecon))} /> : <span>Continue</span>}
          </button></li>)}
        </ul>}
      </PageMots>;
    }
  };
  return <>{contenu()}{explique ? <ExplicationMots page="anglais" surFermer={() => { fixerExplique(false); }} /> : null}</>;
}
