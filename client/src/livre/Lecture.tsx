/** Une histoire ouverte : l'image à gauche, le parchemin à droite. Le texte ne bouge jamais, les personnages oui. */
import { useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react';
import {
  chosesDe, choixDe, dernierChoix, derniere, enigmeDe, lignesDe, pageDe, reculer, rejouer, suivre,
  type EnigmeLivre, type EtatLecture, type HistoireLivre, type Lecture as Pas, type PasLivre,
} from '@pierre/partage/livre';
import { PortraitDeGobi } from '../composants/Gobi.js';
import { Panneau } from '../composants/Panneau.js';
import { useEtatJeu, useServices } from '../etat/services.js';
import { TexteColore } from '../lecture/TexteColore.js';
import { ZoneDeLecture } from '../lecture/ZoneDeLecture.js';
import { finsDe } from './histoires.js';
import { Scene, imageLivre } from './Scene.js';
import { PAGE_DE_PAUSE, TEXTES_LIVRE, majuscule } from './textes.js';

export interface ProprietesLecture {
  readonly histoire: HistoireLivre;
  readonly depart: readonly PasLivre[];
  readonly finsTrouvees: readonly string[];
  readonly surGarder: (pas: readonly PasLivre[], fin: string | null) => void;
  readonly surFermer: () => void;
}

/** La page continue plus bas : sans cette flèche, une page coupée entre deux lignes a l'air finie, et ses choix sont perdus. */
function PlusBas({ feuille }: { readonly feuille: RefObject<HTMLElement | null> }): ReactElement {
  const [reste, fixerReste] = useState(false);
  useEffect(() => {
    const zone = feuille.current;
    if (zone === null) return;
    const mesurer = (): void => { fixerReste(zone.scrollHeight - zone.clientHeight - zone.scrollTop > 24); };
    mesurer();
    zone.addEventListener('scroll', mesurer, { passive: true });
    const taille = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mesurer);
    for (const bloc of [zone, ...zone.children]) taille?.observe(bloc);
    return () => { zone.removeEventListener('scroll', mesurer); taille?.disconnect(); };
  });
  const descendre = (): void => {
    const zone = feuille.current;
    if (zone === null) return;
    const vives = zone.closest('[data-animations]')?.getAttribute('data-animations') === 'vives' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    zone.scrollBy({ top: zone.clientHeight - 110, behavior: vives ? 'smooth' : 'auto' });
  };
  return <div className="livre-plus-bas" data-reste={reste ? 'oui' : 'non'}><button type="button" className="cible" data-plus-bas="oui" tabIndex={reste ? 0 : -1} aria-label={TEXTES_LIVRE.plusBas} onClick={descendre}><span aria-hidden="true">↓</span></button></div>;
}

/** Ce que la dernière page a ajouté au sac, au carnet ou à la bande. */
function gains(h: HistoireLivre, l: Pas): ReadonlySet<string> {
  const avant = l.etats.at(-2);
  return new Set(avant === undefined ? [] : [...derniere(l).m].filter((x) => !avant.m.has(x) && h.memoire[x] !== undefined && h.memoire[x].genre !== 'souvenir'));
}

function Sac({ h, e, neufs }: { readonly h: HistoireLivre; readonly e: EtatLecture; readonly neufs: ReadonlySet<string> }): ReactElement | null {
  const [nomme, fixerNomme] = useState<string | null>(null);
  const [carnet, fixerCarnet] = useState(false);
  const objets = chosesDe(h, e, 'objet'), amis = chosesDe(h, e, 'ami'), indices = chosesDe(h, e, 'indice');
  if (objets.length + amis.length + indices.length === 0 && h.sac === undefined) return null;
  const chose = (code: string): ReactElement => {
    const { nom, image } = h.memoire[code]!;
    return <button key={code} type="button" className="cible livre-chose" data-chose={code} data-neuve={neufs.has(code) ? 'oui' : 'non'} aria-label={majuscule(nom)} aria-pressed={nomme === code}
      onClick={() => { fixerNomme(nomme === code ? null : code); }}>{image === undefined ? null : <img src={imageLivre(image)} alt="" draggable={false} />}</button>;
  };
  const arrivee = [...neufs].find((x) => h.memoire[x]!.genre !== 'indice');
  const dit = nomme !== null && e.m.has(nomme) ? majuscule(h.memoire[nomme]!.nom) : arrivee === undefined ? null : `Avec toi : ${h.memoire[arrivee]!.nom} !`;
  return (
    <div className="livre-sac" data-sac={String(objets.length)}>
      <span className="livre-sac__nom">{h.sac === undefined ? 'Avec toi' : 'Ton sac'}</span>
      {objets.map(chose)}
      {Array.from({ length: Math.max(0, (h.sac ?? 0) - objets.length) }, (_, rang) => <span key={rang} className="livre-place" aria-hidden="true" />)}
      {amis.map(chose)}
      {indices.length === 0 ? null : <button type="button" className="cible livre-carnet" data-ouvrir="carnet" data-neuve={[...neufs].some((x) => h.memoire[x]!.genre === 'indice') ? 'oui' : 'non'} onClick={() => { fixerCarnet(true); }}>
        Ton carnet <b>{indices.length}</b></button>}
      {dit === null ? null : <span className="livre-sac__dit" role="status">{dit}</span>}
      {!carnet ? null : <Panneau nom="carnet" titre="Ton carnet" surFermer={() => { fixerCarnet(false); }}>
        <ul className="livre-notes">{indices.map((code) => <li key={code}><TexteColore texte={h.memoire[code]!.note ?? majuscule(h.memoire[code]!.nom)} /></li>)}</ul>
      </Panneau>}
    </div>
  );
}

