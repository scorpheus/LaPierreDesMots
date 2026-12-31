/** Les chemins : où en est l'enfant, ce qu'il ouvre, et l'inscription des pierres finies. */
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import type { CodeStadeGobi, Profil } from '@pierre/partage';
import {
  aToutesLesEtoiles, cheminCourant, etoilesChemin, etoilesDePierre, lieuDuChemin, prochainePierre, retirerPierre, type CodeChemin, type EtatChemins, type FinirPierre, type PartieChemin, type PierreChemin, type PortApiMaths,
} from '@pierre/partage/mathematiques';
import { apiMathematiques, lireMonde } from '../../api/client.js';
import { useServices } from '../../etat/services.js';
import { prechargerImagesChemins } from './dessins.js';
import { EcranPierre } from './EcranPierre.js';
import { EcranChemin, EntreeVallee, PierreReussie } from './EcransVallee.js';
import { CheminFini } from './Fete.js';
import '../../styles/activites.css';
import '../../activite/socle.css';
import './chemins.css';

type Vue =
  | { readonly nom: 'vallee' }
  | { readonly nom: 'chemin'; readonly chemin: CodeChemin }
  /** `tour` distingue deux parties de la même pierre ; `pierre` porte les calculs tirés quand elle se rejoue. */
  | { readonly nom: 'pierre'; readonly chemin: CodeChemin; readonly rang: number; readonly tour: number; readonly pierre: PierreChemin | undefined }
  | { readonly nom: 'reussite'; readonly chemin: CodeChemin; readonly rang: number; readonly etoiles: number }
  /** La fête du chemin : ses six pierres viennent d'être finies, ou ses dix-huit étoiles d'être gagnées. */
  | { readonly nom: 'chemin-fini'; readonly chemin: CodeChemin };

export interface ProprietesParcoursChemins {
  readonly profil: Profil;
  readonly surRetour: () => void;
  /** Un chemin demandé depuis la page des parents ; sinon, la vallée. */
  readonly depart?: CodeChemin | null;
  readonly apiMaths?: Pick<PortApiMaths, 'lireChemins' | 'finirPierre'>;
  readonly chargerStade?: (profilId: Profil['id']) => Promise<CodeStadeGobi>;
}
const stadeDuMonde = async (profilId: Profil['id']): Promise<CodeStadeGobi> => (await lireMonde(profilId)).gobi.stade;

/** La pierre finie se voit tout de suite, même si la sauvegarde attend. */
function avecPierre(etat: EtatChemins, chemin: CodeChemin, rang: number, etoiles: number): EtatChemins {
  const avant = etat.pierres.find((p) => p.chemin === chemin && p.rang === rang)?.etoiles ?? 0;
  return { ...etat, pierres: [...etat.pierres.filter((p) => p.chemin !== chemin || p.rang !== rang), { chemin, rang, etoiles: Math.max(avant, etoiles) }] };
}

/** Une fête par événement : le chemin fini, puis la couronne. Rejouer ensuite reste une pierre ordinaire. */
const feterLeChemin = (avant: EtatChemins, apres: EtatChemins, chemin: CodeChemin): boolean =>
  (prochainePierre(apres.pierres, chemin) === null && prochainePierre(avant.pierres, chemin) !== null)
  || (aToutesLesEtoiles(apres.pierres, chemin) && !aToutesLesEtoiles(avant.pierres, chemin));

