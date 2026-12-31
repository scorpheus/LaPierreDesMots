/**
 * Les deux premiers temps d'une leçon. DÉCOUVRIR : toucher chaque dessin, son mot anglais apparaît avec le
 * mot français. RETROUVER : un mot anglais, quatre dessins. Le troisième temps est une petite grille.
 */
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import type { AideProposee, CodeStadeGobi } from '@pierre/partage';
import type { Bilan } from '@pierre/partage/mots-croises';
import { DispositionMoteur } from '../activite/DispositionMoteur.js';
import { CadreQuestion, ROLE_REPONSE } from '../activite/Question.js';
import { FournisseurRepereEtape } from '../activite/RepereEtape.js';
import { urlAsset } from '../api/client.js';
import { CadreSceneActivite } from '../composants/activite/CadreSceneActivite.js';
import { Gobi } from '../composants/Gobi.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { PaysageGris } from '../mathematiques/chemins/Cadre.js';
import { DessinMot } from '../mots-croises/DessinMot.js';
import { CadreMots, EnteteMots, type Lieu } from '../mots-croises/commun.js';
import { dessinAnglais, enFrancais, type LeconAnglais } from './donnees.js';
import './anglais.css';

const REFUS_MS = 900;
const JUSTE_MS = 1300;
const CHOIX = 4;

function CadreLecon({ lieu, vue, consigne, regle, part, stade, dit, aide, joie = false, children, pied, surAide }: {
  readonly lieu: Lieu; readonly vue: string; readonly consigne: string; readonly regle?: ReactNode; readonly part: number; readonly stade: CodeStadeGobi; readonly dit: string; readonly aide: boolean; readonly joie?: boolean;
  readonly children: ReactNode; readonly pied?: ReactNode; readonly surAide: (() => void) | null;
}): ReactElement {
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const [fente, brancherFente] = useState<HTMLElement | null>(null);
  const proposee: AideProposee = { niveau: 'indice', code: 'relire-consigne', cible: null, texte: dit };
  return (
    <CadreMots ecran={lieu.ecran} data-vue-mots={vue} data-animations={calme ? 'calmes' : 'vives'}>
      <EnteteMots lieu={lieu} consigne={consigne} brancherRegle={brancherFente} />
      <CadreSceneActivite decor={<PaysageGris url={urlAsset(lieu.decor)} part={part} />}>
        <FournisseurRepereEtape fente={null} fenteRegle={fente}>
          <DispositionMoteur moteur="anglais" hauteurPetitEcran="contenu" regle={regle} scene={<div className="anglais-cartes">{children}</div>} pied={pied} />
        </FournisseurRepereEtape>
      </CadreSceneActivite>
      <Gobi aide={proposee} niveau={aide ? 'indice' : 'aucune'} stade={stade} animation={joie ? 'joie' : 'repos'} aideResolue={{ texte: dit, cle: null, source: 'strategie' }} surDemande={surAide} />
    </CadreMots>
  );
}

export function Decouvrir({ lieu, lecon, stade, surSuite }: { readonly lieu: Lieu; readonly lecon: LeconAnglais; readonly stade: CodeStadeGobi; readonly surSuite: () => void }): ReactElement {
  const [vus, fixerVus] = useState<readonly string[]>([]);
  const dernier = vus.at(-1), tout = lecon.mots.every((m) => vus.includes(m));
  return (
    <CadreLecon lieu={lieu} vue="decouvrir" consigne="Touche chaque dessin." part={0.1 + 0.2 * new Set(vus).size / lecon.mots.length} stade={stade} aide={false} joie={tout} surAide={null}
      dit={dernier === undefined ? 'Le mot anglais est caché dessous.' : `« ${enFrancais(dernier)} », en anglais, c’est « ${dernier} ».`}
      pied={<button type="button" className="cible cible-primaire anglais-suite" data-action="suite" disabled={!tout} onClick={surSuite}>À moi de jouer</button>}>
      {lecon.mots.map((en) => {
        const vu = vus.includes(en);
        return <button key={en} type="button" className="cible anglais-carte" data-mot={en} data-vu={vu ? 'oui' : 'non'} aria-label={vu ? `${en}, ${enFrancais(en)}` : enFrancais(en)} onClick={() => { fixerVus((avant) => [...avant.filter((m) => m !== en), en]); }}>
          <DessinMot dessin={dessinAnglais(en)} />
          <b lang="en" className="anglais-mot">{vu ? en : '?'}</b><span>{vu ? enFrancais(en) : ' '}</span>
        </button>;
      })}
    </CadreLecon>
  );
}