function Enigme({ enigme, surTrouver, surRater }: { readonly enigme: EnigmeLivre; readonly surTrouver: () => void; readonly surRater: () => void }): ReactElement {
  const [essayees, fixerEssayees] = useState<readonly string[]>([]);
  return (
    <div className="livre-enigme" data-enigme="oui">
      <p className="livre-enigme__question"><TexteColore texte={enigme.question} /></p>
      <div className="livre-enigme__reponses">
        {enigme.reponses.map((r) => <button key={r} type="button" className="cible" data-reponse={r === enigme.bonne ? 'bonne' : 'autre'} data-essayee={essayees.includes(r) ? 'oui' : 'non'}
          onClick={() => { if (r === enigme.bonne) { surTrouver(); return; } fixerEssayees([...essayees.filter((x) => x !== r), r]); surRater(); }}><TexteColore texte={r} /></button>)}
      </div>
      {essayees.length === 0 ? null : <p className="livre-enigme__gobi" role="status"><span aria-hidden="true"><PortraitDeGobi stade={null} /></span><span><TexteColore texte={essayees.length > 1 ? enigme.aide : enigme.rate} /></span></p>}
    </div>
  );
}

export function FinsTrouvees({ histoire, trouvees, nouvelle = null }: { readonly histoire: HistoireLivre; readonly trouvees: readonly string[]; readonly nouvelle?: string | null }): ReactElement {
  return (
    <ul className="livre-fins" aria-label="Les fins de cette histoire">
      {finsDe(histoire).map((p) => {
        const vue = trouvees.includes(p.code);
        return <li key={p.code} data-fin={p.code} data-trouvee={vue ? 'oui' : 'non'} data-nouvelle={p.code === nouvelle ? 'oui' : 'non'}>
          {vue ? <><Scene image={p.image} /><span>{p.fin!.nom}</span></> : <><b aria-hidden="true">?</b><span>{p.fin!.cachee === true ? 'Fin cachée' : 'Pas encore trouvée'}</span></>}
        </li>;
      })}
    </ul>
  );
}