export function ParcoursChemins({ profil, surRetour, depart = null, apiMaths = apiMathematiques, chargerStade = stadeDuMonde }: ProprietesParcoursChemins): ReactElement {
  const services = useServices();
  const profilId = String(profil.id);
  const [etat, fixerEtat] = useState<EtatChemins | null>(null);
  const [vue, fixerVue] = useState<Vue>(depart === null ? { nom: 'vallee' } : { nom: 'chemin', chemin: depart });
  const [dernier, fixerDernier] = useState<CodeChemin>(depart ?? 'riviere');
  const [stade, fixerStade] = useState<CodeStadeGobi>('oeuf');
  const [probleme, fixerProbleme] = useState<'lecture' | 'ecriture' | null>(null);
  /** Les pierres finies pas encore inscrites, dans l'ordre : la deuxième n'existe qu'après la première. */
  const attente = useRef<FinirPierre[]>([]);
  const envoi = useRef(false);
  const ordre = useRef(0);
  const tours = useRef(0);
  const debutMs = useRef(0);

  const lire = useCallback(async (): Promise<void> => {
    try {
      const lu = await apiMaths.lireChemins(profilId);
      if (!lu.ok) throw new Error(lu.erreur.code);
      fixerEtat(lu.valeur);
      fixerProbleme(null);
    } catch { fixerProbleme('lecture'); }
  }, [apiMaths, profilId]);
  useEffect(() => { void lire(); }, [lire]);
  useEffect(() => { prechargerImagesChemins(); }, []);
  useEffect(() => {
    let vivant = true;
    void chargerStade(profil.id).then((lu) => { if (vivant) fixerStade(lu); }).catch(() => undefined);
    return () => { vivant = false; };
  }, [chargerStade, profil.id]);

  const inscrire = useCallback(async (): Promise<void> => {
    if (envoi.current) return;
    envoi.current = true;
    try {
      while (attente.current.length > 0) {
        const resultat = await apiMaths.finirPierre(attente.current[0]!);
        if (!resultat.ok && resultat.erreur.code === 'stockage') throw new Error('stockage');
        attente.current.shift();
        if (!resultat.ok) { attente.current = []; await lire(); return; }
        // L'état lu ne connaît pas encore les pierres qui attendent : il ne remplace l'écran qu'à la fin.
        if (attente.current.length === 0) fixerEtat(resultat.valeur);
      }
      fixerProbleme(null);
    } catch { fixerProbleme('ecriture'); }
    finally { envoi.current = false; }
  }, [apiMaths, lire]);

  const finie = (chemin: CodeChemin, rang: number, partie: PartieChemin): void => {
    if (etat === null) return;
    const etoiles = etoilesChemin(partie);
    ordre.current += 1;
    const dureeMs = Math.max(0, Math.round(services.horloge.maintenantMs() - debutMs.current));
    attente.current.push({ dureeMs, profilId, generationMaths: etat.generationMaths, chemin, rang, erreurs: partie.erreurs, aideUtilisee: partie.aideUtilisee,
      cleGeste: `chemin:${profilId}:${chemin}:${String(rang)}:${String(ordre.current)}:${String(services.horloge.maintenant())}` });
    const apres = avecPierre(etat, chemin, rang, etoiles);
    fixerEtat(apres);
    fixerVue(feterLeChemin(etat, apres, chemin) ? { nom: 'chemin-fini', chemin } : { nom: 'reussite', chemin, rang, etoiles });
    void inscrire();
  };

  const message = probleme === null ? null : (
    <div className="chemin-message" role="alert">
      <p>{probleme === 'lecture' ? 'Le carnet des nombres ne s’ouvre pas encore.' : 'La sauvegarde attend encore.'}</p>
      <button type="button" className="cible" onClick={() => { void (probleme === 'lecture' ? lire() : inscrire()); }}>Réessayer</button>
    </div>
  );
  const ouvrir = (chemin: CodeChemin): void => { fixerDernier(chemin); fixerVue({ nom: 'chemin', chemin }); };
  /** La première fois, les calculs du chemin ; une pierre déjà finie se rejoue avec d'autres nombres. */
  const jouerPierre = (chemin: CodeChemin, rang: number): void => {
    tours.current += 1;
    debutMs.current = services.horloge.maintenantMs();
    fixerVue({ nom: 'pierre', chemin, rang, tour: tours.current,
      pierre: etoilesDePierre(etat?.pierres ?? [], chemin, rang) > 0 ? retirerPierre(chemin, rang, services.alea) : undefined });
  };
  const commun = { pierres: etat?.pierres ?? [], stade, message };

  switch (vue.nom) {
    case 'vallee': return <EntreeVallee {...commun} dernier={dernier} pret={etat !== null} surChoix={ouvrir} surRetour={surRetour} />;
    case 'chemin': return <EcranChemin {...commun} chemin={vue.chemin} surRetour={() => { fixerVue({ nom: 'vallee' }); }} surChemin={ouvrir}
      surPierre={(rang) => { jouerPierre(vue.chemin, rang); }} />;
    case 'pierre': return <EcranPierre key={vue.tour} chemin={vue.chemin} rang={vue.rang} pierre={vue.pierre} stade={stade}
      surQuitter={() => { ouvrir(vue.chemin); }} surFinie={(partie) => { finie(vue.chemin, vue.rang, partie); }} />;
    case 'reussite': return <PierreReussie chemin={vue.chemin} etoiles={vue.etoiles} message={message} surContinuer={() => { ouvrir(vue.chemin); }}
      surEncore={() => { jouerPierre(vue.chemin, vue.rang); }} />;
    case 'chemin-fini': return <CheminFini chemin={vue.chemin} pierres={commun.pierres} message={message}
      // Le premier chemin d'un lieu fini : on continue sur sa suite, qui vient de s'ouvrir.
      surContinuer={() => { ouvrir(aToutesLesEtoiles(commun.pierres, vue.chemin) ? vue.chemin : cheminCourant(commun.pierres, lieuDuChemin(vue.chemin))); }}
      surVallee={() => { fixerVue({ nom: 'vallee' }); }} surPierre={(rang) => { jouerPierre(vue.chemin, rang); }} />;
  }
}