export function Retrouver({ lieu, lecon, stade, surFini }: { readonly lieu: Lieu; readonly lecon: LeconAnglais; readonly stade: CodeStadeGobi; readonly surFini: (bilan: Bilan) => void }): ReactElement {
  const { alea, retour } = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  // Chaque mot une fois, et sa place parmi les quatre dessins au hasard.
  const [questions] = useState(() => alea.melanger(lecon.mots).map((mot) => ({ mot, choix: alea.melanger([mot, ...alea.melanger(lecon.mots.filter((m) => m !== mot)).slice(0, CHOIX - 1)]) })));
  const [rang, fixerRang] = useState(0);
  const [refuse, fixerRefuse] = useState<{ readonly mot: string; readonly marque: number } | null>(null);
  /** Les lettres montrent encore l'erreur dans la bulle quand la carte a repris sa couleur. */
  const [dernierRefus, fixerDernierRefus] = useState<string | null>(null);
  const [juste, fixerJuste] = useState(false);
  const [aide, fixerAide] = useState(0);
  const bilan = useRef<Bilan>({ erreurs: 0, aideUtilisee: false }), finir = useRef(surFini);
  finir.current = surFini;
  const { mot, choix } = questions[rang]!;

  useEffect(() => {
    if (refuse === null) return undefined;
    const attente = window.setTimeout(() => { fixerRefuse(null); }, REFUS_MS);
    return () => { window.clearTimeout(attente); };
  }, [refuse]);
  useEffect(() => {
    if (!juste) return undefined;
    const attente = window.setTimeout(() => {
      if (rang + 1 === questions.length) { finir.current(bilan.current); return; }
      fixerRang(rang + 1); fixerJuste(false); fixerAide(0); fixerDernierRefus(null);
    }, JUSTE_MS);
    return () => { window.clearTimeout(attente); };
  }, [juste, rang, questions.length]);

  const toucher = (choisi: string): void => {
    if (juste) return;
    if (choisi === mot) { fixerJuste(true); fixerRefuse(null); void retour.depotCorrect({ origine: [0, 0], serie: rang + 1 }); return; }
    bilan.current = { ...bilan.current, erreurs: bilan.current.erreurs + 1 };
    fixerRefuse((avant) => ({ mot: choisi, marque: (avant?.marque ?? 0) + 1 }));
    fixerDernierRefus(choisi);
    void retour.depotRefuse();
  };
  const dit = juste ? `Oui ! « ${mot} », c’est « ${enFrancais(mot)} ».` : aide === 2 ? 'C’est le dessin entouré de bleu.' : aide === 1 ? `« ${mot} », c’est « ${enFrancais(mot)} ».`
    : dernierRefus !== null ? `« ${dernierRefus} », c’est « ${enFrancais(dernierRefus)} ». Cherche « ${mot} ».` : 'Quel dessin va avec ce mot ?';
  return (
    <CadreLecon lieu={lieu} vue="retrouver" consigne="Touche le bon dessin." part={0.3 + 0.3 * (rang + (juste ? 1 : 0)) / questions.length} stade={stade} aide={aide > 0} joie={juste} dit={dit}
      regle={<CadreQuestion cle={rang} animationsDesactivees={calme} className="regle-du-moment" data-mot-demande={mot} role="status" aria-live="polite"><b lang="en">{mot}</b></CadreQuestion>}
      surAide={juste ? null : () => { bilan.current = { ...bilan.current, aideUtilisee: true }; fixerAide((n) => Math.min(2, n + 1)); }}>
      {choix.map((en, i) => <button key={en} type="button" {...ROLE_REPONSE} className={`cible anglais-carte${aide === 2 && en === mot ? ' aide-cible' : ''}`} data-mot={en} aria-label={`Dessin ${String(i + 1)}`}
        data-refusee={refuse?.mot === en ? 'oui' : 'non'} data-juste={juste && en === mot ? 'oui' : 'non'} onClick={() => { toucher(en); }}><DessinMot dessin={dessinAnglais(en)} /></button>)}
    </CadreLecon>
  );
}