export function Lecture({ histoire: h, depart, finsTrouvees, surGarder, surFermer }: ProprietesLecture): ReactElement {
  const { retour } = useServices();
  const calme = useEtatJeu((etat) => etat.animationsDesactivees);
  const [lecture, fixerLecture] = useState(() => rejouer(h, depart));
  const [plein, fixerPlein] = useState<{ readonly pas: PasLivre; readonly objets: readonly string[] } | null>(null);
  const [pause, fixerPause] = useState(false);
  const [nouvelle, fixerNouvelle] = useState<string | null>(null);
  const feuille = useRef<HTMLElement>(null);
  const e = derniere(lecture), p = pageDe(h, e.page), enigme = enigmeDe(h, e);
  const neufs = useMemo(() => gains(h, lecture), [h, lecture]);
  useEffect(() => { feuille.current?.scrollTo?.({ top: 0 }); }, [lecture, plein]);

  const ouvrir = (suite: Pas): void => { fixerPlein(null); fixerLecture(suite); };
  const avancer = (pas: PasLivre): void => {
    const suite = suivre(h, e, pas);
    if (suite === null) return;
    if ('plein' in suite) { fixerPlein({ pas, objets: suite.plein }); return; }
    const apres = rejouer(h, [...lecture.pas, pas]), arrivee = pageDe(h, suite.etat.page), fin = arrivee.fin === undefined ? null : arrivee.code;
    const premiere = fin !== null && !finsTrouvees.includes(fin);
    ouvrir(apres);
    surGarder(apres.pas, fin);
    if (fin !== null) { fixerNouvelle(premiere ? fin : null); void retour.palierFranchi(premiere ? 'rare' : 'etoile'); }
    else if (pas === 'e' || gains(h, apres).size > 0) void retour.palierFranchi('etoile');
    else void retour.depotCorrect({ origine: [0, 0], serie: 1 });
    if (apres.pas.length === PAGE_DE_PAUSE && fin === null) fixerPause(true);
  };
  /** Revenir en arrière ne retire aucune fin trouvée. */
  const revenir = (suite: Pas): void => { ouvrir(suite); surGarder(suite.pas, null); };

  return (
    <main className="ecran-livre livre-lecture" data-ecran="livre" data-histoire={h.code} data-page={p.code} data-animations={calme ? 'calmes' : 'vives'}>
      <header className="livre-entete">
        <button type="button" className="cible" data-fermer-histoire="oui" onClick={surFermer}><span aria-hidden="true">←</span> Mes histoires</button>
        <h1>{h.titre}</h1>
        <button type="button" className="cible" data-page-avant="oui" disabled={lecture.pas.length === 0} onClick={() => { revenir(reculer(h, lecture)); }}>Page d’avant</button>
      </header>
      <div className="livre-double">
        <div className="livre-gauche">
        <div className="livre-image" key={`${p.code}-${String(lecture.pas.length)}`}>
          <Scene image={p.image} vivante surToucher={() => { void retour.depotCorrect({ origine: [0, 0], serie: 2 }); }} />
        </div>
        {p.fin !== undefined || plein !== null ? null : <Sac key={h.code} h={h} e={e} neufs={neufs} />}
        </div>
        <section ref={feuille} className="livre-feuille" aria-live="polite">
          {plein !== null ? <>
            <h2>{TEXTES_LIVRE.plein}</h2>
            <p className="livre-dire"><TexteColore texte={TEXTES_LIVRE.laisser} /></p>
            <div className="livre-laisser">{plein.objets.map((objet) => <button key={objet} type="button" className="cible" data-laisser={objet} onClick={() => { avancer(`${plein.pas}-${objet}`); }}>
              {h.memoire[objet]!.image === undefined ? null : <img src={imageLivre(h.memoire[objet]!.image)} alt="" draggable={false} />}<TexteColore texte={majuscule(h.memoire[objet]!.nom)} /></button>)}</div>
            <button type="button" className="cible livre-doux" onClick={() => { fixerPlein(null); }}>Je relis la page</button>
          </> : <>
            <h2>{p.titre}</h2>
            <ZoneDeLecture texte={lignesDe(h, e).join('\n')} />
            <div className="livre-choix">
              {enigme === null ? null : <Enigme key={`${p.code}-${String(lecture.pas.length)}`} enigme={enigme} surTrouver={() => { avancer('e'); }} surRater={() => { void retour.depotRefuse(); }} />}
              {choixDe(h, e).map(({ pas, choix }) => <button key={pas} type="button" className="cible livre-choisir" data-choix={pas} onClick={() => { avancer(pas); }}><TexteColore texte={choix.texte} /></button>)}
            </div>
            {p.fin === undefined ? null : <div className="livre-fin" data-fin-atteinte={p.code}>
              <h3>{nouvelle === p.code ? 'Nouvelle fin : ' : 'Fin : '}{p.fin.nom}</h3>
              <FinsTrouvees histoire={h} trouvees={[...finsTrouvees, p.code]} nouvelle={nouvelle} />
              <div className="livre-choix livre-choix--deux">
                <button type="button" className="cible livre-choisir" data-changer-choix="oui" onClick={() => { revenir(dernierChoix(h, lecture)); }}>Je change mon dernier choix</button>
                <button type="button" className="cible livre-doux" data-relire="oui" onClick={() => { revenir(rejouer(h, [])); }}>Je relis depuis le début</button>
              </div>
            </div>}
          </>}
          <PlusBas feuille={feuille} />
        </section>
      </div>
      {!pause ? null : <Panneau nom="pause" titre={TEXTES_LIVRE.pause} surFermer={() => { fixerPause(false); }}>
        <p className="livre-dire"><TexteColore texte={TEXTES_LIVRE.pauseTexte} /></p>
        <div className="livre-choix livre-choix--deux">
          <button type="button" className="cible livre-choisir" onClick={() => { fixerPause(false); }}>Je continue</button>
          <button type="button" className="cible livre-doux" data-pause="demain" onClick={surFermer}>La suite demain</button>
        </div>
      </Panneau>}
    </main>
  );
}
